import { EventEmitter } from 'events';

export interface StageProgressEvent {
  jobId: string;
  stageType: string;
  status: 'STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  progressPercent: number;
  message?: string;
  timestamp: string;
}

export class StageEventBroadcaster {
  private static instance: StageEventBroadcaster;
  private emitter: EventEmitter;

  private constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(200);
  }

  public static getInstance(): StageEventBroadcaster {
    if (!StageEventBroadcaster.instance) {
      StageEventBroadcaster.instance = new StageEventBroadcaster();
    }
    return StageEventBroadcaster.instance;
  }

  public emitStageEvent(event: StageProgressEvent): void {
    this.emitter.emit(`job:${event.jobId}`, event);
    this.emitter.emit('job:*', event);
  }

  public subscribe(jobId: string, listener: (event: StageProgressEvent) => void): () => void {
    const channel = jobId === '*' ? 'job:*' : `job:${jobId}`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  public listenerCount(jobId: string): number {
    return this.emitter.listenerCount(jobId === '*' ? 'job:*' : `job:${jobId}`);
  }
}
