import { z } from 'zod';
import { EvidenceRecordSchema } from './evidence.js';

export const TraceStepSchema = z.object({
  stepNumber: z.number().int().positive(),
  symbolId: z.string().min(1),
  actionDescription: z.string(),
  stateChanges: z.record(z.unknown()).optional(),
  evidence: EvidenceRecordSchema
});

export const ExecutionFlowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  triggerType: z.enum(['HTTP_REQUEST', 'CLI_COMMAND', 'BACKGROUND_JOB', 'EVENT_HANDLER']),
  steps: z.array(TraceStepSchema),
  evidence: EvidenceRecordSchema
});

export const BehaviorModelSchema = z.object({
  version: z.literal('1.0'),
  repositoryUrl: z.string().url(),
  commitHash: z.string().min(1),
  flows: z.array(ExecutionFlowSchema),
  stateTransitions: z.array(z.object({
    fromState: z.string(),
    toState: z.string(),
    triggerSymbolId: z.string(),
    evidence: EvidenceRecordSchema
  }))
});

export type TraceStep = z.infer<typeof TraceStepSchema>;
export type ExecutionFlow = z.infer<typeof ExecutionFlowSchema>;
export type BehaviorModel = z.infer<typeof BehaviorModelSchema>;
