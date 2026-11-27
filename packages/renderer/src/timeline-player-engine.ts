import { CanonicalSceneGraph, CanonicalScene } from '@watchware/contracts';

export type PlayerMode = 'WATCH' | 'READ' | 'EXPLORE';

export interface AnticipatedQuestionItem {
  id: string;
  question: string;
  answer: string;
  takeaway?: string;
  evidenceRefIds?: string[];
}

export interface PlayerState {
  activeMode: PlayerMode;
  isPlaying: boolean;
  activeSceneIndex: number;
  activeStepIndex: number;
  currentTimeMs: number;
  totalDurationMs: number;
  selectedNodeId?: string;
  selectedEvidenceId?: string;
  isQuestionWalkthrough?: boolean;
  activeQuestionIndex?: number;
  questions?: AnticipatedQuestionItem[];
}

export type PlayerStateChangeListener = (state: PlayerState) => void;

export class TimelinePlayerEngine {
  private graph: CanonicalSceneGraph;
  private state: PlayerState;
  private listeners: Set<PlayerStateChangeListener> = new Set();
  private timerId?: ReturnType<typeof setInterval>;
  private lastTickWallTime?: number;

  constructor(graph: CanonicalSceneGraph) {
    this.graph = graph;
    this.state = {
      activeMode: 'WATCH',
      isPlaying: false,
      activeSceneIndex: 0,
      activeStepIndex: 0,
      currentTimeMs: 0,
      totalDurationMs: graph.totalDurationMs || 30000
    };
  }

  public getState(): PlayerState {
    return { ...this.state };
  }

  public subscribe(listener: PlayerStateChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const currentState = this.getState();
    this.listeners.forEach((l) => l(currentState));
  }

  public setMode(mode: PlayerMode): void {
    this.state.activeMode = mode;
    if (mode === 'READ' || mode === 'EXPLORE') {
      this.pause();
    }
    this.notify();
  }

  public play(): void {
    if (this.state.isPlaying) return;
    this.state.isPlaying = true;
    this.lastTickWallTime = Date.now();
    this.notify();

    this.timerId = setInterval(() => {
      const now = Date.now();
      const elapsed = this.lastTickWallTime ? Math.min(1000, now - this.lastTickWallTime) : 250;
      this.lastTickWallTime = now;
      this.tick(elapsed);
    }, 250);
  }

  public pause(): void {
    if (!this.state.isPlaying) return;
    this.state.isPlaying = false;
    this.lastTickWallTime = undefined;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = undefined;
    }
    this.notify();
  }

  public seek(targetMs: number): void {
    const clamped = Math.max(0, Math.min(targetMs, this.state.totalDurationMs));
    this.state.currentTimeMs = clamped;
    this.recalculateSceneStep();
    this.notify();
  }

  public nextScene(): void {
    if (this.state.activeSceneIndex < this.graph.scenes.length - 1) {
      this.state.activeSceneIndex++;
      this.state.activeStepIndex = 0;
      this.notify();
    }
  }

  public prevScene(): void {
    if (this.state.activeSceneIndex > 0) {
      this.state.activeSceneIndex--;
      this.state.activeStepIndex = 0;
      this.notify();
    }
  }

  public enterQuestionWalkthrough(questions: AnticipatedQuestionItem[]): void {
    this.state.isQuestionWalkthrough = true;
    this.state.questions = questions;
    this.state.activeQuestionIndex = 0;
    this.state.activeMode = 'READ';
    this.notify();
  }

  public jumpToQuestion(index: number): void {
    if (!this.state.questions || index < 0 || index >= this.state.questions.length) return;
    this.state.activeQuestionIndex = index;
    const q = this.state.questions[index];
    if (q && q.evidenceRefIds && q.evidenceRefIds.length > 0) {
      this.state.selectedEvidenceId = q.evidenceRefIds[0];
    }
    this.notify();
  }

  public skipQuestion(): void {
    if (!this.state.questions || this.state.activeQuestionIndex === undefined) return;
    if (this.state.activeQuestionIndex < this.state.questions.length - 1) {
      this.jumpToQuestion(this.state.activeQuestionIndex + 1);
    } else {
      this.returnToChapter();
    }
  }

  public returnToChapter(): void {
    this.state.isQuestionWalkthrough = false;
    this.state.activeQuestionIndex = undefined;
    this.state.questions = undefined;
    this.state.activeMode = 'WATCH';
    this.notify();
  }

  public selectNode(nodeId?: string): void {
    this.state.selectedNodeId = nodeId;
    const currentScene = this.getCurrentScene();
    if (nodeId && currentScene) {
      const node = (currentScene.nodes || []).find((n: { id: string; evidenceId?: string }) => n.id === nodeId);
      if (node && node.evidenceId) {
        this.state.selectedEvidenceId = node.evidenceId;
      }
    }
    this.notify();
  }

  public selectEvidence(evidenceId?: string): void {
    this.state.selectedEvidenceId = evidenceId;
    const currentScene = this.getCurrentScene();
    if (evidenceId && currentScene) {
      const node = (currentScene.nodes || []).find((n: { id: string; evidenceId?: string }) => n.evidenceId === evidenceId);
      if (node) {
        this.state.selectedNodeId = node.id;
      }
    }
    this.notify();
  }

  public getCurrentScene(): CanonicalScene | undefined {
    return this.graph.scenes[this.state.activeSceneIndex];
  }

  private tick(deltaMs: number): void {
    const nextTime = this.state.currentTimeMs + deltaMs;
    if (nextTime >= this.state.totalDurationMs) {
      this.state.currentTimeMs = this.state.totalDurationMs;
      this.pause();
    } else {
      this.state.currentTimeMs = nextTime;
      this.recalculateSceneStep();
    }
    this.notify();
  }

  private recalculateSceneStep(): void {
    const currentScene = this.getCurrentScene();
    if (!currentScene) return;

    const transitions = currentScene.transitions || [];
    if (transitions.length > 0) {
      const durationPerStep = (currentScene.durationMs || 10000) / (transitions.length + 1);
      const stepIdx = Math.min(transitions.length, Math.floor((this.state.currentTimeMs % currentScene.durationMs) / durationPerStep));
      this.state.activeStepIndex = stepIdx;
    }
  }
}
