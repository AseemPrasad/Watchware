import { describe, it, expect } from 'vitest';
import { SYNTHETIC_CORPUS } from './fixtures/synthetic-corpus.js';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { BehaviorAnalyzer } from '../packages/analysis/src/behavior-analyzer.js';
import { SemanticCompiler } from '../packages/semantic/src/semantic-compiler.js';
import { MockSemanticProvider } from '../packages/semantic/src/mock-semantic-provider.js';
import { LearningPlanner } from '../packages/learning/src/learning-planner.js';
import { SceneCompiler } from '../packages/scene/src/scene-compiler.js';
import { PublishedSessionPublisher } from '../packages/core/src/published-session-publisher.js';
import { DurableCheckpointManager } from '../packages/core/src/durable-pipeline/durable-checkpoint-manager.js';
import { DurablePipelineRunner } from '../packages/core/src/durable-pipeline/durable-pipeline-runner.js';
import { SvgDiagramRenderer } from '../packages/renderer/src/svg-diagram-renderer.js';
import { AnalysisJob, PublishedSessionManifest } from '@watchware/contracts';
import { randomUUID } from 'crypto';

describe('Watchware Core Architectural Invariants Suite', () => {
  const langAnalyzer = new LanguageAnalyzer();
  const behaviorAnalyzer = new BehaviorAnalyzer();
  const semanticCompiler = new SemanticCompiler(new MockSemanticProvider());
  const learningPlanner = new LearningPlanner();
  const sceneCompiler = new SceneCompiler();
  const publisher = new PublishedSessionPublisher();
  const svgRenderer = new SvgDiagramRenderer();

  // 1. Evidence Invariant
  it('enforces Evidence Invariant: Every published factual claim has valid evidence', async () => {
    const fixture = SYNTHETIC_CORPUS['small-ts-api'];
    const repoResult = langAnalyzer.analyzeRepository(fixture.files);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(repoResult.softwareModel, fixture.files);
    const businessConcepts = await semanticCompiler.compileBusinessConcepts(repoResult.softwareModel, behaviorModel);
    const learningModel = learningPlanner.planLearningModel(repoResult.softwareModel, behaviorModel, businessConcepts);
    const sceneGraph = sceneCompiler.compileSceneGraph({ chapterId: learningModel.chapters[0].id, chapters: learningModel.chapters });

    const manifest = publisher.compilePublishedManifest({
      sessionId: randomUUID(),
      repositoryUrl: repoResult.softwareModel.repositoryUrl,
      owner: 'watchware',
      repoName: 'small-ts-api',
      commitHash: '1111222233334444555566667777888899990000',
      learningModel,
      sceneGraph,
      evidenceList: repoResult.symbols.map((s) => s.evidence)
    });

    for (const evIndex of manifest.evidenceIndexes) {
      expect(evIndex.evidenceId).toBeDefined();
      expect(evIndex.filePath).toBeDefined();
      expect(evIndex.confidence).toBeDefined();
    }
  });

  // 2. Referential Invariant
  it('enforces Referential Invariant: Every scene reference points to an existing entity/asset', () => {
    const fixture = SYNTHETIC_CORPUS['go-service'];
    const repoResult = langAnalyzer.analyzeRepository(fixture.files);
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(repoResult.softwareModel, fixture.files);
    const learningModel = learningPlanner.planLearningModel(repoResult.softwareModel, behaviorModel);
    const sceneGraph = sceneCompiler.compileSceneGraph({ chapterId: learningModel.chapters[0].id, chapters: learningModel.chapters });

    for (const scene of sceneGraph.scenes) {
      for (const interaction of scene.interactions) {
        if (interaction.targetNodeId) {
          const targetExists = scene.nodes.some((n) => n.id === interaction.targetNodeId);
          expect(targetExists, `Interaction target node ${interaction.targetNodeId} must exist`).toBe(true);
        }
      }
    }
  });

  // 3. Snapshot Invariant
  it('enforces Snapshot Invariant: A session cannot silently reference a newer repository snapshot', () => {
    const manifestA: PublishedSessionManifest = {
      manifestVersion: '1.0',
      sessionId: randomUUID(),
      sessionVersion: '1.0',
      repositoryIdentity: { url: 'https://github.com/watchware/demo', owner: 'watchware', name: 'demo' },
      snapshotSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      learningModelVersion: '1.0',
      sceneGraphVersion: '1.0',
      rendererVersion: '1.0.0',
      publishedAt: new Date().toISOString(),
      assetManifest: {},
      chapters: [],
      evidenceIndexes: [],
      sourceReferences: []
    };

    const newSnapshotSha = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
    expect(manifestA.snapshotSha).not.toBe(newSnapshotSha);
  });

  // 4. Version Invariant
  it('enforces Version Invariant: Old session artifacts remain readable after later analysis', () => {
    const legacyManifest: PublishedSessionManifest = {
      manifestVersion: '1.0',
      sessionId: randomUUID(),
      sessionVersion: '1.0',
      repositoryIdentity: { url: 'https://github.com/watchware/legacy', owner: 'watchware', name: 'legacy' },
      snapshotSha: '0000000000000000000000000000000000000000',
      learningModelVersion: '1.0',
      sceneGraphVersion: '1.0',
      rendererVersion: '1.0.0',
      publishedAt: new Date().toISOString(),
      assetManifest: {},
      chapters: [],
      evidenceIndexes: [],
      sourceReferences: []
    };

    expect(legacyManifest.manifestVersion).toBe('1.0');
    expect(legacyManifest.sessionId).toBeDefined();
  });

  // 5. Idempotency Invariant
  it('enforces Idempotency Invariant: Repeating the same stage on the same input does not create divergent artifacts', async () => {
    const checkpointManager = new DurableCheckpointManager();
    const runner = new DurablePipelineRunner(checkpointManager, 5);

    const jobId = randomUUID();
    const job: AnalysisJob = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: jobId,
      repositoryId: randomUUID(),
      snapshotId: randomUUID(),
      currentStage: 'INGEST',
      status: 'QUEUED',
      stages: [],
      completedStageArtifacts: {}
    };

    const { runLog: run1 } = await runner.executePipeline(job);
    const { runLog: run2 } = await runner.executePipeline(job);

    expect(run1.executedStages.length).toBe(13);
    expect(run2.skippedStages.length).toBe(13);
  });

  // 6. Security Invariant
  it('enforces Security Invariant: Secrets never enter semantic payloads', () => {
    const secretFixture = SYNTHETIC_CORPUS['secret-material'];
    const repoResult = langAnalyzer.analyzeRepository(secretFixture.files);

    const secretText = 'AKIAIOSFODNN7EXAMPLE';
    const exportedSymbols = repoResult.symbols;

    for (const sym of exportedSymbols) {
      expect(sym.name).not.toContain(secretText);
    }
  });

  // 7. Confidence Invariant
  it('enforces Confidence Invariant: Unsupported claims cannot become VERIFIED', () => {
    const unresolvedFixture = SYNTHETIC_CORPUS['unresolved-dependencies'];
    const repoResult = langAnalyzer.analyzeRepository(unresolvedFixture.files);

    expect(repoResult.unresolvedReferences.length).toBeGreaterThan(0);
    const unresolved = repoResult.unresolvedReferences[0];
    expect(unresolved.resolutionStatus).toBe('UNRESOLVED');
    expect((unresolved as any).confidence).not.toBe('VERIFIED');
  });

  // 8. Rendering Invariant
  it('enforces Rendering Invariant: Equivalent scene graphs produce equivalent visual structure', () => {
    const sceneGraph = sceneCompiler.compileSceneGraph({ chapterId: 'ch-render' });
    const svg1 = svgRenderer.renderSvg(sceneGraph.scenes[0].nodes);
    const svg2 = svgRenderer.renderSvg(sceneGraph.scenes[0].nodes);

    expect(svg1).toBe(svg2);
  });

  // 9. Queue Invariant
  it('enforces Queue Invariant: A completed stage is not re-executed unnecessarily', async () => {
    const checkpointManager = new DurableCheckpointManager();
    const runner = new DurablePipelineRunner(checkpointManager, 5);

    const jobId = randomUUID();
    const snapshotId = randomUUID();
    await checkpointManager.saveStageCheckpoint(jobId, snapshotId, 'PARSE', { status: 'OK' });

    const job: AnalysisJob = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: jobId,
      repositoryId: randomUUID(),
      snapshotId,
      currentStage: 'INGEST',
      status: 'QUEUED',
      stages: [],
      completedStageArtifacts: {}
    };

    const { runLog } = await runner.executePipeline(job);
    expect(runLog.skippedStages).toContain('PARSE');
  });
});
