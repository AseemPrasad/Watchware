import { z } from 'zod';
import { BaseContractSchema } from './common.js';

export const PlaybackStateSchema = z.enum([
  'IDLE',
  'PLAYING',
  'PAUSED',
  'SEEKING',
  'ENDED'
]);

export const SessionSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  repositoryId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  activeChapterId: z.string().uuid(),
  currentTimestampMs: z.number().nonnegative(),
  playbackState: PlaybackStateSchema,
  userInspectEntityId: z.string().optional()
});

export type PlaybackState = z.infer<typeof PlaybackStateSchema>;
export type Session = z.infer<typeof SessionSchema>;
