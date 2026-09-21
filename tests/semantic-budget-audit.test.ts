import { describe, it, expect } from 'vitest';
import { SemanticBudgetManager, SemanticBudgetExceededError } from '../packages/semantic/src/semantic-budget-manager.js';
import { MockSemanticProvider } from '../packages/semantic/src/mock-semantic-provider.js';
import { SemanticAnalysisRequest } from '../packages/semantic/src/provider-interface.js';

describe('LLM Audit & Semantic Budget Mechanism Suite', () => {
  it('deduplicates identical requests using content-hash caching', async () => {
    const provider = new MockSemanticProvider();
    const budgetManager = new SemanticBudgetManager();

    const req: SemanticAnalysisRequest = {
      task: 'SYNTHESIZE_CONCEPTS',
      structuredInput: { repo: 'https://github.com/watchware/demo', moduleCount: 5 },
      promptVersion: '1.0.0',
      timeoutMs: 10000,
      maxTokens: 512
    };

    const res1 = await budgetManager.executeBudgetedTask(provider, req);
    const res2 = await budgetManager.executeBudgetedTask(provider, req);

    expect(res1.metadata.inputArtifactHash).toBe(res2.metadata.inputArtifactHash);
    expect(budgetManager.getUsageSummary().totalCalls).toBe(1); // Second request served from content-hash cache
  });

  it('enforces maximum call budget per job', async () => {
    const provider = new MockSemanticProvider();
    const budgetManager = new SemanticBudgetManager({
      maxPromptTokensPerJob: 10000,
      maxCallsPerJob: 2,
      maxTokensPerRequest: 512
    });

    const req1: SemanticAnalysisRequest = {
      task: 'SYNTHESIZE_CONCEPTS',
      structuredInput: { id: 1 },
      promptVersion: '1.0.0',
      timeoutMs: 10000,
      maxTokens: 512
    };
    const req2: SemanticAnalysisRequest = {
      task: 'SYNTHESIZE_CONCEPTS',
      structuredInput: { id: 2 },
      promptVersion: '1.0.0',
      timeoutMs: 10000,
      maxTokens: 512
    };
    const req3: SemanticAnalysisRequest = {
      task: 'SYNTHESIZE_CONCEPTS',
      structuredInput: { id: 3 },
      promptVersion: '1.0.0',
      timeoutMs: 10000,
      maxTokens: 512
    };

    await budgetManager.executeBudgetedTask(provider, req1);
    await budgetManager.executeBudgetedTask(provider, req2);

    await expect(budgetManager.executeBudgetedTask(provider, req3)).rejects.toThrow(SemanticBudgetExceededError);
  });

  it('enforces maximum token budget per job', async () => {
    const provider = new MockSemanticProvider();
    const budgetManager = new SemanticBudgetManager({
      maxPromptTokensPerJob: 20, // Very small token budget
      maxCallsPerJob: 10,
      maxTokensPerRequest: 512
    });

    const largeReq: SemanticAnalysisRequest = {
      task: 'SYNTHESIZE_CONCEPTS',
      structuredInput: { largePayload: 'A'.repeat(500) },
      promptVersion: '1.0.0',
      timeoutMs: 10000,
      maxTokens: 512
    };

    await expect(budgetManager.executeBudgetedTask(provider, largeReq)).rejects.toThrow(SemanticBudgetExceededError);
  });
});
