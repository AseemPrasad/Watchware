import { createHash } from 'crypto';
import {
  NarrativeScript,
  TtsAudioOutput,
  TimelineSyncState,
  CanonicalScene,
  TtsAudioOutputSchema
} from '@watchware/contracts';

export interface TtsProviderOptions {
  voice?: string;
  speed?: number;
  pitch?: number;
  retryAttempts?: number;
  allowLocalFallback?: boolean;
}

export interface TtsProvider {
  readonly name: string;
  synthesizeScript(script: NarrativeScript, options?: TtsProviderOptions): Promise<TtsAudioOutput>;
}

/**
  Mock/Local Dev TTS Provider that generates deterministic audio output metadata & local fallback URLs.
 */
export class MockTtsProvider implements TtsProvider {
  public readonly name = 'MockTtsProvider';
  private cache = new Map<string, TtsAudioOutput>();

  public async synthesizeScript(script: NarrativeScript, options: TtsProviderOptions = {}): Promise<TtsAudioOutput> {
    const rawText = script.segments.map((s) => s.text).join(' ');
    const sha256Checksum = createHash('sha256').update(`${script.scriptId}:${rawText}:${options.voice || 'default'}`).digest('hex');

    if (this.cache.has(sha256Checksum)) {
      return this.cache.get(sha256Checksum)!;
    }

    // Calculate timecodes & duration (average 150 words per minute ~ 500ms per 3 words)
    let currentMs = 0;
    const timecodedSegments = script.segments.map((seg, idx) => {
      const words = seg.text.split(/\s+/).length;
      const durationMs = Math.max(1500, Math.round((words / 3) * 1000));
      const startMs = currentMs;
      const endMs = startMs + durationMs;
      currentMs = endMs;

      return {
        id: seg.id || `seg-${idx + 1}`,
        stepIndex: seg.stepIndex,
        startMs,
        endMs,
        text: seg.text,
        audioSegmentUrl: `/api/assets/audio/${sha256Checksum}/segment-${idx + 1}.mp3`
      };
    });

    const output: TtsAudioOutput = {
      assetId: `audio-${sha256Checksum.substring(0, 12)}`,
      provider: this.name,
      sha256Checksum,
      audioUrl: `/api/assets/audio/${sha256Checksum}/full.mp3`,
      totalDurationMs: currentMs > 0 ? currentMs : 10000,
      segments: timecodedSegments,
      audioStatus: 'AVAILABLE'
    };

    const parsed = TtsAudioOutputSchema.parse(output);
    this.cache.set(sha256Checksum, parsed);
    return parsed;
  }
}

/**
 * Fallback provider used when network TTS fails or local dev opts out of audio generation.
 */
export class NoAudioFallbackProvider implements TtsProvider {
  public readonly name = 'NoAudioFallbackProvider';

  public async synthesizeScript(script: NarrativeScript): Promise<TtsAudioOutput> {
    const sha256Checksum = createHash('sha256').update(`fallback:${script.scriptId}`).digest('hex');
    let currentMs = 0;

    const timecodedSegments = script.segments.map((seg, idx) => {
      const durationMs = 3000;
      const startMs = currentMs;
      const endMs = startMs + durationMs;
      currentMs = endMs;

      return {
        id: seg.id || `fallback-seg-${idx + 1}`,
        stepIndex: seg.stepIndex,
        startMs,
        endMs,
        text: seg.text,
        audioSegmentUrl: undefined
      };
    });

    return TtsAudioOutputSchema.parse({
      assetId: `audio-fallback-${script.scriptId}`,
      provider: this.name,
      sha256Checksum,
      audioUrl: '',
      totalDurationMs: currentMs > 0 ? currentMs : 12000,
      segments: timecodedSegments,
      audioStatus: 'LOCAL_FALLBACK'
    });
  }
}

/**
 * Robust TTS Engine with multi-provider retry, caching, & graceful fallback.
 */
export class TtsEngine {
  private primaryProvider: TtsProvider;
  private fallbackProvider = new NoAudioFallbackProvider();

  constructor(primaryProvider?: TtsProvider) {
    this.primaryProvider = primaryProvider || new MockTtsProvider();
  }

  public async generateAudio(script: NarrativeScript, options: TtsProviderOptions = {}): Promise<TtsAudioOutput> {
    const maxRetries = options.retryAttempts ?? 2;
    let attempt = 0;

    while (attempt <= maxRetries) {
      try {
        return await this.primaryProvider.synthesizeScript(script, options);
      } catch (err) {
        attempt++;
        if (attempt > maxRetries) {
          // Graceful non-blocking degradation: return text-only local fallback
          return await this.fallbackProvider.synthesizeScript(script);
        }
      }
    }

    return await this.fallbackProvider.synthesizeScript(script);
  }
}

/**
 * Timeline & Narration Synchronization Engine.
 * Synchronizes: scene timeline ↔ narration ↔ visual state ↔ captions.
 */
export class TtsSynchronizationEngine {
  /**
   * Synchronizes timeline position to active step index, subtitle text, and audio segment.
   */
  public computeSyncState(
    scene: CanonicalScene,
    audioOutput: TtsAudioOutput | undefined,
    currentTimeMs: number
  ): TimelineSyncState {
    const totalDuration = scene.durationMs || 12000;
    const clampedTime = Math.max(0, Math.min(currentTimeMs, totalDuration));

    let activeStepIndex = 0;
    let activeSubtitleText = '';
    let activeSegmentId: string | undefined = undefined;

    if (audioOutput && audioOutput.segments && audioOutput.segments.length > 0) {
      const activeSeg = audioOutput.segments.find(
        (s) => clampedTime >= s.startMs && clampedTime <= s.endMs
      ) || audioOutput.segments[audioOutput.segments.length - 1];

      if (activeSeg) {
        activeStepIndex = activeSeg.stepIndex;
        activeSubtitleText = activeSeg.text;
        activeSegmentId = activeSeg.id;
      }
    } else if (scene.narration && scene.narration.length > 0) {
      const stepDuration = totalDuration / scene.narration.length;
      activeStepIndex = Math.min(
        scene.narration.length - 1,
        Math.floor(clampedTime / stepDuration)
      );
      activeSubtitleText = scene.narration[activeStepIndex]?.subtitleText || '';
    }

    const durationMismatchMs = audioOutput
      ? Math.abs(audioOutput.totalDurationMs - scene.durationMs)
      : 0;

    return {
      currentTimeMs: clampedTime,
      activeStepIndex,
      activeSegmentId,
      activeSubtitleText,
      durationMismatchMs,
      isSynced: durationMismatchMs < 3000
    };
  }

  /**
   * Validates whether scene duration and TTS audio duration match within tolerance.
   */
  public validateDurationMismatch(scene: CanonicalScene, audioOutput: TtsAudioOutput): {
    hasMismatch: boolean;
    mismatchMs: number;
    recommendation: string;
  } {
    const mismatchMs = Math.abs(scene.durationMs - audioOutput.totalDurationMs);
    const hasMismatch = mismatchMs > 2000;

    return {
      hasMismatch,
      mismatchMs,
      recommendation: hasMismatch
        ? `Adjust scene duration from ${scene.durationMs}ms to ${audioOutput.totalDurationMs}ms to match TTS speech rate.`
        : 'Scene duration and TTS narration are synchronized within tolerance.'
    };
  }
}
