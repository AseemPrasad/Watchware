import { createHash } from 'crypto';

export interface CorrelationContext {
  correlationId: string;
  jobId: string;
  snapshotId: string;
  currentStage?: string;
}

export class CorrelationTracer {
  public static generateCorrelationId(prefix: string = 'req'): string {
    const randomHex = Math.random().toString(36).substring(2, 10);
    const hash = createHash('sha256').update(`${Date.now()}-${randomHex}`).digest('hex').substring(0, 12);
    return `${prefix}-${hash}`;
  }

  public static formatTraceMessage(ctx: CorrelationContext, action: string, detail?: string): string {
    const stageStr = ctx.currentStage ? ` [Stage: ${ctx.currentStage}]` : '';
    const detailStr = detail ? ` - ${detail}` : '';
    return `[Trace: ${ctx.correlationId}] [Job: ${ctx.jobId}] [Snapshot: ${ctx.snapshotId}]${stageStr} ${action}${detailStr}`;
  }
}
