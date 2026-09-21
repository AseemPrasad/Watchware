import { GitHubProvider, GitHubRepoMetadata, GitHubTreeEntry } from './provider-interface.js';
import { NotFoundError, SecuritySandboxError } from '@watchware/errors';

export class OctokitGitHubProvider implements GitHubProvider {
  public async getRepositoryMetadata(
    owner: string,
    repo: string,
    token?: string
  ): Promise<GitHubRepoMetadata> {
    const headers: Record<string, string> = {
      'User-Agent': 'Watchware-Compiler/1.0',
      'Accept': 'application/vnd.github.v3+json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });

    if (response.status === 404) {
      throw new NotFoundError(`GitHub repository ${owner}/${repo} not found`);
    }

    if (response.status === 401 || response.status === 403) {
      throw new SecuritySandboxError(`Access denied to private repository ${owner}/${repo}`);
    }

    if (!response.ok) {
      throw new Error(`GitHub API error (${response.status}): ${response.statusText}`);
    }

    const data = await response.json();

    return {
      owner: data.owner.login,
      name: data.name,
      fullName: data.full_name,
      isPrivate: data.private,
      defaultBranch: data.default_branch,
      description: data.description ?? undefined
    };
  }

  public async resolveRefToCommitSha(
    owner: string,
    repo: string,
    ref: string,
    token?: string
  ): Promise<string> {
    const headers: Record<string, string> = {
      'User-Agent': 'Watchware-Compiler/1.0',
      'Accept': 'application/vnd.github.v3+json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/commits/${ref}`, { headers });

    if (!response.ok) {
      throw new NotFoundError(`Failed to resolve commit SHA for ${owner}/${repo} at ref ${ref}`);
    }

    const data = await response.json();
    return data.sha;
  }

  public async inspectRepositoryTree(
    owner: string,
    repo: string,
    commitSha: string,
    token?: string
  ): Promise<GitHubTreeEntry[]> {
    const headers: Record<string, string> = {
      'User-Agent': 'Watchware-Compiler/1.0',
      'Accept': 'application/vnd.github.v3+json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${commitSha}?recursive=1`, { headers });
    if (!response.ok) {
      throw new Error(`Failed to inspect repository tree for ${owner}/${repo}`);
    }

    const data = await response.json();
    return (data.tree || []).map((item: any) => ({
      path: item.path,
      type: item.type === 'tree' ? 'tree' : 'blob',
      size: item.size,
      sha: item.sha
    }));
  }

  public async fetchRepositoryArchive(
    owner: string,
    repo: string,
    commitSha: string,
    token?: string
  ): Promise<Buffer> {
    const headers: Record<string, string> = {
      'User-Agent': 'Watchware-Compiler/1.0'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/zipball/${commitSha}`, { headers });
    if (!response.ok) {
      throw new Error(`Failed to fetch repository archive for ${owner}/${repo}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}
