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

export const DurableNotificationPayloadSchema = z.object({
  idempotencyKey: z.string().min(1),
  jobId: z.string().uuid(),
  sessionId: z.string().uuid().optional(),
  type: z.enum(['ANALYSIS_READY', 'ANALYSIS_FAILED']),
  recipientUserId: z.string().min(1),
  title: z.string().min(1),
  sessionUrl: z.string().url().optional(),
  failureReason: z.string().optional(),
  actionableRecommendation: z.string().optional(),
  createdAt: z.string().datetime()
});

export type NotificationType = z.infer<typeof NotificationTypeSchema>;
export type Notification = z.infer<typeof NotificationSchema>;
export type DurableNotificationPayload = z.infer<typeof DurableNotificationPayloadSchema>;

