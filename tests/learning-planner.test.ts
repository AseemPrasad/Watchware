import { describe, it, expect } from 'vitest';
import {
  LearningPlanner,
  QuestionSynthesizer,
  TopologicalLearningSorter
} from '../packages/learning/src/index.js';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { BehaviorAnalyzer } from '../packages/analysis/src/behavior-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';
import { LearningChapter } from '../packages/contracts/src/learning-model.js';

describe('Learning Model & Anticipated Question Synthesizer (@watchware/learning)', () => {
  const langAnalyzer = new LanguageAnalyzer();
  const behaviorAnalyzer = new BehaviorAnalyzer();
  const planner = new LearningPlanner();
  const sorter = new TopologicalLearningSorter();

  const sampleFiles: AnalysisFile[] = [
    {
      filePath: 'src/controllers/order-controller.ts',
      content: `
        import { OrderService } from '../services/order-service';
        export class OrderController {
          private service = new OrderService();
          public async createOrder(req: any) {
            if (!req.body.itemId) {
              throw new ValidationError("itemId is required");
            }
            return this.service.processOrder(req.body);
          }
        }
      `
    },
    {
      filePath: 'src/services/order-service.ts',
      content: `
        export enum OrderStatus {
          PENDING = 'PENDING',
          PROCESSING = 'PROCESSING',
          SUCCESS = 'SUCCESS',
          FAILED = 'FAILED'
        }

        export class OrderService {
          public async processOrder(data: any) {
            try {
              let status = OrderStatus.PENDING;
              status = OrderStatus.PROCESSING;
              status = OrderStatus.SUCCESS;
              return { status, id: 100 };
            } catch (err) {
              console.error("Failed to process order", err);
              throw err;
            }
          }
        }
      `
    }
  ];

  it('plans complexity-driven chapter hierarchy based on codebase size and user intent', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    const model = planner.planLearningModel(
      analysisRes.softwareModel,
      behaviorModel,
      [],
      '00000000-0000-0000-0000-000000000000',
      '00000000-0000-0000-0000-000000000001',
      { userIntent: 'ARCHITECTURE_REVIEW' }
    );

    expect(model.chapters.length).toBeGreaterThan(0);
    expect(model.userIntent).toBe('ARCHITECTURE_REVIEW');
    expect(model.sessions.length).toBeGreaterThan(0);
    expect(model.complexityMetrics.totalChapters).toEqual(model.chapters.length);
    expect(model.complexityMetrics.hasPrerequisiteCycles).toBe(false);
  });

  it('sorts chapters topologically by prerequisite DAG and validates zero circular learning dependencies', () => {
    const chapters: LearningChapter[] = [
      {
        id: 'ch-3',
        order: 3,
        title: 'Advanced Flow Behavior',
        summary: 'Deep dive into flows',
        prerequisiteChapterIds: ['ch-2'],
        architecturalImportance: 'HIGH',
        deservesVisualExplanation: true,
        concepts: [],
        anticipatedQuestions: []
      },
      {
        id: 'ch-1',
        order: 1,
        title: 'System Architecture',
        summary: 'Architecture overview',
        prerequisiteChapterIds: [],
        architecturalImportance: 'HIGH',
        deservesVisualExplanation: true,
        concepts: [],
        anticipatedQuestions: []
      },
      {
        id: 'ch-2',
        order: 2,
        title: 'Domain Schemas',
        summary: 'Domain schemas',
        prerequisiteChapterIds: ['ch-1'],
        architecturalImportance: 'HIGH',
        deservesVisualExplanation: true,
        concepts: [],
        anticipatedQuestions: []
      }
    ];

    const sortRes = sorter.sortChapters(chapters);

    expect(sortRes.hasCycles).toBe(false);
    expect(sortRes.sortedChapters[0].id).toBe('ch-1');
    expect(sortRes.sortedChapters[1].id).toBe('ch-2');
    expect(sortRes.sortedChapters[2].id).toBe('ch-3');
  });

  it('detects circular prerequisite learning cycles and sets hasCycles flag', () => {
    const cyclicChapters: LearningChapter[] = [
      {
        id: 'ch-a',
        order: 1,
        title: 'Chapter A',
        summary: 'A',
        prerequisiteChapterIds: ['ch-b'],
        architecturalImportance: 'HIGH',
        deservesVisualExplanation: true,
        concepts: [],
        anticipatedQuestions: []
      },
      {
        id: 'ch-b',
        order: 2,
        title: 'Chapter B',
        summary: 'B',
        prerequisiteChapterIds: ['ch-a'],
        architecturalImportance: 'HIGH',
        deservesVisualExplanation: true,
        concepts: [],
        anticipatedQuestions: []
      }
    ];

    const sortRes = sorter.sortChapters(cyclicChapters);
    expect(sortRes.hasCycles).toBe(true);
  });

  it('derives real developer curiosity questions from failure paths, state machines, and DB schemas', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    const synthesizer = new QuestionSynthesizer();
    const questions = synthesizer.deriveAnticipatedQuestions(analysisRes.softwareModel, behaviorModel);

    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.question.length).toBeGreaterThan(10);
      expect(q.reasonItMatters.length).toBeGreaterThan(10);
      expect(q.relatedEvidence.length).toBeGreaterThan(0);
      expect(q.answer.length).toBeGreaterThan(5);
    }
  });

  it('serializes Learning Model to standalone immutable JSON artifact', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    const model = planner.planLearningModel(analysisRes.softwareModel, behaviorModel);
    const serialized = planner.serializeLearningModel(model);

    expect(typeof serialized).toBe('string');
    const parsed = JSON.parse(serialized);
    expect(parsed.version).toBe('1.0');
    expect(parsed.chapters.length).toBeGreaterThan(0);
  });
});
