import { z } from 'zod';
import { BaseContractSchema, ConfidenceLevelSchema } from './common.js';
import { EvidenceRecordSchema } from './evidence.js';

export const GraphNodeCategorySchema = z.enum([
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

export const GraphRelationshipCategorySchema = z.enum([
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

export const GraphNodeSchema = BaseContractSchema.extend({
  id: z.string().min(1),
  snapshotId: z.string().uuid(),
  category: GraphNodeCategorySchema,
  name: z.string().min(1),
  qualifiedName: z.string().optional(),
  filePath: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
  evidence: EvidenceRecordSchema,
  confidence: ConfidenceLevelSchema
});

export const GraphEdgeSchema = BaseContractSchema.extend({
  id: z.string().min(1),
  snapshotId: z.string().uuid(),
  sourceNodeId: z.string().min(1),
  targetNodeId: z.string().min(1),
  category: GraphRelationshipCategorySchema,
  metadata: z.record(z.unknown()).optional(),
  evidence: EvidenceRecordSchema,
  confidence: ConfidenceLevelSchema
});

export const GraphProjectionTypeSchema = z.enum([
  'repository_overview',
  'architecture',
  'request_flow',
  'dependency_exploration',
  'database_relationships',
  'event_flow'
]);

export const GraphProjectionSchema = z.object({
  projectionType: GraphProjectionTypeSchema,
  nodeIds: z.array(z.string()),
  edgeIds: z.array(z.string()),
  description: z.string().min(1)
});

export const SoftwareKnowledgeGraphModelSchema = z.object({
  version: z.literal('1.0'),
  repositoryId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  nodes: z.array(GraphNodeSchema),
  edges: z.array(GraphEdgeSchema),
  projections: z.array(GraphProjectionSchema),
  createdAt: z.string().min(1)
});

export type GraphNodeCategory = z.infer<typeof GraphNodeCategorySchema>;
export type GraphRelationshipCategory = z.infer<typeof GraphRelationshipCategorySchema>;
export type GraphNode = z.infer<typeof GraphNodeSchema>;
export type GraphEdge = z.infer<typeof GraphEdgeSchema>;
export type GraphProjectionType = z.infer<typeof GraphProjectionTypeSchema>;
export type GraphProjection = z.infer<typeof GraphProjectionSchema>;
export type SoftwareKnowledgeGraphModel = z.infer<typeof SoftwareKnowledgeGraphModelSchema>;
