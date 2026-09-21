import { z } from 'zod';

export const WorkspaceLimitsSchema = z.object({
  maxRepositorySizeBytes: z.number().positive().default(500 * 1024 * 1024), // 500 MB
  maxSingleFileSizeBytes: z.number().positive().default(10 * 1024 * 1024), // 10 MB
  maxFileCount: z.number().positive().default(50000), // 50,000 files
  maxWallClockMs: z.number().positive().default(300000), // 5 minutes
  memoryLimitMb: z.number().positive().default(2048) // 2048 MB
});

export type WorkspaceLimits = z.infer<typeof WorkspaceLimitsSchema>;

export const DEFAULT_WORKSPACE_LIMITS: WorkspaceLimits = WorkspaceLimitsSchema.parse({});
