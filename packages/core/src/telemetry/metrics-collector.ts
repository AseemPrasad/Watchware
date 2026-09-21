import { z } from 'zod';

export const TelemetryMetricsSchema = z.object({
  requestLatencyMs: z.array(z.number()),
  jobDurationMs: z.array(z.number()),
  stageDurationMs: z.record(z.array(z.number())),
  queueDepth: z.number().int().min(0),
  retryCount: z.number().int().min(0),
  parserFailures: z.number().int().min(0),
  llmLatencyMs: z.array(z.number()),
  llmTokenUsage: z.object({
    promptTokens: z.number().int().min(0),
    completionTokens: z.number().int().min(0),
    totalTokens: z.number().int().min(0)
  }),
  semanticValidationFailures: z.number().int().min(0),
  renderingDurationMs: z.array(z.number()),
  ttsDurationMs: z.array(z.number()),
  assetFailures: z.number().int().min(0),
  publicationFailures: z.number().int().min(0),
  notificationFailures: z.number().int().min(0)
});
export type TelemetryMetrics = z.infer<typeof TelemetryMetricsSchema>;

export class MetricsCollector {
  private static instance: MetricsCollector;

  private requestLatencies: number[] = [];
  private jobDurations: number[] = [];
  private stageDurations: Map<string, number[]> = new Map();
  private queueDepthCount = 0;
  private retriesCount = 0;
  private parserFailuresCount = 0;
  private llmLatencies: number[] = [];
  private promptTokensCount = 0;
  private completionTokensCount = 0;
  private semanticValidationFailuresCount = 0;
  private renderingDurations: number[] = [];
  private ttsDurations: number[] = [];
  private assetFailuresCount = 0;
  private publicationFailuresCount = 0;
  private notificationFailuresCount = 0;

  public static getInstance(): MetricsCollector {
    if (!MetricsCollector.instance) {
      MetricsCollector.instance = new MetricsCollector();
    }
    return MetricsCollector.instance;
  }

  public recordRequestLatency(ms: number) {
    this.requestLatencies.push(ms);
  }

  public recordJobDuration(ms: number) {
    this.jobDurations.push(ms);
  }

  public recordStageDuration(stage: string, ms: number) {
    const list = this.stageDurations.get(stage) || [];
    list.push(ms);
    this.stageDurations.set(stage, list);
  }

  public setQueueDepth(depth: number) {
    this.queueDepthCount = depth;
  }

  public incrementRetryCount() {
    this.retriesCount++;
  }

  public incrementParserFailure() {
    this.parserFailuresCount++;
  }

  public recordLlmUsage(latencyMs: number, promptTokens: number = 0, completionTokens: number = 0) {
    this.llmLatencies.push(latencyMs);
    this.promptTokensCount += promptTokens;
    this.completionTokensCount += completionTokens;
  }

  public incrementSemanticValidationFailure() {
    this.semanticValidationFailuresCount++;
  }

  public recordRenderingDuration(ms: number) {
    this.renderingDurations.push(ms);
  }

  public recordTtsDuration(ms: number) {
    this.ttsDurations.push(ms);
  }

  public incrementAssetFailure() {
    this.assetFailuresCount++;
  }

  public incrementPublicationFailure() {
    this.publicationFailuresCount++;
  }

  public incrementNotificationFailure() {
    this.notificationFailuresCount++;
  }

  public getSnapshot(): TelemetryMetrics {
    const stageObj: Record<string, number[]> = {};
    for (const [k, v] of this.stageDurations.entries()) {
      stageObj[k] = v;
    }

    return {
      requestLatencyMs: [...this.requestLatencies],
      jobDurationMs: [...this.jobDurations],
      stageDurationMs: stageObj,
      queueDepth: this.queueDepthCount,
      retryCount: this.retriesCount,
      parserFailures: this.parserFailuresCount,
      llmLatencyMs: [...this.llmLatencies],
      llmTokenUsage: {
        promptTokens: this.promptTokensCount,
        completionTokens: this.completionTokensCount,
        totalTokens: this.promptTokensCount + this.completionTokensCount
      },
      semanticValidationFailures: this.semanticValidationFailuresCount,
      renderingDurationMs: [...this.renderingDurations],
      ttsDurationMs: [...this.ttsDurations],
      assetFailures: this.assetFailuresCount,
      publicationFailures: this.publicationFailuresCount,
      notificationFailures: this.notificationFailuresCount
    };
  }

  public reset() {
    this.requestLatencies = [];
    this.jobDurations = [];
    this.stageDurations.clear();
    this.queueDepthCount = 0;
    this.retriesCount = 0;
    this.parserFailuresCount = 0;
    this.llmLatencies = [];
    this.promptTokensCount = 0;
    this.completionTokensCount = 0;
    this.semanticValidationFailuresCount = 0;
    this.renderingDurations = [];
    this.ttsDurations = [];
    this.assetFailuresCount = 0;
    this.publicationFailuresCount = 0;
    this.notificationFailuresCount = 0;
  }
}
