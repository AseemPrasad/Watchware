import { describe, it, expect } from 'vitest';
import { BehaviorAnalyzer } from '../packages/analysis/src/behavior-analyzer.js';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';

describe('Behavior Model Subsystem ("What happens?")', () => {
  const langAnalyzer = new LanguageAnalyzer();
  const behaviorAnalyzer = new BehaviorAnalyzer();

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
              for (let i = 0; i < data.items.length; i++) {
                console.log("Processing item", i);
              }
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

  it('reconstructs execution flow starting from entry point down call chain', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    expect(behaviorModel.flows.length).toBeGreaterThan(0);
    const mainFlow = behaviorModel.flows[0];

    expect(mainFlow.steps.length).toBeGreaterThan(1);
    expect(mainFlow.steps[0].actionDescription).toContain('Receive');
    expect(mainFlow.steps[0].stepType).toBe('CALL');
    expect(mainFlow.steps[0].confidence).toBe('VERIFIED');
    expect(mainFlow.steps[0].evidence).toBeDefined();
  });

  it('classifies execution path determinism spectrum (DETERMINISTIC, CONDITIONAL, INFERRED, UNKNOWN)', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    const mainFlow = behaviorModel.flows[0];
    expect(['DETERMINISTIC', 'CONDITIONAL', 'INFERRED', 'UNKNOWN']).toContain(mainFlow.pathClassification);

    for (const step of mainFlow.steps) {
      expect(['DETERMINISTIC', 'CONDITIONAL', 'INFERRED', 'UNKNOWN']).toContain(step.pathClassification);
    }
  });

  it('summarizes loops to enforce bounded flow complexity', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles, 'repo-1', 'snap-1', {
      maxFlowDepth: 10
    });

    expect(behaviorModel.complexitySummary.isBounded).toBe(true);
    expect(behaviorModel.complexitySummary.summarizedLoopsCount).toBeGreaterThan(0);

    const loopStep = behaviorModel.flows[0].steps.find((s) => s.stepType === 'LOOP_SUMMARIZED');
    expect(loopStep).toBeDefined();
    expect(loopStep?.actionDescription).toContain('Loop iteration summarized');
  });

  it('detects state machines and state transitions (PENDING -> PROCESSING -> SUCCESS)', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    expect(behaviorModel.stateMachines.length).toBeGreaterThan(0);
    const sm = behaviorModel.stateMachines[0];

    expect(sm.states).toContain('PENDING');
    expect(sm.states).toContain('PROCESSING');
    expect(sm.transitions.length).toBeGreaterThan(0);

    expect(sm.transitions[0].fromState).toBe('PENDING');
    expect(sm.transitions[0].toState).toBe('PROCESSING');
  });

  it('analyzes failure paths (validation errors, try/catch handlers, rollbacks)', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    expect(behaviorModel.failurePaths.length).toBeGreaterThan(0);
    const valFailure = behaviorModel.failurePaths.find((f) => f.failureKind === 'VALIDATION_FAILURE');

    expect(valFailure).toBeDefined();
    expect(valFailure?.exceptionType).toBe('ValidationError');
    expect(valFailure?.evidence).toBeDefined();
  });

  it('tracks application-level data flows (INPUT -> VALIDATION -> PERSISTENCE -> OUTPUT)', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    expect(behaviorModel.dataFlows.length).toBeGreaterThan(0);
    const orderDataFlow = behaviorModel.dataFlows.find((df) => df.objectName.includes('Order'));

    expect(orderDataFlow).toBeDefined();
    expect(orderDataFlow?.stages.length).toBeGreaterThanOrEqual(5);
    const stageNames = orderDataFlow?.stages.map((s) => s.stageName);

    expect(stageNames).toContain('INPUT');
    expect(stageNames).toContain('VALIDATION');
    expect(stageNames).toContain('PERSISTENCE');
    expect(stageNames).toContain('OUTPUT');
  });

  it('serializes behavior model to standalone immutable JSON artifact', () => {
    const analysisRes = langAnalyzer.analyzeRepository(sampleFiles);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(analysisRes.softwareModel, sampleFiles);

    const serialized = behaviorAnalyzer.serializeBehaviorModel(behaviorModel);
    expect(typeof serialized).toBe('string');

    const parsed = JSON.parse(serialized);
    expect(parsed.version).toBe('1.0');
    expect(parsed.flows).toHaveLength(behaviorModel.flows.length);
  });
});
