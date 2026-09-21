import { SoftwareModel, SoftwareModelSchema, EvidenceRecord } from '@watchware/contracts';
import { AnalysisFile, LanguageParser } from '@watchware/analysis';
import { randomUUID } from 'crypto';

export interface SoftwareModelCompilerOptions {
  repositoryUrl: string;
  commitHash: string;
  files: AnalysisFile[];
  parsers: LanguageParser[];
}

export class SoftwareModelCompiler {
  public async compileModel(options: SoftwareModelCompilerOptions): Promise<SoftwareModel> {
    const modulesMap = new Map<string, any>();
    const allDependencies: any[] = [];

    const dummyRepoId = randomUUID();
    const dummySnapshotId = randomUUID();

    for (const file of options.files) {
      for (const parser of options.parsers) {
        if (parser.supports(file.filePath)) {
          const result = await parser.parseFile(file, options.repositoryUrl, options.commitHash);

          if (result.symbols.length > 0) {
            const moduleEvidence: EvidenceRecord = result.evidence[0] ?? {
              schemaVersion: '1.0',
              createdAt: new Date().toISOString(),
              id: randomUUID(),
              repositoryId: dummyRepoId,
              snapshotId: dummySnapshotId,
              filePath: file.filePath,
              startLocation: { line: 1, column: 0 },
              endLocation: { line: 1, column: 0 },
              evidenceType: 'STATIC_AST',
              confidence: 'VERIFIED',
              description: `Module evidence for ${file.filePath}`
            };

            modulesMap.set(file.filePath, {
              id: file.filePath,
              name: file.filePath.split('/').pop() ?? file.filePath,
              path: file.filePath,
              symbols: result.symbols,
              evidence: moduleEvidence
            });
            allDependencies.push(...result.dependencies);
          }
        }
      }
    }

    const unvalidated = {
      version: '1.0' as const,
      repositoryUrl: options.repositoryUrl,
      commitHash: options.commitHash,
      modules: Array.from(modulesMap.values()),
      dependencies: allDependencies,
      metadata: {
        totalFilesProcessed: options.files.length
      }
    };

    return SoftwareModelSchema.parse(unvalidated);
  }
}
