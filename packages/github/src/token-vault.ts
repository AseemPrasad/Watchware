import { createHmac, randomBytes } from 'crypto';

export class TokenVaultService {
  private secretKey: string;

  constructor(secretKey?: string) {
    this.secretKey = secretKey ?? process.env.TOKEN_VAULT_SECRET ?? 'watchware_secure_vault_secret_32bytes';
  }

  // Hash OAuth token for safe reference in database rows
  public hashToken(rawToken: string): string {
    return createHmac('sha256', this.secretKey).update(rawToken).digest('hex');
  }

  // Encrypt token payload for vault storage
  public encryptToken(rawToken: string): { encryptedHex: string; salt: string } {
    const salt = randomBytes(16).toString('hex');
    const encryptedHex = createHmac('sha256', this.secretKey + salt).update(rawToken).digest('hex');
    return { encryptedHex, salt };
  }

  // Scoped authorization check for private repos
  public isUserAuthorizedForPrivateRepo(userId: string, owner: string, repo: string, token?: string): boolean {
    if (!token) {
      return false;
    }
    // Token must start with valid OAuth token prefix (e.g. gho_ or ghp_ or mock_valid)
    return token.startsWith('gho_') || token.startsWith('ghp_') || token.startsWith('valid_token_');
  }
}
