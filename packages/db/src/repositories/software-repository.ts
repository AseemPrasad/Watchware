import { SoftwareEntity, SoftwareRelationship } from '@watchware/contracts';
import { WatchwareDatabaseClient } from '../db-client.js';

export class SoftwareRepository {
  constructor(private db: WatchwareDatabaseClient) {}

  public async insertEntity(entity: SoftwareEntity): Promise<SoftwareEntity> {
    this.db.getTable('software_entities').set(entity.id, entity);
    return entity;
  }

  public async insertRelationship(relationship: SoftwareRelationship): Promise<SoftwareRelationship> {
    this.db.getTable('software_relationships').set(relationship.id, relationship);
    return relationship;
  }

  public async findEntitiesBySnapshot(snapshotId: string): Promise<SoftwareEntity[]> {
    const entities = this.db.getTable('software_entities');
    const results: SoftwareEntity[] = [];
    for (const entity of entities.values()) {
      if (entity.snapshotId === snapshotId) {
        results.push(entity);
      }
    }
    return results;
  }

  public async findRelationshipsBySnapshot(snapshotId: string): Promise<SoftwareRelationship[]> {
    const rels = this.db.getTable('software_relationships');
    const results: SoftwareRelationship[] = [];
    for (const rel of rels.values()) {
      if (rel.snapshotId === snapshotId) {
        results.push(rel);
      }
    }
    return results;
  }
}
