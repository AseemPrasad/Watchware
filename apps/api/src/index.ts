import { buildServer } from './server.js';
import { getConfig } from '@watchware/config';
import { createLogger } from '@watchware/logger';

const config = getConfig();
const logger = createLogger('watchware-api', config.LOG_LEVEL);
const server = buildServer();

async function start() {
  try {
    await server.listen({ port: config.PORT, host: '0.0.0.0' });
    logger.info(`Watchware API listening on port ${config.PORT}`);
  } catch (err) {
    logger.error(err as object, 'Failed to start API server');
    process.exit(1);
  }
}

start();
