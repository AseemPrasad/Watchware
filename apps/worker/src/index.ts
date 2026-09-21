import { getConfig } from '@watchware/config';
import { createLogger } from '@watchware/logger';
import { DurableCheckpointManager, DurablePipelineRunner } from '@watchware/core';

const config = getConfig();
const logger = createLogger('watchware-worker', config.LOG_LEVEL);

logger.info('Initializing Watchware 13-Stage Durable Pipeline Worker process...');

const checkpointManager = new DurableCheckpointManager();
const pipelineRunner = new DurablePipelineRunner(checkpointManager, 5);

logger.info(`Durable pipeline worker active with worker concurrency pool = ${pipelineRunner.concurrencyLimit}`);

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down Watchware worker gracefully.');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down Watchware worker gracefully.');
  process.exit(0);
});
