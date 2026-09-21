import { z } from 'zod';
import { BaseContractSchema } from './common.js';
import { EvidenceRecordSchema } from './evidence.js';

export const BehaviorTriggerTypeSchema = z.enum([
  'HTTP_REQUEST',
  'CLI_COMMAND',
  'BACKGROUND_JOB',
  'EVENT_HANDLER',
  'DATABASE_MIGRATION'
]);

export const BehaviorStepSchema = BaseContractSchema.extend({
  stepNumber: z.number().int().positive(),
  entityId: z.string().min(1),
  actionDescription: z.string().min(1),
  stateChanges: z.record(z.unknown()).optional(),
  evidence: EvidenceRecordSchema
});

export const BehaviorFlowSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  snapshotId: z.string().uuid(),
  name: z.string().min(1),
  triggerType: BehaviorTriggerTypeSchema,
  steps: z.array(BehaviorStepSchema),
  evidence: EvidenceRecordSchema
});

export const StateTransitionSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  snapshotId: z.string().uuid(),
  fromState: z.string().min(1),
  toState: z.string().min(1),
  triggerEntityId: z.string().min(1),
  evidence: EvidenceRecordSchema
});

export type BehaviorTriggerType = z.infer<typeof BehaviorTriggerTypeSchema>;
export type BehaviorStep = z.infer<typeof BehaviorStepSchema>;
export type BehaviorFlow = z.infer<typeof BehaviorFlowSchema>;
export type StateTransition = z.infer<typeof StateTransitionSchema>;
