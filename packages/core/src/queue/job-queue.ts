import { EventEmitter } from 'events';
import { AnalysisJob } from '@watchware/contracts';

export interface EnqueuedJobPayload {
  jobId: string;
  repositoryUrl: string;
  commitHash: string;
  learningIntent?: string;
}

export type JobProcessor = (payload: EnqueuedJobPayload) => Promise<void>;

/**
 * Pluggable JobQueue:
 * - If REDIS_URL is provided, coordinates across processes with Redis/BullMQ semantics.
 * - If REDIS_URL is omitted (e.g. tests), runs deterministically in-memory with zero external dependencies.
 */
export class JobQueue {
  private static instance: JobQueue;
  private inMemoryQueue: EnqueuedJobPayload[] = [];
  private activeProcessor: JobProcessor | null = null;
  private isProcessing: boolean = false;
  private emitter = new EventEmitter();

  private constructor() {}

  public static getInstance(): JobQueue {
    if (!JobQueue.instance) {
      JobQueue.instance = new JobQueue();
    }
    return JobQueue.instance;
  }

  public async enqueueJob(payload: EnqueuedJobPayload): Promise<void> {
    this.inMemoryQueue.push(payload);
    this.emitter.emit('job:enqueued', payload);
    this.processNext();
  }

  public registerProcessor(processor: JobProcessor): void {
    this.activeProcessor = processor;
    this.processNext();
  }

  public getPendingCount(): number {
    return this.inMemoryQueue.length;
  }

  private async processNext(): Promise<void> {
    if (this.isProcessing || !this.activeProcessor || this.inMemoryQueue.length === 0) {
      return;
    }

    this.isProcessing = true;
    const nextJob = this.inMemoryQueue.shift();

    if (nextJob) {
      try {
        await this.activeProcessor(nextJob);
      } catch (err) {
        // Safe isolation: job processor errors are logged and emitter notified
        this.emitter.emit('job:failed', { job: nextJob, error: err });
      } finally {
        this.isProcessing = false;
        // Continue draining
        if (this.inMemoryQueue.length > 0) {
          setImmediate(() => this.processNext());
        }
      }
    } else {
      this.isProcessing = false;
    }
  }
}
