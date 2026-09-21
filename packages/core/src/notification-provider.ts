import { DurableNotificationPayload, DurableNotificationPayloadSchema } from '@watchware/contracts';

export interface NotificationProvider {
  readonly name: string;
  sendNotification(payload: DurableNotificationPayload): Promise<boolean>;
}

export class LocalDevelopmentNotificationAdapter implements NotificationProvider {
  public readonly name = 'LocalDevelopmentNotificationAdapter';
  private sentNotifications = new Map<string, DurableNotificationPayload>();

  public async sendNotification(payload: DurableNotificationPayload): Promise<boolean> {
    const validated = DurableNotificationPayloadSchema.parse(payload);

    // Idempotency check: do not resend if idempotencyKey already dispatched
    if (this.sentNotifications.has(validated.idempotencyKey)) {
      return false;
    }

    this.sentNotifications.set(validated.idempotencyKey, validated);

    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Notification Engine] Dispatched ${validated.type} to user "${validated.recipientUserId}": ${validated.title}`);
      if (validated.sessionUrl) {
        console.log(`  🔗 Session Link: ${validated.sessionUrl}`);
      }
      if (validated.failureReason) {
        console.log(`  ⚠️ Failure Reason: ${validated.failureReason}`);
        console.log(`  💡 Actionable Fix: ${validated.actionableRecommendation}`);
      }
    }

    return true;
  }

  public getSentNotification(idempotencyKey: string): DurableNotificationPayload | undefined {
    return this.sentNotifications.get(idempotencyKey);
  }

  public clear(): void {
    this.sentNotifications.clear();
  }
}
