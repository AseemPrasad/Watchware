import {
  GraphEdge,
  GraphNode,
  GraphNodeCategory,
  GraphRelationshipCategory,
  SoftwareKnowledgeGraphModel
} from '@watchware/contracts';

export interface GraphValidationError {
  code: 'DANGLING_EDGE' | 'INVALID_RELATIONSHIP' | 'MISSING_PROVENANCE' | 'DUPLICATE_NODE';
  message: string;
  entityId: string;
}

export class KnowledgeGraphValidator {
  private allowedNodeCategories = new Set<GraphNodeCategory>([
    'Repository',
    'Project',
    'Package',
    'Directory',
    'File',
    'Module',
    'Class',
    'Function',
    'Method',
    'Variable',
    'Endpoint',
    'Service',
    'Database',
    'Table',
    'Column',
    'Event',
    'Queue',
    'ExternalService',
    'Config',
    'Test',
    'Deployment'
  ]);

  private allowedRelationshipCategories = new Set<GraphRelationshipCategory>([
    'CONTAINS',
    'IMPORTS',
    'EXPORTS',
    'CALLS',
    'INHERITS',
    'IMPLEMENTS',
    'READS_FROM',
    'WRITES_TO',
    'EMITS',
    'CONSUMES',
    'DEPENDS_ON',
    'EXPOSES',
    'HANDLES',
    'TESTED_BY',
    'CONFIGURED_BY',
    'DEPLOYED_AS'
  ]);

  public validateGraph(model: SoftwareKnowledgeGraphModel): GraphValidationError[] {
    const errors: GraphValidationError[] = [];
    const nodeMap = new Map<string, GraphNode>();

    // 1. Validate nodes and check for duplicate IDs
    for (const node of model.nodes) {
      if (nodeMap.has(node.id)) {
        errors.push({
          code: 'DUPLICATE_NODE',
          message: `Duplicate graph node ID detected: ${node.id}`,
          entityId: node.id
        });
      }
      nodeMap.set(node.id, node);

      if (!this.allowedNodeCategories.has(node.category)) {
        errors.push({
          code: 'INVALID_RELATIONSHIP',
          message: `Node '${node.id}' has invalid category '${node.category}'`,
          entityId: node.id
        });
      }

      if (!node.evidence || !node.evidence.snapshotId) {
        errors.push({
          code: 'MISSING_PROVENANCE',
          message: `Node '${node.id}' is missing evidence provenance`,
          entityId: node.id
        });
      }
    }

    // 2. Validate edges for dangling references & invalid relationship categories
    for (const edge of model.edges) {
      if (!this.allowedRelationshipCategories.has(edge.category)) {
        errors.push({
          code: 'INVALID_RELATIONSHIP',
          message: `Edge '${edge.id}' has invalid relationship category '${edge.category}'`,
          entityId: edge.id
        });
      }

      const sourceNode = nodeMap.get(edge.sourceNodeId);
      const targetNode = nodeMap.get(edge.targetNodeId);

      if (!sourceNode) {
        errors.push({
          code: 'DANGLING_EDGE',
          message: `Edge '${edge.id}' references non-existent source node '${edge.sourceNodeId}'`,
          entityId: edge.id
        });
      }

      if (!targetNode) {
        errors.push({
          code: 'DANGLING_EDGE',
          message: `Edge '${edge.id}' references non-existent target node '${edge.targetNodeId}'`,
          entityId: edge.id
        });
      }

      if (!edge.evidence || !edge.evidence.snapshotId) {
        errors.push({
          code: 'MISSING_PROVENANCE',
          message: `Edge '${edge.id}' is missing evidence provenance`,
          entityId: edge.id
        });
      }
    }

    return errors;
  }
}
