import { getConfig } from '@watchware/config';
import { createLogger } from '@watchware/logger';

const config = getConfig();
const logger = createLogger('watchware-worker', config.LOG_LEVEL);

logger.info('Initializing Watchware Pipeline Worker process...');

// Worker process loop / BullMQ queue handler seam
process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down Watchware worker gracefully.');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down Watchware worker gracefully.');
  process.exit(0);
});
