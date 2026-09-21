import { describe, it, expect } from 'vitest';
import { TimelinePlayerEngine } from '../packages/renderer/src/timeline-player-engine.js';
import { CanonicalSceneGraph } from '@watchware/contracts';

describe('Interactive 3-Mode Visual Player Subsystem', () => {
  const sampleGraph: CanonicalSceneGraph = {
    version: '1.0',
    chapterId: 'chap-player-test',
    totalDurationMs: 20000,
    scenes: [
      {
        id: 'scene-1',
        sceneVersion: 1,
        type: 'ARCHITECTURE_MAP',
        title: 'Architecture Overview',
        durationMs: 10000,
        prerequisiteSceneIds: [],
        nodes: [
          {
            id: 'node-arch-api',
            type: 'RECTANGLE',
            label: 'API Service',
            position: { x: 50, y: 50, width: 150, height: 60 },
            evidenceId: 'ev-api-1'
          }
        ],
        transitions: [],
        narration: [],
        evidence: [
          {
            schemaVersion: '1.0',
            id: 'ev-api-1',
            repositoryId: '22222222-2222-4222-a222-222222222222',
            snapshotId: '33333333-3333-4333-a333-333333333333',
            filePath: 'apps/api/src/server.ts',
            startLocation: { line: 1, column: 1 },
            endLocation: { line: 10, column: 1 },
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: 'API Server',
            snippet: 'express()',
            createdAt: new Date().toISOString()
          }
        ],
        interactions: [],
        semanticClaims: []
      },
      {
        id: 'scene-2',
        sceneVersion: 1,
        type: 'REQUEST_TRACE',
        title: 'Request Trace Flow',
        durationMs: 10000,
        prerequisiteSceneIds: ['scene-1'],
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

  it('initializes in WATCH mode and supports mode switching to READ and EXPLORE', () => {
    const player = new TimelinePlayerEngine(sampleGraph);
    expect(player.getState().activeMode).toBe('WATCH');

    player.setMode('READ');
    expect(player.getState().activeMode).toBe('READ');
    expect(player.getState().isPlaying).toBe(false);

    player.setMode('EXPLORE');
    expect(player.getState().activeMode).toBe('EXPLORE');
  });

  it('controls playback, seeking, and scene navigation', () => {
    const player = new TimelinePlayerEngine(sampleGraph);

    player.play();
    expect(player.getState().isPlaying).toBe(true);

    player.pause();
    expect(player.getState().isPlaying).toBe(false);

    player.seek(5000);
    expect(player.getState().currentTimeMs).toBe(5000);

    player.nextScene();
    expect(player.getState().activeSceneIndex).toBe(1);

    player.prevScene();
    expect(player.getState().activeSceneIndex).toBe(0);
  });

  it('binds node selection directly to underlying source evidence and vice-versa', () => {
    const player = new TimelinePlayerEngine(sampleGraph);

    player.selectNode('node-arch-api');
    expect(player.getState().selectedNodeId).toBe('node-arch-api');
    expect(player.getState().selectedEvidenceId).toBe('ev-api-1');

    player.selectEvidence('ev-api-1');
    expect(player.getState().selectedEvidenceId).toBe('ev-api-1');
    expect(player.getState().selectedNodeId).toBe('node-arch-api');
  });
});
