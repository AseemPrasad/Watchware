import { z } from 'zod';
import { BaseContractSchema, LocationSchema } from './common.js';
import { EvidenceRecordSchema } from './evidence.js';

export const AssetTypeSchema = z.enum([
  'AUDIO_NARRATION',
  'SVG_DIAGRAM',
  'CODE_HIGHLIGHT_PANEL',
  'CALLOUT_CARD'
]);

export const AssetSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  assetType: AssetTypeSchema,
  uri: z.string().min(1),
  mimeType: z.string().min(1),
  sha256Checksum: z.string().min(1)
});

export const SceneVisualNodeSchema = z.object({
  id: z.string().min(1),
  nodeType: z.enum(['CODE_FILE', 'SYMBOL_HIGHLIGHT', 'FLOW_NODE', 'CARD', 'DIAGRAM']),
  label: z.string(),
  position: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number().optional(),
    height: z.number().optional()
  }),
  content: z.record(z.unknown()),
  evidenceId: z.string().optional()
});

export const SceneKeyframeSchema = z.object({
  timestampMs: z.number().nonnegative(),
  durationMs: z.number().positive(),
  activeNodeIds: z.array(z.string()),
  highlightedLocations: z.array(LocationSchema),
  narrativeSubtitle: z.string().optional(),
  audioAssetId: z.string().uuid().optional()
});

export const SceneSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  chapterId: z.string().uuid(),
  title: z.string().min(1),
  durationMs: z.number().positive(),
  nodes: z.array(SceneVisualNodeSchema),
  keyframes: z.array(SceneKeyframeSchema),
  assetRefs: z.array(AssetSchema),
  evidence: z.array(EvidenceRecordSchema)
});

export type AssetType = z.infer<typeof AssetTypeSchema>;
export type Asset = z.infer<typeof AssetSchema>;
export type SceneVisualNode = z.infer<typeof SceneVisualNodeSchema>;
export type SceneKeyframe = z.infer<typeof SceneKeyframeSchema>;
export type Scene = z.infer<typeof SceneSchema>;
