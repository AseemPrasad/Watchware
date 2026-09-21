import { z } from 'zod';
import { BaseContractSchema } from './common.js';

export const NotificationTypeSchema = z.enum([
  'JOB_STARTED',
  'STAGE_COMPLETED',
  'JOB_COMPLETED',
  'JOB_FAILED'
]);

export const NotificationSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  type: NotificationTypeSchema,
  title: z.string().min(1),
  message: z.string().min(1),
  timestamp: z.string().datetime()
});

export type NotificationType = z.infer<typeof NotificationTypeSchema>;
export type Notification = z.infer<typeof NotificationSchema>;
