import { Repository, RepositorySnapshot } from '@watchware/contracts';
import { WatchwareDatabaseClient } from '../db-client.js';

export class SnapshotRepository {
  constructor(private db: WatchwareDatabaseClient) {}

  public async createRepository(repo: Repository): Promise<Repository> {
    this.db.getTable('repositories').set(repo.id, repo);
    return repo;
  }

  public async getRepositoryById(id: string): Promise<Repository | null> {
    return this.db.getTable('repositories').get(id) ?? null;
  }

  public async createSnapshot(snapshot: RepositorySnapshot): Promise<RepositorySnapshot> {
    const snapshots = this.db.getTable('repository_snapshots');
    
    // Check uniqueness constraint: uq_repo_commit
    for (const existing of snapshots.values()) {
      if (existing.repositoryId === snapshot.repositoryId && existing.commitHash === snapshot.commitHash) {
        throw new Error(`Snapshot already exists for repository ${snapshot.repositoryId} and commit ${snapshot.commitHash}`);
      }
    }

    snapshots.set(snapshot.id, snapshot);
    return snapshot;
  }

  public async getSnapshotById(id: string): Promise<RepositorySnapshot | null> {
    return this.db.getTable('repository_snapshots').get(id) ?? null;
  }

  public async findSnapshotByCommit(repositoryId: string, commitHash: string): Promise<RepositorySnapshot | null> {
    const snapshots = this.db.getTable('repository_snapshots');
    for (const snapshot of snapshots.values()) {
      if (snapshot.repositoryId === repositoryId && snapshot.commitHash === commitHash) {
        return snapshot;
      }
    }
    return null;
  }

  public async deleteSnapshot(snapshotId: string): Promise<boolean> {
    // Foreign key RESTRICT check: ensure no active sessions or artifacts are broken
    const sessions = this.db.getTable('sessions');
    for (const session of sessions.values()) {
      if (session.snapshotId === snapshotId) {
        throw new Error(`Cannot delete snapshot ${snapshotId} because active sessions reference it`);
      }
    }

    const artifacts = this.db.getTable('artifacts');
    for (const artifact of artifacts.values()) {
      if (artifact.snapshotId === snapshotId) {
        throw new Error(`Cannot delete snapshot ${snapshotId} because persisted artifacts reference it`);
      }
    }

    return this.db.getTable('repository_snapshots').delete(snapshotId);
  }
}
