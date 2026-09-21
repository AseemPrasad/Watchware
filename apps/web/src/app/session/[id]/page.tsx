import React from 'react';
import { WatchwarePlayer } from '../../../components/WatchwarePlayer';
import { CanonicalSceneGraph } from '@watchware/contracts';

interface SessionPageProps {
  params: { id: string };
  searchParams?: { chapter?: string; question?: string };
}

export default function SessionPage({ params, searchParams }: SessionPageProps) {
  const sessionId = params.id;
  const initialChapter = searchParams?.chapter || 'architecture';
  const initialQuestion = searchParams?.question;

  const mockPublishedSceneGraph: CanonicalSceneGraph = {
    version: '1.0',
    chapterId: initialChapter,
    totalDurationMs: 30000,
    scenes: [
      {
        id: 'scene-pub-1',
        sceneVersion: 1,
        type: 'SYSTEM_OVERVIEW',
        title: `Published Session Walkthrough (${sessionId.substring(0, 8)})`,
        durationMs: 15000,
        prerequisiteSceneIds: [],
        nodes: [
          {
            id: 'node-pub-api',
            type: 'RECTANGLE',
            label: 'Control Plane API',
            position: { x: 80, y: 100, width: 200, height: 80 },
            style: { fill: '#1e293b', stroke: '#38bdf8', color: '#f8fafc' },
            content: {},
            evidenceId: 'ev-pub-1'
          },
          {
            id: 'node-pub-db',
            type: 'DATABASE_TABLE',
            label: 'PostgreSQL Database',
            position: { x: 340, y: 100, width: 220, height: 90 },
            style: { fill: '#1e1b4b', stroke: '#22c55e', color: '#f8fafc' },
            content: {},
            evidenceId: 'ev-pub-2'
          }
        ],
        transitions: [],
        narration: [
          {
            id: 'narr-pub-1',
            stepIndex: 0,
            subtitleText: 'Re-opened Watchware published session manifest without active worker DB dependencies.'
          }
        ],
        evidence: [
          {
            schemaVersion: '1.0',
            id: 'ev-pub-1',
            repositoryId: '22222222-2222-4222-a222-222222222222',
            snapshotId: '33333333-3333-4333-a333-333333333333',
            filePath: 'apps/api/src/index.ts',
            startLocation: { line: 1, column: 1 },
            endLocation: { line: 15, column: 1 },
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: 'API Control Plane',
            snippet: 'express()',
            createdAt: new Date().toISOString()
          }
        ],
        interactions: [],
        semanticClaims: [
          {
            claim: 'Published session loaded directly from content-addressable storage.',
            confidence: 'VERIFIED'
          }
        ]
      }
    ],
    evidenceList: []
  };

  return (
    <main style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto', color: '#f8fafc', backgroundColor: '#07090e', minHeight: '100vh' }}>
      <header style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: '11px', background: '#0284c7', color: '#ffffff', padding: '3px 8px', borderRadius: '4px', fontWeight: 'bold', textTransform: 'uppercase' }}>
            SESSION DEEP LINK
          </span>
          <h1 style={{ margin: '6px 0 0 0', fontSize: '20px', color: '#f8fafc' }}>
            Session {sessionId}
          </h1>
        </div>

        <nav aria-label="Deep Link Breadcrumb" style={{ fontSize: '13px', color: '#94a3b8' }}>
          <code>/session/{sessionId.substring(0, 8)}/chapter/{initialChapter}{initialQuestion ? `/question/${initialQuestion}` : ''}</code>
        </nav>
      </header>

      <WatchwarePlayer sceneGraph={mockPublishedSceneGraph} initialQuestionId={initialQuestion} />
    </main>
  );
}
