import { describe, it, expect } from 'vitest';
import { SnapshotDiffer } from '../packages/analysis/src/diffing/snapshot-differ.js';
import { SoftwareModel, BehaviorModel } from '@watchware/contracts';

describe('SnapshotDiffer', () => {
  it('should compute affected files, symbols, APIs, behavior flows, and invalidate caller symbols', () => {
    const mockEvidence = {
      id: 'ev-1',
      repositoryId: 'repo-1',
      snapshotId: 'snap-A',
      schemaVersion: '1.0' as const,
      createdAt: new Date().toISOString(),
      filePath: 'src/user.ts',
      startLocation: { line: 1, column: 0 },
      endLocation: { line: 10, column: 0 }
    };

    const softwareModelA: SoftwareModel = {
      version: '1.0',
      repositoryUrl: 'https://github.com/org/repo',
      commitHash: 'snap-A',
      modules: [
        {
          id: 'mod-1',
          name: 'user',
          path: 'src/user.ts',
          evidence: mockEvidence,
          symbols: [
            { id: 'sym-1', name: 'getUser', qualifiedName: 'user.getUser', kind: 'FUNCTION', filePath: 'src/user.ts', exported: true, evidence: mockEvidence, confidence: 'VERIFIED' }
          ]
        },
        {
          id: 'mod-2',
          name: 'auth',
          path: 'src/auth.ts',
          evidence: { ...mockEvidence, filePath: 'src/auth.ts' },
          symbols: [
            { id: 'sym-2', name: 'login', qualifiedName: 'auth.login', kind: 'FUNCTION', filePath: 'src/auth.ts', exported: true, evidence: { ...mockEvidence, filePath: 'src/auth.ts' }, confidence: 'VERIFIED' }
          ]
        }
      ],
      dependencies: [
        { sourceSymbolId: 'sym-2', targetSymbolId: 'sym-1', edgeType: 'CALLS', evidence: mockEvidence }
      ],
      metadata: {}
    };

    const softwareModelB: SoftwareModel = {
      version: '1.0',
      repositoryUrl: 'https://github.com/org/repo',
      commitHash: 'snap-B',
      modules: [
        {
          id: 'mod-1',
          name: 'user-modified',
          path: 'src/user.ts',
          evidence: mockEvidence,
          symbols: [
            { id: 'sym-1', name: 'getUserNew', qualifiedName: 'user.getUserNew', kind: 'FUNCTION', filePath: 'src/user.ts', exported: true, evidence: mockEvidence, confidence: 'VERIFIED' }
          ]
        },
        {
          id: 'mod-2',
          name: 'auth',
          path: 'src/auth.ts',
          evidence: { ...mockEvidence, filePath: 'src/auth.ts' },
          symbols: [
            { id: 'sym-2', name: 'login', qualifiedName: 'auth.login', kind: 'FUNCTION', filePath: 'src/auth.ts', exported: true, evidence: { ...mockEvidence, filePath: 'src/auth.ts' }, confidence: 'VERIFIED' }
          ]
        }
      ],
      dependencies: [
        { sourceSymbolId: 'sym-2', targetSymbolId: 'sym-1', edgeType: 'CALLS', evidence: mockEvidence }
      ],
      metadata: {}
    };

    const behaviorModelB: BehaviorModel = {
      repositoryId: 'repo-1',
      snapshotId: 'snap-B',
      flows: [
        {
          id: 'flow-1',
          name: 'User Login Flow',
          description: 'Flow traversing login and getUser',
          triggerType: 'HTTP_REQUEST',
          pathClassification: 'DETERMINISTIC',
          evidence: mockEvidence,
          steps: [
            { stepNumber: 1, symbolId: 'sym-2', stepType: 'CALL', confidence: 'VERIFIED' },
            { stepNumber: 2, symbolId: 'sym-1', stepType: 'CALL', confidence: 'VERIFIED' }
          ]
        }
      ],
      stateMachines: [],
      failurePaths: []
    };

    const differ = new SnapshotDiffer();
    const result = differ.compareSnapshots(
      { softwareModel: softwareModelA },
      { softwareModel: softwareModelB, behaviorModel: behaviorModelB },
      { snapshotAId: 'snap-A', snapshotBId: 'snap-B', repositoryId: 'repo-1' }
    );

    expect(result.summary.totalFilesChanged).toBe(1);
    expect(result.summary.totalSymbolsAffected).toBe(2);
    expect(result.summary.totalFlowsAffected).toBe(1);
    expect(result.affectedFiles.find(f => f.filePath === 'src/user.ts')?.changeType).toBe('MODIFIED');
    expect(result.affectedSymbols.find(s => s.symbolId === 'sym-2')?.changeType).toBe('AFFECTED_BY_DEPENDENCY');
    expect(result.invalidationDecisions.length).toBeGreaterThan(0);
    expect(result.invalidationDecisions.some(d => d.reason === 'DEPENDENT_CALLER_AFFECTED')).toBe(true);
  });
});
