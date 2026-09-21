import {
  SemanticAnalysisRequest,
  SemanticAnalysisResponse,
  SemanticMetadata,
  SemanticProvider
} from './provider-interface.js';
import { PromptSanitizer } from './prompt-sanitizer.js';

export interface MockSemanticProviderOptions {
  providerName?: string;
  modelName?: string;
  modelVersion?: string;
  mockResponse?: Record<string, unknown>;
  simulateTimeout?: boolean;
}

export class MockSemanticProvider implements SemanticProvider {
  public providerName: string;
  public modelName: string;
  public modelVersion?: string;

  private sanitizer = new PromptSanitizer();
  private mockResponse?: Record<string, unknown>;
  private simulateTimeout: boolean;
  private cache = new Map<string, SemanticAnalysisResponse>();

  constructor(options: MockSemanticProviderOptions = {}) {
    this.providerName = options.providerName || 'mock-provider';
    this.modelName = options.modelName || 'mock-model-v1';
    this.modelVersion = options.modelVersion || '1.0.0';
    this.mockResponse = options.mockResponse;
    this.simulateTimeout = options.simulateTimeout ?? false;
  }

  public setMockResponse(response: Record<string, unknown>): void {
    this.mockResponse = response;
  }

  public async analyze(request: SemanticAnalysisRequest): Promise<SemanticAnalysisResponse> {
    return this.processRequest(request, 'ANALYZE_DOMAIN');
  }

  public async synthesize(request: SemanticAnalysisRequest): Promise<SemanticAnalysisResponse> {
    return this.processRequest(request, 'SYNTHESIZE_CONCEPTS');
  }

  public async explain(request: SemanticAnalysisRequest): Promise<SemanticAnalysisResponse> {
    return this.processRequest(request, 'EXPLAIN_BEHAVIOR');
  }

  public async generateQuestions(request: SemanticAnalysisRequest): Promise<SemanticAnalysisResponse> {
    return this.processRequest(request, 'GENERATE_QUESTIONS');
  }

  private async processRequest(
    request: SemanticAnalysisRequest,
    task: string
  ): Promise<SemanticAnalysisResponse> {
    if (this.simulateTimeout) {
      throw new Error(`[SemanticProviderError] Request timed out after ${request.timeoutMs}ms`);
    }

    const stringifiedInput = JSON.stringify(request.structuredInput);
    const sanitizedInput = this.sanitizer.sanitizeUntrustedContent(stringifiedInput);
    const inputHash = this.sanitizer.computeHash(sanitizedInput);

    const cacheKey = `${this.providerName}:${this.modelName}:${request.promptVersion}:${inputHash}:${task}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const payload = this.mockResponse || {
      concepts: [
        {
          name: 'Order',
          description: 'Order appears to represent a customer purchase because it is persisted in the orders table and is created through POST /orders.',
          relatedEntities: ['src/controllers/order-controller.ts:OrderController:5'],
          relatedFlows: ['flow-POST /orders'],
          confidence: 'VERIFIED'
        }
      ]
    };

    const outputHash = this.sanitizer.computeHash(JSON.stringify(payload));

    const metadata: SemanticMetadata = {
      provider: this.providerName,
      model: this.modelName,
      modelVersion: this.modelVersion,
      promptVersion: request.promptVersion || '1.0.0',
      inputArtifactHash: inputHash,
      outputHash,
      timestamp: new Date().toISOString(),
      tokensUsed: 128,
      estimatedCostUsd: 0.0002
    };

    const response: SemanticAnalysisResponse = {
      success: true,
      result: payload,
      metadata,
      rawPrompt: sanitizedInput,
      warnings: []
    };

    this.cache.set(cacheKey, response);
    return response;
  }
}
