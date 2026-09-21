import { z } from 'zod';

export const FileCategorySchema = z.enum([
  'SOURCE',
  'TEST',
  'CONFIG',
  'INFRA',
  'DOCUMENTATION',
  'GENERATED',
  'VENDOR',
  'BINARY',
  'ASSET',
  'UNKNOWN'
]);

export type FileCategory = z.infer<typeof FileCategorySchema>;

export interface ClassificationDecision {
  filePath: string;
  category: FileCategory;
  shouldIgnore: boolean;
  reason: string;
}

export class FileClassifier {
  private vendorDirs = new Set([
    'node_modules',
    'vendor',
    'third_party',
    'bower_components'
  ]);

  private generatedDirs = new Set([
    'dist',
    'build',
    '.next',
    'target',
    'coverage',
    'caches',
    '.cache',
    'out'
  ]);

  private binaryExtensions = new Set([
    'exe', 'dll', 'so', 'dylib', 'bin', 'o', 'a', 'pyc', 'class', 'wasm', 'jar'
  ]);

  private assetExtensions = new Set([
    'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'mp3', 'mp4', 'wav', 'ttf', 'woff', 'woff2'
  ]);

  public classifyFile(filePath: string): ClassificationDecision {
    const normalized = filePath.replace(/\\/g, '/');
    const segments = normalized.split('/');
    const filename = segments[segments.length - 1];
    const ext = filename.includes('.') ? filename.split('.').pop()?.toLowerCase() ?? '' : '';

    // Check Vendor directories
    if (segments.some((seg) => this.vendorDirs.has(seg))) {
      return {
        filePath,
        category: 'VENDOR',
        shouldIgnore: true,
        reason: 'Matches vendor directory pattern'
      };
    }

    // Check Generated directories
    if (segments.some((seg) => this.generatedDirs.has(seg))) {
      return {
        filePath,
        category: 'GENERATED',
        shouldIgnore: true,
        reason: 'Matches build artifact directory pattern'
      };
    }

    // Check Test patterns
    if (
      normalized.includes('/tests/') ||
      normalized.includes('/__tests__/') ||
      filename.includes('.test.') ||
      filename.includes('.spec.') ||
      filename.startsWith('test_')
    ) {
      return {
        filePath,
        category: 'TEST',
        shouldIgnore: false,
        reason: 'Matches test pattern'
      };
    }

    // Check Infrastructure & Cloud config
    if (
      normalized.includes('.github/') ||
      filename === 'docker-compose.yml' ||
      filename === 'Dockerfile' ||
      ext === 'tf' ||
      filename.startsWith('.env')
    ) {
      return {
        filePath,
        category: 'INFRA',
        shouldIgnore: false,
        reason: 'Matches infrastructure & environment configuration pattern'
      };
    }

    // Check Configuration files
    if (
      ext === 'json' || ext === 'yaml' || ext === 'yml' || ext === 'toml' ||
      filename.includes('config') || filename.startsWith('.')
    ) {
      return {
        filePath,
        category: 'CONFIG',
        shouldIgnore: false,
        reason: 'Matches configuration file pattern'
      };
    }

    // Check Documentation files
    if (
      ext === 'md' || ext === 'rst' || ext === 'txt' ||
      filename.toLowerCase().startsWith('readme') || filename.toLowerCase().startsWith('license')
    ) {
      return {
        filePath,
        category: 'DOCUMENTATION',
        shouldIgnore: false,
        reason: 'Matches documentation file pattern'
      };
    }

    // Check Binaries
    if (this.binaryExtensions.has(ext)) {
      return {
        filePath,
        category: 'BINARY',
        shouldIgnore: true,
        reason: 'Matches compiled binary extension'
      };
    }

    // Check Assets
    if (this.assetExtensions.has(ext)) {
      return {
        filePath,
        category: 'ASSET',
        shouldIgnore: false,
        reason: 'Matches media asset extension'
      };
    }

    // Source files (default code files)
    if (['ts', 'tsx', 'js', 'jsx', 'py', 'go', 'rs', 'java', 'c', 'cpp', 'h', 'sql'].includes(ext)) {
      return {
        filePath,
        category: 'SOURCE',
        shouldIgnore: false,
        reason: 'Matches source code language extension'
      };
    }

    return {
      filePath,
      category: 'UNKNOWN',
      shouldIgnore: false,
      reason: 'Uncategorized file extension'
    };
  }
}
