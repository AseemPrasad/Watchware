import { AnalysisFile } from './parser-interface.js';

export interface FileIndexerOptions {
  ignorePatterns?: string[];
}

export class RepositoryFileIndexer {
  private ignorePatterns: string[];

  constructor(options?: FileIndexerOptions) {
    this.ignorePatterns = options?.ignorePatterns ?? [
      'node_modules',
      '.git',
      'dist',
      'build',
      '.next',
      'coverage'
    ];
  }

  public shouldIgnore(filePath: string): boolean {
    const normalized = filePath.replace(/\\/g, '/');
    return this.ignorePatterns.some(pattern => 
      normalized.includes(`/${pattern}/`) || 
      normalized.startsWith(`${pattern}/`) ||
      normalized.endsWith(`/${pattern}`)
    );
  }

  public detectLanguage(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'ts':
      case 'tsx':
        return 'typescript';
      case 'js':
      case 'jsx':
      case 'cjs':
      case 'mjs':
        return 'javascript';
      case 'py':
        return 'python';
      case 'go':
        return 'go';
      case 'rs':
        return 'rust';
      case 'java':
        return 'java';
      case 'sql':
        return 'sql';
      default:
        return 'unknown';
    }
  }
}
