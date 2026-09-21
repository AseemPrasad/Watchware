import { z } from 'zod';
import { BaseContractSchema } from './common.js';

export const RepositorySchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  url: z.string().url(),
  owner: z.string().min(1),
  name: z.string().min(1),
  defaultBranch: z.string().default('main'),
  metadata: z.record(z.unknown()).default({})
});

export const RepositorySnapshotSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  repositoryId: z.string().uuid(),
  commitHash: z.string().min(1),
  treeHash: z.string().optional(),
  snapshotTimestamp: z.string().datetime()
});

export type Repository = z.infer<typeof RepositorySchema>;
export type RepositorySnapshot = z.infer<typeof RepositorySnapshotSchema>;
