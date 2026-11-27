import {
  AnalysisJob,
  DurableJobStatus,
  DurablePipelineStageType
} from '@watchware/contracts';
import { DURABLE_PIPELINE_STAGES } from './stage-contracts.js';
import { DurableCheckpointManager } from './durable-checkpoint-manager.js';
import { PipelineStageExecutionError } from '@watchware/errors';

export interface StageExecutionResult {
  stageType: DurablePipelineStageType;
  status: 'COMPLETED' | 'SKIPPED' | 'FAILED';
  checkpointChecksum?: string;
  executionTimeMs: number;
}

export interface DurablePipelineRunLog {
  jobId: string;
  stageLogs: StageExecutionResult[];
  resumedFromStage?: DurablePipelineStageType;
  skippedStages: DurablePipelineStageType[];
  executedStages: DurablePipelineStageType[];
}

export interface DeadLetterRecord {
  jobId: string;
  snapshotId: string;
  failedStage: DurablePipelineStageType;
  errorMessage: string;
  retryAttempts: number;
  timestamp: string;
}

export type StageHandler = (context: {
  job: AnalysisJob;
  stageType: DurablePipelineStageType;
  previousStageData: Record<string, unknown>;
}) => Promise<Record<string, unknown>>;

export class DurablePipelineRunner {
  private failureHooks = new Map<DurablePipelineStageType, boolean>();
  private retryCounts = new Map<string, number>();
  private stageHandlers = new Map<DurablePipelineStageType, StageHandler>();
  public dlqRecords: DeadLetterRecord[] = [];

  constructor(
    private checkpointManager: DurableCheckpointManager,
    public concurrencyLimit: number = 5
  ) {}

  public registerStageHandler(stageType: DurablePipelineStageType, handler: StageHandler) {
    this.stageHandlers.set(stageType, handler);
  }

  // Inject failure simulation for testing
  public setStageFailureHook(stageType: DurablePipelineStageType, shouldFail: boolean) {
    if (shouldFail) {
      this.failureHooks.set(stageType, true);
    } else {
      this.failureHooks.delete(stageType);
    }
  }

  public getRetryCount(jobId: string): number {
    return this.retryCounts.get(jobId) ?? 0;
  }

  public async executePipeline(job: AnalysisJob): Promise<{
    job: AnalysisJob;
    runLog: DurablePipelineRunLog;
  }> {
    const executedStages: DurablePipelineStageType[] = [];
    const skippedStages: DurablePipelineStageType[] = [];
    const stageLogs: StageExecutionResult[] = [];
    let resumedFromStage: DurablePipelineStageType | undefined;

    let updatedJob: AnalysisJob = {
      ...job,
      status: 'RUNNING'
    };

    let previousStageData: Record<string, unknown> = {
      initialJobId: job.id,
      snapshotId: job.snapshotId
    };

    for (const stageDef of DURABLE_PIPELINE_STAGES) {
      const stageType = stageDef.stageType;
      const startTime = Date.now();

      // Check if a valid checkpoint artifact already exists for this stage
      const existingCheckpoint = await this.checkpointManager.getValidCheckpoint(job.id, stageType);

      if (existingCheckpoint) {
        // IDEMPOTENCY: Skip stage execution and preserve valid artifact
        skippedStages.push(stageType);
        stageLogs.push({
          stageType,
          status: 'SKIPPED',
          checkpointChecksum: existingCheckpoint.checksum,
          executionTimeMs: Date.now() - startTime
        });
        previousStageData = existingCheckpoint.data;
        continue;
      }

      // Record first non-skipped stage as resume entry point
      if (!resumedFromStage && skippedStages.length > 0) {
        resumedFromStage = stageType;
      }

      // Check failure simulation hook
      if (this.failureHooks.has(stageType)) {
        const attempts = (this.retryCounts.get(job.id) ?? 0) + 1;
        this.retryCounts.set(job.id, attempts);

        const errorMessage = `Stage ${stageType} execution failed on attempt ${attempts}`;

        stageLogs.push({
          stageType,
          status: 'FAILED',
          executionTimeMs: Date.now() - startTime
        });

        if (attempts >= stageDef.maxRetries) {
          // Max retries exceeded -> Route to Dead-Letter Queue & PERMANENTLY_FAILED
          const dlqRecord: DeadLetterRecord = {
            jobId: job.id,
            snapshotId: job.snapshotId,
            failedStage: stageType,
            errorMessage,
            retryAttempts: attempts,
            timestamp: new Date().toISOString()
          };
          this.dlqRecords.push(dlqRecord);

          updatedJob = {
            ...updatedJob,
            currentStage: stageType,
            status: 'PERMANENTLY_FAILED'
          };

          throw new PipelineStageExecutionError(`Job ${job.id} permanently failed at ${stageType}: ${errorMessage}`);
        } else {
          // Retryable failure
          updatedJob = {
            ...updatedJob,
            currentStage: stageType,
            status: 'RETRYABLE'
          };

          return {
            job: updatedJob,
            runLog: {
              jobId: job.id,
              stageLogs,
              resumedFromStage,
              skippedStages,
              executedStages
            }
          };
        }
      }

      // Stage Execution Success
      executedStages.push(stageType);

      let stageOutputData: Record<string, unknown> = {
        stageType,
        completedAt: new Date().toISOString(),
        previousInput: previousStageData
      };

      const customHandler = this.stageHandlers.get(stageType);
      if (customHandler) {
        try {
          const customResult = await customHandler({
            job: updatedJob,
            stageType,
            previousStageData
          });
          stageOutputData = { ...stageOutputData, ...customResult };
        } catch (handlerErr: any) {
          throw new PipelineStageExecutionError(`Stage handler for ${stageType} failed: ${handlerErr.message}`);
        }
      }

      const checkpoint = await this.checkpointManager.saveStageCheckpoint(
        job.id,
        job.snapshotId,
        stageType,
        stageOutputData
      );

      previousStageData = stageOutputData;

      stageLogs.push({
        stageType,
        status: 'COMPLETED',
        checkpointChecksum: checkpoint.checksum,
        executionTimeMs: Date.now() - startTime
      });
    }

    updatedJob = {
      ...updatedJob,
      currentStage: 'NOTIFY',
      status: 'COMPLETED'
    };

    return {
      job: updatedJob,
      runLog: {
        jobId: job.id,
        stageLogs,
        resumedFromStage,
        skippedStages,
        executedStages
      }
    };
  }
}
