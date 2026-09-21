export interface SecretDetectionResult {
  hasSecrets: boolean;
  detectedCount: number;
  sanitizedContent: string;
  detectedTypes: string[];
}

export class SecretScanner {
  private secretPatterns = [
    { type: 'AWS_ACCESS_KEY', regex: /AKIA[0-9A-Z]{16}/g, replacement: '[REDACTED_SECRET:AWS_KEY]' },
    { type: 'PRIVATE_KEY', regex: /-----BEGIN (RSA|OPENSSH|EC|PGP)?\s?PRIVATE KEY-----[\s\S]*?-----END \1?\s?PRIVATE KEY-----/g, replacement: '[REDACTED_SECRET:PRIVATE_KEY]' },
    { type: 'GITHUB_TOKEN', regex: /(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,255}/g, replacement: '[REDACTED_SECRET:GITHUB_TOKEN]' },
    { type: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, replacement: '[REDACTED_SECRET:JWT]' },
    { type: 'DATABASE_URL_PASSWORD', regex: /(postgres|postgresql|mysql|mongodb):\/\/[A-Za-z0-9_]+:([^@]+)@/g, replacement: '$1://[REDACTED_USER]:[REDACTED_PASSWORD]@' }
  ];

  public scanAndRedact(content: string): SecretDetectionResult {
    let sanitized = content;
    let detectedCount = 0;
    const detectedTypes: string[] = [];

    for (const pattern of this.secretPatterns) {
      const matches = sanitized.match(pattern.regex);
      if (matches && matches.length > 0) {
        detectedCount += matches.length;
        if (!detectedTypes.includes(pattern.type)) {
          detectedTypes.push(pattern.type);
        }
        sanitized = sanitized.replace(pattern.regex, pattern.replacement);
      }
    }

    return {
      hasSecrets: detectedCount > 0,
      detectedCount,
      sanitizedContent: sanitized,
      detectedTypes
    };
  }
}
