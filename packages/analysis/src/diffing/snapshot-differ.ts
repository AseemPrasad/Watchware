import {
  SoftwareModel,
  BehaviorModel,
  LearningModel,
  CanonicalSceneGraph,
  SnapshotDiffArtifact,
  InvalidationDecision,
  CodeSymbol
} from '@watchware/contracts';

export interface SnapshotDifferOptions {
  snapshotAId: string;
  snapshotBId: string;
  repositoryId: string;
}

export class SnapshotDiffer {
  public compareSnapshots(
    snapshotA: {
      softwareModel: SoftwareModel;
      behaviorModel?: BehaviorModel;
      learningModel?: LearningModel;
      sceneGraph?: CanonicalSceneGraph;
    },
    snapshotB: {
      softwareModel: SoftwareModel;
      behaviorModel?: BehaviorModel;
      learningModel?: LearningModel;
      sceneGraph?: CanonicalSceneGraph;
    },
    options: SnapshotDifferOptions
  ): SnapshotDiffArtifact {
    const invalidationDecisions: InvalidationDecision[] = [];
    const timestamp = new Date().toISOString();

    const symbolsA = new Map<string, CodeSymbol>();
    for (const mod of snapshotA.softwareModel.modules || []) {
      for (const sym of mod.symbols || []) {
        symbolsA.set(sym.id, sym);
      }
    }

    const symbolsB = new Map<string, CodeSymbol>();
    for (const mod of snapshotB.softwareModel.modules || []) {
      for (const sym of mod.symbols || []) {
        symbolsB.set(sym.id, sym);
      }
    }

    const filesA = new Set<string>();
    for (const mod of snapshotA.softwareModel.modules || []) {
      for (const sym of mod.symbols || []) filesA.add(sym.filePath);
    }
    const filesB = new Set<string>();
    for (const mod of snapshotB.softwareModel.modules || []) {
      for (const sym of mod.symbols || []) filesB.add(sym.filePath);
    }

    const affectedFiles: { filePath: string; changeType: 'ADDED' | 'MODIFIED' | 'DELETED' | 'UNCHANGED' }[] = [];
    const changedFilePaths = new Set<string>();

    for (const path of filesB) {
      if (!filesA.has(path)) {
        affectedFiles.push({ filePath: path, changeType: 'ADDED' });
        changedFilePaths.add(path);
        invalidationDecisions.push({
          id: `inv-${invalidationDecisions.length + 1}`,
          targetKind: 'FILE',
          targetId: path,
          reason: 'FILE_ADDED',
          triggerId: path,
          explanation: `File ${path} was newly added in Snapshot B.`,
          timestamp
        });
      } else {
        const symsA = snapshotA.softwareModel.modules.flatMap(m => m.symbols).filter(s => s.filePath === path);
        const symsB = snapshotB.softwareModel.modules.flatMap(m => m.symbols).filter(s => s.filePath === path);
        const hashA = symsA.map(s => s.name + s.kind).join(',');
        const hashB = symsB.map(s => s.name + s.kind).join(',');
        if (hashA !== hashB) {
          affectedFiles.push({ filePath: path, changeType: 'MODIFIED' });
          changedFilePaths.add(path);
          invalidationDecisions.push({
            id: `inv-${invalidationDecisions.length + 1}`,
            targetKind: 'FILE',
            targetId: path,
            reason: 'FILE_MODIFIED',
            triggerId: path,
            explanation: `File ${path} structure or checksum changed between snapshots.`,
            timestamp
          });
        } else {
          affectedFiles.push({ filePath: path, changeType: 'UNCHANGED' });
        }
      }
    }

    for (const path of filesA) {
      if (!filesB.has(path)) {
        affectedFiles.push({ filePath: path, changeType: 'DELETED' });
        changedFilePaths.add(path);
        invalidationDecisions.push({
          id: `inv-${invalidationDecisions.length + 1}`,
          targetKind: 'FILE',
          targetId: path,
          reason: 'FILE_DELETED',
          triggerId: path,
          explanation: `File ${path} was deleted in Snapshot B.`,
          timestamp
        });
      }
    }

    const affectedSymbols: { symbolId: string; name: string; changeType: 'ADDED' | 'MODIFIED' | 'REMOVED' | 'AFFECTED_BY_DEPENDENCY' }[] = [];
    const directlyChangedSymbolIds = new Set<string>();

    for (const [id, symB] of symbolsB.entries()) {
      const symA = symbolsA.get(id);
      if (!symA) {
        affectedSymbols.push({ symbolId: id, name: symB.name, changeType: 'ADDED' });
        directlyChangedSymbolIds.add(id);
      } else if (changedFilePaths.has(symB.filePath) || symA.name !== symB.name) {
        affectedSymbols.push({ symbolId: id, name: symB.name, changeType: 'MODIFIED' });
        directlyChangedSymbolIds.add(id);
        invalidationDecisions.push({
          id: `inv-${invalidationDecisions.length + 1}`,
          targetKind: 'SYMBOL',
          targetId: id,
          reason: 'SYMBOL_CHANGED',
          triggerId: symB.filePath,
          explanation: `Symbol ${symB.qualifiedName || symB.name} was modified due to file changes.`,
          timestamp
        });
      }
    }

    const transitiveAffectedSymbolIds = new Set<string>();
    for (const edge of snapshotB.softwareModel.dependencies || []) {
      if (edge.edgeType === 'CALLS' && directlyChangedSymbolIds.has(edge.targetSymbolId)) {
        if (!directlyChangedSymbolIds.has(edge.sourceSymbolId)) {
          transitiveAffectedSymbolIds.add(edge.sourceSymbolId);
          const callerSym = symbolsB.get(edge.sourceSymbolId);
          if (callerSym) {
            affectedSymbols.push({ symbolId: callerSym.id, name: callerSym.name, changeType: 'AFFECTED_BY_DEPENDENCY' });
            invalidationDecisions.push({
              id: `inv-${invalidationDecisions.length + 1}`,
              targetKind: 'SYMBOL',
              targetId: callerSym.id,
              reason: 'DEPENDENT_CALLER_AFFECTED',
              triggerId: edge.targetSymbolId,
              explanation: `Caller symbol ${callerSym.qualifiedName || callerSym.name} depends on modified symbol ${edge.targetSymbolId}.`,
              timestamp
            });
          }
        }
      }
    }

    const allAffectedSymbolIds = new Set([...directlyChangedSymbolIds, ...transitiveAffectedSymbolIds]);

    const affectedApis: string[] = [];
    if (snapshotB.softwareModel.specializedDomainModel?.apiEndpoints) {
      for (const api of snapshotB.softwareModel.specializedDomainModel.apiEndpoints) {
        if ((api.controllerSymbolId && allAffectedSymbolIds.has(api.controllerSymbolId)) || changedFilePaths.has(api.filePath)) {
          affectedApis.push(api.id);
        }
      }
    }

    const affectedDatabaseModels: string[] = [];
    if (snapshotB.softwareModel.specializedDomainModel?.databaseTables) {
      for (const tbl of snapshotB.softwareModel.specializedDomainModel.databaseTables) {
        if (changedFilePaths.has(tbl.filePath)) {
          affectedDatabaseModels.push(tbl.tableName);
        }
      }
    }

    const affectedFlows: string[] = [];
    if (snapshotB.behaviorModel) {
      for (const flow of snapshotB.behaviorModel.flows) {
        const containsAffectedSymbol = flow.steps.some(step => allAffectedSymbolIds.has(step.symbolId));
        if (containsAffectedSymbol) {
          affectedFlows.push(flow.id);
          invalidationDecisions.push({
            id: `inv-${invalidationDecisions.length + 1}`,
            targetKind: 'FLOW',
            targetId: flow.id,
            reason: 'BEHAVIOR_FLOW_AFFECTED',
            triggerId: flow.steps.find(step => allAffectedSymbolIds.has(step.symbolId))?.symbolId || 'symbol',
            explanation: `Behavior flow ${flow.name} traverses an invalidated symbol.`,
            timestamp
          });
        }
      }
    }

    const affectedConcepts: string[] = [];
    const affectedChapters: string[] = [];
    if (snapshotB.learningModel) {
      for (const ch of snapshotB.learningModel.chapters) {
        const hasAffectedFlow = ch.concepts.some(c => c.targetEntityIds?.some((id: string) => allAffectedSymbolIds.has(id)));
        if (hasAffectedFlow) {
          affectedChapters.push(ch.id);
          affectedConcepts.push(...ch.concepts.map(c => c.title));
          invalidationDecisions.push({
            id: `inv-${invalidationDecisions.length + 1}`,
            targetKind: 'CHAPTER',
            targetId: ch.id,
            reason: 'CHAPTER_AFFECTED',
            triggerId: ch.title,
            explanation: `Learning chapter ${ch.title} references an invalidated flow or symbol.`,
            timestamp
          });
        }
      }
    }

    const affectedScenes: string[] = [];
    if (snapshotB.sceneGraph) {
      for (const sc of snapshotB.sceneGraph.scenes) {
        if (snapshotB.sceneGraph.chapterId && affectedChapters.includes(snapshotB.sceneGraph.chapterId)) {
          affectedScenes.push(sc.id);
          invalidationDecisions.push({
            id: `inv-${invalidationDecisions.length + 1}`,
            targetKind: 'SCENE',
            targetId: sc.id,
            reason: 'SCENE_AFFECTED',
            triggerId: snapshotB.sceneGraph.chapterId,
            explanation: `Scene ${sc.id} belongs to invalidated chapter ${snapshotB.sceneGraph.chapterId}.`,
            timestamp
          });
        }
      }
    }

    const totalFilesB = filesB.size || 1;
    const unchangedFiles = affectedFiles.filter(f => f.changeType === 'UNCHANGED').length;
    const reusedAnalysisRatio = Math.round((unchangedFiles / totalFilesB) * 100) / 100;

    return {
      snapshotAId: options.snapshotAId,
      snapshotBId: options.snapshotBId,
      repositoryId: options.repositoryId,
      summary: {
        totalFilesChanged: changedFilePaths.size,
        totalSymbolsAffected: allAffectedSymbolIds.size,
        totalFlowsAffected: affectedFlows.length,
        totalConceptsAffected: affectedConcepts.length,
        totalScenesAffected: affectedScenes.length,
        reusedAnalysisRatio
      },
      affectedFiles,
      affectedSymbols,
      affectedApis,
      affectedDatabaseModels,
      affectedFlows,
      affectedConcepts,
      affectedChapters,
      affectedScenes,
      invalidationDecisions,
      createdAt: timestamp
    };
  }
}
