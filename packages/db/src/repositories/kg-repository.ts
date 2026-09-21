import { WatchwareDatabaseClient } from '../db-client.js';
import { GraphEdge, GraphNode } from '@watchware/contracts';

export class KnowledgeGraphRepository {
  constructor(private db: WatchwareDatabaseClient) {}

  public async saveNode(node: GraphNode): Promise<void> {
    const query = `
      INSERT INTO kg_nodes (
        id, snapshot_id, category, name, qualified_name, file_path, metadata, confidence
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (id) DO UPDATE SET
        category = EXCLUDED.category,
        name = EXCLUDED.name,
        qualified_name = EXCLUDED.qualified_name,
        file_path = EXCLUDED.file_path,
        metadata = EXCLUDED.metadata,
        confidence = EXCLUDED.confidence;
    `;
    await this.db.query(query, [
      node.id,
      node.snapshotId,
      node.category,
      node.name,
      node.qualifiedName || null,
      node.filePath || null,
      JSON.stringify(node.metadata || {}),
      node.confidence
    ]);
  }

  public async saveEdge(edge: GraphEdge): Promise<void> {
    const query = `
      INSERT INTO kg_edges (
        id, snapshot_id, source_node_id, target_node_id, category, metadata, confidence
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (id) DO UPDATE SET
        source_node_id = EXCLUDED.source_node_id,
        target_node_id = EXCLUDED.target_node_id,
        category = EXCLUDED.category,
        metadata = EXCLUDED.metadata,
        confidence = EXCLUDED.confidence;
    `;
    await this.db.query(query, [
      edge.id,
      edge.snapshotId,
      edge.sourceNodeId,
      edge.targetNodeId,
      edge.category,
      JSON.stringify(edge.metadata || {}),
      edge.confidence
    ]);
  }

  public async findNodesBySnapshot(snapshotId: string): Promise<GraphNode[]> {
    const query = `SELECT * FROM kg_nodes WHERE snapshot_id = $1 ORDER BY name ASC;`;
    const res = await this.db.query(query, [snapshotId]);
    return res.rows.map((row: any) => ({
      schemaVersion: '1.0',
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      id: row.id,
      snapshotId: row.snapshot_id,
      category: row.category,
      name: row.name,
      qualifiedName: row.qualified_name || undefined,
      filePath: row.file_path || undefined,
      metadata: typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata,
      evidence: {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: '00000000-0000-0000-0000-000000000000',
        repositoryId: '00000000-0000-0000-0000-000000000000',
        snapshotId: row.snapshot_id,
        filePath: row.file_path || 'repository-root',
        startLocation: { line: 1, column: 0 },
        endLocation: { line: 1, column: 0 },
        evidenceType: 'DERIVED_GRAPH',
        confidence: row.confidence,
        description: `Persisted node ${row.name}`
      },
      confidence: row.confidence
    }));
  }

  public async findEdgesBySnapshot(snapshotId: string): Promise<GraphEdge[]> {
    const query = `SELECT * FROM kg_edges WHERE snapshot_id = $1;`;
    const res = await this.db.query(query, [snapshotId]);
    return res.rows.map((row: any) => ({
      schemaVersion: '1.0',
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      id: row.id,
      snapshotId: row.snapshot_id,
      sourceNodeId: row.source_node_id,
      targetNodeId: row.target_node_id,
      category: row.category,
      metadata: typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata,
      evidence: {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: '00000000-0000-0000-0000-000000000000',
        repositoryId: '00000000-0000-0000-0000-000000000000',
        snapshotId: row.snapshot_id,
        filePath: 'repository-root',
        startLocation: { line: 1, column: 0 },
        endLocation: { line: 1, column: 0 },
        evidenceType: 'DERIVED_GRAPH',
        confidence: row.confidence,
        description: `Persisted edge ${row.id}`
      },
      confidence: row.confidence
    }));
  }
}
