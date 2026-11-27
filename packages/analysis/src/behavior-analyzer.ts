import {
  BehaviorModel,
  BehaviorStepType,
  EvidenceRecord,
  ExecutionFlow,
  PathClassification,
  SoftwareModel,
  TraceStep
} from '@watchware/contracts';
import { AnalysisFile } from './parser-interface.js';
import { StateMachineDetector } from './state-machine-detector.js';
import { FailurePathAnalyzer } from './failure-path-analyzer.js';
import { DataFlowTracker } from './data-flow-tracker.js';
import { randomUUID } from 'crypto';

export interface BehaviorAnalyzerOptions {
  maxFlowDepth?: number;
  maxFlowCount?: number;
}

export class BehaviorAnalyzer {
  private stateMachineDetector = new StateMachineDetector();
  private failurePathAnalyzer = new FailurePathAnalyzer();
  private dataFlowTracker = new DataFlowTracker();

  public analyzeBehavior(
    softwareModel: SoftwareModel,
    files: AnalysisFile[],
    repositoryId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001',
    options: BehaviorAnalyzerOptions = {}
  ): BehaviorModel {
    const maxDepth = options.maxFlowDepth ?? 15;
    const maxFlows = options.maxFlowCount ?? 50;
    let summarizedLoopsCount = 0;

    const allSymbols = softwareModel.modules.flatMap((m) => m.symbols);
    const flows: ExecutionFlow[] = [];

    // 1. Discover entry points (API endpoints, public controller functions, worker event listeners)
    const entryPoints: Array<{ id: string; name: string; triggerType: 'HTTP_REQUEST' | 'CLI_COMMAND' | 'BACKGROUND_JOB' | 'EVENT_HANDLER'; evidence: EvidenceRecord }> = [];

    if (softwareModel.specializedDomainModel) {
      for (const ep of softwareModel.specializedDomainModel.apiEndpoints) {
        entryPoints.push({
          id: ep.controllerSymbolId || ep.id,
          name: `${ep.httpMethod || ep.protocol} ${ep.path}`,
          triggerType: 'HTTP_REQUEST',
          evidence: ep.evidence
        });
      }
    }

    if (entryPoints.length === 0) {
      // Fallback: use first exported functions as entry points
      const exportedFuncs = allSymbols.filter((s) => s.exported && (s.kind === 'FUNCTION' || s.kind === 'METHOD'));
      for (const func of exportedFuncs.slice(0, 5)) {
        entryPoints.push({
          id: func.id,
          name: func.name,
          triggerType: 'HTTP_REQUEST',
          evidence: func.evidence
        });
      }
    }

    // 2. Reconstruct bounded flows starting from each entry point
    for (const entry of entryPoints.slice(0, maxFlows)) {
      const steps: TraceStep[] = [];
      const visitedInFlow = new Set<string>([entry.id]);
      let stepNum = 1;

      // Entry Step
      steps.push({
        stepNumber: stepNum++,
        symbolId: entry.id,
        stepType: 'CALL',
        actionDescription: `Receive ${entry.name} request`,
        pathClassification: 'DETERMINISTIC',
        transitionReason: 'HTTP Request Trigger',
        confidence: 'VERIFIED',
        evidence: entry.evidence
      });

      // Traverse call dependencies bounded by maxDepth
      const calleeEdges = softwareModel.dependencies.filter((d) => d.sourceSymbolId === entry.id || d.targetSymbolId === entry.id);

      for (const edge of calleeEdges) {
        if (stepNum > maxDepth) break;

        const isCallee = edge.sourceSymbolId === entry.id;
        const targetSymId = isCallee ? edge.targetSymbolId : edge.sourceSymbolId;
        if (visitedInFlow.has(targetSymId)) continue;
        visitedInFlow.add(targetSymId);

        const targetSym = allSymbols.find((s) => s.id === targetSymId);

        let stepType: BehaviorStepType = 'CALL';
        let classification: PathClassification = 'DETERMINISTIC';

        if (edge.edgeType === 'QUERIES_TABLE') {
          stepType = 'WRITE';
        } else if (edge.resolutionStatus === 'INFERRED') {
          classification = 'INFERRED';
        } else if (edge.resolutionStatus === 'UNRESOLVED') {
          classification = 'UNKNOWN';
        }

        steps.push({
          stepNumber: stepNum++,
          symbolId: targetSymId,
          stepType,
          actionDescription: `Execute ${targetSym ? targetSym.name : targetSymId} call chain`,
          pathClassification: classification,
          transitionReason: 'Direct static call site',
          confidence: edge.resolutionStatus === 'DIRECTLY_VERIFIED' ? 'VERIFIED' : 'INFERRED',
          evidence: edge.evidence
        });
      }

      // Check for loop structures in files and summarize loops
      for (const file of files) {
        if (file.content.includes('for (') || file.content.includes('while (')) {
          summarizedLoopsCount++;
          if (stepNum <= maxDepth) {
            steps.push({
              stepNumber: stepNum++,
              symbolId: entry.id,
              stepType: 'LOOP_SUMMARIZED',
              actionDescription: 'Loop iteration summarized to prevent path explosion',
              pathClassification: 'CONDITIONAL',
              transitionReason: 'Loop construct detected',
              confidence: 'VERIFIED',
              evidence: entry.evidence
            });
          }
          break;
        }
      }

      flows.push({
        id: `flow-${entry.id}`,
        name: `Execution Flow for ${entry.name}`,
        triggerType: entry.triggerType,
        entryPointSymbolId: entry.id,
        pathClassification: steps.some((s) => s.pathClassification === 'CONDITIONAL')
          ? 'CONDITIONAL'
          : steps.some((s) => s.pathClassification === 'INFERRED')
          ? 'INFERRED'
          : 'DETERMINISTIC',
        steps,
        evidence: entry.evidence
      });
    }

    // 3. Detect State Machines, Failure Paths, & Data Flows
    const stateMachines = this.stateMachineDetector.detectStateMachines(files, allSymbols, repositoryId, snapshotId);
    const failurePaths = this.failurePathAnalyzer.analyzeFailurePaths(files, allSymbols, repositoryId, snapshotId);
    const dataFlows = this.dataFlowTracker.trackDataFlows(files, allSymbols);

    return {
      version: '1.0',
      repositoryUrl: softwareModel.repositoryUrl,
      commitHash: softwareModel.commitHash,
      flows,
      stateMachines,
      failurePaths,
      dataFlows,
      stateTransitions: stateMachines.flatMap((sm) =>
        sm.transitions.map((t) => ({
          fromState: t.fromState,
          toState: t.toState,
          triggerSymbolId: t.triggerSymbolId,
          evidence: t.evidence
        }))
      ),
      complexitySummary: {
        totalFlows: flows.length,
        maxDepthReached: Math.max(...flows.map((f) => f.steps.length), 0),
        summarizedLoopsCount,
        isBounded: true
      }
    };
  }

  public serializeBehaviorModel(model: BehaviorModel): string {
    return JSON.stringify(model, null, 2);
  }
}
