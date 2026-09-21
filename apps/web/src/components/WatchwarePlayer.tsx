'use client';

import React, { useState, useEffect } from 'react';
import { SceneRenderer, TimelinePlayerEngine, PlayerState, PlayerMode, AnticipatedQuestionItem } from '@watchware/renderer';
import { CanonicalSceneGraph, EvidenceRecord } from '@watchware/contracts';

export interface WatchwarePlayerProps {
  sceneGraph: CanonicalSceneGraph;
  sampleQuestions?: AnticipatedQuestionItem[];
}

export function WatchwarePlayer({ sceneGraph, sampleQuestions }: WatchwarePlayerProps) {
  const [engine] = useState(() => new TimelinePlayerEngine(sceneGraph));
  const [playerState, setPlayerState] = useState<PlayerState>(() => engine.getState());
  const [renderer] = useState(() => new SceneRenderer());

  const defaultQuestions: AnticipatedQuestionItem[] = sampleQuestions || [
    {
      id: 'q-1',
      question: 'How are database transactions handled during order failure?',
      answer: 'Transactions execute rollback inside the catch block of orders.ts and route failed orders to the Dead-Letter Queue.',
      takeaway: 'Key Takeaway: Database state remains strictly consistent even under unhandled exceptions.',
      evidenceRefIds: ['ev-101']
    },
    {
      id: 'q-2',
      question: 'What happens during high fan-in call bursts?',
      answer: 'The worker concurrency pool limits active jobs to 5 parallel workers while storing excess jobs in Redis.',
      takeaway: 'Key Takeaway: Workers self-throttle without overwhelming backend databases.',
      evidenceRefIds: ['ev-102']
    }
  ];

  useEffect(() => {
    const unsubscribe = engine.subscribe((newState) => {
      setPlayerState(newState);
    });
    return unsubscribe;
  }, [engine]);

  const currentScene = engine.getCurrentScene() || sceneGraph.scenes[0];
  const activeEvidence: EvidenceRecord | undefined = (sceneGraph.evidenceList || []).find(
    (ev) => ev.id === playerState.selectedEvidenceId
  );

  let renderedSceneHtml = '';
  if (currentScene) {
    const output = renderer.renderScene(currentScene, {
      activeStepIndex: playerState.activeStepIndex,
      highlightedNodeId: playerState.selectedNodeId
    });
    renderedSceneHtml = output.htmlMarkup;
  }

  const activeQuestion = playerState.questions && playerState.activeQuestionIndex !== undefined
    ? playerState.questions[playerState.activeQuestionIndex]
    : undefined;

  return (
    <div
      className="watchware-player"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        backgroundColor: '#07090e',
        color: '#f8fafc',
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid #1e293b',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      {/* Header & Mode Switcher Bar */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #1e293b',
          paddingBottom: '12px'
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: '800', color: '#38bdf8' }}>
            Watchware Visual Player
          </h1>
          <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#94a3b8' }}>
            Chapter: <strong style={{ color: '#f1f5f9' }}>{sceneGraph.chapterId}</strong> • Scenes: {sceneGraph.scenes.length}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', background: '#0f172a', padding: '4px', borderRadius: '8px', border: '1px solid #334155' }}>
          {(['WATCH', 'READ', 'EXPLORE'] as PlayerMode[]).map((mode) => {
            const isActive = playerState.activeMode === mode && !playerState.isQuestionWalkthrough;
            return (
              <button
                key={mode}
                onClick={() => {
                  if (playerState.isQuestionWalkthrough) engine.returnToChapter();
                  engine.setMode(mode);
                }}
                style={{
                  padding: '6px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  backgroundColor: isActive ? '#2563eb' : 'transparent',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  transition: 'all 0.15s ease'
                }}
              >
                {mode === 'WATCH' ? '🎬 WATCH' : mode === 'READ' ? '📖 READ' : '🔍 EXPLORE'}
              </button>
            );
          })}
        </div>
      </header>

      {/* PROACTIVE ANTICIPATED QUESTION CHAPTER BOUNDARY BANNER */}
      {!playerState.isQuestionWalkthrough && (
        <div
          style={{
            backgroundColor: '#1e1b4b',
            border: '1px solid #6366f1',
            padding: '12px 16px',
            borderRadius: '8px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <span style={{ fontSize: '13px', fontWeight: '700', color: '#a5b4fc' }}>
              💡 Proactive Teaching Walkthrough
            </span>
            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#e0e7ff' }}>
              "Here are the questions a developer is most likely to have after seeing this."
            </p>
          </div>
          <button
            onClick={() => engine.enterQuestionWalkthrough(defaultQuestions)}
            style={{
              backgroundColor: '#4f46e5',
              color: '#ffffff',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Start Question Walkthrough →
          </button>
        </div>
      )}

      {/* REGION 1: MAIN STAGE */}
      <section
        className="main-stage-region"
        style={{
          minHeight: '420px',
          backgroundColor: '#0b0f19',
          borderRadius: '10px',
          border: '1px solid #1e293b',
          overflow: 'hidden',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
        }}
      >
        {playerState.isQuestionWalkthrough && activeQuestion ? (
          <div style={{ padding: '24px', backgroundColor: '#0f172a', height: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#6366f1', textTransform: 'uppercase' }}>
                Anticipated Question {(playerState.activeQuestionIndex || 0) + 1} of {playerState.questions?.length}
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => engine.skipQuestion()}
                  style={{ background: '#334155', color: '#f8fafc', border: 'none', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                >
                  Skip ⏭️
                </button>
                <button
                  onClick={() => engine.returnToChapter()}
                  style={{ background: '#475569', color: '#f8fafc', border: 'none', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                >
                  Return to Chapter ↩️
                </button>
              </div>
            </div>

            <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              ❓ {activeQuestion.question}
            </h2>

            <div style={{ backgroundColor: '#1e293b', padding: '16px', borderRadius: '8px', borderLeft: '4px solid #10b981' }}>
              <strong style={{ color: '#34d399', fontSize: '13px' }}>Answer:</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: '14px', lineHeight: '1.6', color: '#e2e8f0' }}>
                {activeQuestion.answer}
              </p>
            </div>

            {activeQuestion.takeaway && (
              <div style={{ backgroundColor: '#1e1b4b', padding: '12px 16px', borderRadius: '6px', fontSize: '13px', color: '#c7d2fe' }}>
                {activeQuestion.takeaway}
              </div>
            )}
          </div>
        ) : renderedSceneHtml ? (
          <div
            dangerouslySetInnerHTML={{ __html: renderedSceneHtml }}
            onClick={(e) => {
              const target = (e.target as HTMLElement).closest('[data-target-node-id]');
              if (target) {
                const nodeId = target.getAttribute('data-target-node-id');
                if (nodeId) engine.selectNode(nodeId);
              }
            }}
          />
        ) : (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            No visual scene available.
          </div>
        )}
      </section>

      {/* REGION 2: TIMELINE */}
      <section
        className="timeline-region"
        style={{
          backgroundColor: '#0f172a',
          padding: '12px 16px',
          borderRadius: '8px',
          border: '1px solid #1e293b',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {playerState.activeMode === 'WATCH' && !playerState.isQuestionWalkthrough && (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                onClick={() => engine.prevScene()}
                style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid #334155', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
              >
                ⏮️ Prev
              </button>
              {playerState.isPlaying ? (
                <button
                  onClick={() => engine.pause()}
                  style={{ background: '#ef4444', color: '#ffffff', border: 'none', padding: '6px 16px', borderRadius: '4px', fontWeight: '600', cursor: 'pointer' }}
                >
                  ⏸️ Pause
                </button>
              ) : (
                <button
                  onClick={() => engine.play()}
                  style={{ background: '#22c55e', color: '#ffffff', border: 'none', padding: '6px 16px', borderRadius: '4px', fontWeight: '600', cursor: 'pointer' }}
                >
                  ▶️ Play
                </button>
              )}
              <button
                onClick={() => engine.nextScene()}
                style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid #334155', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
              >
                Next ⏭️
              </button>
            </div>
          )}

          <input
            type="range"
            min={0}
            max={playerState.totalDurationMs}
            value={playerState.currentTimeMs}
            onChange={(e) => engine.seek(Number(e.target.value))}
            style={{ flex: 1, cursor: 'pointer', accentColor: '#3b82f6' }}
          />

          <span style={{ fontSize: '12px', color: '#94a3b8', width: '80px', textAlign: 'right' }}>
            {Math.round(playerState.currentTimeMs / 1000)}s / {Math.round(playerState.totalDurationMs / 1000)}s
          </span>
        </div>
      </section>

      {/* REGIONS 3 & 4 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <section
          className="explanation-questions-region"
          style={{
            backgroundColor: '#0f172a',
            padding: '16px',
            borderRadius: '8px',
            border: '1px solid #1e293b',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#38bdf8' }}>
            {playerState.isQuestionWalkthrough ? '💡 Anticipated Questions' : playerState.activeMode === 'READ' ? '📖 Chapter Explanation & Takeaways' : '💬 Explanation & Claims'}
          </h3>

          {playerState.isQuestionWalkthrough && playerState.questions ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {playerState.questions.map((q, idx) => (
                <button
                  key={q.id}
                  onClick={() => engine.jumpToQuestion(idx)}
                  style={{
                    textAlign: 'left',
                    background: playerState.activeQuestionIndex === idx ? '#312e81' : '#1e293b',
                    color: playerState.activeQuestionIndex === idx ? '#c7d2fe' : '#94a3b8',
                    border: '1px solid #334155',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  Q{idx + 1}: {q.question}
                </button>
              ))}
            </div>
          ) : (
            <>
              <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.6', color: '#cbd5e1' }}>
                {currentScene?.title}: {currentScene?.narration[0]?.subtitleText || 'Evidence-grounded technical narrative.'}
              </p>

              <div>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8' }}>Semantic Claims:</span>
                <ul style={{ margin: '4px 0 0 0', paddingLeft: '18px', fontSize: '12px', color: '#e2e8f0' }}>
                  {(currentScene?.semanticClaims || []).map((c, i) => (
                    <li key={i}>
                      {c.claim} <span style={{ color: '#22c55e', fontWeight: '600' }}>[{c.confidence}]</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </section>

        <section
          className="source-evidence-region"
          style={{
            backgroundColor: '#0f172a',
            padding: '16px',
            borderRadius: '8px',
            border: '1px solid #1e293b',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#38bdf8' }}>
            🔍 Source Evidence Inspector
          </h3>

          {activeEvidence ? (
            <div style={{ fontSize: '12px', color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div>
                <strong style={{ color: '#94a3b8' }}>File:</strong> {(activeEvidence as any).filePath || (activeEvidence as any).file}
              </div>
              <div>
                <strong style={{ color: '#94a3b8' }}>Confidence:</strong> <span style={{ color: '#22c55e' }}>{activeEvidence.confidence}</span>
              </div>
              <div>
                <strong style={{ color: '#94a3b8' }}>Snippet:</strong>
                <pre style={{ background: '#020617', padding: '8px', borderRadius: '4px', overflowX: 'auto', marginTop: '4px' }}>
                  {activeEvidence.snippet || 'No code snippet available.'}
                </pre>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: '13px', color: '#64748b' }}>
              Click any visual entity or question evidence link to inspect its underlying repository source evidence.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
