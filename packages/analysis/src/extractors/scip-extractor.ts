import {
  CodeSymbol,
  DependencyEdge,
  EvidenceRecord,
  ConfidenceLevel
} from '@watchware/contracts';

export interface ScipSymbolInformation {
  symbol: string;
  documentation?: string[];
  relationships?: Array<{
    symbol: string;
    isReference?: boolean;
    isImplementation?: boolean;
    isTypeDefinition?: boolean;
  }>;
}

export interface ScipOccurrence {
  range: [number, number, number, number]; // [startLine, startCol, endLine, endCol]
  symbol: string;
  symbolRoles?: number; // 1 = definition, 2 = import, 4 = reference
}

export interface ScipDocument {
  relative_path: string;
  language?: string;
  symbols?: ScipSymbolInformation[];
  occurrences?: ScipOccurrence[];
}

export interface ScipIndex {
  documents: ScipDocument[];
}

export class ScipExtractor {
  /**
   * Deterministically parses a SCIP compiler index into verified CodeSymbols and DependencyEdges.
   * If SCIP data is available, all extracted entities are marked VERIFIED with compiler provenance.
   */
  public extractFromIndex(
    scipIndex: ScipIndex,
    repositoryUrl: string = 'https://github.com/watchware/repo',
    commitHash: string = 'compiler-head'
  ): { symbols: CodeSymbol[]; edges: DependencyEdge[] } {
    const symbols: CodeSymbol[] = [];
    const edges: DependencyEdge[] = [];
    const symbolMap = new Map<string, CodeSymbol>();

    for (const doc of scipIndex.documents || []) {
      const filePath = doc.relative_path;

      // Extract definitions
      for (const occ of doc.occurrences || []) {
        const isDefinition = !occ.symbolRoles || (occ.symbolRoles & 1) !== 0;
        if (isDefinition && occ.symbol && !occ.symbol.startsWith('local ')) {
          const symbolName = this.parseSymbolSimpleName(occ.symbol);
          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: `ev-scip-${symbols.length + 1}`,
            sourceType: 'FILE',
            filePath,
            confidence: 'VERIFIED',
            startLocation: { line: occ.range[0] + 1, column: occ.range[1] },
            endLocation: { line: occ.range[2] + 1, column: occ.range[3] },
            provenance: {
              sourceSystem: 'SCIP_COMPILER',
              toolName: 'scip-indexer',
              executionId: commitHash
            }
          };

          const sym: CodeSymbol = {
            id: occ.symbol,
            name: symbolName,
            qualifiedName: occ.symbol,
            filePath,
            exported: true,
            kind: this.inferSymbolKind(occ.symbol),
            confidence: 'VERIFIED',
            evidence,
            resolutionStatus: 'DIRECTLY_VERIFIED'
          };

          symbols.push(sym);
          symbolMap.set(occ.symbol, sym);
        }
      }

      // Extract relationships / edges from symbols
      for (const symInfo of doc.symbols || []) {
        for (const rel of symInfo.relationships || []) {
          if (rel.symbol) {
            const edgeEvidence: EvidenceRecord = {
              schemaVersion: '1.0',
              createdAt: new Date().toISOString(),
              id: `ev-scip-edge-${edges.length + 1}`,
              sourceType: 'FILE',
              filePath,
              confidence: 'VERIFIED',
              provenance: {
                sourceSystem: 'SCIP_COMPILER',
                toolName: 'scip-indexer',
                executionId: commitHash
              }
            };

            const edgeType = rel.isImplementation
              ? 'INHERITS'
              : rel.isTypeDefinition
              ? 'USES_TYPE'
              : 'CALLS';

            edges.push({
              sourceSymbolId: symInfo.symbol,
              targetSymbolId: rel.symbol,
              edgeType,
              confidence: 'VERIFIED',
              evidence: edgeEvidence,
              resolutionStatus: 'DIRECTLY_VERIFIED'
            } as any);
          }
        }
      }
    }

    return { symbols, edges };
  }

  private parseSymbolSimpleName(scipSymbolString: string): string {
    // Strip trailing punctuation, method call parens, or package namespaces
    const clean = scipSymbolString.replace(/\([^)]*\)/g, '').replace(/[.]$/, '');
    const parts = clean.split(/[#./$]/).filter(Boolean);
    return parts[parts.length - 1] || scipSymbolString;
  }

  private inferSymbolKind(scipSymbolString: string): 'CLASS' | 'FUNCTION' | 'INTERFACE' | 'MODULE' {
    if (scipSymbolString.includes('#')) return 'CLASS';
    if (scipSymbolString.includes('()') || scipSymbolString.endsWith('.')) return 'FUNCTION';
    if (scipSymbolString.includes('interface')) return 'INTERFACE';
    return 'MODULE';
  }
}
