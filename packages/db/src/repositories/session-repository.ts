import { Session } from '@watchware/contracts';
import { WatchwareDatabaseClient } from '../db-client.js';

export class SessionRepository {
  constructor(private db: WatchwareDatabaseClient) {}

  public async createSession(session: Session): Promise<Session> {
    // Foreign key check: snapshot MUST exist
    const snapshot = this.db.getTable('repository_snapshots').get(session.snapshotId);
    if (!snapshot) {
      throw new Error(`Cannot create session: Snapshot ${session.snapshotId} does not exist`);
    }

    this.db.getTable('sessions').set(session.id, session);
    return session;
  }

  public async getSessionById(id: string): Promise<Session | null> {
    return this.db.getTable('sessions').get(id) ?? null;
  }

  public async updateSessionPlaybackState(
    id: string,
    playbackState: Session['playbackState'],
    currentTimestampMs: number
  ): Promise<Session> {
    const session = await this.getSessionById(id);
    if (!session) {
      throw new Error(`Session ${id} not found`);
    }

    const updated: Session = {
      ...session,
      playbackState,
      currentTimestampMs
    };

    this.db.getTable('sessions').set(id, updated);
    return updated;
  }
}
