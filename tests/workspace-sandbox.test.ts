import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  WorkspaceSandbox,
  FileClassifier,
  SecretScanner
} from '../packages/sandbox/src/index.js';
import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';

describe('Watchware Workspace Sandbox Subsystem & Secret Safety', () => {
  let sandbox: WorkspaceSandbox;
  let jobId: string;
  let classifier: FileClassifier;
  let scanner: SecretScanner;

  beforeEach(() => {
    jobId = randomUUID();
    sandbox = new WorkspaceSandbox(jobId, { maxSingleFileSizeBytes: 1024 * 1024 }); // 1 MB limit
    classifier = new FileClassifier();
    scanner = new SecretScanner();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it('rejects path traversal attempts pointing outside workspace root', () => {
    expect(() => sandbox.resolveSafePath('../../etc/passwd')).toThrow(/Path traversal attack detected/);
    expect(() => sandbox.resolveSafePath('../../../windows/system32/cmd.exe')).toThrow(/Path traversal attack detected/);
  });

  it('detects and rejects malicious symlinks pointing outside workspace root', () => {
    const outsideFile = path.join(process.cwd(), 'package.json');
    const linkPath = sandbox.resolveSafePath('src/malicious_symlink.ts');

    const parentDir = path.dirname(linkPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    try {
      fs.symlinkSync(outsideFile, linkPath);
      expect(() => sandbox.readFile('src/malicious_symlink.ts')).toThrow(/Malicious symlink detected/);
    } catch (err: any) {
      if (err.code === 'EPERM') {
        // Windows non-admin OS behavior - verify createSymlink boundary validation instead
        expect(() => sandbox.createSymlink('../../package.json', 'src/sym.ts')).toThrow(/Path traversal attack detected|outside workspace/);
      } else {
        throw err;
      }
    }
  });

  it('rejects files exceeding configured single file size limits', () => {
    const oversizedBuffer = Buffer.alloc(2 * 1024 * 1024); // 2 MB > 1 MB limit
    expect(() => sandbox.writeFile('src/bigfile.bin', oversizedBuffer)).toThrow(/exceeds single file size limit/);
  });

  it('classifies files into 10 explicit categories and records classification decisions', () => {
    expect(classifier.classifyFile('src/index.ts').category).toBe('SOURCE');
    expect(classifier.classifyFile('tests/app.test.ts').category).toBe('TEST');
    expect(classifier.classifyFile('.github/workflows/ci.yml').category).toBe('INFRA');
    expect(classifier.classifyFile('docker-compose.yml').category).toBe('INFRA');
    expect(classifier.classifyFile('README.md').category).toBe('DOCUMENTATION');
    expect(classifier.classifyFile('node_modules/express/index.js').category).toBe('VENDOR');
    expect(classifier.classifyFile('node_modules/express/index.js').shouldIgnore).toBe(true);
    expect(classifier.classifyFile('dist/bundle.js').category).toBe('GENERATED');
    expect(classifier.classifyFile('dist/bundle.js').shouldIgnore).toBe(true);
  });

  it('scans and redacts likely credentials and secrets before semantic processing', () => {
    const rawContent = `
const awsKey = "AKIAIOSFODNN7EXAMPLE";
const githubToken = "ghp_1234567890abcdefghijklmnopqrstuvwxyz";
const dbUrl = "postgresql://dbuser:supersecretpass@localhost:5432/mydb";
`;

    const result = scanner.scanAndRedact(rawContent);
    expect(result.hasSecrets).toBe(true);
    expect(result.detectedCount).toBe(3);
    expect(result.sanitizedContent).toContain('[REDACTED_SECRET:AWS_KEY]');
    expect(result.sanitizedContent).toContain('[REDACTED_SECRET:GITHUB_TOKEN]');
    expect(result.sanitizedContent).toContain('[REDACTED_PASSWORD]');
    expect(result.sanitizedContent).not.toContain('AKIAIOSFODNN7EXAMPLE');
    expect(result.sanitizedContent).not.toContain('ghp_1234567890abcdefghijklmnopqrstuvwxyz');
  });

  it('guarantees workspace directory cleanup on completion or failure', () => {
    const writtenPath = sandbox.writeFile('src/temp.ts', 'export const temp = true;');
    expect(fs.existsSync(writtenPath)).toBe(true);

    sandbox.cleanup();
    expect(fs.existsSync(sandbox.workspaceDir)).toBe(false);
  });
});
