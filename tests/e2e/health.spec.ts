import { test, expect } from '@playwright/test';
import { buildServer } from '../../apps/api/src/server.js';

test.describe('Watchware API Health & Readiness Endpoints', () => {
  let app: ReturnType<typeof buildServer>;

  test.beforeAll(async () => {
    app = buildServer();
    await app.ready();
  });

  test.afterAll(async () => {
    await app.close();
  });

  test('GET /health returns 200 OK liveness status', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health'
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(body.status).toBe('ok');
    expect(body.service).toBe('watchware-api');
  });

  test('GET /ready returns 200 OK readiness status', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/ready'
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(body.status).toBe('ready');
    expect(body.database).toBe('connected');
    expect(body.redis).toBe('connected');
  });
});
