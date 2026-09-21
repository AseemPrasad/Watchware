import {
  CodeSymbol,
  DependencyEdge,
  EvidenceRecord,
  UnresolvedReference
} from '@watchware/contracts';
import { ExtractionResult } from './extractors/base-extractor.js';
import { randomUUID } from 'crypto';

export interface IncrementalResolutionModel {
  symbols: CodeSymbol[];
  dependencies: DependencyEdge[];
  unresolvedReferences: UnresolvedReference[];
}

export class SymbolResolverCapability {
  public resolveSymbolsAndDependencies(
    extractionResults: ExtractionResult[],
    repoId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): IncrementalResolutionModel {
    const symbols: CodeSymbol[] = [];
    const dependencies: DependencyEdge[] = [];
    const unresolvedReferences: UnresolvedReference[] = [];

    const symbolMap = new Map<string, CodeSymbol>();
    const symbolNameLookup = new Map<string, CodeSymbol[]>();

    // Pass 1: Extract & Index all directly verified symbols locally
    for (const res of extractionResults) {
      for (const decl of res.declarations) {
        const codeSym: CodeSymbol = {
          id: decl.id,
          name: decl.name,
          qualifiedName: decl.qualifiedName,
          kind: decl.kind,
          filePath: decl.filePath,
          exported: decl.exported,
          evidence: decl.evidence,
          confidence: decl.confidence,
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance: decl.provenance
        };

        symbols.push(codeSym);
        symbolMap.set(decl.id, codeSym);

        const list = symbolNameLookup.get(decl.name) || [];
        list.push(codeSym);
        symbolNameLookup.set(decl.name, list);
      }
    }

    // Pass 2: Incremental Cross-File Binding & Unresolved Target Tracking
    for (const res of extractionResults) {
      // Resolve Call Sites
      for (const call of res.calls) {
        const targetSyms = symbolNameLookup.get(call.calleeName);
        const callerId = call.callerSymbolId || `${res.filePath}:main`;

        if (targetSyms && targetSyms.length > 0) {
          const target = targetSyms[0];
          const isAmbiguous = targetSyms.length > 1;
          const status = isAmbiguous ? 'INFERRED' : 'RESOLVED';
          const confidence = isAmbiguous ? 'INFERRED' : 'VERIFIED';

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
            confidence,
            description: `Cross-file call resolved${isAmbiguous ? ' (inferred from ambiguous targets)' : ''}: ${call.calleeName} -> ${target.qualifiedName || target.name}`,
            snippet: `Call site for ${call.calleeName}`
          };

          dependencies.push({
            sourceSymbolId: callerId,
            targetSymbolId: target.id,
            edgeType: 'CALLS',
            evidence,
            resolutionStatus: status
          });
        } else {
          // Explicitly track unresolved calls instead of fabricating edges
          unresolvedReferences.push({
            id: randomUUID(),
            filePath: res.filePath,
            referencedName: call.calleeName,
            expectedKind: 'FUNCTION',
            location: call.location,
            reason: `Static resolution target symbol '${call.calleeName}' not found in analyzed codebase scope`,
            resolutionStatus: 'UNRESOLVED'
          });
        }
      }

      // Resolve Type Relationships (EXTENDS / IMPLEMENTS)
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
            description: `Type relationship resolved (${rel.relationshipType}): ${source.name} -> ${target.name}`,
            snippet: `Type relationship: ${rel.sourceTypeName} ${rel.relationshipType} ${rel.targetTypeName}`
          };

          dependencies.push({
            sourceSymbolId: source.id,
            targetSymbolId: target.id,
            edgeType,
            evidence,
            resolutionStatus: 'RESOLVED'
          });
        } else if (sourceSyms && sourceSyms.length > 0 && (!targetSyms || targetSyms.length === 0)) {
          unresolvedReferences.push({
            id: randomUUID(),
            filePath: res.filePath,
            referencedName: rel.targetTypeName,
            expectedKind: 'CLASS',
            location: rel.location,
            reason: `Type target '${rel.targetTypeName}' referenced by '${rel.sourceTypeName}' could not be resolved`,
            resolutionStatus: 'UNRESOLVED'
          });
        }
      }
    }

    return {
      symbols,
      dependencies,
      unresolvedReferences
    };
  }
}
