import { describe, expect, it } from 'vitest';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';
import { RawGitCommitInput } from '../packages/analysis/src/git-history-analyzer.js';

describe('Optional Git History Analyzer Subsystem', () => {
  const analyzer = new LanguageAnalyzer();

  const files: AnalysisFile[] = [
    {
      filePath: 'src/payment.ts',
      content: 'export function processPayment() { return true; }',
      language: 'typescript'
    }
  ];

  const sampleCommits: RawGitCommitInput[] = [
    {
      sha: '1111111111111111111111111111111111111111',
      authorName: 'Jane Developer',
      authorEmail: 'jane@watchware.dev',
      timestamp: '2026-09-20T10:00:00Z',
      message: 'feat: add payment processing module',
      filesModified: ['src/payment.ts'],
      additions: 15,
      deletions: 0
    },
    {
      sha: '2222222222222222222222222222222222222222',
      authorName: 'Alex Maintainer',
      authorEmail: 'alex@watchware.dev',
      timestamp: '2026-09-21T11:00:00Z',
      message: 'fix: validate payment currency payload',
      filesModified: ['src/payment.ts'],
      additions: 5,
      deletions: 2
    },
    {
      sha: '3333333333333333333333333333333333333333',
      authorName: 'Alex Maintainer',
      authorEmail: 'alex@watchware.dev',
      timestamp: '2026-09-21T12:00:00Z',
      message: 'refactor: simplify internal payment validation helper',
      filesModified: ['src/payment.ts'],
      additions: 3,
      deletions: 8
    }
  ];

  it('runs analysis fast without Git log overhead when enableGitHistory is false', () => {
    const res = analyzer.analyzeRepository(files);

    expect(res.gitHistoryModel).toBeUndefined();
    expect(res.softwareModel.gitHistoryModel).toBeUndefined();
    expect(res.softwareModel.metadata.hasGitHistory).toBe(false);
  });

  it('extracts commit history, file churn, symbol evolution, and factual classifications when enableGitHistory is true', () => {
    const res = analyzer.analyzeRepository(files, 'https://github.com/watchware/demo', '3333333333333333333333333333333333333333', {
      enableGitHistory: true,
      commits: sampleCommits,
      branches: ['main', 'release/v1.0'],
      tags: ['v1.0.0']
    });

    expect(res.gitHistoryModel).toBeDefined();
    const gitModel = res.gitHistoryModel!;

    expect(gitModel.totalCommitsAnalyzed).toBe(3);
    expect(gitModel.branches).toContain('main');
    expect(gitModel.tags).toContain('v1.0.0');

    // Factual Commit Classifications
    const featCommit = gitModel.commits.find((c) => c.sha.startsWith('111111'));
    expect(featCommit?.commitKind).toBe('FEATURE_INTRO');
    expect(featCommit?.author.name).toBe('Jane Developer');

    const fixCommit = gitModel.commits.find((c) => c.sha.startsWith('222222'));
    expect(fixCommit?.commitKind).toBe('BUG_FIX');

    const refactorCommit = gitModel.commits.find((c) => c.sha.startsWith('333333'));
    expect(refactorCommit?.commitKind).toBe('REFACTOR');

    // File Churn Metrics
    const paymentChurn = gitModel.fileChurn.find((fc) => fc.filePath === 'src/payment.ts');
    expect(paymentChurn).toBeDefined();
    expect(paymentChurn?.commitCount).toBe(3);
    expect(paymentChurn?.totalAdditions).toBe(23);
    expect(paymentChurn?.totalDeletions).toBe(10);

    // Symbol Evolution
    expect(gitModel.symbolEvolution.length).toBeGreaterThan(0);
    const procPaymentEv = gitModel.symbolEvolution.find((e) => e.symbolName === 'processPayment');
    expect(procPaymentEv).toBeDefined();
    expect(procPaymentEv?.evidence.evidenceType).toBe('GIT_HISTORY');

    // Separate Artifact Persistence
    expect(res.softwareModel.gitHistoryModel).toBeDefined();
    expect(res.softwareModel.metadata.hasGitHistory).toBe(true);
  });
});
