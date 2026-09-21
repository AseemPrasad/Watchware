import {
  SemanticAnalysisRequest,
  SemanticAnalysisResponse,
  SemanticMetadata,
  SemanticProvider
} from './provider-interface.js';
import { PromptSanitizer } from './prompt-sanitizer.js';
export interface TelemetryRecordCallback {
  recordLlmUsage(latencyMs: number, promptTokens?: number, completionTokens?: number): void;
}

export interface SemanticBudgetConfig {
  maxPromptTokensPerJob: number;
  maxCallsPerJob: number;
  maxTokensPerRequest: number;
}

export class SemanticBudgetExceededError extends Error {
  constructor(message: string) {
    super(`[SemanticBudgetExceededError] ${message}`);
    this.name = 'SemanticBudgetExceededError';
  }
}

/**
  Audit & Semantic Budget Manager
  Tracks prompt context sizes, token usage, deduplication, content-hash caching,
  and enforces strict LLM budget limits so large repositories never trigger uncontrolled LLM calls.
 */
export class SemanticBudgetManager {
  private promptTokensUsed = 0;
  private completionTokensUsed = 0;
  private totalCalls = 0;
  private cache = new Map<string, SemanticAnalysisResponse>();
  private sanitizer = new PromptSanitizer();

  constructor(
    public config: SemanticBudgetConfig = {
      maxPromptTokensPerJob: 50000,
      maxCallsPerJob: 20,
      maxTokensPerRequest: 2048
    }
  ) {}

  public resetBudget(): void {
    this.promptTokensUsed = 0;
    this.completionTokensUsed = 0;
    this.totalCalls = 0;
  }

  public getUsageSummary() {
    return {
      promptTokensUsed: this.promptTokensUsed,
      completionTokensUsed: this.completionTokensUsed,
      totalTokensUsed: this.promptTokensUsed + this.completionTokensUsed,
      totalCalls: this.totalCalls,
      remainingPromptTokens: Math.max(0, this.config.maxPromptTokensPerJob - this.promptTokensUsed),
      remainingCalls: Math.max(0, this.config.maxCallsPerJob - this.totalCalls)
    };
  }

  public async executeBudgetedTask(
    provider: SemanticProvider,
    request: SemanticAnalysisRequest,
    options?: { forceBypassCache?: boolean; telemetryCallback?: TelemetryRecordCallback }
  ): Promise<SemanticAnalysisResponse> {
    // 1. Enforce max calls limit
    if (this.totalCalls >= this.config.maxCallsPerJob) {
      throw new SemanticBudgetExceededError(
        `Job call limit of ${this.config.maxCallsPerJob} LLM requests exceeded.`
      );
    }

    // 2. Prepare structured data & compute content hash
    const stringifiedInput = JSON.stringify(request.structuredInput);
    const sanitizedInput = this.sanitizer.sanitizeUntrustedContent(stringifiedInput);
    const inputHash = this.sanitizer.computeHash(sanitizedInput);
    const cacheKey = `${provider.providerName}:${provider.modelName}:${request.promptVersion}:${inputHash}:${request.task}`;

    // 3. Content-Hash Caching & Deduplication
    if (!options?.forceBypassCache && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    // 4. Estimate token usage (4 chars per token average approximation)
    const estimatedInputTokens = Math.ceil(sanitizedInput.length / 4);
    if (this.promptTokensUsed + estimatedInputTokens > this.config.maxPromptTokensPerJob) {
      throw new SemanticBudgetExceededError(
        `Job prompt token budget limit (${this.config.maxPromptTokensPerJob} tokens) would be exceeded by request (${estimatedInputTokens} tokens).`
      );
    }

    // 5. Execute Provider Call
    const startTime = Date.now();
    const response = await provider.analyze(request);
    const latencyMs = Date.now() - startTime;

    // 6. Token Accounting & Telemetry Update
    const promptTokens = response.metadata.tokensUsed ?? estimatedInputTokens;
    const completionTokens = Math.ceil(JSON.stringify(response.result).length / 4);

    this.promptTokensUsed += promptTokens;
    this.completionTokensUsed += completionTokens;
    this.totalCalls++;

    if (options?.telemetryCallback) {
      options.telemetryCallback.recordLlmUsage(latencyMs, promptTokens, completionTokens);
    }

    // 7. Store in Cache
    this.cache.set(cacheKey, response);
    return response;
  }
}
