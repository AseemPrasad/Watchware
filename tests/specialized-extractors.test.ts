import { describe, expect, it } from 'vitest';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';

describe('Specialized Domain Extractors (API, Database, Config, Tests)', () => {
  const analyzer = new LanguageAnalyzer();

  it('extracts REST, GraphQL, WebSocket, and PubSub API endpoints with route mapping', () => {
    const files: AnalysisFile[] = [
      {
        filePath: 'src/controllers/order-controller.ts',
        content: 'export function createOrderController() {}\napp.post("/orders", createOrderController);',
        language: 'typescript'
      },
      {
        filePath: 'src/graphql/schema.ts',
        content: 'type Mutation { createOrder(id: ID!): Order }',
        language: 'typescript'
      },
      {
        filePath: 'src/events/websocket.ts',
        content: 'socket.on("order_updates", (data) => {});',
        language: 'typescript'
      },
      {
        filePath: 'src/queue/consumer.ts',
        content: 'subscribe("order-events", (msg) => {});',
        language: 'typescript'
      }
    ];

    const res = analyzer.analyzeRepository(files);
    const domainModel = res.specializedDomainModel!;

    expect(domainModel).toBeDefined();
    expect(domainModel.apiEndpoints.length).toBe(4);

    const restEndpoint = domainModel.apiEndpoints.find((e) => e.protocol === 'REST');
    expect(restEndpoint?.httpMethod).toBe('POST');
    expect(restEndpoint?.path).toBe('/orders');
    expect(restEndpoint?.controllerSymbolId).toBeDefined();

    const gqlEndpoint = domainModel.apiEndpoints.find((e) => e.protocol === 'GRAPHQL');
    expect(gqlEndpoint?.path).toBe('/graphql');

    const wsEndpoint = domainModel.apiEndpoints.find((e) => e.protocol === 'WEBSOCKET');
    expect(wsEndpoint?.path).toBe('order_updates');

    const pubsubEndpoint = domainModel.apiEndpoints.find((e) => e.protocol === 'EVENT_PUBSUB');
    expect(pubsubEndpoint?.path).toBe('order-events');
  });

  it('extracts SQL migrations, Drizzle ORM tables, and read/write operations with confidence levels', () => {
    const files: AnalysisFile[] = [
      {
        filePath: 'migrations/0001_create_users.sql',
        content: 'CREATE TABLE IF NOT EXISTS users (id UUID PRIMARY KEY, name VARCHAR(255));',
        language: 'sql'
      },
      {
        filePath: 'src/db/schema.ts',
        content: 'import { pgTable, text } from "drizzle-orm/pg-core";\nexport const orders = pgTable("orders", { id: text("id").primaryKey() });',
        language: 'typescript'
      },
      {
        filePath: 'src/services/user-service.ts',
        content: 'export function getUsers() { return db.select().from(users); }\nexport function createUser() { db.insert(users).values({}); }',
        language: 'typescript'
      }
    ];

    const res = analyzer.analyzeRepository(files);
    const domainModel = res.specializedDomainModel!;

    expect(domainModel.databaseTables.length).toBe(2);

    const usersTable = domainModel.databaseTables.find((t) => t.tableName === 'users');
    expect(usersTable?.relationshipConfidence).toBe('DECLARED_RELATIONSHIP');

    const ordersTable = domainModel.databaseTables.find((t) => t.tableName === 'orders');
    expect(ordersTable?.relationshipConfidence).toBe('DECLARED_RELATIONSHIP');

    expect(domainModel.databaseOperations.length).toBeGreaterThan(0);
    expect(domainModel.databaseOperations.some((o) => o.operationType === 'READ')).toBe(true);
    expect(domainModel.databaseOperations.some((o) => o.operationType === 'WRITE')).toBe(true);
  });

  it('extracts environment variables, feature flags, and redacts secret values', () => {
    const files: AnalysisFile[] = [
      {
        filePath: 'src/config/env.ts',
        content: 'const dbUrl = process.env.DATABASE_URL;\nconst apiSecret = process.env.API_SECRET_KEY;\nif (isFeatureEnabled("ENABLE_NEW_UI")) {}',
        language: 'typescript'
      }
    ];

    const res = analyzer.analyzeRepository(files);
    const domainModel = res.specializedDomainModel!;

    expect(domainModel.configurations.length).toBeGreaterThan(0);

    const secretConfig = domainModel.configurations.find((c) => c.key === 'API_SECRET_KEY');
    expect(secretConfig).toBeDefined();
    expect(secretConfig?.isSecret).toBe(true);

    const flagConfig = domainModel.configurations.find((c) => c.key === 'ENABLE_NEW_UI');
    expect(flagConfig).toBeDefined();
    expect(flagConfig?.isFeatureFlag).toBe(true);
  });

  it('extracts test suites, test cases, integration test flags, and links symbols under test', () => {
    const files: AnalysisFile[] = [
      {
        filePath: 'src/services/user-service.ts',
        content: 'export function processUser() {}',
        language: 'typescript'
      },
      {
        filePath: 'tests/integration/user-service.test.ts',
        content: 'describe("UserService integration suite", () => {\n  it("should processUser correctly", () => {\n    processUser();\n  });\n});',
        language: 'typescript'
      }
    ];

    const res = analyzer.analyzeRepository(files);
    const domainModel = res.specializedDomainModel!;

    expect(domainModel.testCases.length).toBe(1);

    const testCase = domainModel.testCases[0];
    expect(testCase.suiteName).toBe('UserService integration suite');
    expect(testCase.testName).toBe('should processUser correctly');
    expect(testCase.isIntegrationTest).toBe(true);
    expect(testCase.linkStatus).toBe('STATICALLY_LINKED_TO_TEST');
    expect(testCase.symbolsUnderTest.length).toBeGreaterThan(0);
  });
});
