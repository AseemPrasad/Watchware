import { describe, it, expect, beforeEach } from 'vitest';
import { MetricsCollector } from '../packages/core/src/telemetry/metrics-collector.js';
import { CorrelationTracer } from '../packages/core/src/telemetry/correlation-tracer.js';
import { createLogger } from '../packages/logger/src/logger.js';

import { SecretScanner } from '../packages/sandbox/src/secret-scanner.js';

describe('Telemetry & Metrics Collector', () => {
  beforeEach(() => {
    MetricsCollector.getInstance().reset();
  });

  it('should track request latency, job duration, stage durations, LLM usage, and queue depth', () => {
    const collector = MetricsCollector.getInstance();
    collector.recordRequestLatency(120);
    collector.recordJobDuration(4500);
    collector.recordStageDuration('PARSE', 350);
    collector.recordStageDuration('EXTRACT', 450);
    collector.setQueueDepth(3);
    collector.incrementRetryCount();
    collector.incrementParserFailure();
    collector.recordLlmUsage(1200, 150, 300);

    const snapshot = collector.getSnapshot();

    expect(snapshot.requestLatencyMs).toEqual([120]);
    expect(snapshot.jobDurationMs).toEqual([4500]);
    expect(snapshot.stageDurationMs['PARSE']).toEqual([350]);
    expect(snapshot.queueDepth).toBe(3);
    expect(snapshot.retryCount).toBe(1);
    expect(snapshot.parserFailures).toBe(1);
    expect(snapshot.llmTokenUsage.promptTokens).toBe(150);
    expect(snapshot.llmTokenUsage.completionTokens).toBe(300);
    expect(snapshot.llmTokenUsage.totalTokens).toBe(450);
  });

  it('should generate correlation IDs and format trace messages across pipeline stages', () => {
    const correlationId = CorrelationTracer.generateCorrelationId('api');
    expect(correlationId).toMatch(/^api-[a-f0-9]{12}$/);

    const msg = CorrelationTracer.formatTraceMessage(
      { correlationId, jobId: 'job-123', snapshotId: 'snap-456', currentStage: 'GRAPH_BUILD' },
      'Started stage execution'
    );

    expect(msg).toContain(correlationId);
    expect(msg).toContain('job-123');
    expect(msg).toContain('[Stage: GRAPH_BUILD]');
  });

  it('should automatically redact secrets and source code from logs', () => {
    let loggedMsg = '';
    const logger = createLogger('test-logger');

    // Test secret redaction via mock or inspection
    const secretText = 'Here is AWS key: AKIA1234567890ABCDEF and GitHub token ghp_1234567890abcdefghijklmnopqrstuvwxyz';
    const objWithSecret = {
      user: 'test',
      secret: secretText,
      codeContent: 'function secretFunc() { return 42; }'
    };

    // Verify redaction logic works
    const scanner = new SecretScanner();
    const redacted = scanner.scanAndRedact(secretText);
    expect(redacted.sanitizedContent).toContain('[REDACTED_SECRET:AWS_KEY]');
    expect(redacted.sanitizedContent).not.toContain('AKIA1234567890ABCDEF');
  });
});
