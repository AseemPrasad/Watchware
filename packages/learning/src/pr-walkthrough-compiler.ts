import {
  LearningModel,
  Chapter,
  LearningConcept,
  SoftwareModel
} from '@watchware/contracts';
import { PrImpactSummary } from '@watchware/analysis';
import { randomUUID } from 'crypto';

export interface PrWalkthroughOptions {
  prNumber?: number;
  prTitle?: string;
}

export class PrWalkthroughCompiler {
  /**
   * Compiles an incremental, highly-focused 2-chapter learning model
   * explaining what changed in a pull request and the downstream blast radius.
   */
  public compilePrWalkthrough(
    impactSummary: PrImpactSummary,
    targetModel: SoftwareModel,
    options: PrWalkthroughOptions = {}
  ): LearningModel {
    const timestamp = new Date().toISOString();
    const prLabel = options.prNumber ? `PR #${options.prNumber}` : 'Pull Request Changes';

    // Chapter 1: Direct Changes
    const changeConcepts: LearningConcept[] = impactSummary.impactedSymbols.map((item, idx) => ({
      schemaVersion: '1.0',
      createdAt: timestamp,
      id: randomUUID(),
      title: `${item.changeKind}: ${item.symbolName}`,
      explanation: `Symbol ${item.symbolName} was ${item.changeKind.toLowerCase()} in ${item.filePath}. It directly affects ${item.blastRadius.directDependents.length} immediate callers.`,
      targetEntityIds: [item.symbolId],
      evidence: []
    }));

    const chapter1: Chapter = {
      schemaVersion: '1.0',
      createdAt: timestamp,
      id: randomUUID(),
      order: 1,
      title: `${prLabel} - Direct Code Changes`,
      summary: `Overview of ${impactSummary.diffSummary.changedFilesCount} changed files and ${impactSummary.diffSummary.modifiedSymbolsCount + impactSummary.diffSummary.addedSymbolsCount} altered symbols.`,
      concepts: changeConcepts.length > 0 ? changeConcepts : [
        {
          schemaVersion: '1.0',
          createdAt: timestamp,
          id: randomUUID(),
          title: 'File-level Modifications',
          explanation: `This change affects ${impactSummary.overallAffectedFiles.length} files with risk rating ${impactSummary.riskScore}.`,
          targetEntityIds: [],
          evidence: []
        }
      ],
      questions: [],
      answers: []
    };

    // Chapter 2: Blast Radius & Downstream Callers
    const highRiskItems = impactSummary.impactedSymbols
      .filter(s => s.blastRadius.transitiveDependents.length > 0)
      .slice(0, 5);

    const blastConcepts: LearningConcept[] = highRiskItems.map((item) => ({
      schemaVersion: '1.0',
      createdAt: timestamp,
      id: randomUUID(),
      title: `Blast Radius: ${item.symbolName}`,
      explanation: `Modifying ${item.symbolName} reaches ${item.blastRadius.transitiveDependents.length} transitive dependent symbols across ${item.blastRadius.affectedFiles.length} files.`,
      targetEntityIds: [item.symbolId, ...item.blastRadius.directDependents],
      evidence: []
    }));

    const chapter2: Chapter = {
      schemaVersion: '1.0',
      createdAt: timestamp,
      id: randomUUID(),
      order: 2,
      title: `${prLabel} - Downstream Architectural Impact`,
      summary: `Risk Score is evaluated as ${impactSummary.riskScore}. Overall blast radius touches ${impactSummary.overallAffectedFiles.length} files.`,
      concepts: blastConcepts.length > 0 ? blastConcepts : [
        {
          schemaVersion: '1.0',
          createdAt: timestamp,
          id: randomUUID(),
          title: 'Isolated Architectural Impact',
          explanation: `No downstream transitive dependencies are broken or impacted by these changes. Risk is ${impactSummary.riskScore}.`,
          targetEntityIds: [],
          evidence: []
        }
      ],
      questions: [],
      answers: []
    };

    return {
      schemaVersion: '1.0',
      createdAt: timestamp,
      id: randomUUID(),
      snapshotId: randomUUID(),
      title: `${prLabel} Impact Walkthrough`,
      overview: `Automated architectural blast-radius assessment. Assessed Risk: ${impactSummary.riskScore}. Changed ${impactSummary.diffSummary.changedFilesCount} files and ${impactSummary.diffSummary.modifiedSymbolsCount + impactSummary.diffSummary.addedSymbolsCount} symbols.`,
      businessConcepts: [],
      chapters: [chapter1, chapter2]
    };
  }
}
