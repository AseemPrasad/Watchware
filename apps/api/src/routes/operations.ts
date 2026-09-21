import { FastifyInstance } from 'fastify';
import { WatchwareDatabaseClient } from '@watchware/db';
import { MetricsCollector } from '@watchware/core';

export async function operationsRoutes(server: FastifyInstance, db: WatchwareDatabaseClient) {
  server.get('/api/v1/operations/dashboard', async (_request, reply) => {
    const metrics = MetricsCollector.getInstance().getSnapshot();

    const jobsTable = db.getTable('analysis_jobs');
    const allJobs = Array.from(jobsTable.values()) as any[];

    const runningJobs = allJobs.filter(j => j.status === 'RUNNING' || j.status === 'RETRYABLE');
    const failedJobs = allJobs.filter(j => j.status === 'PERMANENTLY_FAILED' || j.status === 'FAILED');
    const completedJobs = allJobs.filter(j => j.status === 'COMPLETED');

    return reply.status(200).send({
      timestamp: new Date().toISOString(),
      summary: {
        totalRunningJobs: runningJobs.length,
        totalFailedJobs: failedJobs.length,
        totalCompletedJobs: completedJobs.length,
        queueDepth: metrics.queueDepth,
        totalRetries: metrics.retryCount
      },
      runningJobs: runningJobs.map(j => ({
        id: j.id,
        repositoryId: j.repositoryId,
        snapshotId: j.snapshotId,
        currentStage: j.currentStage,
        status: j.status,
        createdAt: j.createdAt
      })),
      failedJobs: failedJobs.map(j => ({
        id: j.id,
        repositoryId: j.repositoryId,
        snapshotId: j.snapshotId,
        failedStage: j.currentStage,
        errorMessage: j.errorMessage || 'Job failed',
        createdAt: j.createdAt
      })),
      metrics: {
        requestLatencyMs: metrics.requestLatencyMs,
        jobDurationMs: metrics.jobDurationMs,
        stageDurationMs: metrics.stageDurationMs,
        failures: {
          parser: metrics.parserFailures,
          semanticValidation: metrics.semanticValidationFailures,
          asset: metrics.assetFailures,
          publication: metrics.publicationFailures,
          notification: metrics.notificationFailures
        },
        llm: {
          tokenUsage: metrics.llmTokenUsage,
          latencyMs: metrics.llmLatencyMs
        },
        mediaDurations: {
          renderingMs: metrics.renderingDurationMs,
          ttsMs: metrics.ttsDurationMs
        }
      }
    });
  });
}
