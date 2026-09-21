import { describe, it, expect } from 'vitest';
import { getConfig } from '../packages/config/src/index.js';
import { ValidationError, NotFoundError } from '../packages/errors/src/index.js';
import { createLogger } from '../packages/logger/src/index.js';

describe('Watchware Shared Infrastructure', () => {
  it('loads and validates environment configuration', () => {
    const config = getConfig({
      NODE_ENV: 'test',
      PORT: '3005',
      LOG_LEVEL: 'debug',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      REDIS_URL: 'redis://localhost:6379',
      S3_BUCKET: 'test-bucket',
      S3_REGION: 'us-east-1'
    });

    expect(config.NODE_ENV).toBe('test');
    expect(config.PORT).toBe(3005);
    expect(config.LOG_LEVEL).toBe('debug');
    expect(config.DATABASE_URL).toBe('postgresql://test:test@localhost:5432/test');
  });

  it('serializes domain errors with status codes and error codes', () => {
    const valErr = new ValidationError('Invalid repository URL', { field: 'url' });
    expect(valErr.statusCode).toBe(400);
    expect(valErr.errorCode).toBe('VALIDATION_ERROR');
    expect(valErr.toJSON().error.message).toBe('Invalid repository URL');

    const notFound = new NotFoundError('Session not found');
    expect(notFound.statusCode).toBe(404);
    expect(notFound.errorCode).toBe('NOT_FOUND');
  });

  it('instantiates structured logger without throwing', () => {
    const logger = createLogger('test-logger', 'info');
    expect(logger).toBeDefined();
    expect(typeof logger.info).toBe('function');
  });
});
