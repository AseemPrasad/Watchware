'use client';

import React from 'react';
import { WatchwarePlayer } from '../components/WatchwarePlayer';
import { CanonicalSceneGraph } from '@watchware/contracts';

export type StageStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'LIMITATION_WARN';

export interface ProgressStageItem {
  key: string;
  label: string;
  status: StageStatus;
  limitationMessage?: string;
}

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
      transitions: [],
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
        }
      ],
      interactions: [],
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
  const [repoUrl, setRepoUrl] = React.useState('');
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const stages: ProgressStageItem[] = [
    { key: 'acquired', label: 'Repository acquired', status: 'COMPLETED' },
    { key: 'structure', label: 'Understanding structure', status: 'COMPLETED' },
    { key: 'dependencies', label: 'Mapping dependencies', status: 'COMPLETED' },
    { key: 'behavior', label: 'Reconstructing behavior', status: 'COMPLETED' },
    {
      key: 'database',
      label: 'Database schema detection',
      status: 'LIMITATION_WARN',
      limitationMessage: "The repository's database schema was detected, but runtime database access was unavailable."
    },
    { key: 'learning_plan', label: 'Building learning plan', status: 'COMPLETED' },
    { key: 'compiling_experience', label: 'Compiling visual experience', status: 'COMPLETED' },
    { key: 'rendering', label: 'Rendering visual scene graph', status: 'COMPLETED' },
    { key: 'validating', label: 'Validating evidence integrity', status: 'COMPLETED' },
    { key: 'ready', label: 'Ready', status: 'COMPLETED' }
  ];

  return (
    <main
      style={{
        padding: '2.5rem 1.5rem',
        maxWidth: '1200px',
        margin: '0 auto',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#f8fafc',
        backgroundColor: '#07090e',
        minHeight: '100vh'
      }}
    >
      <header style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#38bdf8', letterSpacing: '-0.5px' }}>
          Watchware
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '15px', maxWidth: '600px', margin: '8px auto 0 auto' }}>
          Transform your codebase into an interactive, visual understanding session.
        </p>
      </header>

      {!isSubmitted ? (
        <section
          style={{
            maxWidth: '560px',
            margin: '0 auto',
            backgroundColor: '#0f172a',
            padding: '28px',
            borderRadius: '12px',
            border: '1px solid #1e293b'
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (repoUrl.trim()) setIsSubmitted(true);
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <label htmlFor="repo-url-input" style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0' }}>
              Submit Repository URL
            </label>
            <input
              id="repo-url-input"
              type="url"
              placeholder="https://github.com/org/repository"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              required
              aria-label="Repository URL"
              style={{
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1px solid #334155',
                backgroundColor: '#020617',
                color: '#f8fafc',
                fontSize: '14px'
              }}
            />
            <button
              type="submit"
              style={{
                padding: '12px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                fontWeight: '700',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              Analyze Repository →
            </button>
          </form>
        </section>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <section
            aria-label="Analysis Pipeline Status"
            style={{
              backgroundColor: '#0f172a',
              padding: '24px',
              borderRadius: '12px',
              border: '1px solid #1e293b'
            }}
          >
            <h2 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#38bdf8' }}>
              Analysis Pipeline Progress
            </h2>

            <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {stages.map((stage) => (
                <li
                  key={stage.key}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    padding: '8px 12px',
                    backgroundColor: stage.status === 'LIMITATION_WARN' ? '#1c1917' : '#07090e',
                    borderRadius: '6px',
                    borderLeft:
                      stage.status === 'COMPLETED'
                        ? '3px solid #22c55e'
                        : stage.status === 'LIMITATION_WARN'
                        ? '3px solid #f59e0b'
                        : '3px solid #475569'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: '#f1f5f9' }}>{stage.label}</span>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: stage.status === 'COMPLETED' ? '#4ade80' : '#fbbf24' }}>
                      {stage.status === 'COMPLETED' ? '✓ Completed' : '⚠️ Warning'}
                    </span>
                  </div>

                  {stage.limitationMessage && (
                    <div
                      role="status"
                      aria-live="polite"
                      style={{ fontSize: '12.5px', color: '#fcd34d', backgroundColor: '#292524', padding: '6px 10px', borderRadius: '4px', marginTop: '4px' }}
                    >
                      {stage.limitationMessage}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 style={{ margin: '0 0 16px 0', fontSize: '20px', color: '#f8fafc' }}>
              Interactive Visual Session
            </h2>
            <WatchwarePlayer sceneGraph={sampleSceneGraph} />
          </section>
        </div>
      )}
    </main>
  );
}
