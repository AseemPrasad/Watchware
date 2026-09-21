import { describe, it, expect, beforeEach } from 'vitest';
import { SYNTHETIC_CORPUS } from './fixtures/synthetic-corpus.js';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { BehaviorAnalyzer } from '../packages/analysis/src/behavior-analyzer.js';
import { SemanticCompiler } from '../packages/semantic/src/semantic-compiler.js';
import { MockSemanticProvider } from '../packages/semantic/src/mock-semantic-provider.js';
import { LearningPlanner } from '../packages/learning/src/learning-planner.js';
import { SceneCompiler as SceneGraphCompiler } from '../packages/scene/src/scene-compiler.js';
import { MockTtsProvider } from '../packages/scene/src/tts-engine.js';
import { PublishedSessionPublisher } from '../packages/core/src/published-session-publisher.js';
import { TimelinePlayerEngine } from '../packages/renderer/src/timeline-player-engine.js';
import { DurableCheckpointManager } from '../packages/core/src/durable-pipeline/durable-checkpoint-manager.js';
import { DurablePipelineRunner } from '../packages/core/src/durable-pipeline/durable-pipeline-runner.js';
import { AnalysisJob } from '@watchware/contracts';
import { randomUUID } from 'crypto';

describe('Complete Integration Test: GitHub URL -> Ingestion -> Analysis -> Publication -> Playback Walkthrough', () => {
  let langAnalyzer: LanguageAnalyzer;
  let behaviorAnalyzer: BehaviorAnalyzer;
  let semanticCompiler: SemanticCompiler;
  let learningPlanner: LearningPlanner;
  let sceneCompiler: SceneGraphCompiler;
  let ttsProvider: MockTtsProvider;
  let publisher: PublishedSessionPublisher;
  let checkpointManager: DurableCheckpointManager;
  let runner: DurablePipelineRunner;

  beforeEach(() => {
    langAnalyzer = new LanguageAnalyzer();
    behaviorAnalyzer = new BehaviorAnalyzer();
    semanticCompiler = new SemanticCompiler(new MockSemanticProvider());
    learningPlanner = new LearningPlanner();
    sceneCompiler = new SceneGraphCompiler();
    ttsProvider = new MockTtsProvider();
    publisher = new PublishedSessionPublisher();
    checkpointManager = new DurableCheckpointManager();
    runner = new DurablePipelineRunner(checkpointManager, 5);
  });

  it('runs complete 14-stage E2E pipeline for golden small-ts-api repository', async () => {
    const fixture = SYNTHETIC_CORPUS['small-ts-api'];
    const repoUrl = 'https://github.com/watchware/small-ts-api';
    const commitHash = 'a1b2c3d4e5f67890123456789012345678901234';

    // Stage 1-4: Ingestion & Static Analysis
    const repoResult = langAnalyzer.analyzeRepository(fixture.files, repoUrl, commitHash);
    expect(repoResult.symbols.length).toBeGreaterThan(0);

    // Stage 5: Graph Building & Behavior Reconstruction
    const behaviorModel = behaviorAnalyzer.analyzeBehavior(repoResult.softwareModel, fixture.files);
    expect(behaviorModel.flows.length).toBeGreaterThan(0);

    // Stage 6: Semantic Synthesis
    const businessConcepts = await semanticCompiler.compileBusinessConcepts(repoResult.softwareModel, behaviorModel);
    expect(businessConcepts).toBeDefined();

    // Stage 7: Learning Plan
    const learningModel = learningPlanner.planLearningModel(repoResult.softwareModel, behaviorModel, businessConcepts);
    expect(learningModel.chapters.length).toBeGreaterThan(0);

    // Stage 8-9: Scene Compilation & TTS Asset Generation
    const sceneGraph = sceneCompiler.compileSceneGraph({ chapterId: learningModel.chapters[0].id, chapters: learningModel.chapters });
    expect(sceneGraph.scenes.length).toBeGreaterThan(0);

    const ttsResult = await ttsProvider.synthesizeScript({
      scriptId: 'script-e2e-1',
      segments: [{ id: 'seg-1', stepIndex: 0, text: 'Welcome to the Small TypeScript API walkthrough.' }]
    });
    expect(ttsResult.audioUrl).toBeDefined();

    // Stage 10-12: Validation & Manifest Publication
    const sessId = randomUUID();
    const manifest = publisher.compilePublishedManifest({
      sessionId: sessId,
      repositoryUrl: repoUrl,
      owner: 'watchware',
      repoName: 'small-ts-api',
      commitHash,
      learningModel,
      sceneGraph,
      evidenceList: repoResult.symbols.map((s) => s.evidence)
    });

    expect(manifest.manifestVersion).toBe('1.0');
    expect(manifest.chapters.length).toBeGreaterThan(0);
    expect(manifest.assetManifest['scene-graph']).toBeDefined();

    // Player Playback & Evidence Navigation Verification
    const player = new TimelinePlayerEngine(sceneGraph);
    expect(player.getState().activeMode).toBe('WATCH');

    player.play();
    expect(player.getState().isPlaying).toBe(true);

    player.setMode('EXPLORE');
    expect(player.getState().activeMode).toBe('EXPLORE');

    if (sceneGraph.scenes[0].nodes.length > 0) {
      const nodeId = sceneGraph.scenes[0].nodes[0].id;
      player.selectNode(nodeId);
      expect(player.getState().selectedNodeId).toBe(nodeId);
    }
  });

  describe('Durable Pipeline Checkpoints & Failure Injection Tests', () => {
    let jobId: string;
    let repoId: string;
    let snapshotId: string;

    beforeEach(() => {
      jobId = randomUUID();
      repoId = randomUUID();
      snapshotId = randomUUID();
    });

    it('recovers when LLM / Semantic stage fails and resumes on retry without re-executing completed stages', async () => {
      const job: AnalysisJob = {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: jobId,
        repositoryId: repoId,
        snapshotId,
        currentStage: 'INGEST',
        status: 'QUEUED',
        stages: [],
        completedStageArtifacts: {}
      };

      // Inject failure at SEMANTIC_SYNTHESIS
      runner.setStageFailureHook('SEMANTIC_SYNTHESIS', true);

      const { job: failedJob, runLog: runLog1 } = await runner.executePipeline(job);
      expect(failedJob.status).toBe('RETRYABLE');
      expect(failedJob.currentStage).toBe('SEMANTIC_SYNTHESIS');
      expect(runLog1.executedStages).toContain('PARSE');

      // Clear failure hook & retry job
      runner.setStageFailureHook('SEMANTIC_SYNTHESIS', false);

      const { job: retriedJob, runLog: runLog2 } = await runner.executePipeline(failedJob);
      expect(retriedJob.status).toBe('COMPLETED');
      expect(runLog2.skippedStages).toContain('INGEST');
      expect(runLog2.skippedStages).toContain('PARSE');
      expect(runLog2.resumedFromStage).toBe('SEMANTIC_SYNTHESIS');
    });

    it('handles worker crash after artifact creation and resumes seamlessly from last saved checkpoint', async () => {
      const job: AnalysisJob = {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: jobId,
        repositoryId: repoId,
        snapshotId,
        currentStage: 'INGEST',
        status: 'QUEUED',
        stages: [],
        completedStageArtifacts: {}
      };

      // Inject failure at ASSET_RENDER
      runner.setStageFailureHook('ASSET_RENDER', true);
      const { job: crashedJob } = await runner.executePipeline(job);
      expect(crashedJob.status).toBe('RETRYABLE');

      // Simulate worker crash recovery: Checkpoint for SCENE_COMPILE exists
      const hasSceneCp = await checkpointManager.hasValidCheckpoint(jobId, 'SCENE_COMPILE');
      expect(hasSceneCp).toBe(true);

      // Worker resumes
      runner.setStageFailureHook('ASSET_RENDER', false);
      const { job: resumedJob } = await runner.executePipeline(crashedJob);
      expect(resumedJob.status).toBe('COMPLETED');
    });
  });
});
