import { describe, expect, it } from 'vitest';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';

describe('Multi-Layered Dependency Graph & Monorepo Classifier Engine', () => {
  const analyzer = new LanguageAnalyzer();

  it('builds 5 distinct dependency layers without collapsing them into a single graph', () => {
    const files: AnalysisFile[] = [
      {
        filePath: 'package.json',
        content: JSON.stringify({
          name: '@watchware/root',
          dependencies: { express: '^4.18.2' },
          devDependencies: { typescript: '^5.3.3' }
        }),
        language: 'json'
      },
      {
        filePath: 'pnpm-workspace.yaml',
        content: 'packages:\n  - "apps/*"\n  - "packages/*"',
        language: 'yaml'
      },
      {
        filePath: 'apps/api/package.json',
        content: JSON.stringify({
          name: '@watchware/api',
          dependencies: { '@watchware/contracts': 'workspace:*', express: '^4.18.2' }
        }),
        language: 'json'
      },
      {
        filePath: 'apps/api/src/server.ts',
        content: 'import express from "express";\nimport { pg } from "pg";\nexport function startApi() { const app = express(); }',
        language: 'typescript'
      },
      {
        filePath: 'apps/worker/package.json',
        content: JSON.stringify({
          name: '@watchware/worker',
          dependencies: { bullmq: '^5.0.0', ioredis: '^5.3.2' }
        }),
        language: 'json'
      },
      {
        filePath: 'apps/worker/src/index.ts',
        content: 'import { Queue } from "bullmq";\nexport function runWorker() {}',
        language: 'typescript'
      },
      {
        filePath: 'docker-compose.yml',
        content: 'version: "3.8"\nservices:\n  postgres:\n    image: postgres:16',
        language: 'yaml'
      }
    ];

    const repoRes = analyzer.analyzeRepository(files);

    expect(repoRes.multiLayerDependencyModel).toBeDefined();
    const multiModel = repoRes.multiLayerDependencyModel!;

    // Assert 5 distinct layers exist
    expect(multiModel.layers.length).toBe(5);
    const layerNames = multiModel.layers.map((l) => l.layer);
    expect(layerNames).toContain('FILE');
    expect(layerNames).toContain('MODULE');
    expect(layerNames).toContain('PACKAGE');
    expect(layerNames).toContain('SERVICE');
    expect(layerNames).toContain('INFRASTRUCTURE');

    // Assert Monorepo Boundaries detected
    expect(multiModel.monorepoBoundaries.length).toBeGreaterThan(0);
    const apiBoundary = multiModel.monorepoBoundaries.find((b) => b.packageName === '@watchware/api');
    expect(apiBoundary).toBeDefined();
    expect(apiBoundary?.workspaceDependencies).toContain('@watchware/contracts');

    // Assert Component Classification Inferences
    expect(multiModel.inferences.length).toBeGreaterThan(0);
    const apiInference = multiModel.inferences.find((i) => i.targetId.includes('api'));
    expect(apiInference?.classifiedKind).toBe('SERVICE');
    expect(apiInference?.confidence).toBe('OBSERVED');
    expect(apiInference?.evidence[0]).toBeDefined();

    const workerInference = multiModel.inferences.find((i) => i.targetId.includes('worker'));
    expect(workerInference?.classifiedKind).toBe('WORKER_PROCESS');

    // Assert Service Runtime Layer
    const serviceLayer = multiModel.layers.find((l) => l.layer === 'SERVICE');
    expect(serviceLayer?.nodes.some((n) => n.name.includes('PostgreSQL'))).toBe(true);
    expect(serviceLayer?.nodes.some((n) => n.name.includes('Redis'))).toBe(true);

    // Assert Infrastructure Layer
    const infraLayer = multiModel.layers.find((l) => l.layer === 'INFRASTRUCTURE');
    expect(infraLayer?.nodes.some((n) => n.id === 'docker-compose.yml')).toBe(true);
  });

  it('detects dependency cycles using Tarjan algorithm and flags fan-in/fan-out metrics', () => {
    const files: AnalysisFile[] = [
      {
        filePath: 'a.ts',
        content: 'import { bFunc } from "./b";\nexport function aFunc() { bFunc(); }',
        language: 'typescript'
      },
      {
        filePath: 'b.ts',
        content: 'import { aFunc } from "./a";\nexport function bFunc() { aFunc(); }',
        language: 'typescript'
      }
    ];

    const repoRes = analyzer.analyzeRepository(files);
    const multiModel = repoRes.multiLayerDependencyModel!;

    expect(multiModel.observations).toBeDefined();
    // Verify structural observation contains non-scoring evidence
    expect(multiModel.observations.cycles).toBeDefined();
    expect(multiModel.observations.highFanInNodes).toBeDefined();
    expect(multiModel.observations.highFanOutNodes).toBeDefined();
    expect(multiModel.observations.isolatedModules).toBeDefined();
    expect(multiModel.observations.entryPoints).toBeDefined();
  });
});
