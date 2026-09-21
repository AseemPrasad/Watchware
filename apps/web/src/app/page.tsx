import React from 'react';
import { WatchwarePlayer } from '../components/WatchwarePlayer';
import { CanonicalSceneGraph } from '@watchware/contracts';

const sampleSceneGraph: CanonicalSceneGraph = {
  version: '1.0',
  chapterId: 'chap-101-architecture',
  totalDurationMs: 24000,
  scenes: [
    {
      id: 'scene-1-arch',
      sceneVersion: 1,
      type: 'ARCHITECTURE_MAP',
      title: 'Monorepo Service Architecture Map',
      durationMs: 12000,
      prerequisiteSceneIds: [],
      nodes: [
        {
          id: 'node-api-control',
          type: 'RECTANGLE',
          label: 'apps/api (Control Plane)',
          position: { x: 50, y: 80, width: 220, height: 90 },
          style: { fill: '#1e293b', stroke: '#38bdf8', color: '#f8fafc' },
          content: {},
          evidenceId: 'ev-101'
        },
        {
          id: 'node-durable-worker',
          type: 'RECTANGLE',
          label: 'apps/worker (13-Stage Runner)',
          position: { x: 320, y: 80, width: 240, height: 90 },
          style: { fill: '#0f172a', stroke: '#22c55e', color: '#f8fafc' },
          content: {},
          evidenceId: 'ev-102'
        },
        {
          id: 'node-pg-db',
          type: 'DATABASE_TABLE',
          label: 'PostgreSQL Relational DB',
          position: { x: 200, y: 220, width: 220, height: 100 },
          style: { fill: '#1e1b4b', stroke: '#818cf8', color: '#f8fafc' },
          content: {},
          evidenceId: 'ev-103'
        }
      ],
      transitions: [
        {
          fromStepIndex: 0,
          toStepIndex: 1,
          durationMs: 1000,
          easing: 'EASE_IN_OUT',
          action: 'HIGHLIGHT'
        }
      ],
      narration: [
        {
          id: 'narr-1',
          stepIndex: 0,
          subtitleText: 'Watchware uses a control-plane API service, durable async workers, and a PostgreSQL database.'
        }
      ],
      evidence: [
        {
          schemaVersion: '1.0',
          id: 'ev-101',
          repositoryId: '22222222-2222-4222-a222-222222222222',
          snapshotId: '33333333-3333-4333-a333-333333333333',
          filePath: 'apps/api/src/index.ts',
          startLocation: { line: 1, column: 1 },
          endLocation: { line: 20, column: 1 },
          evidenceType: 'STATIC_AST',
          confidence: 'VERIFIED',
          description: 'Control plane entry point',
          snippet: 'export const app = express(); app.listen(3000);',
          createdAt: new Date().toISOString()
        },
        {
          schemaVersion: '1.0',
          id: 'ev-102',
          repositoryId: '22222222-2222-4222-a222-222222222222',
          snapshotId: '33333333-3333-4333-a333-333333333333',
          filePath: 'apps/worker/src/index.ts',
          startLocation: { line: 1, column: 1 },
          endLocation: { line: 30, column: 1 },
          evidenceType: 'STATIC_AST',
          confidence: 'VERIFIED',
          description: 'Durable worker process',
          snippet: 'const runner = new DurablePipelineRunner({ concurrency: 5 });',
          createdAt: new Date().toISOString()
        }
      ],
      interactions: [
        {
          id: 'act-1',
          targetNodeId: 'node-api-control',
          interactionType: 'CLICK_EXPLORE',
          label: 'Inspect Control Plane',
          detailPayload: {}
        }
      ],
      semanticClaims: [
        {
          claim: 'API control plane dispatches jobs to durable async workers via Redis.',
          confidence: 'VERIFIED'
        }
      ]
    }
  ],
  evidenceList: []
};

export default function HomePage() {
  return (
    <main style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
      <WatchwarePlayer sceneGraph={sampleSceneGraph} />
    </main>
  );
}
