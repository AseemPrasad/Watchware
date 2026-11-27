import { z } from 'zod';
import { EvidenceRecordSchema } from './evidence.js';
import { ConfidenceLevelSchema } from './common.js';
import { SoftwareEntityKindSchema } from './software.js';

export const SymbolKindSchema = SoftwareEntityKindSchema;

export const ResolutionStatusSchema = z.enum([
  'DIRECTLY_VERIFIED',
  'RESOLVED',
  'UNRESOLVED',
  'INFERRED'
]);

export const ExtractionProvenanceSchema = z.object({
  parserName: z.string().min(1),
  ruleId: z.string().min(1),
  astNodeType: z.string().optional(),
  checksum: z.string().optional(),
  timestamp: z.string().min(1)
});

export const SourceLocationSchema = z.object({
  line: z.number().int().min(1),
  column: z.number().int().min(0),
  byteOffset: z.number().int().min(0).optional()
});

export const UnresolvedReferenceSchema = z.object({
  id: z.string().min(1),
  filePath: z.string().min(1),
  referencedName: z.string().min(1),
  expectedKind: SymbolKindSchema.optional(),
  location: SourceLocationSchema,
  reason: z.string().min(1),
  resolutionStatus: z.literal('UNRESOLVED')
});

export const ParserDiagnosticSchema = z.object({
  filePath: z.string().min(1),
  severity: z.enum(['ERROR', 'WARNING', 'INFO']),
  message: z.string().min(1),
  location: SourceLocationSchema,
  nodeSnippet: z.string().optional()
});

export const LanguageCapabilitySchema = z.object({
  languageId: z.string().min(1),
  displayName: z.string().min(1),
  extensions: z.array(z.string()),
  supportsDeclarations: z.boolean(),
  supportsReferences: z.boolean(),
  supportsImportsExports: z.boolean(),
  supportsCalls: z.boolean(),
  supportsTypeRelationships: z.boolean(),
  isPlugin: z.boolean()
});

export const SyntaxNodeSummarySchema = z.object({
  type: z.string().min(1),
  startLocation: SourceLocationSchema,
  endLocation: SourceLocationSchema,
  childrenCount: z.number().int().min(0)
});

export const SymbolDeclarationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  qualifiedName: z.string().min(1),
  kind: SymbolKindSchema,
  filePath: z.string().min(1),
  language: z.string().optional(),
  scope: z.string().optional(),
  exported: z.boolean(),
  location: z.object({
    start: SourceLocationSchema,
    end: SourceLocationSchema
  }),
  evidence: EvidenceRecordSchema,
  confidence: ConfidenceLevelSchema,
  resolutionStatus: ResolutionStatusSchema.default('DIRECTLY_VERIFIED'),
  provenance: ExtractionProvenanceSchema.optional()
});

export const SymbolReferenceSchema = z.object({
  symbolName: z.string().min(1),
  filePath: z.string().min(1),
  location: SourceLocationSchema,
  contextSnippet: z.string().optional()
});

export const ImportExportSchema = z.object({
  type: z.enum(['IMPORT', 'EXPORT']),
  sourceModule: z.string().optional(),
  symbolName: z.string().min(1),
  alias: z.string().optional(),
  filePath: z.string().min(1),
  location: SourceLocationSchema
});

export const CallSiteSchema = z.object({
  callerSymbolId: z.string().optional(),
  calleeName: z.string().min(1),
  filePath: z.string().min(1),
  location: SourceLocationSchema,
  argumentCount: z.number().int().min(0)
});

export const TypeRelationshipSchema = z.object({
  sourceTypeName: z.string().min(1),
  targetTypeName: z.string().min(1),
  relationshipType: z.enum(['EXTENDS', 'IMPLEMENTS', 'EMBEDS', 'USES_TYPE']),
  filePath: z.string().min(1),
  location: SourceLocationSchema
});

export const CodeSymbolSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  qualifiedName: z.string().optional(),
  kind: SymbolKindSchema,
  filePath: z.string().min(1),
  exported: z.boolean(),
  evidence: EvidenceRecordSchema,
  confidence: ConfidenceLevelSchema,
  resolutionStatus: ResolutionStatusSchema.optional(),
  provenance: ExtractionProvenanceSchema.optional()
});

export const DependencyEdgeSchema = z.object({
  sourceSymbolId: z.string().min(1),
  targetSymbolId: z.string().min(1),
  edgeType: z.enum(['CALLS', 'IMPORTS', 'INHERITS', 'USES_TYPE', 'QUERIES_TABLE']),
  evidence: EvidenceRecordSchema,
  resolutionStatus: ResolutionStatusSchema.optional()
});

export const ModuleComponentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  path: z.string().min(1),
  symbols: z.array(CodeSymbolSchema),
  evidence: EvidenceRecordSchema
});

export const DependencyLayerSchema = z.enum([
  'FILE',
  'MODULE',
  'PACKAGE',
  'SERVICE',
  'INFRASTRUCTURE'
]);

export const DependencyTypeSchema = z.enum([
  'IMPORT',
  'PACKAGE_DEPENDENCY',
  'WORKSPACE_DEPENDENCY',
  'RUNTIME_SERVICE',
  'BUILD_DEPENDENCY',
  'DEPLOYMENT_DEPENDENCY'
]);

export const ComponentClassificationKindSchema = z.enum([
  'APPLICATION',
  'LIBRARY',
  'SERVICE',
  'WORKER_PROCESS',
  'CLI_APP'
]);

export const LayeredGraphNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  layer: DependencyLayerSchema,
  path: z.string().optional(),
  componentKind: ComponentClassificationKindSchema.optional(),
  metadata: z.record(z.unknown()).optional()
});

export const LayeredGraphEdgeSchema = z.object({
  sourceId: z.string().min(1),
  targetId: z.string().min(1),
  layer: DependencyLayerSchema,
  dependencyType: DependencyTypeSchema,
  evidence: EvidenceRecordSchema,
  resolutionStatus: ResolutionStatusSchema.default('RESOLVED')
});

export const LayeredDependencyGraphSchema = z.object({
  layer: DependencyLayerSchema,
  nodes: z.array(LayeredGraphNodeSchema),
  edges: z.array(LayeredGraphEdgeSchema)
});

export const StructuralObservationSchema = z.object({
  cycles: z.array(z.object({
    layer: DependencyLayerSchema,
    cycleNodes: z.array(z.string())
  })),
  highFanInNodes: z.array(z.object({
    nodeId: z.string().min(1),
    layer: DependencyLayerSchema,
    fanInCount: z.number().int().min(0)
  })),
  highFanOutNodes: z.array(z.object({
    nodeId: z.string().min(1),
    layer: DependencyLayerSchema,
    fanOutCount: z.number().int().min(0)
  })),
  isolatedModules: z.array(z.string()),
  duplicatedDependencies: z.array(z.object({
    packageName: z.string().min(1),
    versions: z.array(z.string())
  })),
  centralInfrastructureComponents: z.array(z.string()),
  entryPoints: z.array(z.string())
});

export const ArchitecturalInferenceSchema = z.object({
  targetId: z.string().min(1),
  classifiedKind: ComponentClassificationKindSchema,
  confidence: ConfidenceLevelSchema,
  evidence: z.array(EvidenceRecordSchema),
  reasoning: z.string().min(1)
});

export const MultiLayerDependencyModelSchema = z.object({
  layers: z.array(LayeredDependencyGraphSchema),
  observations: StructuralObservationSchema,
  inferences: z.array(ArchitecturalInferenceSchema),
  monorepoBoundaries: z.array(z.object({
    packagePath: z.string().min(1),
    packageName: z.string().min(1),
    isWorkspaceRoot: z.boolean(),
    workspaceDependencies: z.array(z.string())
  }))
});

export const ApiProtocolSchema = z.enum([
  'REST',
  'GRAPHQL',
  'GRPC',
  'WEBSOCKET',
  'EVENT_PUBSUB'
]);

export const ApiEndpointSchema = z.object({
  id: z.string().min(1),
  protocol: ApiProtocolSchema,
  httpMethod: z.string().optional(),
  path: z.string().min(1),
  filePath: z.string().min(1),
  controllerSymbolId: z.string().optional(),
  serviceSymbolId: z.string().optional(),
  validationSymbolId: z.string().optional(),
  persistenceSymbolId: z.string().optional(),
  evidence: EvidenceRecordSchema
});

export const DatabaseRelationshipConfidenceSchema = z.enum([
  'DECLARED_RELATIONSHIP',
  'STATIC_USAGE',
  'INFERRED_RELATIONSHIP',
  'RUNTIME_OBSERVED'
]);

export const DatabaseColumnSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  isPrimaryKey: z.boolean(),
  isNullable: z.boolean(),
  referencesTable: z.string().optional(),
  referencesColumn: z.string().optional()
});

export const DatabaseTableSchema = z.object({
  tableName: z.string().min(1),
  filePath: z.string().min(1),
  columns: z.array(DatabaseColumnSchema),
  relationshipConfidence: DatabaseRelationshipConfidenceSchema,
  evidence: EvidenceRecordSchema
});

export const DatabaseOperationSchema = z.object({
  tableName: z.string().min(1),
  operationType: z.enum(['READ', 'WRITE']),
  filePath: z.string().min(1),
  location: SourceLocationSchema,
  evidence: EvidenceRecordSchema
});

export const ConfigurationRecordSchema = z.object({
  key: z.string().min(1),
  valueSnippet: z.string().optional(),
  filePath: z.string().min(1),
  isSecret: z.boolean(),
  redactedValue: z.string().optional(),
  isFeatureFlag: z.boolean(),
  serviceEndpoint: z.string().optional(),
  evidence: EvidenceRecordSchema
});

export const TestLinkStatusSchema = z.enum([
  'DOCUMENTED',
  'STATICALLY_LINKED_TO_TEST',
  'RUNTIME_COVERED',
  'NOT_DETERMINED'
]);

export const TestCaseSchema = z.object({
  id: z.string().min(1),
  suiteName: z.string().min(1),
  testName: z.string().min(1),
  filePath: z.string().min(1),
  isIntegrationTest: z.boolean(),
  symbolsUnderTest: z.array(z.string()),
  linkStatus: TestLinkStatusSchema,
  evidence: EvidenceRecordSchema
});

export const SpecializedDomainAnalysisModelSchema = z.object({
  apiEndpoints: z.array(ApiEndpointSchema),
  databaseTables: z.array(DatabaseTableSchema),
  databaseOperations: z.array(DatabaseOperationSchema),
  configurations: z.array(ConfigurationRecordSchema),
  testCases: z.array(TestCaseSchema)
});

export const GitCommitKindSchema = z.enum([
  'FEATURE_INTRO',
  'BUG_FIX',
  'REFACTOR',
  'DOCUMENTATION',
  'CHORE',
  'UNKNOWN'
]);

export const GitAuthorSchema = z.object({
  name: z.string().min(1),
  email: z.string().min(1)
});

export const GitCommitRecordSchema = z.object({
  sha: z.string().min(1),
  author: GitAuthorSchema,
  timestamp: z.string().min(1),
  message: z.string().min(1),
  commitKind: GitCommitKindSchema,
  filesModified: z.array(z.string()),
  additions: z.number().int().min(0),
  deletions: z.number().int().min(0),
  evidence: EvidenceRecordSchema
});

export const GitFileChurnSchema = z.object({
  filePath: z.string().min(1),
  commitCount: z.number().int().min(0),
  totalAdditions: z.number().int().min(0),
  totalDeletions: z.number().int().min(0),
  renameHistory: z.array(z.object({
    oldPath: z.string().min(1),
    newPath: z.string().min(1),
    commitSha: z.string().min(1)
  }))
});

export const GitSymbolEvolutionSchema = z.object({
  symbolId: z.string().min(1),
  symbolName: z.string().min(1),
  action: z.enum(['INTRODUCED', 'REMOVED', 'MODIFIED']),
  commitSha: z.string().min(1),
  timestamp: z.string().min(1),
  evidence: EvidenceRecordSchema
});

export const GitHistoryAnalysisModelSchema = z.object({
  version: z.literal('1.0'),
  commits: z.array(GitCommitRecordSchema),
  fileChurn: z.array(GitFileChurnSchema),
  symbolEvolution: z.array(GitSymbolEvolutionSchema),
  branches: z.array(z.string()),
  tags: z.array(z.string()),
  totalCommitsAnalyzed: z.number().int().min(0)
});

export const RuntimeAnalysisStatusSchema = z.enum([
  'SUPPORTED',
  'PARTIALLY_SUPPORTED',
  'SKIPPED',
  'FAILED'
]);

export const RuntimeObservationTypeSchema = z.enum([
  'EXECUTED_TEST',
  'OBSERVED_CALL_PATH',
  'RUNTIME_CONFIGURATION',
  'HTTP_TRACE',
  'DATABASE_INTERACTION',
  'EMITTED_EVENT',
  'STATE_TRANSITION'
]);

export const RuntimeObservationSchema = z.object({
  id: z.string().min(1),
  type: RuntimeObservationTypeSchema,
  summary: z.string().min(1),
  sourceSymbolId: z.string().optional(),
  targetSymbolId: z.string().optional(),
  filePath: z.string().optional(),
  payload: z.record(z.unknown()).optional(),
  timestamp: z.string().min(1),
  evidence: EvidenceRecordSchema,
  confidence: z.literal('OBSERVED')
});

export const RuntimeCapabilityReportSchema = z.object({
  status: RuntimeAnalysisStatusSchema,
  isolationPassed: z.boolean(),
  restrictedNetworkEnforced: z.boolean(),
  credentialsSanitized: z.boolean(),
  executionDurationMs: z.number().nonnegative(),
  reasons: z.array(z.string()),
  supportedFeatures: z.array(z.string())
});

export const RuntimeAnalysisModelSchema = z.object({
  capabilityReport: RuntimeCapabilityReportSchema,
  observations: z.array(RuntimeObservationSchema)
});

export const SoftwareModelSchema = z.object({
  version: z.literal('1.0'),
  repositoryUrl: z.string().url(),
  commitHash: z.string().min(1),
  modules: z.array(ModuleComponentSchema),
  dependencies: z.array(DependencyEdgeSchema),
  unresolvedReferences: z.array(UnresolvedReferenceSchema).optional(),
  multiLayerDependencyModel: MultiLayerDependencyModelSchema.optional(),
  specializedDomainModel: SpecializedDomainAnalysisModelSchema.optional(),
  gitHistoryModel: GitHistoryAnalysisModelSchema.optional(),
  runtimeAnalysisModel: RuntimeAnalysisModelSchema.optional(),
  metadata: z.record(z.unknown())
});

export type SymbolKind = z.infer<typeof SymbolKindSchema>;
export type ResolutionStatus = z.infer<typeof ResolutionStatusSchema>;
export type ExtractionProvenance = z.infer<typeof ExtractionProvenanceSchema>;
export type UnresolvedReference = z.infer<typeof UnresolvedReferenceSchema>;
export type SourceLocation = z.infer<typeof SourceLocationSchema>;
export type ParserDiagnostic = z.infer<typeof ParserDiagnosticSchema>;
export type LanguageCapability = z.infer<typeof LanguageCapabilitySchema>;
export type SyntaxNodeSummary = z.infer<typeof SyntaxNodeSummarySchema>;
export type SymbolDeclaration = z.infer<typeof SymbolDeclarationSchema>;
export type SymbolReference = z.infer<typeof SymbolReferenceSchema>;
export type ImportExport = z.infer<typeof ImportExportSchema>;
export type CallSite = z.infer<typeof CallSiteSchema>;
export type TypeRelationship = z.infer<typeof TypeRelationshipSchema>;
export type CodeSymbol = z.infer<typeof CodeSymbolSchema>;
export type DependencyEdge = z.infer<typeof DependencyEdgeSchema>;
export type ModuleComponent = z.infer<typeof ModuleComponentSchema>;
export type DependencyLayer = z.infer<typeof DependencyLayerSchema>;
export type DependencyType = z.infer<typeof DependencyTypeSchema>;
export type ComponentClassificationKind = z.infer<typeof ComponentClassificationKindSchema>;
export type LayeredGraphNode = z.infer<typeof LayeredGraphNodeSchema>;
export type LayeredGraphEdge = z.infer<typeof LayeredGraphEdgeSchema>;
export type LayeredDependencyGraph = z.infer<typeof LayeredDependencyGraphSchema>;
export type StructuralObservation = z.infer<typeof StructuralObservationSchema>;
export type ArchitecturalInference = z.infer<typeof ArchitecturalInferenceSchema>;
export type MultiLayerDependencyModel = z.infer<typeof MultiLayerDependencyModelSchema>;

export type ApiProtocol = z.infer<typeof ApiProtocolSchema>;
export type ApiEndpoint = z.infer<typeof ApiEndpointSchema>;
export type DatabaseRelationshipConfidence = z.infer<typeof DatabaseRelationshipConfidenceSchema>;
export type DatabaseColumn = z.infer<typeof DatabaseColumnSchema>;
export type DatabaseTable = z.infer<typeof DatabaseTableSchema>;
export type DatabaseOperation = z.infer<typeof DatabaseOperationSchema>;
export type ConfigurationRecord = z.infer<typeof ConfigurationRecordSchema>;
export type TestLinkStatus = z.infer<typeof TestLinkStatusSchema>;
export type TestCase = z.infer<typeof TestCaseSchema>;
export type SpecializedDomainAnalysisModel = z.infer<typeof SpecializedDomainAnalysisModelSchema>;

export type GitCommitKind = z.infer<typeof GitCommitKindSchema>;
export type GitAuthor = z.infer<typeof GitAuthorSchema>;
export type GitCommitRecord = z.infer<typeof GitCommitRecordSchema>;
export type GitFileChurn = z.infer<typeof GitFileChurnSchema>;
export type GitSymbolEvolution = z.infer<typeof GitSymbolEvolutionSchema>;
export type GitHistoryAnalysisModel = z.infer<typeof GitHistoryAnalysisModelSchema>;

export type RuntimeAnalysisStatus = z.infer<typeof RuntimeAnalysisStatusSchema>;
export type RuntimeObservationType = z.infer<typeof RuntimeObservationTypeSchema>;
export type RuntimeObservation = z.infer<typeof RuntimeObservationSchema>;
export type RuntimeCapabilityReport = z.infer<typeof RuntimeCapabilityReportSchema>;
export type RuntimeAnalysisModel = z.infer<typeof RuntimeAnalysisModelSchema>;
export type SoftwareModel = z.infer<typeof SoftwareModelSchema>;

export interface BlastRadiusResult {
  rootSymbolId: string;
  directDependents: string[];
  transitiveDependents: string[];
  directDependencies: string[];
  transitiveDependencies: string[];
  affectedFiles: string[];
  depthMap: Record<string, number>;
}

/**
 * Deterministically computes the blast-radius of a symbol in a SoftwareModel.
 * Pure read-only function with zero side-effects.
 */
export function computeSymbolBlastRadius(
  model: SoftwareModel,
  symbolId: string,
  maxDepth: number = 5
): BlastRadiusResult {
  const directDeps = new Set<string>();
  const directDependents = new Set<string>();
  const transDeps = new Set<string>();
  const transDependents = new Set<string>();
  const depthMap: Record<string, number> = { [symbolId]: 0 };

  const allSymbols: CodeSymbol[] = [];
  const symbolFilePathMap = new Map<string, string>();

  for (const mod of model.modules || []) {
    for (const sym of mod.symbols || []) {
      allSymbols.push(sym as CodeSymbol);
      if ((sym as any).filePath) {
        symbolFilePathMap.set(sym.id, (sym as any).filePath);
      } else if (mod.path) {
        symbolFilePathMap.set(sym.id, mod.path);
      }
    }
  }

  // Adjacency lists
  const outEdges = new Map<string, string[]>(); // source -> targets (outgoing dependencies)
  const inEdges = new Map<string, string[]>();  // target -> sources (incoming dependents / callers)

  for (const edge of model.dependencies || []) {
    const src = (edge as any).sourceSymbolId || (edge as any).source;
    const tgt = (edge as any).targetSymbolId || (edge as any).target;

    if (src && tgt) {
      if (!outEdges.has(src)) outEdges.set(src, []);
      outEdges.get(src)!.push(tgt);

      if (!inEdges.has(tgt)) inEdges.set(tgt, []);
      inEdges.get(tgt)!.push(src);
    }
  }

  // 1. Direct callers / incoming dependents
  for (const caller of inEdges.get(symbolId) || []) {
    directDependents.add(caller);
    transDependents.add(caller);
    depthMap[caller] = 1;
  }

  // 2. Transitive dependents (upstream blast radius)
  let currentFrontier = Array.from(directDependents);
  let currentDepth = 1;
  while (currentFrontier.length > 0 && currentDepth < maxDepth) {
    currentDepth++;
    const nextFrontier: string[] = [];
    for (const node of currentFrontier) {
      for (const caller of inEdges.get(node) || []) {
        if (!transDependents.has(caller) && caller !== symbolId) {
          transDependents.add(caller);
          depthMap[caller] = currentDepth;
          nextFrontier.push(caller);
        }
      }
    }
    currentFrontier = nextFrontier;
  }

  // 3. Direct outgoing dependencies
  for (const dep of outEdges.get(symbolId) || []) {
    directDeps.add(dep);
    transDeps.add(dep);
    if (depthMap[dep] === undefined) depthMap[dep] = -1;
  }

  // 4. Transitive outgoing dependencies (downstream)
  let depFrontier = Array.from(directDeps);
  let depDepth = 1;
  while (depFrontier.length > 0 && depDepth < maxDepth) {
    depDepth++;
    const nextDepFrontier: string[] = [];
    for (const node of depFrontier) {
      for (const dep of outEdges.get(node) || []) {
        if (!transDeps.has(dep) && dep !== symbolId) {
          transDeps.add(dep);
          if (depthMap[dep] === undefined) depthMap[dep] = -depDepth;
          nextDepFrontier.push(dep);
        }
      }
    }
    depFrontier = nextDepFrontier;
  }

  const affectedFilesSet = new Set<string>();
  const rootFile = symbolFilePathMap.get(symbolId);
  if (rootFile) affectedFilesSet.add(rootFile);

  for (const id of transDependents) {
    const filePath = symbolFilePathMap.get(id);
    if (filePath) affectedFilesSet.add(filePath);
  }

  return {
    rootSymbolId: symbolId,
    directDependents: Array.from(directDependents),
    transitiveDependents: Array.from(transDependents),
    directDependencies: Array.from(directDeps),
    transitiveDependencies: Array.from(transDeps),
    affectedFiles: Array.from(affectedFilesSet),
    depthMap
  };
}


