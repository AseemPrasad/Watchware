export interface GitHubRepoMetadata {
  owner: string;
  name: string;
  fullName: string;
  isPrivate: boolean;
  defaultBranch: string;
  description?: string;
}

export interface GitHubTreeEntry {
  path: string;
  type: 'blob' | 'tree';
  size?: number;
  sha: string;
}

export interface GitHubProvider {
  getRepositoryMetadata(owner: string, repo: string, token?: string): Promise<GitHubRepoMetadata>;
  resolveRefToCommitSha(owner: string, repo: string, ref: string, token?: string): Promise<string>;
  inspectRepositoryTree(owner: string, repo: string, commitSha: string, token?: string): Promise<GitHubTreeEntry[]>;
  fetchRepositoryArchive(owner: string, repo: string, commitSha: string, token?: string): Promise<Buffer>;
}
