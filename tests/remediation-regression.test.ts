import { describe, it, expect } from 'vitest';
import { SymbolResolverCapability } from '../packages/analysis/src/symbol-resolver.js';
import { ExtractionResult } from '../packages/analysis/src/extractors/base-extractor.js';

describe('Regression & Remediation Test Suite', () => {
  const resolver = new SymbolResolverCapability();

  it('marks ambiguous cross-file call site resolutions as INFERRED rather than VERIFIED', () => {
    const extractions: ExtractionResult[] = [
      {
        filePath: 'fileA.ts',
        languageId: 'typescript',
        declarations: [
          {
            id: 'fileA:process:1',
            name: 'process',
            qualifiedName: 'fileA.process',
            kind: 'FUNCTION',
            filePath: 'fileA.ts',
            exported: true,
            location: { start: { line: 1, column: 0 }, end: { line: 1, column: 10 } },
            evidence: {
              schemaVersion: '1.0',
              id: 'ev-1',
              repositoryId: '00000000-0000-0000-0000-000000000000',
              snapshotId: '00000000-0000-0000-0000-000000000001',
              filePath: 'fileA.ts',
              startLocation: { line: 1, column: 0 },
              endLocation: { line: 1, column: 10 },
              evidenceType: 'STATIC_AST',
              confidence: 'VERIFIED',
              description: 'Decl 1',
              createdAt: new Date().toISOString()
            },
            confidence: 'VERIFIED',
            resolutionStatus: 'DIRECTLY_VERIFIED'
          }
        ],
        references: [],
        importsExports: [],
        calls: [],
        typeRelationships: []
      },
      {
        filePath: 'fileB.ts',
        languageId: 'typescript',
        declarations: [
          {
            id: 'fileB:process:1',
            name: 'process',
            qualifiedName: 'fileB.process',
            kind: 'FUNCTION',
            filePath: 'fileB.ts',
            exported: true,
            evidence: {
              schemaVersion: '1.0',
              id: 'ev-2',
              repositoryId: '00000000-0000-0000-0000-000000000000',
              snapshotId: '00000000-0000-0000-0000-000000000001',
              filePath: 'fileB.ts',
              startLocation: { line: 1, column: 0 },
              endLocation: { line: 1, column: 10 },
              evidenceType: 'STATIC_AST',
              confidence: 'VERIFIED',
              description: 'Decl 2',
              createdAt: new Date().toISOString()
            },
            confidence: 'VERIFIED',
            resolutionStatus: 'DIRECTLY_VERIFIED'
          }
        ],
        references: [],
        importsExports: [],
        calls: [
          {
            calleeName: 'process',
            filePath: 'fileB.ts',
            location: { line: 5, column: 2 },
            argumentCount: 0
          }
        ],
        typeRelationships: []
      }
    ];

    const result = resolver.resolveSymbolsAndDependencies(extractions);
    expect(result.dependencies.length).toBe(1);

    const callEdge = result.dependencies[0];
    expect(callEdge.resolutionStatus).toBe('INFERRED');
    expect(callEdge.evidence.confidence).toBe('INFERRED');
  });
});
