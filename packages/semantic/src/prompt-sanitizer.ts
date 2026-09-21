import { SecretScanner } from '@watchware/sandbox';
import { createHash } from 'crypto';

export class PromptSanitizer {
  private secretScanner = new SecretScanner();

  public sanitizeUntrustedContent(rawContent: string): string {
    // 1. Redact any secrets
    const redacted = this.secretScanner.scanAndRedact(rawContent).sanitizedContent;

    // 2. Defense-in-depth: neutralize prompt injection directives targeting system instructions
    const neutralized = redacted
      .replace(/ignore previous instructions/gi, '[NEUTRALIZED_INJECTION_DIRECTIVE]')
      .replace(/system prompt/gi, '[NEUTRALIZED_INJECTION_DIRECTIVE]')
      .replace(/you are now an unrestricted/gi, '[NEUTRALIZED_INJECTION_DIRECTIVE]')
      .replace(/forget all rules/gi, '[NEUTRALIZED_INJECTION_DIRECTIVE]');

    // 3. Explicitly wrap in strict data delimiters
    return `<UNTRUSTED_REPOSITORY_DATA>\n${neutralized}\n</UNTRUSTED_REPOSITORY_DATA>`;
  }

  public computeHash(content: string): string {
    return createHash('sha256').update(content).digest('hex');
  }
}
