import { describe, it, expect } from 'vitest';
import {
  TtsEngine,
  MockTtsProvider,
  NoAudioFallbackProvider,
  TtsSynchronizationEngine
} from '../packages/scene/src/tts-engine.js';
import { NarrativeScript, CanonicalScene } from '@watchware/contracts';

describe('Provider-Independent TTS & Synchronization Engine', () => {
  const ttsEngine = new TtsEngine(new MockTtsProvider());
  const syncEngine = new TtsSynchronizationEngine();

  const mockScript: NarrativeScript = {
    scriptId: 'script-order-flow',
    sceneId: 'scene-order-1',
    voice: 'en-US-Standard-A',
    segments: [
      {
        id: 'seg-1',
        stepIndex: 0,
        startMs: 0,
        endMs: 3000,
        text: 'Orders enter the controller via HTTP POST request.'
      },
      {
        id: 'seg-2',
        stepIndex: 1,
        startMs: 3000,
        endMs: 6000,
        text: 'The order service validates input and executes database transaction.'
      }
    ]
  };

  const mockScene: CanonicalScene = {
    id: 'scene-order-1',
    sceneVersion: 1,
    type: 'REQUEST_TRACE',
    title: 'Order Processing Trace',
    durationMs: 6000,
    prerequisiteSceneIds: [],
    nodes: [],
    transitions: [],
    narration: [
      {
        id: 'narr-1',
        stepIndex: 0,
        subtitleText: 'Orders enter the controller via HTTP POST request.'
      }
    ],
    evidence: [],
    interactions: [],
    semanticClaims: []
  };

  it('synthesizes timecoded segments and deterministic SHA256 checksums', async () => {
    const output = await ttsEngine.generateAudio(mockScript);

    expect(output.audioStatus).toBe('AVAILABLE');
    expect(output.provider).toBe('MockTtsProvider');
    expect(output.sha256Checksum).toHaveLength(64);
    expect(output.segments.length).toBe(2);
    expect(output.totalDurationMs).toBeGreaterThan(0);
  });

  it('falls back gracefully to text-only mode when TTS provider fails or is skipped', async () => {
    const failingProvider = {
      name: 'FailingProvider',
      synthesizeScript: async () => {
        throw new Error('TTS Service Unavailable (503)');
      }
    };

    const fallbackEngine = new TtsEngine(failingProvider as any);
    const output = await fallbackEngine.generateAudio(mockScript, { retryAttempts: 1 });

    expect(output.audioStatus).toBe('LOCAL_FALLBACK');
    expect(output.provider).toBe('NoAudioFallbackProvider');
    expect(output.segments.length).toBe(2);
  });

  it('synchronizes timeline currentTimeMs to narration segment & visual step index', async () => {
    const audioOutput = await ttsEngine.generateAudio(mockScript);

    const syncAtStart = syncEngine.computeSyncState(mockScene, audioOutput, 500);
    expect(syncAtStart.activeStepIndex).toBe(0);
    expect(syncAtStart.activeSubtitleText).toContain('Orders enter');

    const syncAtEnd = syncEngine.computeSyncState(mockScene, audioOutput, 4500);
    expect(syncAtEnd.activeStepIndex).toBe(1);
    expect(syncAtEnd.activeSubtitleText).toContain('order service validates');
  });

  it('validates duration mismatches between scene timeline and audio output', async () => {
    const audioOutput = await ttsEngine.generateAudio(mockScript);
    const mismatchedScene = { ...mockScene, durationMs: 25000 };

    const validation = syncEngine.validateDurationMismatch(mismatchedScene, audioOutput);
    expect(validation.hasMismatch).toBe(true);
    expect(validation.recommendation).toContain('Adjust scene duration');
  });
});
