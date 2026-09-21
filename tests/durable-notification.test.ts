import { describe, it, expect } from 'vitest';
import { LocalDevelopmentNotificationAdapter } from '../packages/core/src/notification-provider.js';
import { DurableNotificationPayload } from '@watchware/contracts';

describe('Durable Provider-Agnostic Notification Subsystem', () => {
  const adapter = new LocalDevelopmentNotificationAdapter();

  it('dispatches READY notification containing session URL and enforces idempotency', async () => {
    adapter.clear();

    const readyPayload: DurableNotificationPayload = {
      idempotencyKey: 'idem-job-101-ready',
      jobId: '11111111-1111-4111-a111-111111111111',
      sessionId: '55555555-5555-4555-a555-555555555555',
      type: 'ANALYSIS_READY',
      recipientUserId: 'user-dev-77',
      title: 'Repository Analysis Complete',
      sessionUrl: 'http://localhost:3000/session/55555555-5555-4555-a555-555555555555',
      createdAt: new Date().toISOString()
    };

    const firstSend = await adapter.sendNotification(readyPayload);
    expect(firstSend).toBe(true);

    const retrieved = adapter.getSentNotification('idem-job-101-ready');
    expect(retrieved).toBeDefined();
    expect(retrieved?.sessionUrl).toBe('http://localhost:3000/session/55555555-5555-4555-a555-555555555555');

    // Idempotency check: second dispatch with same key returns false (deduplicated)
    const secondSend = await adapter.sendNotification(readyPayload);
    expect(secondSend).toBe(false);
  });

  it('dispatches actionable failure notification when pipeline fails', async () => {
    adapter.clear();

    const failurePayload: DurableNotificationPayload = {
      idempotencyKey: 'idem-job-102-fail',
      jobId: '22222222-2222-4222-a222-222222222222',
      type: 'ANALYSIS_FAILED',
      recipientUserId: 'user-dev-77',
      title: 'Repository Analysis Failed',
      failureReason: 'Syntax Error in orders.ts: Unexpected token',
      actionableRecommendation: 'Fix syntax error in orders.ts line 42 and resubmit job.',
      createdAt: new Date().toISOString()
    };

    const success = await adapter.sendNotification(failurePayload);
    expect(success).toBe(true);

    const sent = adapter.getSentNotification('idem-job-102-fail');
    expect(sent?.failureReason).toContain('Syntax Error');
    expect(sent?.actionableRecommendation).toContain('Fix syntax error');
  });
});
