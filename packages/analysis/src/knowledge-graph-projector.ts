import {
  GraphEdge,
  GraphNode,
  GraphProjection,
  GraphProjectionType,
  SoftwareKnowledgeGraphModel
} from '@watchware/contracts';

export class KnowledgeGraphProjector {
  public createProjections(
    nodes: GraphNode[],
    edges: GraphEdge[]
  ): GraphProjection[] {
    const projections: GraphProjection[] = [
      this.projectRepositoryOverview(nodes, edges),
      this.projectArchitecture(nodes, edges),
      this.projectRequestFlow(nodes, edges),
      this.projectDependencyExploration(nodes, edges),
      this.projectDatabaseRelationships(nodes, edges),
      this.projectEventFlow(nodes, edges)
    ];

    return projections;
  }

  private projectRepositoryOverview(nodes: GraphNode[], edges: GraphEdge[]): GraphProjection {
    const relCategories = new Set(['Repository', 'Project', 'Package', 'Directory', 'File', 'Module']);
    const targetNodes = nodes.filter((n) => relCategories.has(n.category));
    const targetNodeIds = new Set(targetNodes.map((n) => n.id));
    const targetEdges = edges.filter(
      (e) => targetNodeIds.has(e.sourceNodeId) && targetNodeIds.has(e.targetNodeId)
    );

    return {
      projectionType: 'repository_overview',
      nodeIds: Array.from(targetNodeIds),
      edgeIds: targetEdges.map((e) => e.id),
      description: 'Repository file tree, project, package, and module workspace structure projection'
    };
  }

  private projectArchitecture(nodes: GraphNode[], edges: GraphEdge[]): GraphProjection {
    const archCategories = new Set(['Service', 'Database', 'Queue', 'ExternalService', 'Deployment', 'Package']);
    const targetNodes = nodes.filter((n) => archCategories.has(n.category));
    const targetNodeIds = new Set(targetNodes.map((n) => n.id));
    const targetEdges = edges.filter(
      (e) => targetNodeIds.has(e.sourceNodeId) && targetNodeIds.has(e.targetNodeId)
    );

    return {
      projectionType: 'architecture',
      nodeIds: Array.from(targetNodeIds),
      edgeIds: targetEdges.map((e) => e.id),
      description: 'High-level system services, databases, queues, deployments, and package boundary projection'
    };
  }

  private projectRequestFlow(nodes: GraphNode[], edges: GraphEdge[]): GraphProjection {
    const flowCategories = new Set(['Endpoint', 'Class', 'Function', 'Method', 'Service', 'Table']);
    const flowRelCategories = new Set(['EXPOSES', 'CALLS', 'HANDLES', 'READS_FROM', 'WRITES_TO']);
    const targetNodes = nodes.filter((n) => flowCategories.has(n.category));
    const targetNodeIds = new Set(targetNodes.map((n) => n.id));
    const targetEdges = edges.filter(
      (e) =>
        flowRelCategories.has(e.category) &&
        (targetNodeIds.has(e.sourceNodeId) || targetNodeIds.has(e.targetNodeId))
    );

    return {
      projectionType: 'request_flow',
      nodeIds: Array.from(targetNodeIds),
      edgeIds: targetEdges.map((e) => e.id),
      description: 'API Endpoint request path to controller, service logic, and database persistence flow'
    };
  }

  private projectDependencyExploration(nodes: GraphNode[], edges: GraphEdge[]): GraphProjection {
    const depRelCategories = new Set(['IMPORTS', 'EXPORTS', 'DEPENDS_ON', 'USES_TYPE', 'CALLS']);
    const targetEdges = edges.filter((e) => depRelCategories.has(e.category));
    const activeNodeIds = new Set<string>();
    for (const e of targetEdges) {
      activeNodeIds.add(e.sourceNodeId);
      activeNodeIds.add(e.targetNodeId);
    }

    return {
      projectionType: 'dependency_exploration',
      nodeIds: Array.from(activeNodeIds),
      edgeIds: targetEdges.map((e) => e.id),
      description: 'Multi-layered call, import, export, and package dependency exploration graph projection'
    };
  }

  private projectDatabaseRelationships(nodes: GraphNode[], edges: GraphEdge[]): GraphProjection {
    const dbCategories = new Set(['Database', 'Table', 'Column', 'Class']);
    const dbRelCategories = new Set(['READS_FROM', 'WRITES_TO', 'CONTAINS', 'DEPENDS_ON']);
    const targetNodes = nodes.filter((n) => dbCategories.has(n.category));
    const targetNodeIds = new Set(targetNodes.map((n) => n.id));
    const targetEdges = edges.filter(
      (e) =>
        dbRelCategories.has(e.category) &&
        (targetNodeIds.has(e.sourceNodeId) || targetNodeIds.has(e.targetNodeId))
    );

    return {
      projectionType: 'database_relationships',
      nodeIds: Array.from(targetNodeIds),
      edgeIds: targetEdges.map((e) => e.id),
      description: 'Database tables, columns, ORM models, and read/write operations projection'
    };
  }

  private projectEventFlow(nodes: GraphNode[], edges: GraphEdge[]): GraphProjection {
    const eventCategories = new Set(['Event', 'Queue', 'Function', 'Method', 'Service']);
    const eventRelCategories = new Set(['EMITS', 'CONSUMES', 'HANDLES']);
    const targetNodes = nodes.filter((n) => eventCategories.has(n.category));
    const targetNodeIds = new Set(targetNodes.map((n) => n.id));
    const targetEdges = edges.filter(
      (e) =>
        eventRelCategories.has(e.category) &&
        (targetNodeIds.has(e.sourceNodeId) || targetNodeIds.has(e.targetNodeId))
    );

    return {
      projectionType: 'event_flow',
      nodeIds: Array.from(targetNodeIds),
      edgeIds: targetEdges.map((e) => e.id),
      description: 'Emitted events, message queues, and async consumer handling flow projection'
    };
  }
}
