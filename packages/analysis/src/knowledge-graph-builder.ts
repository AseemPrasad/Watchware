import {
  EvidenceRecord,
  GraphEdge,
  GraphNode,
  SoftwareKnowledgeGraphModel,
  SoftwareModel
} from '@watchware/contracts';
import { KnowledgeGraphProjector } from './knowledge-graph-projector.js';
import { KnowledgeGraphValidator } from './knowledge-graph-validator.js';
import { randomUUID } from 'crypto';

export class KnowledgeGraphBuilder {
  private projector = new KnowledgeGraphProjector();
  private validator = new KnowledgeGraphValidator();

  public buildKnowledgeGraph(
    softwareModel: SoftwareModel,
    repositoryId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): SoftwareKnowledgeGraphModel {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const nodeMap = new Map<string, GraphNode>();

    // 1. Root Repository & Project Nodes
    const repoNode: GraphNode = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: `repo-${repositoryId}`,
      snapshotId,
      category: 'Repository',
      name: softwareModel.repositoryUrl.split('/').pop() || 'repository',
      qualifiedName: softwareModel.repositoryUrl,
      evidence: this.createSyntheticEvidence('Repository node', repositoryId, snapshotId),
      confidence: 'VERIFIED'
    };
    nodes.push(repoNode);
    nodeMap.set(repoNode.id, repoNode);

    // 2. Directory & File Nodes from Modules
    for (const mod of softwareModel.modules) {
      const fileNode: GraphNode = {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: `file-${mod.path}`,
        snapshotId,
        category: 'File',
        name: mod.name,
        qualifiedName: mod.path,
        filePath: mod.path,
        evidence: mod.evidence,
        confidence: 'VERIFIED'
      };
      nodes.push(fileNode);
      nodeMap.set(fileNode.id, fileNode);

      // Repository CONTAINS File
      edges.push({
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: `edge-contains-${repoNode.id}-${fileNode.id}`,
        snapshotId,
        sourceNodeId: repoNode.id,
        targetNodeId: fileNode.id,
        category: 'CONTAINS',
        evidence: mod.evidence,
        confidence: 'VERIFIED'
      });

      // 3. Code Symbols (Classes, Functions, Methods, Variables)
      for (const sym of mod.symbols) {
        let category: 'Class' | 'Function' | 'Method' | 'Variable' | 'Module' = 'Function';
        if (sym.kind === 'CLASS' || sym.kind === 'INTERFACE' || sym.kind === 'STRUCT') {
          category = 'Class';
        } else if (sym.kind === 'METHOD') {
          category = 'Method';
        } else if (sym.kind === 'VARIABLE' || sym.kind === 'CONSTANT') {
          category = 'Variable';
        } else if (sym.kind === 'MODULE' || sym.kind === 'PACKAGE') {
          category = 'Module';
        }

        const symNode: GraphNode = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: `sym-${sym.id}`,
          snapshotId,
          category,
          name: sym.name,
          qualifiedName: sym.qualifiedName || sym.name,
          filePath: sym.filePath,
          evidence: sym.evidence,
          confidence: sym.confidence
        };
        nodes.push(symNode);
        nodeMap.set(symNode.id, symNode);

        // File CONTAINS Symbol
        edges.push({
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: `edge-contains-${fileNode.id}-${symNode.id}`,
          snapshotId,
          sourceNodeId: fileNode.id,
          targetNodeId: symNode.id,
          category: 'CONTAINS',
          evidence: sym.evidence,
          confidence: 'VERIFIED'
        });
      }
    }

    // 4. Symbol Dependency Edges (CALLS, IMPORTS, INHERITS)
    for (const dep of softwareModel.dependencies) {
      const srcId = `sym-${dep.sourceSymbolId}`;
      const tgtId = `sym-${dep.targetSymbolId}`;

      if (nodeMap.has(srcId) && nodeMap.has(tgtId)) {
        let relCat: 'CALLS' | 'IMPORTS' | 'INHERITS' | 'DEPENDS_ON' = 'CALLS';
        if (dep.edgeType === 'IMPORTS') relCat = 'IMPORTS';
        else if (dep.edgeType === 'INHERITS') relCat = 'INHERITS';
        else if (dep.edgeType === 'USES_TYPE') relCat = 'DEPENDS_ON';

        edges.push({
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: `edge-${dep.edgeType.toLowerCase()}-${srcId}-${tgtId}`,
          snapshotId,
          sourceNodeId: srcId,
          targetNodeId: tgtId,
          category: relCat,
          evidence: dep.evidence,
          confidence: 'VERIFIED'
        });
      }
    }

    // 5. Specialized Domains (Endpoints, Database Tables, Configs, Tests)
    if (softwareModel.specializedDomainModel) {
      const dom = softwareModel.specializedDomainModel;

      // API Endpoints
      for (const ep of dom.apiEndpoints) {
        const epNode: GraphNode = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: `ep-${ep.id}`,
          snapshotId,
          category: 'Endpoint',
          name: `${ep.httpMethod || ep.protocol} ${ep.path}`,
          qualifiedName: ep.path,
          filePath: ep.filePath,
          evidence: ep.evidence,
          confidence: 'VERIFIED'
        };
        nodes.push(epNode);
        nodeMap.set(epNode.id, epNode);

        if (ep.controllerSymbolId && nodeMap.has(`sym-${ep.controllerSymbolId}`)) {
          edges.push({
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: `edge-handles-${epNode.id}-sym-${ep.controllerSymbolId}`,
            snapshotId,
            sourceNodeId: epNode.id,
            targetNodeId: `sym-${ep.controllerSymbolId}`,
            category: 'HANDLES',
            evidence: ep.evidence,
            confidence: 'VERIFIED'
          });
        }
      }

      // Database Tables
      for (const tbl of dom.databaseTables) {
        const tblNode: GraphNode = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: `tbl-${tbl.tableName}`,
          snapshotId,
          category: 'Table',
          name: tbl.tableName,
          qualifiedName: tbl.tableName,
          filePath: tbl.filePath,
          evidence: tbl.evidence,
          confidence: 'VERIFIED'
        };
        nodes.push(tblNode);
        nodeMap.set(tblNode.id, tblNode);
      }

      // Database Operations (READS_FROM, WRITES_TO)
      for (const op of dom.databaseOperations) {
        const tblId = `tbl-${op.tableName}`;
        const fileId = `file-${op.filePath}`;
        if (nodeMap.has(tblId) && nodeMap.has(fileId)) {
          edges.push({
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: `edge-db-${op.operationType.toLowerCase()}-${fileId}-${tblId}`,
            snapshotId,
            sourceNodeId: fileId,
            targetNodeId: tblId,
            category: op.operationType === 'READ' ? 'READS_FROM' : 'WRITES_TO',
            evidence: op.evidence,
            confidence: 'VERIFIED'
          });
        }
      }

      // Configs
      for (const cfg of dom.configurations) {
        const cfgNode: GraphNode = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: `cfg-${cfg.key}`,
          snapshotId,
          category: 'Config',
          name: cfg.key,
          qualifiedName: cfg.key,
          filePath: cfg.filePath,
          evidence: cfg.evidence,
          confidence: 'VERIFIED'
        };
        nodes.push(cfgNode);
        nodeMap.set(cfgNode.id, cfgNode);
      }

      // Tests
      for (const tst of dom.testCases) {
        const tstNode: GraphNode = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: `tst-${tst.id}`,
          snapshotId,
          category: 'Test',
          name: `${tst.suiteName} > ${tst.testName}`,
          qualifiedName: tst.testName,
          filePath: tst.filePath,
          evidence: tst.evidence,
          confidence: 'VERIFIED'
        };
        nodes.push(tstNode);
        nodeMap.set(tstNode.id, tstNode);

        for (const targetSymId of tst.symbolsUnderTest) {
          if (nodeMap.has(`sym-${targetSymId}`)) {
            edges.push({
              schemaVersion: '1.0',
              createdAt: new Date().toISOString(),
              id: `edge-tested-${tstNode.id}-sym-${targetSymId}`,
              snapshotId,
              sourceNodeId: tstNode.id,
              targetNodeId: `sym-${targetSymId}`,
              category: 'TESTED_BY',
              evidence: tst.evidence,
              confidence: 'VERIFIED'
            });
          }
        }
      }
    }

    // 6. Runtime Observations (Events, Queues, Call Traces)
    if (softwareModel.runtimeAnalysisModel) {
      for (const obs of softwareModel.runtimeAnalysisModel.observations) {
        if (obs.type === 'EMITTED_EVENT') {
          const evNode: GraphNode = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: `event-${obs.id}`,
            snapshotId,
            category: 'Event',
            name: obs.summary,
            evidence: obs.evidence,
            confidence: 'OBSERVED'
          };
          nodes.push(evNode);
          nodeMap.set(evNode.id, evNode);
        }
      }
    }

    // 7. Project Projections
    const projections = this.projector.createProjections(nodes, edges);

    const model: SoftwareKnowledgeGraphModel = {
      version: '1.0',
      repositoryId,
      snapshotId,
      nodes,
      edges,
      projections,
      createdAt: new Date().toISOString()
    };

    // 8. Validate Graph Integrity
    const valErrors = this.validator.validateGraph(model);
    if (valErrors.length > 0) {
      throw new Error(`Knowledge Graph validation failed: ${valErrors.map((e) => e.message).join('; ')}`);
    }

    return model;
  }

  public serializeGraph(model: SoftwareKnowledgeGraphModel): string {
    return JSON.stringify(model, null, 2);
  }

  public deserializeGraph(jsonContent: string): SoftwareKnowledgeGraphModel {
    const parsed = JSON.parse(jsonContent);
    const valErrors = this.validator.validateGraph(parsed);
    if (valErrors.length > 0) {
      throw new Error(`Knowledge Graph deserialization validation failed: ${valErrors.map((e) => e.message).join('; ')}`);
    }
    return parsed;
  }

  private createSyntheticEvidence(description: string, repositoryId: string, snapshotId: string): EvidenceRecord {
    return {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: randomUUID(),
      repositoryId,
      snapshotId,
      filePath: 'repository-root',
      startLocation: { line: 1, column: 0 },
      endLocation: { line: 1, column: 0 },
      evidenceType: 'DERIVED_GRAPH',
      confidence: 'VERIFIED',
      description
    };
  }
}
