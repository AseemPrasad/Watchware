import { z } from 'zod';
import { EvidenceRecordSchema } from './evidence.js';

export const VisualNodeTypeSchema = z.enum([
  'CODE_FILE',
  'SYMBOL_HIGHLIGHT',
  'FLOW_NODE',
  'CALLOUT_CARD',
  'ARCHITECTURE_DIAGRAM'
]);

export const LegacySceneVisualNodeSchema = z.object({
  id: z.string().min(1),
  type: VisualNodeTypeSchema,
  label: z.string(),
  position: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number().optional(),
    height: z.number().optional()
  }),
  content: z.record(z.unknown()),
  evidenceRefId: z.string().optional()
});

export const SceneTimelineKeyframeSchema = z.object({
  timestampMs: z.number().nonnegative(),
  durationMs: z.number().positive(),
  activeNodeIds: z.array(z.string()),
  highlightedRanges: z.array(z.object({
    filePath: z.string(),
    startLine: z.number(),
    endLine: z.number()
  })),
  narrativeSubtitles: z.string().optional(),
  audioAssetUrl: z.string().optional()
});

export const SceneGraphSchema = z.object({
  version: z.literal('1.0'),
  chapterId: z.string().min(1),
  totalDurationMs: z.number().positive(),
  nodes: z.array(LegacySceneVisualNodeSchema),
  keyframes: z.array(SceneTimelineKeyframeSchema),
  evidenceList: z.array(EvidenceRecordSchema)
});

export type VisualNodeType = z.infer<typeof VisualNodeTypeSchema>;
export type LegacySceneVisualNode = z.infer<typeof LegacySceneVisualNodeSchema>;
export type SceneTimelineKeyframe = z.infer<typeof SceneTimelineKeyframeSchema>;
export type SceneGraph = z.infer<typeof SceneGraphSchema>;
