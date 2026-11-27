'use client';

import React, { useState, useEffect, useRef } from 'react';
import { SceneRenderer, TimelinePlayerEngine, PlayerState, PlayerMode, AnticipatedQuestionItem, CanvasGraphRenderer } from '@watchware/renderer';
import { CanonicalSceneGraph, EvidenceRecord } from '@watchware/contracts';

export interface WatchwarePlayerProps {
  sceneGraph: CanonicalSceneGraph;
  sampleQuestions?: AnticipatedQuestionItem[];
  initialQuestionId?: string;
}

export function WatchwarePlayer({ sceneGraph, sampleQuestions, initialQuestionId }: WatchwarePlayerProps) {
  const [engine] = useState(() => new TimelinePlayerEngine(sceneGraph));
  const [playerState, setPlayerState] = useState<PlayerState>(() => engine.getState());
  const [renderer] = useState(() => new SceneRenderer());
  const [canvasRenderer] = useState(() => new CanvasGraphRenderer());
  const [blastRadiusLens, setBlastRadiusLens] = useState<boolean>(false);

  // Accessibility & Focus Management Refs
  const mainStageRef = useRef<HTMLDivElement>(null);
  const playPauseBtnRef = useRef<HTMLButtonElement>(null);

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

  useEffect(() => {
    if (initialQuestionId) {
      const idx = defaultQuestions.findIndex((q) => q.id === initialQuestionId || q.question.toLowerCase().includes(initialQuestionId.toLowerCase()));
      if (idx !== -1) {
        engine.enterQuestionWalkthrough(defaultQuestions);
        engine.jumpToQuestion(idx);
      }
    }
  }, [initialQuestionId, engine]);

  // Keyboard Shortcuts (Space: Play/Pause, ArrowLeft/Right: Prev/Next Scene, M: Mode Switch)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'BUTTON'].includes((e.target as HTMLElement).tagName)) {
        if (e.key !== 'Space') return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (playerState.isPlaying) engine.pause();
        else engine.play();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        engine.prevScene();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        engine.nextScene();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        const modes: PlayerMode[] = ['WATCH', 'READ', 'EXPLORE'];
        const nextIdx = (modes.indexOf(playerState.activeMode) + 1) % modes.length;
        engine.setMode(modes[nextIdx]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [engine, playerState]);

  const currentScene = engine.getCurrentScene() || sceneGraph.scenes[0];
  const activeEvidence: EvidenceRecord | undefined = (sceneGraph.evidenceList || []).find(
    (ev) => ev.id === playerState.selectedEvidenceId
  );

  let renderedSceneHtml = '';
  if (currentScene) {
    try {
      const isHighDensity = (currentScene.visualNodes || []).length > 250;
      if (isHighDensity) {
        renderedSceneHtml = canvasRenderer.renderCanvasHtml(currentScene.visualNodes || [], currentScene.transitions || [], {
          activeStepIndex: playerState.activeStepIndex,
          highlightedNodeId: playerState.selectedNodeId,
          focusedNodeIds: playerState.selectedNodeId ? [playerState.selectedNodeId] : undefined,
          dimUnfocused: blastRadiusLens && playerState.activeMode === 'EXPLORE'
        });
      } else {
        const output = renderer.renderScene(currentScene, {
          activeStepIndex: playerState.activeStepIndex,
          highlightedNodeId: playerState.selectedNodeId,
          focusedNodeIds: playerState.selectedNodeId ? [playerState.selectedNodeId] : undefined,
          dimUnfocused: blastRadiusLens && playerState.activeMode === 'EXPLORE'
        } as any);
        renderedSceneHtml = output.htmlMarkup;
      }
    } catch {
      // Robust fault-tolerance: if scene renderer encounters missing optional assets, degrade gracefully to plain text
      renderedSceneHtml = `<div style="padding:20px;color:#f8fafc;"><h3>${currentScene.title}</h3><p>${currentScene.narration[0]?.subtitleText || ''}</p></div>`;
    }
  }

  const activeQuestion = playerState.questions && playerState.activeQuestionIndex !== undefined
    ? playerState.questions[playerState.activeQuestionIndex]
    : undefined;

  const currentSubtitle = currentScene?.narration[playerState.activeStepIndex]?.subtitleText || currentScene?.narration[0]?.subtitleText || '';

  return (
    <div
      role="region"
      aria-label="Watchware Interactive Visual Session Player"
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

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {playerState.activeMode === 'EXPLORE' && (
            <button
              onClick={() => setBlastRadiusLens(!blastRadiusLens)}
              style={{
                backgroundColor: blastRadiusLens ? '#b91c1c' : '#1e293b',
                color: '#ffffff',
                border: '1px solid ' + (blastRadiusLens ? '#ef4444' : '#334155'),
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
              title="Toggle Blast Radius Lens"
            >
              {blastRadiusLens ? '🎯 Blast Radius: ON' : '🎯 Blast Radius: OFF'}
            </button>
          )}

          <nav aria-label="Player Mode Switcher" style={{ display: 'flex', gap: '8px', background: '#0f172a', padding: '4px', borderRadius: '8px', border: '1px solid #334155' }}>
          {(['WATCH', 'READ', 'EXPLORE'] as PlayerMode[]).map((mode) => {
            const isActive = playerState.activeMode === mode && !playerState.isQuestionWalkthrough;
            return (
              <button
                key={mode}
                onClick={() => {
                  if (playerState.isQuestionWalkthrough) engine.returnToChapter();
                  engine.setMode(mode);
                }}
                aria-pressed={isActive}
                style={{
                  padding: '6px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  backgroundColor: isActive ? '#0284c7' : 'transparent',
                  color: isActive ? '#ffffff' : '#cbd5e1',
                  transition: 'all 0.15s ease'
                }}
              >
                {mode === 'WATCH' ? '🎬 WATCH' : mode === 'READ' ? '📖 READ' : '🔍 EXPLORE'}
              </button>
            );
          })}
        </nav>
      </div>
      </header>

      {/* PROACTIVE ANTICIPATED QUESTION BANNER */}
      {!playerState.isQuestionWalkthrough && (
        <aside
          aria-label="Proactive Teaching Prompt"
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
            <span style={{ fontSize: '13px', fontWeight: '700', color: '#c7d2fe' }}>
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
        </aside>
      )}

      {/* REGION 1: MAIN STAGE */}
      <section
        ref={mainStageRef}
        tabIndex={0}
        aria-label="Visual Scene Canvas"
        className="main-stage-region"
        style={{
          minHeight: '420px',
          backgroundColor: '#0b0f19',
          borderRadius: '10px',
          border: '1px solid #1e293b',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {playerState.isQuestionWalkthrough && activeQuestion ? (
          <div style={{ padding: '24px', backgroundColor: '#0f172a', height: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#818cf8', textTransform: 'uppercase' }}>
                Anticipated Question {(playerState.activeQuestionIndex || 0) + 1} of {playerState.questions?.length}
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => engine.skipQuestion()}
                  style={{ background: '#334155', color: '#f8fafc', border: 'none', padding: '6px 14px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                >
                  Skip ⏭️
                </button>
                <button
                  onClick={() => engine.returnToChapter()}
                  style={{ background: '#475569', color: '#f8fafc', border: 'none', padding: '6px 14px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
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
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            Visual scene details loaded cleanly.
          </div>
        )}

        {/* ACCESSIBLE CAPTIONS OVERLAY */}
        {currentSubtitle && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'absolute',
              bottom: '12px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: 'rgba(2, 6, 23, 0.92)',
              color: '#ffffff',
              padding: '8px 20px',
              borderRadius: '6px',
              fontSize: '13.5px',
              maxWidth: '85%',
              textAlign: 'center',
              border: '1px solid #334155'
            }}
          >
            {currentSubtitle}
          </div>
        )}
      </section>

      {/* REGION 2: CONTROLS & TIMELINE */}
      <section
        aria-label="Player Controls and Timeline"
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
                aria-label="Previous Scene"
                style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid #334155', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
              >
                ⏮️ Prev
              </button>
              {playerState.isPlaying ? (
                <button
                  ref={playPauseBtnRef}
                  onClick={() => engine.pause()}
                  aria-label="Pause (Space)"
                  style={{ background: '#dc2626', color: '#ffffff', border: 'none', padding: '6px 16px', borderRadius: '4px', fontWeight: '700', cursor: 'pointer' }}
                >
                  ⏸️ Pause
                </button>
              ) : (
                <button
                  ref={playPauseBtnRef}
                  onClick={() => engine.play()}
                  aria-label="Play (Space)"
                  style={{ background: '#16a34a', color: '#ffffff', border: 'none', padding: '6px 16px', borderRadius: '4px', fontWeight: '700', cursor: 'pointer' }}
                >
                  ▶️ Play
                </button>
              )}
              <button
                onClick={() => engine.nextScene()}
                aria-label="Next Scene"
                style={{ background: '#1e293b', color: '#f8fafc', border: '1px solid #334155', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
              >
                Next ⏭️
              </button>
            </div>
          )}

          <input
            type="range"
            aria-label="Playback Position Timeline"
            min={0}
            max={playerState.totalDurationMs}
            value={playerState.currentTimeMs}
            onChange={(e) => engine.seek(Number(e.target.value))}
            style={{ flex: 1, cursor: 'pointer', accentColor: '#0284c7' }}
          />

          <span style={{ fontSize: '12px', color: '#cbd5e1', width: '80px', textAlign: 'right' }}>
            {Math.round(playerState.currentTimeMs / 1000)}s / {Math.round(playerState.totalDurationMs / 1000)}s
          </span>
        </div>
      </section>

      {/* REGIONS 3 & 4 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <section
          aria-label="Explanation and Claims"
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
                  aria-current={playerState.activeQuestionIndex === idx}
                  style={{
                    textAlign: 'left',
                    background: playerState.activeQuestionIndex === idx ? '#312e81' : '#1e293b',
                    color: playerState.activeQuestionIndex === idx ? '#c7d2fe' : '#cbd5e1',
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
                {currentScene?.title}: {currentSubtitle || 'Evidence-grounded technical narrative.'}
              </p>

              <div>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#cbd5e1' }}>Semantic Claims:</span>
                <ul style={{ margin: '4px 0 0 0', paddingLeft: '18px', fontSize: '12px', color: '#e2e8f0' }}>
                  {(currentScene?.semanticClaims || []).map((c, i) => (
                    <li key={i}>
                      {c.claim} <span style={{ color: '#4ade80', fontWeight: '600' }}>[{c.confidence}]</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </section>

        <section
          aria-label="Source Evidence Inspector"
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
                <strong style={{ color: '#cbd5e1' }}>File:</strong> {(activeEvidence as any).filePath || (activeEvidence as any).file}
              </div>
              <div>
                <strong style={{ color: '#cbd5e1' }}>Confidence:</strong> <span style={{ color: '#4ade80' }}>{activeEvidence.confidence}</span>
              </div>
              <div>
                <strong style={{ color: '#cbd5e1' }}>Snippet:</strong>
                <pre style={{ background: '#020617', padding: '8px', borderRadius: '4px', overflowX: 'auto', marginTop: '4px' }}>
                  {activeEvidence.snippet || 'No code snippet available.'}
                </pre>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: '13px', color: '#94a3b8' }}>
              Click any visual entity or question evidence link to inspect its underlying repository source evidence.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
