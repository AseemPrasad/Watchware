import {
  DependencyLayer,
  EvidenceRecord,
  LayeredDependencyGraph,
  LayeredGraphEdge,
  LayeredGraphNode,
  MultiLayerDependencyModel,
  SoftwareModel
} from '@watchware/contracts';
import { AnalysisFile } from './parser-interface.js';
import { TopologyAnalyzer } from './topology-analyzer.js';
import { MonorepoClassifier } from './monorepo-classifier.js';
import { randomUUID } from 'crypto';

export class LayeredGraphBuilder {
  private topologyAnalyzer = new TopologyAnalyzer();
  private monorepoClassifier = new MonorepoClassifier();

  public buildMultiLayerModel(
    files: AnalysisFile[],
    softwareModel: SoftwareModel,
    repoId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): MultiLayerDependencyModel {
    // Build 5 distinct layers
    const fileGraph = this.buildFileLayer(files, softwareModel, repoId, snapshotId);
    const moduleGraph = this.buildModuleLayer(files, softwareModel, repoId, snapshotId);
    const packageGraph = this.buildPackageLayer(files, repoId, snapshotId);
    const serviceGraph = this.buildServiceLayer(files, repoId, snapshotId);
    const infraGraph = this.buildInfraLayer(files, repoId, snapshotId);

    const layers: LayeredDependencyGraph[] = [
      fileGraph,
      moduleGraph,
      packageGraph,
      serviceGraph,
      infraGraph
    ];

    // Monorepo Boundaries & Classification
    const monorepoBoundaries = this.monorepoClassifier.detectMonorepoBoundaries(files);
    const inferences = this.monorepoClassifier.classifyComponents(files, packageGraph, monorepoBoundaries, repoId, snapshotId);

    // Topological Observations across layers
    const observations = this.topologyAnalyzer.analyzeTopology(layers, files);

    return {
      layers,
      observations,
      inferences,
      monorepoBoundaries
    };
  }

  private buildFileLayer(
    files: AnalysisFile[],
    softwareModel: SoftwareModel,
    repoId: string,
    snapshotId: string
  ): LayeredDependencyGraph {
    const nodes: LayeredGraphNode[] = files.map((f) => ({
      id: f.filePath,
      name: f.filePath.split('/').pop() || f.filePath,
      layer: 'FILE',
      path: f.filePath
    }));

    const edges: LayeredGraphEdge[] = [];
    const fileSet = new Set(files.map((f) => f.filePath));

    // File import dependencies derived from SoftwareModel dependencies
    for (const dep of softwareModel.dependencies) {
      const srcFile = dep.sourceSymbolId.split(':')[0];
      const targetFile = dep.targetSymbolId.split(':')[0];

      if (srcFile && targetFile && srcFile !== targetFile && fileSet.has(srcFile) && fileSet.has(targetFile)) {
        edges.push({
          sourceId: srcFile,
          targetId: targetFile,
          layer: 'FILE',
          dependencyType: 'IMPORT',
          evidence: dep.evidence,
          resolutionStatus: dep.resolutionStatus || 'RESOLVED'
        });
      }
    }

    return {
      layer: 'FILE',
      nodes,
      edges
    };
  }

  private buildModuleLayer(
    files: AnalysisFile[],
    softwareModel: SoftwareModel,
    repoId: string,
    snapshotId: string
  ): LayeredDependencyGraph {
    const moduleMap = new Map<string, LayeredGraphNode>();
    const edges: LayeredGraphEdge[] = [];

    for (const f of files) {
      const parts = f.filePath.split('/');
      const dirPath = parts.length > 1 ? parts.slice(0, -1).join('/') : '.';
      if (!moduleMap.has(dirPath)) {
        moduleMap.set(dirPath, {
          id: dirPath,
          name: dirPath,
          layer: 'MODULE',
          path: dirPath
        });
      }
    }

    for (const mod of softwareModel.modules) {
      const dirPath = mod.path.split('/').slice(0, -1).join('/') || '.';
      if (!moduleMap.has(dirPath)) {
        moduleMap.set(dirPath, {
          id: dirPath,
          name: dirPath,
          layer: 'MODULE',
          path: dirPath
        });
      }
    }

    // Build Module-to-Module edges
    for (const dep of softwareModel.dependencies) {
      const srcFile = dep.sourceSymbolId.split(':')[0];
      const targetFile = dep.targetSymbolId.split(':')[0];

      const srcMod = srcFile.split('/').slice(0, -1).join('/') || '.';
      const targetMod = targetFile.split('/').slice(0, -1).join('/') || '.';

      if (srcMod !== targetMod && moduleMap.has(srcMod) && moduleMap.has(targetMod)) {
        edges.push({
          sourceId: srcMod,
          targetId: targetMod,
          layer: 'MODULE',
          dependencyType: 'IMPORT',
          evidence: dep.evidence,
          resolutionStatus: 'RESOLVED'
        });
      }
    }

    return {
      layer: 'MODULE',
      nodes: Array.from(moduleMap.values()),
      edges
    };
  }

  private buildPackageLayer(
    files: AnalysisFile[],
    repoId: string,
    snapshotId: string
  ): LayeredDependencyGraph {
    const nodes: LayeredGraphNode[] = [];
    const edges: LayeredGraphEdge[] = [];

    const pkgFiles = files.filter(
      (f) => f.filePath.endsWith('package.json') || f.filePath.endsWith('go.mod') || f.filePath.endsWith('pom.xml')
    );

    for (const pkgFile of pkgFiles) {
      if (pkgFile.filePath.endsWith('package.json')) {
        try {
          const json = JSON.parse(pkgFile.content);
          const pkgName = json.name || pkgFile.filePath;
          nodes.push({
            id: pkgFile.filePath,
            name: pkgName,
            layer: 'PACKAGE',
            path: pkgFile.filePath
          });

          const allDeps = {
            ...json.dependencies,
            ...json.devDependencies
          };

          for (const [depName, version] of Object.entries(allDeps)) {
            const evidence: EvidenceRecord = {
              schemaVersion: '1.0',
              createdAt: new Date().toISOString(),
              id: randomUUID(),
              repositoryId: repoId,
              snapshotId,
              filePath: pkgFile.filePath,
              startLocation: { line: 1, column: 0 },
              endLocation: { line: 1, column: 0 },
              entityId: `${pkgFile.filePath}->${depName}`,
              evidenceType: 'STATIC_AST',
              confidence: 'VERIFIED',
              description: `Package dependency ${depName}@${version}`,
              snippet: `"${depName}": "${version}"`
            };

            const isWorkspace = String(version).startsWith('workspace:') || String(version).startsWith('file:');

            edges.push({
              sourceId: pkgFile.filePath,
              targetId: depName,
              layer: 'PACKAGE',
              dependencyType: isWorkspace ? 'WORKSPACE_DEPENDENCY' : 'PACKAGE_DEPENDENCY',
              evidence,
              resolutionStatus: 'RESOLVED'
            });
          }
        } catch {
          // Ignore invalid package JSON safely
        }
      }
    }

    return {
      layer: 'PACKAGE',
      nodes,
      edges
    };
  }

  private buildServiceLayer(
    files: AnalysisFile[],
    repoId: string,
    snapshotId: string
  ): LayeredDependencyGraph {
    const nodes: LayeredGraphNode[] = [];
    const edges: LayeredGraphEdge[] = [];

    // Detect runtime service components (PostgreSQL, Redis, HTTP endpoints)
    for (const f of files) {
      if (f.content.includes('pg') || f.content.includes('postgres') || f.content.includes('drizzle') || f.content.includes('prisma')) {
        nodes.push({
          id: `${f.filePath}:postgres`,
          name: 'PostgreSQL Database',
          layer: 'SERVICE'
        });

        edges.push({
          sourceId: f.filePath,
          targetId: `${f.filePath}:postgres`,
          layer: 'SERVICE',
          dependencyType: 'RUNTIME_SERVICE',
          evidence: this.makeEvidence(f.filePath, 'PostgreSQL runtime service dependency', repoId, snapshotId),
          resolutionStatus: 'RESOLVED'
        });
      }

      if (f.content.includes('redis') || f.content.includes('bullmq') || f.content.includes('ioredis')) {
        nodes.push({
          id: `${f.filePath}:redis`,
          name: 'Redis Cache/Queue',
          layer: 'SERVICE'
        });

        edges.push({
          sourceId: f.filePath,
          targetId: `${f.filePath}:redis`,
          layer: 'SERVICE',
          dependencyType: 'RUNTIME_SERVICE',
          evidence: this.makeEvidence(f.filePath, 'Redis runtime service dependency', repoId, snapshotId),
          resolutionStatus: 'RESOLVED'
        });
      }
    }

    return {
      layer: 'SERVICE',
      nodes,
      edges
    };
  }

  private buildInfraLayer(
    files: AnalysisFile[],
    repoId: string,
    snapshotId: string
  ): LayeredDependencyGraph {
    const nodes: LayeredGraphNode[] = [];
    const edges: LayeredGraphEdge[] = [];

    const infraFiles = files.filter(
      (f) =>
        f.filePath.includes('docker') ||
        f.filePath.includes('docker-compose') ||
        f.filePath.endsWith('.tf') ||
        f.filePath.includes('.github/workflows')
    );

    for (const inf of infraFiles) {
      nodes.push({
        id: inf.filePath,
        name: inf.filePath.split('/').pop() || inf.filePath,
        layer: 'INFRASTRUCTURE',
        path: inf.filePath
      });

      if (inf.filePath.includes('docker-compose')) {
        edges.push({
          sourceId: inf.filePath,
          targetId: 'Docker Engine',
          layer: 'INFRASTRUCTURE',
          dependencyType: 'DEPLOYMENT_DEPENDENCY',
          evidence: this.makeEvidence(inf.filePath, 'Docker Compose container deployment dependency', repoId, snapshotId),
          resolutionStatus: 'RESOLVED'
        });
      }
    }

    return {
      layer: 'INFRASTRUCTURE',
      nodes,
      edges
    };
  }

  private makeEvidence(filePath: string, desc: string, repoId: string, snapshotId: string): EvidenceRecord {
    return {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: randomUUID(),
      repositoryId: repoId,
      snapshotId,
      filePath,
      startLocation: { line: 1, column: 0 },
      endLocation: { line: 1, column: 0 },
      entityId: filePath,
      evidenceType: 'STATIC_AST',
      confidence: 'VERIFIED',
      description: desc,
      snippet: desc
    };
  }
}
