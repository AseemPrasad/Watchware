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
      'notifications'
    ];

    for (const tableName of tableNames) {
      this.tables.set(tableName, new Map<string, any>());
    }
    this.isConnected = true;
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
