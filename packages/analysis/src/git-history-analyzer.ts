import {
  CodeSymbol,
  EvidenceRecord,
  GitCommitKind,
  GitCommitRecord,
  GitFileChurn,
  GitHistoryAnalysisModel,
  GitSymbolEvolution
} from '@watchware/contracts';
import { randomUUID } from 'crypto';

export interface RawGitCommitInput {
  sha: string;
  authorName: string;
  authorEmail: string;
  timestamp: string;
  message: string;
  filesModified: string[];
  additions: number;
  deletions: number;
  renames?: { oldPath: string; newPath: string }[];
}

export class GitHistoryAnalyzer {
  public analyzeGitHistory(
    commitInputs: RawGitCommitInput[],
    symbols: CodeSymbol[] = [],
    branches: string[] = ['main'],
    tags: string[] = [],
    repoId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): GitHistoryAnalysisModel {
    const commits: GitCommitRecord[] = [];
    const fileChurnMap = new Map<string, GitFileChurn>();
    const symbolEvolution: GitSymbolEvolution[] = [];

    const symbolLookup = new Map<string, CodeSymbol>();
    for (const s of symbols) {
      symbolLookup.set(s.name.toLowerCase(), s);
    }

    for (const input of commitInputs) {
      const commitKind = this.classifyCommitFactually(input.message);
      const evidence: EvidenceRecord = {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: randomUUID(),
        repositoryId: repoId,
        snapshotId,
        filePath: input.filesModified[0] || 'repository',
        startLocation: { line: 1, column: 0 },
        endLocation: { line: 1, column: 0 },
        entityId: input.sha,
        evidenceType: 'GIT_HISTORY',
        confidence: 'VERIFIED',
        description: `Git commit ${input.sha.substring(0, 7)}: ${input.message.trim()}`,
        snippet: `commit ${input.sha}\nAuthor: ${input.authorName} <${input.authorEmail}>\n\n    ${input.message}`
      };

      commits.push({
        sha: input.sha,
        author: {
          name: input.authorName,
          email: input.authorEmail
        },
        timestamp: input.timestamp,
        message: input.message,
        commitKind,
        filesModified: input.filesModified,
        additions: input.additions,
        deletions: input.deletions,
        evidence
      });

      // Update File Churn
      for (const filePath of input.filesModified) {
        const existing = fileChurnMap.get(filePath) || {
          filePath,
          commitCount: 0,
          totalAdditions: 0,
          totalDeletions: 0,
          renameHistory: []
        };

        existing.commitCount += 1;
        existing.totalAdditions += Math.ceil(input.additions / Math.max(1, input.filesModified.length));
        existing.totalDeletions += Math.ceil(input.deletions / Math.max(1, input.filesModified.length));

        if (input.renames) {
          for (const ren of input.renames) {
            if (ren.newPath === filePath || ren.oldPath === filePath) {
              existing.renameHistory.push({
                oldPath: ren.oldPath,
                newPath: ren.newPath,
                commitSha: input.sha
              });
            }
          }
        }

        fileChurnMap.set(filePath, existing);
      }

      // Symbol Evolution (Factual Tracking based on commit message and changed files)
      for (const [symNameLower, sym] of symbolLookup.entries()) {
        if (input.filesModified.includes(sym.filePath)) {
          let action: 'INTRODUCED' | 'REMOVED' | 'MODIFIED' = 'MODIFIED';
          const msgLower = input.message.toLowerCase();

          if (msgLower.includes('add') || msgLower.includes('create') || msgLower.includes('introduce')) {
            action = 'INTRODUCED';
          } else if (msgLower.includes('delete') || msgLower.includes('remove')) {
            action = 'REMOVED';
          }

          symbolEvolution.push({
            symbolId: sym.id,
            symbolName: sym.name,
            action,
            commitSha: input.sha,
            timestamp: input.timestamp,
            evidence: {
              schemaVersion: '1.0',
              createdAt: new Date().toISOString(),
              id: randomUUID(),
              repositoryId: repoId,
              snapshotId,
              filePath: sym.filePath,
              startLocation: { line: 1, column: 0 },
              endLocation: { line: 1, column: 0 },
              entityId: `${sym.id}:${input.sha}`,
              evidenceType: 'GIT_HISTORY',
              confidence: 'VERIFIED',
              description: `Symbol ${sym.name} ${action.toLowerCase()} in commit ${input.sha.substring(0, 7)}`,
              snippet: input.message
            }
          });
        }
      }
    }

    return {
      version: '1.0',
      commits,
      fileChurn: Array.from(fileChurnMap.values()),
      symbolEvolution,
      branches,
      tags,
      totalCommitsAnalyzed: commits.length
    };
  }

  private classifyCommitFactually(message: string): GitCommitKind {
    const msgLower = message.toLowerCase();
    if (msgLower.startsWith('feat') || msgLower.includes('feature') || msgLower.includes('add ')) {
      return 'FEATURE_INTRO';
    }
    if (msgLower.startsWith('fix') || msgLower.includes('bug') || msgLower.includes('hotfix')) {
      return 'BUG_FIX';
    }
    if (msgLower.startsWith('refactor') || msgLower.includes('clean') || msgLower.includes('rename')) {
      return 'REFACTOR';
    }
    if (msgLower.startsWith('docs') || msgLower.includes('readme') || msgLower.includes('documentation')) {
      return 'DOCUMENTATION';
    }
    if (msgLower.startsWith('chore') || msgLower.includes('deps') || msgLower.includes('bump')) {
      return 'CHORE';
    }
    return 'UNKNOWN';
  }
}
