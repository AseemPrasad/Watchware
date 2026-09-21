import { describe, it, expect } from 'vitest';
import { TypeScriptParser, RepositoryFileIndexer } from '../packages/analysis/src/index.js';
import { CheckpointManager, InMemoryCheckpointStore, SoftwareModelCompiler } from '../packages/core/src/index.js';

describe('Watchware Analysis Engine & Pipeline Orchestration', () => {
  it('detects languages and filters ignored paths', () => {
    const indexer = new RepositoryFileIndexer();
    expect(indexer.detectLanguage('src/app.ts')).toBe('typescript');
    expect(indexer.detectLanguage('main.py')).toBe('python');
    expect(indexer.shouldIgnore('node_modules/express/index.js')).toBe(true);
    expect(indexer.shouldIgnore('src/index.ts')).toBe(false);
  });

  it('extracts exported symbols with evidence from TypeScript files', async () => {
    const parser = new TypeScriptParser();
    const sampleCode = `
export function computeMetrics(val: number) {
  return val * 2;
}

export class PipelineWorker {
  run() {}
}
`;
    const file = {
      filePath: 'src/worker.ts',
      content: sampleCode,
      language: 'typescript'
    };

    const result = await parser.parseFile(file, 'https://github.com/example/repo', 'head123');

    expect(result.symbols.length).toBe(2);
    expect(result.symbols[0].name).toBe('computeMetrics');
    expect(result.symbols[0].kind).toBe('FUNCTION');
    expect(result.symbols[0].confidence).toBe('VERIFIED');
    expect(result.symbols[0].evidence.filePath).toBe('src/worker.ts');

    expect(result.symbols[1].name).toBe('PipelineWorker');
    expect(result.symbols[1].kind).toBe('CLASS');
  });

  it('compiles a valid SoftwareModel from parsed file analysis', async () => {
    const compiler = new SoftwareModelCompiler();
    const parser = new TypeScriptParser();

    const files = [
      {
        filePath: 'src/service.ts',
        content: 'export function startService() { return true; }',
        language: 'typescript'
      }
    ];

    const model = await compiler.compileModel({
      repositoryUrl: 'https://github.com/example/repo',
      commitHash: 'commit123',
      files,
      parsers: [parser]
    });

    expect(model.version).toBe('1.0');
    expect(model.modules.length).toBe(1);
    expect(model.modules[0].symbols[0].name).toBe('startService');
  });

  it('persists pipeline job stage checkpoints accurately', async () => {
    const store = new InMemoryCheckpointStore();
    const manager = new CheckpointManager(store);

    const cp = await manager.recordStageCompletion(
      '550e8400-e29b-41d4-a716-446655440000',
      'https://github.com/example/repo',
      'hash123',
      'EVIDENCE_EXTRACTION',
      'SOFTWARE_MODEL_COMPILATION',
      '/storage/evidence.json'
    );

    expect(cp.completedStages).toContain('EVIDENCE_EXTRACTION');
    expect(cp.currentStage).toBe('SOFTWARE_MODEL_COMPILATION');
  });
});
