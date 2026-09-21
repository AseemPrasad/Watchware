import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../apps/api/src/server.js';
import { MockGitHubProvider, TokenVaultService } from '../packages/github/src/index.js';

describe('Watchware GitHub Provider, Token Vault & Immutable Commit Pinning', () => {
  let app: ReturnType<typeof buildServer>;
  let provider: MockGitHubProvider;
  let vault: TokenVaultService;

  beforeAll(async () => {
    app = buildServer();
    await app.ready();
    provider = new MockGitHubProvider();
    vault = new TokenVaultService();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects invalid GitHub repository URLs with 400 Bad Request', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload: {
        repositoryUrl: 'https://gitlab.com/invalid/repo',
        learningIntent: 'UNDERSTAND'
      }
    });

    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.payload);
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('handles missing repositories with 404 Not Found', async () => {
    await expect(provider.getRepositoryMetadata('watchware', 'non-existent-repo')).rejects.toThrow(
      'GitHub repository watchware/non-existent-repo not found'
    );

    const res = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload: {
        repositoryUrl: 'https://github.com/watchware/non-existent-repo',
        learningIntent: 'UNDERSTAND'
      }
    });

    expect(res.statusCode).toBe(404);
  });

  it('blocks unauthorized access to private repositories with 403 Security Sandbox Error', async () => {
    await expect(
      provider.getRepositoryMetadata('watchware', 'private-enterprise', undefined)
    ).rejects.toThrow('Authentication token is missing or invalid.');

    const res = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload: {
        repositoryUrl: 'https://github.com/watchware/private-enterprise',
        learningIntent: 'UNDERSTAND'
      }
    });

    expect(res.statusCode).toBe(403);
    const body = JSON.parse(res.payload);
    expect(body.error.code).toBe('SECURITY_SANDBOX_VIOLATION');
  });

  it('grants access to private repositories when valid OAuth token is supplied in header', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      headers: {
        'x-github-token': 'gho_valid_oauth_token_12345'
      },
      payload: {
        repositoryUrl: 'https://github.com/watchware/private-enterprise',
        learningIntent: 'UNDERSTAND'
      }
    });

    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.payload);
    expect(body.job).toBeDefined();
    expect(body.pinnedCommitSha).toMatch(/^[0-9a-f]{40}$/);
  });

  it('resolves branch refs (e.g. main) to 40-character immutable commit SHAs and pins snapshots', async () => {
    const sha = await provider.resolveRefToCommitSha('expressjs', 'express', 'main');
    expect(sha).toMatch(/^[0-9a-f]{40}$/);

    const res = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload: {
        repositoryUrl: 'https://github.com/expressjs/express',
        learningIntent: 'UNDERSTAND',
        branchRef: 'main'
      }
    });

    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.payload);
    expect(body.pinnedCommitSha).toBe(sha);
  });

  it('deduplicates submissions targeting the same pinned commit SHA', async () => {
    const payload = {
      repositoryUrl: 'https://github.com/facebook/react',
      learningIntent: 'ARCHITECTURE_REVIEW',
      branchRef: 'main'
    };

    const res1 = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload
    });
    expect(res1.statusCode).toBe(201);
    const body1 = JSON.parse(res1.payload);
    expect(body1.isDuplicate).toBe(false);

    const res2 = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload
    });
    expect(res2.statusCode).toBe(200);
    const body2 = JSON.parse(res2.payload);
    expect(body2.isDuplicate).toBe(true);
    expect(body2.job.id).toBe(body1.job.id);
    expect(body2.pinnedCommitSha).toBe(body1.pinnedCommitSha);
  });

  it('hashes OAuth tokens for safe persistence in database rows', () => {
    const rawToken = 'gho_secret_access_token_999';
    const hash1 = vault.hashToken(rawToken);
    const hash2 = vault.hashToken(rawToken);

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(rawToken);
    expect(hash1.length).toBe(64); // SHA256 hex string length
  });
});
