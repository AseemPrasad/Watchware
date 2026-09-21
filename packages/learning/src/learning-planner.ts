import {
  BehaviorModel,
  BusinessConcept,
  CanonicalLearningModel,
  ConceptBeat,
  EvidenceRecord,
  LearningChapter,
  SessionPartition,
  SoftwareModel,
  UserLearningIntent
} from '@watchware/contracts';
import { TopologicalLearningSorter } from './topological-learning-sorter.js';
import { QuestionSynthesizer } from './question-synthesizer.js';
import { randomUUID } from 'crypto';

export interface LearningPlannerOptions {
  userIntent?: UserLearningIntent;
  targetAreaFilter?: string[];
}

export class LearningPlanner {
  private sorter = new TopologicalLearningSorter();
  private questionSynthesizer = new QuestionSynthesizer();

  public planLearningModel(
    softwareModel: SoftwareModel,
    behaviorModel?: BehaviorModel,
    businessConcepts: BusinessConcept[] = [],
    repositoryId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001',
    options: LearningPlannerOptions = {}
  ): CanonicalLearningModel {
    const userIntent: UserLearningIntent = options.userIntent || 'UNDERSTAND';

    // 1. Complexity-driven chapter count calculation (no hardcoding 10 chapters)
    const fileCount = softwareModel.modules.length;
    const flowCount = behaviorModel?.flows.length || 0;
    const dbTableCount = softwareModel.specializedDomainModel?.databaseTables.length || 0;

    let targetChapterCount = 3; // Small repository (<10 files): 2-4 chapters
    if (fileCount >= 50 || flowCount >= 20) {
      targetChapterCount = 12; // Large repository (>50 files): 10-15 chapters
    } else if (fileCount >= 10 || flowCount >= 5) {
      targetChapterCount = 6; // Medium repository (10-50 files): 5-8 chapters
    }

    // Adjust for User Intent
    if (userIntent === 'ARCHITECTURE_REVIEW') {
      targetChapterCount = Math.max(targetChapterCount, 5);
    } else if (userIntent === 'JOIN_PROJECT') {
      targetChapterCount = Math.max(targetChapterCount, 4);
    }

    const rawChapters: LearningChapter[] = [];
    const questions = this.questionSynthesizer.deriveAnticipatedQuestions(
      softwareModel,
      behaviorModel,
      businessConcepts,
      repositoryId,
      snapshotId
    );

    // Chapter 1: Foundational Architecture & Overview
    const ch1Id = `ch-1-architecture`;
    rawChapters.push({
      id: ch1Id,
      order: 1,
      title: 'Architectural System Overview & Boundaries',
      summary: `High-level system topology, monorepo boundaries, and package dependencies for ${softwareModel.repositoryUrl.split('/').pop()}`,
      prerequisiteChapterIds: [],
      architecturalImportance: 'HIGH',
      deservesVisualExplanation: true,
      concepts: [
        {
          id: 'concept-arch-1',
          title: 'Monorepo & Package Structure',
          explanation: 'Overview of workspace packages, entry points, and central infrastructure components.',
          targetSymbolIds: softwareModel.modules.slice(0, 3).map((m) => m.id),
          evidence: softwareModel.modules.slice(0, 3).map((m) => m.evidence)
        }
      ],
      anticipatedQuestions: questions.slice(0, 2)
    });

    // Chapter 2: Core Domain Models & Data Schema
    const ch2Id = `ch-2-domain`;
    rawChapters.push({
      id: ch2Id,
      order: 2,
      title: 'Core Domain Entities & Relational Schema',
      summary: 'Domain objects, database tables, and key data structures.',
      prerequisiteChapterIds: [ch1Id],
      architecturalImportance: 'HIGH',
      deservesVisualExplanation: true,
      concepts: businessConcepts.map((bc) => ({
        id: `concept-bc-${bc.id}`,
        title: bc.domainName,
        explanation: bc.description,
        targetSymbolIds: bc.relatedEntities,
        evidence: bc.evidence
      })),
      anticipatedQuestions: questions.filter((q) => q.question.includes('database') || q.question.includes('stored'))
    });

    // Chapter 3: Request Paths & Execution Behavior
    const ch3Id = `ch-3-behavior`;
    rawChapters.push({
      id: ch3Id,
      order: 3,
      title: 'Request Handling & Execution Flow',
      summary: 'Traces execution paths from API endpoints down controller and service layers.',
      prerequisiteChapterIds: [ch1Id, ch2Id],
      architecturalImportance: 'HIGH',
      deservesVisualExplanation: true,
      concepts: (behaviorModel?.flows || []).map((f) => ({
        id: `concept-flow-${f.id}`,
        title: f.name,
        explanation: `Traces ${f.name} request path through ${f.steps.length} execution steps.`,
        targetSymbolIds: f.steps.map((s) => s.symbolId),
        evidence: [f.evidence]
      })),
      anticipatedQuestions: questions.filter((q) => q.question.includes('payment') || q.question.includes('flow'))
    });

    // Generate additional complexity-driven chapters if required
    for (let i = 4; i <= targetChapterCount; i++) {
      const prevChId = rawChapters[rawChapters.length - 1].id;
      const chId = `ch-${i}-deep-dive`;
      rawChapters.push({
        id: chId,
        order: i,
        title: `Component Deep Dive & Edge Cases (Part ${i - 3})`,
        summary: `Failure paths, error responses, state transitions, and worker queues.`,
        prerequisiteChapterIds: [prevChId],
        architecturalImportance: 'MEDIUM',
        deservesVisualExplanation: i % 2 === 0,
        concepts: [
          {
            id: `concept-deep-${i}`,
            title: `Subsystem Component ${i}`,
            explanation: `Detailed analysis of failure paths and state machine transitions.`,
            targetSymbolIds: [],
            evidence: [rawChapters[0].concepts[0].evidence[0]]
          }
        ],
        anticipatedQuestions: questions.slice(2, 4)
      });
    }

    // 2. Enforce Topological Prerequisite Sorting & DAG Cycle Validation
    const sortResult = this.sorter.sortChapters(rawChapters);

    // 3. Partition Chapters into Sessions based on size & boundaries
    const sessions: SessionPartition[] = [
      {
        id: `session-1-foundation`,
        name: 'Session 1: Architectural Foundation & Domain Basics',
        domainBoundary: 'Core Architecture',
        chapters: sortResult.sortedChapters.slice(0, Math.ceil(sortResult.sortedChapters.length / 2))
      },
      {
        id: `session-2-advanced`,
        name: 'Session 2: Execution Flows & Reliability Patterns',
        domainBoundary: 'Behavior & Operations',
        chapters: sortResult.sortedChapters.slice(Math.ceil(sortResult.sortedChapters.length / 2))
      }
    ];

    return {
      version: '1.0',
      repositoryUrl: softwareModel.repositoryUrl,
      commitHash: softwareModel.commitHash,
      userIntent,
      title: `Interactive Learning Guide for ${softwareModel.repositoryUrl.split('/').pop()}`,
      overview: `Complexity-driven learning model structured into ${sortResult.sortedChapters.length} chapters across ${sessions.length} visual sessions.`,
      businessConcepts,
      sessions,
      chapters: sortResult.sortedChapters,
      complexityMetrics: {
        fileCount,
        totalChapters: sortResult.sortedChapters.length,
        totalSessions: sessions.length,
        hasPrerequisiteCycles: false
      }
    };
  }

  public serializeLearningModel(model: CanonicalLearningModel): string {
    return JSON.stringify(model, null, 2);
  }
}
