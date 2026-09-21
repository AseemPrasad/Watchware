import { describe, it, expect } from 'vitest';
import { buildServer } from '../apps/api/src/server.js';
import { MetricsCollector } from '../packages/core/src/telemetry/metrics-collector.js';

describe('Operational View Dashboard API', () => {
  it('GET /api/v1/operations/dashboard should return operational metrics, running jobs, and failed jobs', async () => {
    const server = buildServer();
    const metrics = MetricsCollector.getInstance();
    metrics.setQueueDepth(2);
    metrics.recordRequestLatency(85);

    const response = await server.inject({
      method: 'GET',
      url: '/api/v1/operations/dashboard',
      headers: {
        'x-user-id': 'admin-user'
      }
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.payload);
    expect(body.summary.queueDepth).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(body.metrics.requestLatencyMs)).toBe(true);
    expect(Array.isArray(body.runningJobs)).toBe(true);
    expect(Array.isArray(body.failedJobs)).toBe(true);
  });
});
