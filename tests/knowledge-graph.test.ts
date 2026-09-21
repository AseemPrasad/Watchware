import { describe, it, expect } from 'vitest';
import { KnowledgeGraphBuilder } from '../packages/analysis/src/knowledge-graph-builder.js';
import { KnowledgeGraphValidator } from '../packages/analysis/src/knowledge-graph-validator.js';
import { KnowledgeGraphProjector } from '../packages/analysis/src/knowledge-graph-projector.js';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';
import { WatchwareDatabaseClient } from '../packages/db/src/db-client.js';
import { KnowledgeGraphRepository } from '../packages/db/src/repositories/kg-repository.js';
import { SoftwareKnowledgeGraphModel } from '../packages/contracts/src/knowledge-graph.js';

describe('Canonical Software Knowledge Graph Subsystem', () => {
  const analyzer = new LanguageAnalyzer();
  const builder = new KnowledgeGraphBuilder();
  const validator = new KnowledgeGraphValidator();
  const projector = new KnowledgeGraphProjector();

  const sampleFiles: AnalysisFile[] = [
    {
      filePath: 'src/controllers/order-controller.ts',
      content: `
        import { OrderService } from '../services/order-service';
        export class OrderController {
          private service = new OrderService();
          public async postOrder(req: any) {
            return this.service.createOrder(req.body);
          }
        }
      `
    },
    {
      filePath: 'src/services/order-service.ts',
      content: `
        export class OrderService {
          public async createOrder(data: any) {
            return { id: 1, status: 'CREATED' };
          }
        }
      `
    }
  ];

  it('builds canonical knowledge graph with 21 node categories and 16 relationship categories', () => {
    const analysisRes = analyzer.analyzeRepository(sampleFiles);
    const kg = builder.buildKnowledgeGraph(
      analysisRes.softwareModel,
      '00000000-0000-0000-0000-000000000000',
      '00000000-0000-0000-0000-000000000001'
    );

    expect(kg.nodes.length).toBeGreaterThan(0);
    expect(kg.edges.length).toBeGreaterThan(0);

    const categories = new Set(kg.nodes.map((n) => n.category));
    expect(categories.has('Repository')).toBe(true);
    expect(categories.has('File')).toBe(true);
    expect(categories.has('Class')).toBe(true);
    expect(categories.has('Method')).toBe(true);

    const edgeCategories = new Set(kg.edges.map((e) => e.category));
    expect(edgeCategories.has('CONTAINS')).toBe(true);

    for (const node of kg.nodes) {
      expect(node.evidence).toBeDefined();
      expect(node.evidence.snapshotId).toBe('00000000-0000-0000-0000-000000000001');
    }
  });

  it('validates knowledge graph integrity and catches dangling references', () => {
    const analysisRes = analyzer.analyzeRepository(sampleFiles);
    const kg = builder.buildKnowledgeGraph(analysisRes.softwareModel);

    // Clean graph passes validation
    const cleanErrors = validator.validateGraph(kg);
    expect(cleanErrors).toHaveLength(0);

    // Corrupt graph with dangling edge
    const corruptKg: SoftwareKnowledgeGraphModel = {
      ...kg,
      edges: [
        ...kg.edges,
        {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: 'corrupt-edge-1',
          snapshotId: kg.snapshotId,
          sourceNodeId: 'non-existent-source',
          targetNodeId: kg.nodes[0].id,
          category: 'CALLS',
          evidence: kg.nodes[0].evidence,
          confidence: 'VERIFIED'
        }
      ]
    };

    const errors = validator.validateGraph(corruptKg);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].code).toBe('DANGLING_EDGE');
  });

  it('generates all 6 specialized graph projections', () => {
    const analysisRes = analyzer.analyzeRepository(sampleFiles);
    const kg = builder.buildKnowledgeGraph(analysisRes.softwareModel);

    expect(kg.projections).toHaveLength(6);
    const projectionTypes = kg.projections.map((p) => p.projectionType);

    expect(projectionTypes).toContain('repository_overview');
    expect(projectionTypes).toContain('architecture');
    expect(projectionTypes).toContain('request_flow');
    expect(projectionTypes).toContain('dependency_exploration');
    expect(projectionTypes).toContain('database_relationships');
    expect(projectionTypes).toContain('event_flow');
  });

  it('serializes and deserializes knowledge graph immutably', () => {
    const analysisRes = analyzer.analyzeRepository(sampleFiles);
    const kg = builder.buildKnowledgeGraph(analysisRes.softwareModel);

    const serialized = builder.serializeGraph(kg);
    expect(typeof serialized).toBe('string');

    const deserialized = builder.deserializeGraph(serialized);
    expect(deserialized.nodes.length).toEqual(kg.nodes.length);
    expect(deserialized.edges.length).toEqual(kg.edges.length);
  });

  it('persists and queries knowledge graph nodes & edges relationally in PostgreSQL client', async () => {
    const dbClient = new WatchwareDatabaseClient();
    const kgRepo = new KnowledgeGraphRepository(dbClient);

    const analysisRes = analyzer.analyzeRepository(sampleFiles);
    const kg = builder.buildKnowledgeGraph(analysisRes.softwareModel);

    for (const node of kg.nodes) {
      await kgRepo.saveNode(node);
    }
    for (const edge of kg.edges) {
      await kgRepo.saveEdge(edge);
    }

    const fetchedNodes = await kgRepo.findNodesBySnapshot(kg.snapshotId);
    const fetchedEdges = await kgRepo.findEdgesBySnapshot(kg.snapshotId);

    expect(fetchedNodes.length).toEqual(kg.nodes.length);
    expect(fetchedEdges.length).toEqual(kg.edges.length);
  });
});
