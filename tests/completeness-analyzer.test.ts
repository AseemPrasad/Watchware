import { describe, it, expect } from 'vitest';
import { CompletenessAnalyzer } from '../packages/analysis/src/completeness/completeness-analyzer.js';
import { SoftwareModel } from '@watchware/contracts';

describe('CompletenessAnalyzer', () => {
  it('should compute analysis quality metrics and limitation explanations', () => {
    const mockEvidence = {
      id: 'ev-1',
      repositoryId: 'repo-1',
      snapshotId: 'snap-1',
      schemaVersion: '1.0' as const,
      createdAt: new Date().toISOString(),
      filePath: 'src/index.ts',
      startLocation: { line: 1, column: 0 },
      endLocation: { line: 10, column: 0 }
    };

    const softwareModel: SoftwareModel = {
      version: '1.0',
      repositoryUrl: 'https://github.com/org/repo',
      commitHash: 'snap-1',
      modules: [
        {
          id: 'mod-1',
          name: 'index',
          path: 'src/index.ts',
          evidence: mockEvidence,
          symbols: [
            { id: 'sym-1', name: 'main', qualifiedName: 'index.main', kind: 'FUNCTION', filePath: 'src/index.ts', exported: true, evidence: mockEvidence, confidence: 'VERIFIED', resolutionStatus: 'DIRECTLY_VERIFIED' }
          ]
        }
      ],
      dependencies: [],
      unresolvedReferences: [
        { id: 'unres-1', filePath: 'src/index.ts', referencedName: 'externalDep', location: { line: 5, column: 2 }, reason: 'Missing package', resolutionStatus: 'UNRESOLVED' }
      ],
      metadata: {}
    };

    const analyzer = new CompletenessAnalyzer();
    const report = analyzer.analyzeCompleteness(softwareModel, undefined, {
      repositoryId: 'repo-1',
      snapshotId: 'snap-1',
      runtimeStatus: 'SKIPPED',
      runtimeFailureReason: 'Runtime credentials missing in sandbox environment'
    });

    expect(report.metrics.parseCoverage).toBe(1.0);
    expect(report.metrics.runtimeEvidenceAvailability).toBe(0);
    expect(report.limitations.length).toBeGreaterThanOrEqual(2);
    expect(report.limitations.some(l => l.category === 'RUNTIME')).toBe(true);
    expect(report.limitations.some(l => l.category === 'COVERAGE')).toBe(true);
  });
});
