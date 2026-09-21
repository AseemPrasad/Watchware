import { EvidenceRecord } from '@watchware/contracts';
import { WatchwareDatabaseClient } from '../db-client.js';

export class EvidenceRepository {
  constructor(private db: WatchwareDatabaseClient) {}

  public async insertEvidenceRecord(record: EvidenceRecord): Promise<EvidenceRecord> {
    this.db.getTable('evidence_records').set(record.id, record);
    return record;
  }

  public async findEvidenceBySnapshotAndFile(
    snapshotId: string,
    filePath: string
  ): Promise<EvidenceRecord[]> {
    const records = this.db.getTable('evidence_records');
    const results: EvidenceRecord[] = [];
    for (const record of records.values()) {
      if (record.snapshotId === snapshotId && record.filePath === filePath) {
        results.push(record);
      }
    }
    return results;
  }

  public async getEvidenceById(id: string): Promise<EvidenceRecord | null> {
    return this.db.getTable('evidence_records').get(id) ?? null;
  }
}
