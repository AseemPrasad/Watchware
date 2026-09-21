import { WorkspaceLimits, DEFAULT_WORKSPACE_LIMITS } from './workspace-limits.js';
import { SecuritySandboxError } from '@watchware/errors';
import fs from 'fs';
import path from 'path';
import os from 'os';

export class WorkspaceSandbox {
  public readonly workspaceDir: string;
  private limits: WorkspaceLimits;
  private isCleanedUp: boolean = false;

  constructor(jobId: string, limits?: Partial<WorkspaceLimits>) {
    this.limits = { ...DEFAULT_WORKSPACE_LIMITS, ...limits };
    const tempRoot = os.tmpdir();
    this.workspaceDir = path.join(tempRoot, 'watchware-sandboxes', jobId);
    this.initWorkspace();
  }

  private initWorkspace() {
    if (!fs.existsSync(this.workspaceDir)) {
      fs.mkdirSync(this.workspaceDir, { recursive: true });
    }
  }

  // Validate path stays strictly inside workspace root (Defends against Path Traversal)
  public resolveSafePath(relativePath: string): string {
    const rawResolved = path.resolve(this.workspaceDir, relativePath);
    const normalizedRoot = path.resolve(this.workspaceDir);

    if (!rawResolved.startsWith(normalizedRoot + path.sep) && rawResolved !== normalizedRoot) {
      throw new SecuritySandboxError(
        `Path traversal attack detected! Path ${relativePath} resolves outside workspace root ${this.workspaceDir}`
      );
    }

    return rawResolved;
  }

  // Write file with size limits and path safety
  public writeFile(relativePath: string, content: string | Buffer): string {
    const targetPath = this.resolveSafePath(relativePath);
    const parentDir = path.dirname(targetPath);

    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);
    if (buffer.length > this.limits.maxSingleFileSizeBytes) {
      throw new SecuritySandboxError(
        `File ${relativePath} exceeds single file size limit (${buffer.length} bytes > ${this.limits.maxSingleFileSizeBytes} bytes)`
      );
    }

    fs.writeFileSync(targetPath, buffer);
    return targetPath;
  }

  // Read file safely checking symlink bounds
  public readFile(relativePath: string): string {
    const targetPath = this.resolveSafePath(relativePath);

    if (!fs.existsSync(targetPath)) {
      throw new Error(`File ${relativePath} does not exist in workspace`);
    }

    const realPath = fs.realpathSync(targetPath);
    const normalizedRoot = path.resolve(this.workspaceDir);

    if (!realPath.startsWith(normalizedRoot + path.sep) && realPath !== normalizedRoot) {
      throw new SecuritySandboxError(
        `Malicious symlink detected! Symlink ${relativePath} points outside workspace root to ${realPath}`
      );
    }

    return fs.readFileSync(realPath, 'utf8');
  }

  // Create symlink safely verifying target is within workspace
  public createSymlink(targetRelative: string, linkRelative: string) {
    const targetPath = this.resolveSafePath(targetRelative);
    const linkPath = this.resolveSafePath(linkRelative);
    const normalizedRoot = path.resolve(this.workspaceDir);

    if (!targetPath.startsWith(normalizedRoot + path.sep) && targetPath !== normalizedRoot) {
      throw new SecuritySandboxError(`Cannot create symlink pointing outside workspace root: ${targetRelative}`);
    }

    const parentDir = path.dirname(linkPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    fs.symlinkSync(targetPath, linkPath);
  }

  // Guaranteed cleanup on completion OR failure
  public cleanup() {
    if (this.isCleanedUp) return;
    try {
      if (fs.existsSync(this.workspaceDir)) {
        fs.rmSync(this.workspaceDir, { recursive: true, force: true });
      }
      this.isCleanedUp = true;
    } catch (err) {
      console.error(`Failed to cleanup workspace directory ${this.workspaceDir}:`, err);
    }
  }
}
