import {
  CodeSymbol,
  DependencyEdge,
  EvidenceRecord,
  GitHistoryAnalysisModel,
  LanguageCapability,
  MultiLayerDependencyModel,
  ParserDiagnostic,
  RuntimeAnalysisModel,
  SoftwareModel,
  SpecializedDomainAnalysisModel,
  UnresolvedReference
} from '@watchware/contracts';
import { LanguageCapabilityRegistry } from './language-registry.js';
import { TreeSitterParserCapability, ParseOutput } from './tree-sitter-parser.js';
import { LanguageExtractor, ExtractionResult } from './extractors/base-extractor.js';
import { TypeScriptExtractor } from './extractors/typescript-extractor.js';
import { PythonExtractor } from './extractors/python-extractor.js';
import { JavaExtractor } from './extractors/java-extractor.js';
import { GoExtractor } from './extractors/go-extractor.js';
import { ApiExtractor } from './extractors/api-extractor.js';
import { DatabaseExtractor } from './extractors/database-extractor.js';
import { ConfigurationExtractor } from './extractors/config-extractor.js';
import { TestExtractor } from './extractors/test-extractor.js';
import { GitHistoryAnalyzer, RawGitCommitInput } from './git-history-analyzer.js';
import { RuntimeAnalyzer, RuntimeAnalyzerOptions } from './runtime-analyzer.js';
import { FallbackExtractor, LanguagePlugin } from './plugins/plugin-interface.js';
import { SymbolResolverCapability } from './symbol-resolver.js';
import { LayeredGraphBuilder } from './layered-graph-builder.js';
import { AnalysisFile } from './parser-interface.js';
import { randomUUID } from 'crypto';

export interface FileAnalysisResult {
  filePath: string;
  languageId: string;
  capability?: LanguageCapability;
  parseOutput: ParseOutput;
  extraction: ExtractionResult;
  diagnostics: ParserDiagnostic[];
}

export interface RepositoryAnalysisResult {
  repositoryUrl: string;
  commitHash: string;
  files: FileAnalysisResult[];
  symbols: CodeSymbol[];
  dependencies: DependencyEdge[];
  unresolvedReferences: UnresolvedReference[];
  multiLayerDependencyModel?: MultiLayerDependencyModel;
  specializedDomainModel?: SpecializedDomainAnalysisModel;
  gitHistoryModel?: GitHistoryAnalysisModel;
  runtimeAnalysisModel?: RuntimeAnalysisModel;
  diagnostics: ParserDiagnostic[];
  softwareModel: SoftwareModel;
}

export class LanguageAnalyzer {
  private registry: LanguageCapabilityRegistry;
  private parser: TreeSitterParserCapability;
  private extractors: LanguageExtractor[] = [];
  private plugins: Map<string, LanguagePlugin> = new Map();
  private resolver: SymbolResolverCapability;
  private fallbackExtractor: FallbackExtractor;
  private layeredGraphBuilder: LayeredGraphBuilder;

  private apiExtractor = new ApiExtractor();
  private databaseExtractor = new DatabaseExtractor();
  private configExtractor = new ConfigurationExtractor();
  private testExtractor = new TestExtractor();
  private gitHistoryAnalyzer = new GitHistoryAnalyzer();
  private runtimeAnalyzer = new RuntimeAnalyzer();

  constructor() {
    this.registry = new LanguageCapabilityRegistry();
    this.parser = new TreeSitterParserCapability();
    this.resolver = new SymbolResolverCapability();
    this.fallbackExtractor = new FallbackExtractor();
    this.layeredGraphBuilder = new LayeredGraphBuilder();

    // Register built-in high-quality extractors
    this.extractors.push(new TypeScriptExtractor());
    this.extractors.push(new PythonExtractor());
    this.extractors.push(new JavaExtractor());
    this.extractors.push(new GoExtractor());
  }

  public registerPlugin(plugin: LanguagePlugin): void {
    this.registry.registerLanguage(plugin.capability);
    this.plugins.set(plugin.capability.languageId, plugin);
  }

  public analyzeFile(file: AnalysisFile): FileAnalysisResult {
    const capability = this.registry.detectLanguage(file.filePath);
    const languageId = capability ? capability.languageId : 'unknown';

    // 1. Parse AST & capture parser diagnostics safely
    let parseOutput: ParseOutput;
    try {
      parseOutput = this.parser.parseText(file.filePath, languageId, file.content);
    } catch (err: any) {
      // Robust fault-tolerance: parse error in single file must never crash repo analysis
      const diag: ParserDiagnostic = {
        filePath: file.filePath,
        severity: 'ERROR',
        message: `Fatal parse exception: ${err?.message || 'Unknown error'}`,
        location: { line: 1, column: 0, byteOffset: 0 }
      };
      parseOutput = {
        filePath: file.filePath,
        languageId,
        rootNode: {
          type: 'error',
          text: file.content,
          startLocation: { line: 1, column: 0, byteOffset: 0 },
          endLocation: { line: 1, column: 0, byteOffset: 0 },
          children: [],
          isError: true,
          isMissing: false
        },
        diagnostics: [diag],
        hasErrors: true
      };
    }

    // 2. Locate extractor for language or use plugin / fallback extractor
    let extractor = this.extractors.find((e) => e.supports(languageId));
    if (!extractor && this.plugins.has(languageId)) {
      extractor = this.plugins.get(languageId)!.extractor;
    }
    if (!extractor) {
      extractor = this.fallbackExtractor;
    }

    // 3. Extract declarations, references, imports, calls, type relationships
    let extraction: ExtractionResult;
    try {
      extraction = extractor.extract(parseOutput, file.content);
    } catch (err: any) {
      parseOutput.diagnostics.push({
        filePath: file.filePath,
        severity: 'ERROR',
        message: `Extraction exception: ${err?.message || 'Unknown error'}`,
        location: { line: 1, column: 0, byteOffset: 0 }
      });
      extraction = this.fallbackExtractor.extract(parseOutput, file.content);
    }

    return {
      filePath: file.filePath,
      languageId,
      capability,
      parseOutput,
      extraction,
      diagnostics: parseOutput.diagnostics
    };
  }

  public async analyzeRepositoryAsync(
    files: AnalysisFile[],
    repositoryUrl: string = 'https://github.com/watchware/demo',
    commitHash: string = '0000000000000000000000000000000000000000',
    options?: {
      enableGitHistory?: boolean;
      commits?: RawGitCommitInput[];
      branches?: string[];
      tags?: string[];
      enableRuntimeAnalysis?: boolean;
      runtimeOptions?: RuntimeAnalyzerOptions;
    }
  ): Promise<RepositoryAnalysisResult> {
    const syncRes = this.analyzeRepository(files, repositoryUrl, commitHash, options);

    if (options?.enableRuntimeAnalysis) {
      try {
        const runtimeModel = await this.runtimeAnalyzer.analyzeWorkspace(
          '/mock/workspace',
          '00000000-0000-0000-0000-000000000001',
          options.runtimeOptions
        );
        syncRes.runtimeAnalysisModel = runtimeModel;
        syncRes.softwareModel.runtimeAnalysisModel = runtimeModel;
      } catch (err: any) {
        // Non-blocking fallback: failure in runtime analysis never fails repo analysis
        const runtimeModel: RuntimeAnalysisModel = {
          capabilityReport: {
            status: 'FAILED',
            isolationPassed: false,
            restrictedNetworkEnforced: true,
            credentialsSanitized: true,
            executionDurationMs: 0,
            reasons: [`Runtime analysis execution error: ${err.message}`],
            supportedFeatures: []
          },
          observations: []
        };
        syncRes.runtimeAnalysisModel = runtimeModel;
        syncRes.softwareModel.runtimeAnalysisModel = runtimeModel;
      }
    }

    return syncRes;
  }

  public analyzeRepository(
    files: AnalysisFile[],
    repositoryUrl: string = 'https://github.com/watchware/demo',
    commitHash: string = '0000000000000000000000000000000000000000',
    options?: {
      enableGitHistory?: boolean;
      commits?: RawGitCommitInput[];
      branches?: string[];
      tags?: string[];
    }
  ): RepositoryAnalysisResult {
    const fileResults: FileAnalysisResult[] = [];
    const allDiagnostics: ParserDiagnostic[] = [];
    const extractions: ExtractionResult[] = [];

    for (const file of files) {
      const res = this.analyzeFile(file);
      fileResults.push(res);
      allDiagnostics.push(...res.diagnostics);
      extractions.push(res.extraction);
    }

    // 4. Resolve symbols, qualified names, and cross-references into DependencyEdge graph
    const resolved = this.resolver.resolveSymbolsAndDependencies(extractions);

    // 5. Construct SoftwareModel
    const dummyRepoId = '00000000-0000-0000-0000-000000000000';
    const dummySnapshotId = '00000000-0000-0000-0000-000000000001';

    const modules = fileResults.map((fr) => {
      const fileSyms = resolved.symbols.filter((s) => s.filePath === fr.filePath);
      const evidence: EvidenceRecord = {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: randomUUID(),
        repositoryId: dummyRepoId,
        snapshotId: dummySnapshotId,
        filePath: fr.filePath,
        startLocation: { line: 1, column: 0 },
        endLocation: { line: 1, column: 0 },
        entityId: fr.filePath,
        evidenceType: 'STATIC_AST',
        confidence: 'VERIFIED',
        description: `Module component for ${fr.filePath}`,
        snippet: fr.filePath
      };

      return {
        id: fr.filePath,
        name: fr.filePath.split('/').pop() || fr.filePath,
        path: fr.filePath,
        symbols: fileSyms,
        evidence
      };
    });

    const multiLayerDependencyModel = this.layeredGraphBuilder.buildMultiLayerModel(
      files,
      {
        version: '1.0',
        repositoryUrl,
        commitHash,
        modules,
        dependencies: resolved.dependencies,
        unresolvedReferences: resolved.unresolvedReferences,
        metadata: {}
      },
      dummyRepoId,
      dummySnapshotId
    );

    // 6. Extract Specialized Domains (API, Database, Configuration, Tests)
    const apiEndpoints = this.apiExtractor.extractEndpoints(files, resolved.symbols, dummyRepoId, dummySnapshotId);
    const dbExtraction = this.databaseExtractor.extractDatabaseSchema(files, dummyRepoId, dummySnapshotId);
    const configurations = this.configExtractor.extractConfigurations(files, dummyRepoId, dummySnapshotId);
    const testCases = this.testExtractor.extractTests(files, resolved.symbols, dummyRepoId, dummySnapshotId);

    const specializedDomainModel: SpecializedDomainAnalysisModel = {
      apiEndpoints,
      databaseTables: dbExtraction.tables,
      databaseOperations: dbExtraction.operations,
      configurations,
      testCases
    };

    // 7. Optional Git History Analysis
    let gitHistoryModel: GitHistoryAnalysisModel | undefined;
    if (options?.enableGitHistory && options.commits) {
      gitHistoryModel = this.gitHistoryAnalyzer.analyzeGitHistory(
        options.commits,
        resolved.symbols,
        options.branches,
        options.tags,
        dummyRepoId,
        dummySnapshotId
      );
    }

    const softwareModel: SoftwareModel = {
      version: '1.0',
      repositoryUrl,
      commitHash,
      modules,
      dependencies: resolved.dependencies,
      unresolvedReferences: resolved.unresolvedReferences,
      multiLayerDependencyModel,
      specializedDomainModel,
      gitHistoryModel,
      metadata: {
        totalFilesAnalyzed: files.length,
        totalDiagnostics: allDiagnostics.length,
        hasParseErrors: allDiagnostics.some((d) => d.severity === 'ERROR'),
        hasGitHistory: Boolean(gitHistoryModel)
      }
    };

    return {
      repositoryUrl,
      commitHash,
      files: fileResults,
      symbols: resolved.symbols,
      dependencies: resolved.dependencies,
      unresolvedReferences: resolved.unresolvedReferences,
      multiLayerDependencyModel,
      specializedDomainModel,
      gitHistoryModel,
      diagnostics: allDiagnostics,
      softwareModel
    };
  }
}

