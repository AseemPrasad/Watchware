import { describe, it, expect } from 'vitest';
import { StructuredSearchEngine } from '../packages/analysis/src/search/structured-search-engine.js';
import { SoftwareModel, BehaviorModel, LearningModel } from '@watchware/contracts';

describe('StructuredSearchEngine', () => {
  it('should search symbols, files, APIs, behavior flows, concepts, and questions with entity resolution', () => {
    const mockEvidence = {
      id: 'ev-1',
      repositoryId: 'repo-1',
      snapshotId: 'snap-1',
      schemaVersion: '1.0' as const,
      createdAt: new Date().toISOString(),
      filePath: 'src/orders.ts',
      startLocation: { line: 1, column: 0 },
      endLocation: { line: 10, column: 0 }
    };

    const softwareModel: SoftwareModel = {
      version: '1.0',
      repositoryUrl: 'https://github.com/org/repo',
      commitHash: 'snap-1',
      modules: [
        {
          id: 'mod-1',
          name: 'orders',
          path: 'src/orders.ts',
          evidence: mockEvidence,
          symbols: [
            { id: 'sym-order', name: 'createOrder', qualifiedName: 'orders.createOrder', kind: 'FUNCTION', filePath: 'src/orders.ts', exported: true, evidence: mockEvidence, confidence: 'VERIFIED', resolutionStatus: 'DIRECTLY_VERIFIED' }
          ]
        }
      ],
      specializedDomainModel: {
        apiEndpoints: [
          { id: 'api-1', protocol: 'REST', httpMethod: 'POST', path: '/orders', filePath: 'src/orders.ts', controllerSymbolId: 'sym-order', evidence: mockEvidence }
        ],
        databaseTables: [
          { tableName: 'orders', filePath: 'src/orders.ts', columns: [{ name: 'id', type: 'uuid', isPrimaryKey: true, isNullable: false }], relationshipConfidence: 'DECLARED_RELATIONSHIP', evidence: mockEvidence }
        ],
        databaseOperations: [],
        configurations: [],
        testCases: []
      },
      dependencies: [],
      metadata: {}
    };

    const behaviorModel: BehaviorModel = {
      repositoryId: 'repo-1',
      snapshotId: 'snap-1',
      flows: [
        { id: 'flow-1', name: 'Order Creation Flow', description: 'Flow processing new order', triggerType: 'HTTP_REQUEST', pathClassification: 'DETERMINISTIC', evidence: mockEvidence, steps: [{ stepNumber: 1, symbolId: 'sym-order', stepType: 'CALL', confidence: 'VERIFIED' }] }
      ],
      stateMachines: [],
      failurePaths: []
    };

    const learningModel: LearningModel = {
      version: '1.0',
      learningModelId: 'lm-1',
      repositoryId: 'repo-1',
      snapshotId: 'snap-1',
      sessionPartition: { totalChapters: 1, estimatedMinutes: 10, sessionType: 'SINGLE_SESSION' },
      chapters: [
        { id: 'chap-1', chapterIndex: 1, title: 'Order Architecture', summary: 'Order system overview', prerequisites: [], beats: [], concepts: [{ schemaVersion: '1.0', id: 'concept-1', title: 'Order Creation Concept', explanation: 'Explains order processing', targetEntityId: 'sym-order', createdAt: new Date().toISOString(), evidence: [mockEvidence] }] }
      ],
      anticipatedQuestions: [
        { id: 'q-1', chapterId: 'chap-1', question: 'How is order payment validated?', answerSummary: 'Payment validation occurs in service layer', reasonItMatters: 'Ensures payment safety', answerability: 'FULLY_ANSWERABLE', category: 'STATE_MACHINE' }
      ]
    };

    const engine = new StructuredSearchEngine();

    // Search for order
    const response = engine.search({ query: 'order' }, { softwareModel, behaviorModel, learningModel });
    expect(response.total).toBeGreaterThanOrEqual(4);
    expect(response.results.some(r => r.category === 'SYMBOL')).toBe(true);
    expect(response.results.some(r => r.category === 'API')).toBe(true);
    expect(response.results.some(r => r.category === 'FLOW')).toBe(true);
    expect(response.results.some(r => r.category === 'CONCEPT')).toBe(true);

    // Filter by QUESTION category
    const qResponse = engine.search({ query: 'payment', categories: ['QUESTION'] }, { softwareModel, behaviorModel, learningModel });
    expect(qResponse.total).toBe(1);
    expect(qResponse.results[0].category).toBe('QUESTION');
    expect(qResponse.results[0].relevantChapterId).toBe('chap-1');
  });
});
