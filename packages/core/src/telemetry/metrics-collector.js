"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsCollector = exports.TelemetryMetricsSchema = void 0;
const zod_1 = require("zod");
exports.TelemetryMetricsSchema = zod_1.z.object({
    requestLatencyMs: zod_1.z.array(zod_1.z.number()),
    jobDurationMs: zod_1.z.array(zod_1.z.number()),
    stageDurationMs: zod_1.z.record(zod_1.z.array(zod_1.z.number())),
    queueDepth: zod_1.z.number().int().min(0),
    retryCount: zod_1.z.number().int().min(0),
    parserFailures: zod_1.z.number().int().min(0),
    llmLatencyMs: zod_1.z.array(zod_1.z.number()),
    llmTokenUsage: zod_1.z.object({
        promptTokens: zod_1.z.number().int().min(0),
        completionTokens: zod_1.z.number().int().min(0),
        totalTokens: zod_1.z.number().int().min(0)
    }),
    semanticValidationFailures: zod_1.z.number().int().min(0),
    renderingDurationMs: zod_1.z.array(zod_1.z.number()),
    ttsDurationMs: zod_1.z.array(zod_1.z.number()),
    assetFailures: zod_1.z.number().int().min(0),
    publicationFailures: zod_1.z.number().int().min(0),
    notificationFailures: zod_1.z.number().int().min(0)
});
class MetricsCollector {
    static instance;
    requestLatencies = [];
    jobDurations = [];
    stageDurations = new Map();
    queueDepthCount = 0;
    retriesCount = 0;
    parserFailuresCount = 0;
    llmLatencies = [];
    promptTokensCount = 0;
    completionTokensCount = 0;
    semanticValidationFailuresCount = 0;
    renderingDurations = [];
    ttsDurations = [];
    assetFailuresCount = 0;
    publicationFailuresCount = 0;
    notificationFailuresCount = 0;
    static getInstance() {
        if (!MetricsCollector.instance) {
            MetricsCollector.instance = new MetricsCollector();
        }
        return MetricsCollector.instance;
    }
    recordRequestLatency(ms) {
        this.requestLatencies.push(ms);
    }
    recordJobDuration(ms) {
        this.jobDurations.push(ms);
    }
    recordStageDuration(stage, ms) {
        const list = this.stageDurations.get(stage) || [];
        list.push(ms);
        this.stageDurations.set(stage, list);
    }
    setQueueDepth(depth) {
        this.queueDepthCount = depth;
    }
    incrementRetryCount() {
        this.retriesCount++;
    }
    incrementParserFailure() {
        this.parserFailuresCount++;
    }
    recordLlmUsage(latencyMs, promptTokens = 0, completionTokens = 0) {
        this.llmLatencies.push(latencyMs);
        this.promptTokensCount += promptTokens;
        this.completionTokensCount += completionTokens;
    }
    incrementSemanticValidationFailure() {
        this.semanticValidationFailuresCount++;
    }
    recordRenderingDuration(ms) {
        this.renderingDurations.push(ms);
    }
    recordTtsDuration(ms) {
        this.ttsDurations.push(ms);
    }
    incrementAssetFailure() {
        this.assetFailuresCount++;
    }
    incrementPublicationFailure() {
        this.publicationFailuresCount++;
    }
    incrementNotificationFailure() {
        this.notificationFailuresCount++;
    }
    getSnapshot() {
        const stageObj = {};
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
    reset() {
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
exports.MetricsCollector = MetricsCollector;
