import {
  ArchitecturalInference,
  ComponentClassificationKind,
  EvidenceRecord,
  LayeredDependencyGraph
} from '@watchware/contracts';
import { AnalysisFile } from './parser-interface.js';
import { randomUUID } from 'crypto';

export interface MonorepoBoundary {
  packagePath: string;
  packageName: string;
  isWorkspaceRoot: boolean;
  workspaceDependencies: string[];
}

export class MonorepoClassifier {
  public detectMonorepoBoundaries(files: AnalysisFile[]): MonorepoBoundary[] {
    const boundaries: MonorepoBoundary[] = [];
    const rootWorkspaceFile = files.find(
      (f) =>
        f.filePath === 'pnpm-workspace.yaml' ||
        f.filePath === 'lerna.json' ||
        f.filePath === 'go.work' ||
        f.filePath === 'turbo.json'
    );

    const isMonorepo = Boolean(rootWorkspaceFile);

    for (const f of files) {
      if (f.filePath.endsWith('package.json')) {
        try {
          const json = JSON.parse(f.content);
          const pkgName = json.name || f.filePath;
          const isRoot = f.filePath === 'package.json' || f.filePath === './package.json';

          const wsDeps: string[] = [];
          const allDeps = { ...json.dependencies, ...json.devDependencies };
          for (const [depName, ver] of Object.entries(allDeps)) {
            if (String(ver).startsWith('workspace:')) {
              wsDeps.push(depName);
            }
          }

          boundaries.push({
            packagePath: f.filePath,
            packageName: pkgName,
            isWorkspaceRoot: isRoot && isMonorepo,
            workspaceDependencies: wsDeps
          });
        } catch {
          // Ignore invalid package JSON safely
        }
      }
    }

    return boundaries;
  }

  public classifyComponents(
    files: AnalysisFile[],
    packageGraph: LayeredDependencyGraph,
    boundaries: MonorepoBoundary[],
    repoId: string,
    snapshotId: string
  ): ArchitecturalInference[] {
    const inferences: ArchitecturalInference[] = [];

    for (const b of boundaries) {
      const pathLower = b.packagePath.toLowerCase();
      let classifiedKind: ComponentClassificationKind = 'LIBRARY';
      let reasoning = 'Default component classification based on package structure';

      if (pathLower.includes('worker')) {
        classifiedKind = 'WORKER_PROCESS';
        reasoning = 'Package path or naming indicates background worker process execution';
      } else if (pathLower.includes('api') || pathLower.includes('server') || pathLower.includes('backend')) {
        classifiedKind = 'SERVICE';
        reasoning = 'Package path indicates HTTP backend service application';
      } else if (pathLower.includes('web') || pathLower.includes('app') || pathLower.includes('frontend')) {
        classifiedKind = 'APPLICATION';
        reasoning = 'Package path indicates web frontend application';
      } else if (pathLower.includes('cli') || pathLower.includes('bin')) {
        classifiedKind = 'CLI_APP';
        reasoning = 'Package path indicates command-line interface application';
      }

      const evidence: EvidenceRecord = {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: randomUUID(),
        repositoryId: repoId,
        snapshotId,
        filePath: b.packagePath,
        startLocation: { line: 1, column: 0 },
        endLocation: { line: 1, column: 0 },
        entityId: b.packagePath,
        evidenceType: 'STATIC_AST',
        confidence: 'OBSERVED',
        description: `Component classification evidence for ${b.packageName}: ${reasoning}`,
        snippet: `Package: ${b.packageName} (${b.packagePath})`
      };

      inferences.push({
        targetId: b.packagePath,
        classifiedKind,
        confidence: 'OBSERVED',
        evidence: [evidence],
        reasoning
      });
    }

    return inferences;
  }
}
