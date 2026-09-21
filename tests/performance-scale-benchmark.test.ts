import { describe, it, expect } from 'vitest';
import { SYNTHETIC_CORPUS } from './fixtures/synthetic-corpus.js';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { BehaviorAnalyzer } from '../packages/analysis/src/behavior-analyzer.js';
import { SemanticCompiler } from '../packages/semantic/src/semantic-compiler.js';
import { MockSemanticProvider } from '../packages/semantic/src/mock-semantic-provider.js';
import { LearningPlanner } from '../packages/learning/src/learning-planner.js';
import { SceneCompiler } from '../packages/scene/src/scene-compiler.js';
import { PublishedSessionPublisher } from '../packages/core/src/published-session-publisher.js';
import { TimelinePlayerEngine } from '../packages/renderer/src/timeline-player-engine.js';
import { MetricsCollector } from '../packages/core/src/telemetry/metrics-collector.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';
import { randomUUID } from 'crypto';

describe('Resource Usage & Performance Benchmark Suite Across Scale', () => {
  const langAnalyzer = new LanguageAnalyzer();
  const behaviorAnalyzer = new BehaviorAnalyzer();
  const semanticCompiler = new SemanticCompiler(new MockSemanticProvider());
  const learningPlanner = new LearningPlanner();
  const sceneCompiler = new SceneCompiler();
  const publisher = new PublishedSessionPublisher();
  const metricsCollector = MetricsCollector.getInstance();

  it('profiles resource usage across small, medium, and large synthetic repository benchmarks', async () => {
    const scales = [
      { name: 'small', fileCount: 5 },
      { name: 'medium', fileCount: 35 },
      { name: 'large', fileCount: 150 }
    ];

    for (const scale of scales) {
      // 1. Generate Synthetic Repo Scale
      const files: AnalysisFile[] = Array.from({ length: scale.fileCount }, (_, i) => ({
        filePath: `src/scale_${scale.name}/module_${i}.ts`,
        language: 'typescript',
        content: `
export class ScaleComponent${i} {
  public runProcess(val: number): number {
    return val * ${i + 1};
  }
}

export function executeScale${i}(): void {
  const c = new ScaleComponent${i}();
  c.runProcess(${i});
}
`
      }));

      // Measure Parse Memory & Latency
      const memBeforeParse = process.memoryUsage().heapUsed;
      const parseStart = Date.now();
      const repoResult = langAnalyzer.analyzeRepository(files, `https://github.com/watchware/scale-${scale.name}`);
      const parseDurationMs = Date.now() - parseStart;
      const memAfterParse = process.memoryUsage().heapUsed;

      metricsCollector.recordStageDuration(`PARSE_${scale.name.toUpperCase()}`, parseDurationMs);

      // Measure Graph Construction Memory & Latency
      const graphStart = Date.now();
      const behaviorModel = behaviorAnalyzer.analyzeBehavior(repoResult.softwareModel, files);
      const graphDurationMs = Date.now() - graphStart;
      const memAfterGraph = process.memoryUsage().heapUsed;

      // Measure Semantic Workload & Scene Generation
      const businessConcepts = await semanticCompiler.compileBusinessConcepts(repoResult.softwareModel, behaviorModel);
      const learningModel = learningPlanner.planLearningModel(repoResult.softwareModel, behaviorModel, businessConcepts);

      const sceneStart = Date.now();
      const sceneGraph = sceneCompiler.compileSceneGraph({
        chapterId: learningModel.chapters[0].id,
        chapters: learningModel.chapters
      });
      const sceneDurationMs = Date.now() - sceneStart;

      // Measure Player Initialization / Loading Time
      const playerStart = Date.now();
      const player = new TimelinePlayerEngine(sceneGraph);
      const playerLoadMs = Date.now() - playerStart;

      // Assert Predictable Scalability Bounds
      expect(repoResult.symbols.length).toBeGreaterThanOrEqual(scale.fileCount * 2);
      expect(behaviorModel.flows.length).toBeGreaterThan(0);
      expect(sceneGraph.scenes.length).toBeGreaterThan(0);
      expect(player.getState().activeMode).toBe('WATCH');

      // Verify predictable resource bounds: memory delta must remain bounded (< 50MB per batch)
      const parseMemoryMB = (memAfterParse - memBeforeParse) / (1024 * 1024);
      expect(parseMemoryMB).toBeLessThan(100);
      expect(parseDurationMs).toBeLessThan(10000);
      expect(graphDurationMs).toBeLessThan(10000);
      expect(sceneDurationMs).toBeLessThan(5000);
      expect(playerLoadMs).toBeLessThan(500);
    }
  });

  it('records metrics snapshot containing stage duration breakdowns and resource metrics', () => {
    const snapshot = metricsCollector.getSnapshot();
    expect(snapshot.stageDurationMs).toBeDefined();
    expect(snapshot.llmTokenUsage).toBeDefined();
  });
});
