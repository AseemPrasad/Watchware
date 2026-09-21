import { describe, it, expect } from 'vitest';
import { TimelinePlayerEngine } from '../packages/renderer/src/timeline-player-engine.js';
import { CanonicalSceneGraph } from '@watchware/contracts';

describe('Proactive Anticipated Question Walkthrough Experience', () => {
  const mockGraph: CanonicalSceneGraph = {
    version: '1.0',
    chapterId: 'chap-question-flow',
    totalDurationMs: 10000,
    scenes: [
      {
        id: 'scene-1',
        sceneVersion: 1,
        type: 'SYSTEM_OVERVIEW',
        title: 'System Overview',
        durationMs: 10000,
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

  const sampleQuestions = [
    {
      id: 'q-1',
      question: 'How are database transaction rollbacks triggered?',
      answer: 'Rollbacks occur inside the catch block when an unhandled exception is thrown.',
      takeaway: 'Key Takeaway: Database integrity is preserved during errors.',
      evidenceRefIds: ['ev-1']
    },
    {
      id: 'q-2',
      question: 'What happens when worker concurrency is exceeded?',
      answer: 'Jobs wait in Redis queue until worker pool availability opens up.',
      takeaway: 'Key Takeaway: System prevents resource exhaustion.',
      evidenceRefIds: ['ev-2']
    }
  ];

  it('enters question walkthrough mode proactively and steps sequentially through questions', () => {
    const engine = new TimelinePlayerEngine(mockGraph);
    expect(engine.getState().isQuestionWalkthrough).toBeFalsy();

    engine.enterQuestionWalkthrough(sampleQuestions);
    expect(engine.getState().isQuestionWalkthrough).toBe(true);
    expect(engine.getState().activeQuestionIndex).toBe(0);
    expect(engine.getState().questions?.length).toBe(2);

    engine.jumpToQuestion(1);
    expect(engine.getState().activeQuestionIndex).toBe(1);

    engine.returnToChapter();
    expect(engine.getState().isQuestionWalkthrough).toBe(false);
  });
});
