import { z } from 'zod';
import { EvidenceRecordSchema } from './evidence.js';
import { ConfidenceLevelSchema } from './common.js';

export const PathClassificationSchema = z.enum([
  'DETERMINISTIC',
  'CONDITIONAL',
  'INFERRED',
  'UNKNOWN'
]);

export const BehaviorStepTypeSchema = z.enum([
  'CALL',
  'READ',
  'WRITE',
  'EMIT',
  'CONSUME',
  'VALIDATE',
  'TRANSFORM',
  'EXTERNAL_CALL',
  'ERROR_HANDLER',
  'RETRY',
  'ROLLBACK',
  'LOOP_SUMMARIZED'
]);

export const TraceStepSchema = z.object({
  stepNumber: z.number().int().positive(),
  symbolId: z.string().min(1),
  stepType: BehaviorStepTypeSchema.default('CALL'),
  actionDescription: z.string(),
  pathClassification: PathClassificationSchema.default('DETERMINISTIC'),
  transitionReason: z.string().optional(),
  confidence: ConfidenceLevelSchema.default('VERIFIED'),
  stateChanges: z.record(z.unknown()).optional(),
  dataFlowPayload: z.record(z.unknown()).optional(),
  evidence: EvidenceRecordSchema
});

export const ExecutionFlowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  triggerType: z.enum(['HTTP_REQUEST', 'CLI_COMMAND', 'BACKGROUND_JOB', 'EVENT_HANDLER', 'DATABASE_TRIGGER']),
  entryPointSymbolId: z.string().optional(),
  pathClassification: PathClassificationSchema.default('DETERMINISTIC'),
  steps: z.array(TraceStepSchema),
  evidence: EvidenceRecordSchema
});

export const StateMachineSchema = z.object({
  id: z.string().min(1),
  entityName: z.string().min(1),
  states: z.array(z.string()),
  transitions: z.array(z.object({
    fromState: z.string().min(1),
    toState: z.string().min(1),
    triggerSymbolId: z.string().min(1),
    guardCondition: z.string().optional(),
    evidence: EvidenceRecordSchema,
    confidence: ConfidenceLevelSchema.default('VERIFIED')
  }))
});

export const FailurePathSchema = z.object({
  id: z.string().min(1),
  flowId: z.string().min(1),
  triggerStepNumber: z.number().int().positive(),
  failureKind: z.enum([
    'VALIDATION_FAILURE',
    'EXCEPTION',
    'FALLBACK',
    'RETRY_EXHAUSTION',
    'TIMEOUT',
    'ERROR_RESPONSE',
    'TRANSACTION_ROLLBACK',
    'DEAD_LETTER'
  ]),
  exceptionType: z.string().optional(),
  fallbackBehavior: z.string().optional(),
  rollbackDetected: z.boolean(),
  evidence: EvidenceRecordSchema
});

export const DataFlowPathSchema = z.object({
  id: z.string().min(1),
  objectName: z.string().min(1),
  originSymbolId: z.string().min(1),
  stages: z.array(z.object({
    stageName: z.enum(['INPUT', 'VALIDATION', 'TRANSFORMATION', 'PERSISTENCE', 'EVENT', 'CONSUMER', 'OUTPUT']),
    symbolId: z.string().min(1),
    description: z.string().min(1)
  }))
});

export const BehaviorModelSchema = z.object({
  version: z.literal('1.0'),
  repositoryUrl: z.string().url(),
  commitHash: z.string().min(1),
  flows: z.array(ExecutionFlowSchema),
  stateMachines: z.array(StateMachineSchema),
  failurePaths: z.array(FailurePathSchema),
  dataFlows: z.array(DataFlowPathSchema),
  stateTransitions: z.array(z.object({
    fromState: z.string(),
    toState: z.string(),
    triggerSymbolId: z.string(),
    evidence: EvidenceRecordSchema
  })),
  complexitySummary: z.object({
    totalFlows: z.number().int().min(0),
    maxDepthReached: z.number().int().min(0),
    summarizedLoopsCount: z.number().int().min(0),
    isBounded: z.boolean()
  })
});

export type PathClassification = z.infer<typeof PathClassificationSchema>;
export type BehaviorStepType = z.infer<typeof BehaviorStepTypeSchema>;
export type TraceStep = z.infer<typeof TraceStepSchema>;
export type ExecutionFlow = z.infer<typeof ExecutionFlowSchema>;
export type StateMachine = z.infer<typeof StateMachineSchema>;
export type FailurePath = z.infer<typeof FailurePathSchema>;
export type DataFlowPath = z.infer<typeof DataFlowPathSchema>;
export type BehaviorModel = z.infer<typeof BehaviorModelSchema>;

