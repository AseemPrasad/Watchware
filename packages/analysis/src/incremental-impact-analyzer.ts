import {
  SoftwareModel,
  SnapshotDiffArtifact,
  computeSymbolBlastRadius,
  BlastRadiusResult
} from '@watchware/contracts';
import { SnapshotDiffer, SnapshotDifferOptions } from './diffing/snapshot-differ.js';

export interface PrImpactSummary {
  repositoryId: string;
  baseSnapshotId: string;
  targetSnapshotId: string;
  diffSummary: {
    addedSymbolsCount: number;
    modifiedSymbolsCount: number;
    deletedSymbolsCount: number;
    changedFilesCount: number;
  };
  impactedSymbols: Array<{
    symbolId: string;
    symbolName: string;
    filePath: string;
    changeKind: 'ADDED' | 'MODIFIED' | 'DELETED';
    blastRadius: BlastRadiusResult;
  }>;
  overallAffectedFiles: string[];
  riskScore: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export class IncrementalImpactAnalyzer {
  private differ: SnapshotDiffer;

  constructor() {
    this.differ = new SnapshotDiffer();
  }

  public analyzePrImpact(
    baseSoftwareModel: SoftwareModel,
    targetSoftwareModel: SoftwareModel,
    options: SnapshotDifferOptions
  ): PrImpactSummary {
    const diffArtifact = this.differ.compareSnapshots(
      { softwareModel: baseSoftwareModel },
      { softwareModel: targetSoftwareModel },
      options
    );

    const impactedSymbols: PrImpactSummary['impactedSymbols'] = [];
    const allAffectedFiles = new Set<string>();

    for (const f of diffArtifact.affectedFiles) {
      if (f.changeType !== 'UNCHANGED') {
        allAffectedFiles.add(f.filePath);
      }
    }

    const targetSymbolMap = new Map<string, any>();
    for (const mod of targetSoftwareModel.modules || []) {
      for (const sym of mod.symbols || []) {
        targetSymbolMap.set(sym.id, sym);
      }
    }
    const baseSymbolMap = new Map<string, any>();
    for (const mod of baseSoftwareModel.modules || []) {
      for (const sym of mod.symbols || []) {
        baseSymbolMap.set(sym.id, sym);
      }
    }

    for (const symDiff of diffArtifact.affectedSymbols || []) {
      const symbolId = symDiff.symbolId;
      const modelToUse = symDiff.changeType === 'REMOVED' ? baseSoftwareModel : targetSoftwareModel;
      const blast = computeSymbolBlastRadius(modelToUse, symbolId);

      const symbolObj = targetSymbolMap.get(symbolId) || baseSymbolMap.get(symbolId);

      impactedSymbols.push({
        symbolId,
        symbolName: symDiff.name,
        filePath: symbolObj ? (symbolObj as any).filePath : '',
        changeKind: symDiff.changeType === 'REMOVED' ? 'DELETED' : (symDiff.changeType as any),
        blastRadius: blast
      });

      for (const file of blast.affectedFiles) {
        allAffectedFiles.add(file);
      }
    }

    // Assess risk score deterministically based on blast radius reach
    const maxBlastRadius = impactedSymbols.reduce(
      (max, item) => Math.max(max, item.blastRadius.transitiveDependents.length),
      0
    );

    let riskScore: PrImpactSummary['riskScore'] = 'LOW';
    if (maxBlastRadius > 15 || allAffectedFiles.size > 20) {
      riskScore = 'CRITICAL';
    } else if (maxBlastRadius > 7 || allAffectedFiles.size > 8) {
      riskScore = 'HIGH';
    } else if (maxBlastRadius > 2 || allAffectedFiles.size > 3) {
      riskScore = 'MEDIUM';
    }

    return {
      repositoryId: options.repositoryId,
      baseSnapshotId: options.snapshotAId,
      targetSnapshotId: options.snapshotBId,
      diffSummary: {
        addedSymbolsCount: (diffArtifact.affectedSymbols || []).filter(s => s.changeType === 'ADDED').length,
        modifiedSymbolsCount: (diffArtifact.affectedSymbols || []).filter(s => s.changeType === 'MODIFIED').length,
        deletedSymbolsCount: (diffArtifact.affectedSymbols || []).filter(s => s.changeType === 'REMOVED').length,
        changedFilesCount: (diffArtifact.affectedFiles || []).filter(f => f.changeType !== 'UNCHANGED').length
      },
      impactedSymbols,
      overallAffectedFiles: Array.from(allAffectedFiles),
      riskScore
    };
  }
}
