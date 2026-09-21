import { z } from 'zod';
import { EvidenceRecordSchema } from './evidence.js';
import { ConfidenceLevelSchema } from './common.js';

export const CanonicalSceneTypeSchema = z.enum([
  'SYSTEM_OVERVIEW',
  'ARCHITECTURE_MAP',
  'REQUEST_TRACE',
  'DATA_FLOW',
  'STATE_MACHINE',
  'DEPENDENCY_REVEAL',
  'DATABASE_EXPLORATION',
  'CODE_HIGHLIGHT',
  'EVENT_FLOW',
  'TIMELINE',
  'BEFORE_AFTER',
  'FAILURE_BRANCH',
  'COMPARISON',
  'QUESTION_CARD',
  'EXPLANATION',
  'TAKEAWAY'
]);

export const SceneVisualNodeSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'RECTANGLE',
    'CIRCLE',
    'DATABASE_TABLE',
    'CODE_BLOCK',
    'CALLOUT',
    'STEP_CARD',
    'ARROW_EDGE',
    'STATE_BADGE'
  ]),
  label: z.string(),
  position: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number().optional(),
    height: z.number().optional()
  }),
  style: z.object({
    fill: z.string().optional(),
    stroke: z.string().optional(),
    color: z.string().optional(),
    highlighted: z.boolean().optional()
  }).optional(),
  content: z.record(z.unknown()).default({}),
  evidenceId: z.string().optional()
});

export const SceneTransitionSchema = z.object({
  fromStepIndex: z.number().int().nonnegative(),
  toStepIndex: z.number().int().nonnegative(),
  durationMs: z.number().positive(),
  easing: z.enum(['LINEAR', 'EASE_IN_OUT', 'BOUNCE']).default('EASE_IN_OUT'),
  action: z.enum(['HIGHLIGHT', 'ZOOM', 'REVEAL', 'PATH_TRACE', 'STATE_CHANGE'])
});

export const SceneNarrationSegmentSchema = z.object({
  id: z.string().min(1),
  stepIndex: z.number().int().nonnegative(),
  subtitleText: z.string().min(1),
  audioUrl: z.string().optional()
});

export const SceneInteractionTargetSchema = z.object({
  id: z.string().min(1),
  targetNodeId: z.string().min(1),
  interactionType: z.enum(['CLICK_EXPLORE', 'HOVER_INSPECT', 'EXPAND_CODE']),
  label: z.string().min(1),
  detailPayload: z.record(z.unknown()).default({})
});

export const CanonicalSceneSchema = z.object({
  id: z.string().min(1),
  sceneVersion: z.literal(1).default(1),
  type: CanonicalSceneTypeSchema,
  title: z.string().min(1),
  durationMs: z.number().positive(),
  prerequisiteSceneIds: z.array(z.string()).default([]),
  nodes: z.array(SceneVisualNodeSchema).default([]),
  transitions: z.array(SceneTransitionSchema).default([]),
  narration: z.array(SceneNarrationSegmentSchema).default([]),
  evidence: z.array(EvidenceRecordSchema).default([]),
  interactions: z.array(SceneInteractionTargetSchema).default([]),
  semanticClaims: z.array(z.object({
    claim: z.string(),
    confidence: ConfidenceLevelSchema
  })).default([])
});

export const CanonicalSceneGraphSchema = z.object({
  version: z.literal('1.0'),
  chapterId: z.string().min(1),
  totalDurationMs: z.number().positive(),
  scenes: z.array(CanonicalSceneSchema),
  evidenceList: z.array(EvidenceRecordSchema).default([])
});

export const TimecodedSegmentSchema = z.object({
  id: z.string().min(1),
  stepIndex: z.number().int().nonnegative(),
  startMs: z.number().nonnegative(),
  endMs: z.number().nonnegative(),
  text: z.string().min(1),
  audioSegmentUrl: z.string().optional()
});

export const NarrativeScriptSchema = z.object({
  scriptId: z.string().min(1),
  sceneId: z.string().min(1),
  voice: z.string().default('en-US-Standard-A'),
  segments: z.array(TimecodedSegmentSchema)
});

export const TtsAudioOutputSchema = z.object({
  assetId: z.string().min(1),
  provider: z.string().min(1),
  sha256Checksum: z.string().min(1),
  audioUrl: z.string().default(''),
  totalDurationMs: z.number().positive(),
  segments: z.array(TimecodedSegmentSchema),
  audioStatus: z.enum(['AVAILABLE', 'LOCAL_FALLBACK', 'SKIPPED', 'FAILED']).default('AVAILABLE')
});

export const TimelineSyncStateSchema = z.object({
  currentTimeMs: z.number().nonnegative(),
  activeStepIndex: z.number().int().nonnegative(),
  activeSegmentId: z.string().optional(),
  activeSubtitleText: z.string().default(''),
  durationMismatchMs: z.number().default(0),
  isSynced: z.boolean().default(true)
});

export type CanonicalSceneType = z.infer<typeof CanonicalSceneTypeSchema>;
export type SceneVisualNode = z.infer<typeof SceneVisualNodeSchema>;
export type SceneTransition = z.infer<typeof SceneTransitionSchema>;
export type SceneNarrationSegment = z.infer<typeof SceneNarrationSegmentSchema>;
export type SceneInteractionTarget = z.infer<typeof SceneInteractionTargetSchema>;
export type CanonicalScene = z.infer<typeof CanonicalSceneSchema>;
export type CanonicalSceneGraph = z.infer<typeof CanonicalSceneGraphSchema>;
export type TimecodedSegment = z.infer<typeof TimecodedSegmentSchema>;
export type NarrativeScript = z.infer<typeof NarrativeScriptSchema>;
export type TtsAudioOutput = z.infer<typeof TtsAudioOutputSchema>;
export type TimelineSyncState = z.infer<typeof TimelineSyncStateSchema>;


