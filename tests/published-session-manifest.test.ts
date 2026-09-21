import { describe, it, expect } from 'vitest';
import { PublishedSessionPublisher } from '../packages/core/src/published-session-publisher.js';
import { CanonicalSceneGraph, CanonicalLearningModel, EvidenceRecord } from '@watchware/contracts';

describe('Content-Addressable Published Session Manifest Subsystem', () => {
  const publisher = new PublishedSessionPublisher();

  const mockLearningModel: CanonicalLearningModel = {
    version: '1.0',
    repositoryUrl: 'https://github.com/watchware/demo',
    commitHash: 'a1b2c3d4e5f6789012345678901234567890a1b2',
    userIntent: 'UNDERSTAND',
    title: 'Watchware Core Architecture',
    overview: 'High-level overview',
    businessConcepts: [],
    sessions: [],
    chapters: [
      {
        id: 'chap-1',
        order: 1,
        title: 'Core Pipeline Architecture',
        summary: 'Overview of the 13-stage pipeline',
        prerequisiteChapterIds: [],
        architecturalImportance: 'HIGH',
        deservesVisualExplanation: true,
        concepts: [],
        anticipatedQuestions: [
          {
            id: 'q-chap-1',
            question: 'How are failed jobs handled?',
            reasonItMatters: 'Dead-letter queue prevents infinite retry loops.',
            relatedConcepts: [],
            relatedEvidence: [],
            confidence: 'VERIFIED',
            answerability: 'DIRECTLY_ANSWERABLE',
            answer: 'Jobs fail to DLQ after 3 retries.'
          }
        ]
      }
    ],
    complexityMetrics: {
      fileCount: 15,
      totalChapters: 1,
      totalSessions: 1,
      hasPrerequisiteCycles: false
    }
  };

  const mockSceneGraph: CanonicalSceneGraph = {
    version: '1.0',
    chapterId: 'chap-1',
    totalDurationMs: 15000,
    scenes: [
      {
        id: 'scene-1',
        sceneVersion: 1,
        type: 'SYSTEM_OVERVIEW',
        title: 'System Overview Scene',
        durationMs: 15000,
        prerequisiteSceneIds: [],
        nodes: [],
        transitions: [],
        narration: [],
        evidence: [],
        interactions: [],
        semanticClaims: []
      }
    ],
    evidenceList: []
  };

  const mockEvidence: EvidenceRecord[] = [
    {
      schemaVersion: '1.0',
      id: 'ev-1',
      repositoryId: '22222222-2222-4222-a222-222222222222',
      snapshotId: '33333333-3333-4333-a333-333333333333',
      filePath: 'packages/core/src/pipeline.ts',
      startLocation: { line: 1, column: 1 },
      endLocation: { line: 20, column: 1 },
      evidenceType: 'STATIC_AST',
      confidence: 'VERIFIED',
      description: 'Pipeline runner entry point',
      snippet: 'DurablePipelineRunner',
      createdAt: new Date().toISOString()
    }
  ];

  it('compiles an immutable PublishedSessionManifest with SHA256 content-addressable asset hashes', () => {
    const manifest = publisher.compilePublishedManifest({
      sessionId: '55555555-5555-4555-a555-555555555555',
      repositoryUrl: 'https://github.com/watchware/demo',
      owner: 'watchware',
      repoName: 'demo',
      commitHash: 'a1b2c3d4e5f6789012345678901234567890a1b2',
      learningModel: mockLearningModel,
      sceneGraph: mockSceneGraph,
      evidenceList: mockEvidence
    });

    expect(manifest.manifestVersion).toBe('1.0');
    expect(manifest.sessionId).toBe('55555555-5555-4555-a555-555555555555');
    expect(manifest.snapshotSha).toHaveLength(40);
    expect(manifest.assetManifest['scene-graph']).toBeDefined();
    expect(manifest.assetManifest['scene-graph'].sha256Checksum).toHaveLength(64);
    expect(manifest.chapters.length).toBe(1);
    expect(manifest.evidenceIndexes.length).toBe(1);
  });
});
