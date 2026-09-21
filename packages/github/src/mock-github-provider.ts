import { GitHubProvider, GitHubRepoMetadata, GitHubTreeEntry } from './provider-interface.js';
import { NotFoundError, SecuritySandboxError, ValidationError } from '@watchware/errors';
import { createHash } from 'crypto';

export class MockGitHubProvider implements GitHubProvider {
  private publicRepos = new Set([
    'watchware/watchware-core',
    'expressjs/express',
    'facebook/react',
    'vercel/next.js',
    'pallets/flask',
    'fastify/fastify'
  ]);

  private privateRepos = new Set([
    'watchware/private-enterprise',
    'acme/secret-app'
  ]);

  public async getRepositoryMetadata(
    owner: string,
    repo: string,
    token?: string
  ): Promise<GitHubRepoMetadata> {
    const fullName = `${owner}/${repo}`;

    if (this.privateRepos.has(fullName)) {
      if (!token || token === 'invalid_token') {
        throw new SecuritySandboxError(`Access denied to private repository ${fullName}. Authentication token is missing or invalid.`);
      }
      return {
        owner,
        name: repo,
        fullName,
        isPrivate: true,
        defaultBranch: 'main',
        description: 'Private enterprise repository'
      };
    }

    if (!this.publicRepos.has(fullName)) {
      throw new NotFoundError(`GitHub repository ${fullName} not found`);
    }

    return {
      owner,
      name: repo,
      fullName,
      isPrivate: false,
      defaultBranch: 'main',
      description: 'Public open-source repository'
    };
  }

  public async resolveRefToCommitSha(
    owner: string,
    repo: string,
    ref: string,
    token?: string
  ): Promise<string> {
    // Validate repository exists first
    await this.getRepositoryMetadata(owner, repo, token);

    // If ref is already a 40-character hex commit SHA, return as is
    if (/^[0-9a-f]{40}$/i.test(ref)) {
      return ref.toLowerCase();
    }

    // Deterministically compute 40-character commit SHA for requested ref
    const seed = `${owner}/${repo}:${ref}:pinned_commit`;
    const hash = createHash('sha1').update(seed).digest('hex');
    return hash;
  }

  public async inspectRepositoryTree(
    owner: string,
    repo: string,
    commitSha: string,
    token?: string
  ): Promise<GitHubTreeEntry[]> {
    await this.getRepositoryMetadata(owner, repo, token);
    return [
      { path: 'package.json', type: 'blob', size: 500, sha: 'sha_pkg' },
      { path: 'src/index.ts', type: 'blob', size: 1200, sha: 'sha_idx' }
    ];
  }

  public async fetchRepositoryArchive(
    owner: string,
    repo: string,
    commitSha: string,
    token?: string
  ): Promise<Buffer> {
    await this.getRepositoryMetadata(owner, repo, token);
    return Buffer.from(`mock_archive_zip_for_${owner}_${repo}_at_${commitSha}`);
  }
}
