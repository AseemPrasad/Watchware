import { z } from 'zod';

export const PlayerPlaybackStateSchema = z.enum([
  'IDLE',
  'PLAYING',
  'PAUSED',
  'SEEKING',
  'ENDED'
]);

export const SessionModelSchema = z.object({
  version: z.literal('1.0'),
  sessionId: z.string().uuid(),
  repositoryUrl: z.string().url(),
  commitHash: z.string().min(1),
  activeChapterId: z.string().min(1),
  currentTimestampMs: z.number().nonnegative(),
  playbackState: PlayerPlaybackStateSchema,
  userInspectSymbolId: z.string().optional()
});

export const AssetManifestItemSchema = z.object({
  assetId: z.string().min(1),
  sha256Checksum: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().nonnegative(),
  uri: z.string().min(1)
});

export const EvidenceIndexSchema = z.object({
  evidenceId: z.string().min(1),
  filePath: z.string().min(1),
  startLine: z.number().int().optional(),
  endLine: z.number().int().optional(),
  snippet: z.string().optional(),
  confidence: z.string().default('VERIFIED')
});

export const PublishedSessionManifestSchema = z.object({
  manifestVersion: z.literal('1.0'),
  sessionId: z.string().uuid(),
  sessionVersion: z.string().default('1.0'),
  repositoryIdentity: z.object({
    url: z.string().url(),
    owner: z.string().min(1),
    name: z.string().min(1)
  }),
  snapshotSha: z.string().length(40),
  learningModelVersion: z.string().default('1.0'),
  sceneGraphVersion: z.string().default('1.0'),
  rendererVersion: z.string().default('1.0.0'),
  publishedAt: z.string().datetime(),
  assetManifest: z.record(AssetManifestItemSchema).default({}),
  chapters: z.array(z.object({
    chapterId: z.string().min(1),
    title: z.string().min(1),
    summary: z.string().min(1),
    sceneIds: z.array(z.string()),
    anticipatedQuestions: z.array(z.object({
      id: z.string().min(1),
      question: z.string().min(1),
      answer: z.string().min(1),
      takeaway: z.string().min(1),
      evidenceRefIds: z.array(z.string())
    })).default([])
  })),
  evidenceIndexes: z.array(EvidenceIndexSchema).default([]),
  sourceReferences: z.array(z.object({
    filePath: z.string(),
    lineCount: z.number().int().nonnegative()
  })).default([]),
  completenessReport: z.object({
    overallScore: z.number(),
    metrics: z.record(z.number()),
    unsupportedAreas: z.array(z.string()),
    limitations: z.array(z.object({
      category: z.string(),
      title: z.string(),
      explanation: z.string(),
      impact: z.string()
    }))
  }).optional()
});

export type PlayerPlaybackState = z.infer<typeof PlayerPlaybackStateSchema>;
export type SessionModel = z.infer<typeof SessionModelSchema>;
export type AssetManifestItem = z.infer<typeof AssetManifestItemSchema>;
export type EvidenceIndex = z.infer<typeof EvidenceIndexSchema>;
export type PublishedSessionManifest = z.infer<typeof PublishedSessionManifestSchema>;

