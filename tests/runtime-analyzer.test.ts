import { describe, it, expect } from 'vitest';
import { RuntimeAnalyzer } from '../packages/analysis/src/runtime-analyzer.js';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';

describe('RuntimeAnalyzer Subsystem', () => {
  const runtimeAnalyzer = new RuntimeAnalyzer();
  const snapshotId = 'test-snapshot-123';

  it('verifies safe execution environment with isolated network and environment', async () => {
    const res = await runtimeAnalyzer.analyzeWorkspace('/mock/workspace', snapshotId, {
      isolatedEnvironment: true,
      allowNetwork: false
    });

    expect(res.capabilityReport.isolationPassed).toBe(true);
    expect(res.capabilityReport.restrictedNetworkEnforced).toBe(true);
    expect(res.capabilityReport.credentialsSanitized).toBe(true);
    expect(res.capabilityReport.status).toBe('PARTIALLY_SUPPORTED');
  });

  it('skips runtime execution if environment is not isolated or network is unrestricted', async () => {
    const res = await runtimeAnalyzer.analyzeWorkspace('/mock/workspace', snapshotId, {
      isolatedEnvironment: false,
      allowNetwork: true
    });

    expect(res.capabilityReport.isolationPassed).toBe(false);
    expect(res.capabilityReport.status).toBe('SKIPPED');
    expect(res.capabilityReport.reasons.length).toBeGreaterThan(0);
    expect(res.observations).toHaveLength(0);
  });

  it('marks all runtime observations as OBSERVED and dynamic tracing', async () => {
    const res = await runtimeAnalyzer.analyzeWorkspace('/mock/workspace', snapshotId, {
      isolatedEnvironment: true,
      allowNetwork: false,
      customObservations: [
        {
          type: 'EXECUTED_TEST',
          summary: 'Ran unit test testOrderCheckout successfully',
          filePath: 'tests/order.test.ts',
          payload: { durationMs: 45, status: 'PASSED' }
        },
        {
          type: 'HTTP_TRACE',
          summary: 'POST /api/orders returned 201 Created',
          filePath: 'src/controllers/order.ts',
          payload: { statusCode: 201, method: 'POST' }
        }
      ]
    });

    expect(res.capabilityReport.status).toBe('SUPPORTED');
    expect(res.observations).toHaveLength(2);

    for (const obs of res.observations) {
      expect(obs.confidence).toBe('OBSERVED');
      expect(obs.evidence.evidenceType).toBe('DYNAMIC_TRACING');
      expect(obs.evidence.snapshotId).toBe(snapshotId);
    }
  });

  it('redacts secret credentials in runtime observations before storing', async () => {
    const res = await runtimeAnalyzer.analyzeWorkspace('/mock/workspace', snapshotId, {
      customObservations: [
        {
          type: 'RUNTIME_CONFIGURATION',
          summary: 'Loaded ghp_1234567890abcdefghijklmnopqrstuvwxyz',
          payload: { token: 'ghp_1234567890abcdefghijklmnopqrstuvwxyz' }
        }
      ]
    });

    expect(res.observations[0].summary).not.toContain('ghp_1234567890abcdefghijklmnopqrstuvwxyz');
    expect(res.observations[0].summary).toContain('[REDACTED_SECRET:GITHUB_TOKEN]');
    expect(JSON.stringify(res.observations[0].payload)).not.toContain('ghp_1234567890abcdefghijklmnopqrstuvwxyz');
  });

  it('degrades gracefully without failing LanguageAnalyzer when runtime analysis fails or is skipped', async () => {
    const analyzer = new LanguageAnalyzer();
    const files: AnalysisFile[] = [
      {
        filePath: 'src/index.ts',
        content: 'export const run = () => console.log("hello");'
      }
    ];

    // Case 1: Runtime analysis skipped due to unisolated environment
    const resultSkipped = await analyzer.analyzeRepositoryAsync(
      files,
      'https://github.com/watchware/demo',
      '0000000000000000000000000000000000000000',
      {
        enableRuntimeAnalysis: true,
        runtimeOptions: { isolatedEnvironment: false }
      }
    );

    expect(resultSkipped.softwareModel).toBeDefined();
    expect(resultSkipped.runtimeAnalysisModel?.capabilityReport.status).toBe('SKIPPED');

    // Case 2: Runtime analysis failure simulated
    const resultFailed = await analyzer.analyzeRepositoryAsync(
      files,
      'https://github.com/watchware/demo',
      '0000000000000000000000000000000000000000',
      {
        enableRuntimeAnalysis: true,
        runtimeOptions: { simulateExecutionFailure: true }
      }
    );

    expect(resultFailed.softwareModel).toBeDefined();
    expect(resultFailed.runtimeAnalysisModel?.capabilityReport.status).toBe('FAILED');
    expect(resultFailed.runtimeAnalysisModel?.capabilityReport.reasons[0]).toContain(
      'Simulated execution environment failure'
    );
  });
});
