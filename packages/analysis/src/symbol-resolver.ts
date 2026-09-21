import { CodeSymbol, DependencyEdge, EvidenceRecord } from '@watchware/contracts';
import { ExtractionResult } from './extractors/base-extractor.js';
import { randomUUID } from 'crypto';

export interface ResolvedAnalysisModel {
  symbols: CodeSymbol[];
  dependencies: DependencyEdge[];
}

export class SymbolResolverCapability {
  public resolveSymbolsAndDependencies(
    extractionResults: ExtractionResult[],
    repoId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): ResolvedAnalysisModel {
    const symbols: CodeSymbol[] = [];
    const dependencies: DependencyEdge[] = [];

    const symbolMap = new Map<string, CodeSymbol>();
    const symbolNameLookup = new Map<string, CodeSymbol[]>();

    // 1. Build CodeSymbol list and lookup indices
    for (const res of extractionResults) {
      for (const decl of res.declarations) {
        const codeSym: CodeSymbol = {
          id: decl.id,
          name: decl.name,
          kind: decl.kind,
          filePath: decl.filePath,
          exported: decl.exported,
          evidence: decl.evidence,
          confidence: decl.confidence
        };

        symbols.push(codeSym);
        symbolMap.set(decl.id, codeSym);

        const list = symbolNameLookup.get(decl.name) || [];
        list.push(codeSym);
        symbolNameLookup.set(decl.name, list);
      }
    }

    // 2. Resolve Call site dependencies
    for (const res of extractionResults) {
      for (const call of res.calls) {
        const targetSyms = symbolNameLookup.get(call.calleeName);
        if (targetSyms && targetSyms.length > 0) {
          const target = targetSyms[0];
          const callerId = call.callerSymbolId || `${res.filePath}:main`;

          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: res.filePath,
            startLocation: call.location,
            endLocation: { line: call.location.line, column: call.location.column + call.calleeName.length },
            entityId: `${callerId}->${target.id}`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Call resolution: ${call.calleeName}`,
            snippet: `Call site for ${call.calleeName}`
          };

          dependencies.push({
            sourceSymbolId: callerId,
            targetSymbolId: target.id,
            edgeType: 'CALLS',
            evidence
          });
        }
      }

      // 3. Resolve Type relationships (EXTENDS / IMPLEMENTS)
      for (const rel of res.typeRelationships) {
        const sourceSyms = symbolNameLookup.get(rel.sourceTypeName);
        const targetSyms = symbolNameLookup.get(rel.targetTypeName);

        if (sourceSyms && sourceSyms.length > 0 && targetSyms && targetSyms.length > 0) {
          const source = sourceSyms[0];
          const target = targetSyms[0];

          const edgeType = rel.relationshipType === 'EXTENDS' ? 'INHERITS' : 'USES_TYPE';

          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: res.filePath,
            startLocation: rel.location,
            endLocation: { line: rel.location.line, column: rel.location.column + rel.targetTypeName.length },
            entityId: `${source.id}->${target.id}`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Type relationship (${rel.relationshipType}): ${rel.sourceTypeName} -> ${rel.targetTypeName}`,
            snippet: `Type relationship: ${rel.sourceTypeName} ${rel.relationshipType} ${rel.targetTypeName}`
          };

          dependencies.push({
            sourceSymbolId: source.id,
            targetSymbolId: target.id,
            edgeType,
            evidence
          });
        }
      }
    }

    return {
      symbols,
      dependencies
    };
  }
}
