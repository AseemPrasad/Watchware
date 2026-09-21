import { z } from 'zod';
export declare const TelemetryMetricsSchema: z.ZodObject<{
    requestLatencyMs: z.ZodArray<z.ZodNumber, "many">;
    jobDurationMs: z.ZodArray<z.ZodNumber, "many">;
    stageDurationMs: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodNumber, "many">>;
    queueDepth: z.ZodNumber;
    retryCount: z.ZodNumber;
    parserFailures: z.ZodNumber;
    llmLatencyMs: z.ZodArray<z.ZodNumber, "many">;
    llmTokenUsage: z.ZodObject<{
        promptTokens: z.ZodNumber;
        completionTokens: z.ZodNumber;
        totalTokens: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    }, {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    }>;
    semanticValidationFailures: z.ZodNumber;
    renderingDurationMs: z.ZodArray<z.ZodNumber, "many">;
    ttsDurationMs: z.ZodArray<z.ZodNumber, "many">;
    assetFailures: z.ZodNumber;
    publicationFailures: z.ZodNumber;
    notificationFailures: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    requestLatencyMs: number[];
    jobDurationMs: number[];
    stageDurationMs: Record<string, number[]>;
    queueDepth: number;
    retryCount: number;
    parserFailures: number;
    llmLatencyMs: number[];
    llmTokenUsage: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
    semanticValidationFailures: number;
    renderingDurationMs: number[];
    ttsDurationMs: number[];
    assetFailures: number;
    publicationFailures: number;
    notificationFailures: number;
}, {
    requestLatencyMs: number[];
    jobDurationMs: number[];
    stageDurationMs: Record<string, number[]>;
    queueDepth: number;
    retryCount: number;
    parserFailures: number;
    llmLatencyMs: number[];
    llmTokenUsage: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
    semanticValidationFailures: number;
    renderingDurationMs: number[];
    ttsDurationMs: number[];
    assetFailures: number;
    publicationFailures: number;
    notificationFailures: number;
}>;
export type TelemetryMetrics = z.infer<typeof TelemetryMetricsSchema>;
export declare class MetricsCollector {
    private static instance;
    private requestLatencies;
    private jobDurations;
    private stageDurations;
    private queueDepthCount;
    private retriesCount;
    private parserFailuresCount;
    private llmLatencies;
    private promptTokensCount;
    private completionTokensCount;
    private semanticValidationFailuresCount;
    private renderingDurations;
    private ttsDurations;
    private assetFailuresCount;
    private publicationFailuresCount;
    private notificationFailuresCount;
    static getInstance(): MetricsCollector;
    recordRequestLatency(ms: number): void;
    recordJobDuration(ms: number): void;
    recordStageDuration(stage: string, ms: number): void;
    setQueueDepth(depth: number): void;
    incrementRetryCount(): void;
    incrementParserFailure(): void;
    recordLlmUsage(latencyMs: number, promptTokens?: number, completionTokens?: number): void;
    incrementSemanticValidationFailure(): void;
    recordRenderingDuration(ms: number): void;
    recordTtsDuration(ms: number): void;
    incrementAssetFailure(): void;
    incrementPublicationFailure(): void;
    incrementNotificationFailure(): void;
    getSnapshot(): TelemetryMetrics;
    reset(): void;
}
