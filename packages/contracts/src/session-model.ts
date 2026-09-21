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

export type PlayerPlaybackState = z.infer<typeof PlayerPlaybackStateSchema>;
export type SessionModel = z.infer<typeof SessionModelSchema>;
