import { WATCHWARE_DDL_STATEMENTS } from './schema.js';

export class WatchwareDatabaseClient {
  private tables = new Map<string, Map<string, any>>();
  public isConnected: boolean = false;

  constructor() {
    this.initTables();
  }

  private initTables() {
    const tableNames = [
      'users',
      'github_identities',
      'repositories',
      'repository_snapshots',
      'analysis_jobs',
      'analysis_stages',
      'artifacts',
      'evidence_records',
      'software_entities',
      'software_relationships',
      'behavior_flows',
      'business_concepts',
      'learning_models',
      'chapters',
      'scenes',
      'questions',
      'answers',
      'assets',
      'sessions',
      'notifications',
      'kg_nodes',
      'kg_edges'
    ];

    for (const tableName of tableNames) {
      this.tables.set(tableName, new Map<string, any>());
    }
    this.isConnected = true;
  }

  public async query(sql: string, params: any[] = []): Promise<{ rows: any[] }> {
    // In-memory query simulator for unit testing & fallback
    const trimmed = sql.trim();
    if (trimmed.startsWith('INSERT INTO kg_nodes')) {
      const nodeTable = this.getTable('kg_nodes');
      nodeTable.set(params[0], {
        id: params[0],
        snapshot_id: params[1],
        category: params[2],
        name: params[3],
        qualified_name: params[4],
        file_path: params[5],
        metadata: params[6],
        confidence: params[7],
        created_at: new Date().toISOString()
      });
      return { rows: [] };
    }
    if (trimmed.startsWith('INSERT INTO kg_edges')) {
      const edgeTable = this.getTable('kg_edges');
      edgeTable.set(params[0], {
        id: params[0],
        snapshot_id: params[1],
        source_node_id: params[2],
        target_node_id: params[3],
        category: params[4],
        metadata: params[5],
        confidence: params[6],
        created_at: new Date().toISOString()
      });
      return { rows: [] };
    }
    if (trimmed.startsWith('SELECT * FROM kg_nodes')) {
      const snapshotId = params[0];
      const nodeTable = this.getTable('kg_nodes');
      const rows = Array.from(nodeTable.values()).filter((r) => r.snapshot_id === snapshotId);
      return { rows };
    }
    if (trimmed.startsWith('SELECT * FROM kg_edges')) {
      const snapshotId = params[0];
      const edgeTable = this.getTable('kg_edges');
      const rows = Array.from(edgeTable.values()).filter((r) => r.snapshot_id === snapshotId);
      return { rows };
    }
    return { rows: [] };
  }

  public getTable(tableName: string): Map<string, any> {
    const table = this.tables.get(tableName);
    if (!table) {
      throw new Error(`Table ${tableName} does not exist`);
    }
    return table;
  }

  // Transaction boundary helper
  public async transaction<T>(fn: (db: WatchwareDatabaseClient) => Promise<T>): Promise<T> {
    try {
      return await fn(this);
    } catch (err) {
      throw err;
    }
  }

  public clear() {
    for (const table of this.tables.values()) {
      table.clear();
    }
  }
}
