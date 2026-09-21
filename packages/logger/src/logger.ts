import pino, { LoggerOptions } from 'pino';

export interface WatchwareLogger {
  info(obj: object | string, msg?: string): void;
  error(obj: object | string, msg?: string): void;
  warn(obj: object | string, msg?: string): void;
  debug(obj: object | string, msg?: string): void;
}

const secretPatterns = [
  { type: 'AWS_ACCESS_KEY', regex: /AKIA[0-9A-Z]{16}/g, replacement: '[REDACTED_SECRET:AWS_KEY]' },
  { type: 'PRIVATE_KEY', regex: /-----BEGIN (RSA|OPENSSH|EC|PGP)?\s?PRIVATE KEY-----[\s\S]*?-----END \1?\s?PRIVATE KEY-----/g, replacement: '[REDACTED_SECRET:PRIVATE_KEY]' },
  { type: 'GITHUB_TOKEN', regex: /(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,255}/g, replacement: '[REDACTED_SECRET:GITHUB_TOKEN]' },
  { type: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, replacement: '[REDACTED_SECRET:JWT]' },
  { type: 'DATABASE_URL_PASSWORD', regex: /(postgres|postgresql|mysql|mongodb):\/\/[A-Za-z0-9_]+:([^@]+)@/g, replacement: '$1://[REDACTED_USER]:[REDACTED_PASSWORD]@' }
];

function redactString(content: string): string {
  let sanitized = content;
  for (const pattern of secretPatterns) {
    sanitized = sanitized.replace(pattern.regex, pattern.replacement);
  }
  return sanitized;
}

function redactObjectValues(val: any): any {
  if (typeof val === 'string') {
    return redactString(val);
  }
  if (Array.isArray(val)) {
    return val.map(redactObjectValues);
  }
  if (val !== null && typeof val === 'object') {
    const redactedObj: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.toLowerCase().includes('codecontent') || k.toLowerCase().includes('rawsource') || k.toLowerCase().includes('filecontent')) {
        redactedObj[k] = '[REDACTED_SOURCE_CODE]';
      } else {
        redactedObj[k] = redactObjectValues(v);
      }
    }
    return redactedObj;
  }
  return val;
}

export function createLogger(name: string, level: string = 'info'): WatchwareLogger {
  const options: LoggerOptions = {
    name,
    level,
    timestamp: pino.stdTimeFunctions.isoTime
  };

  const baseLogger = pino(options);

  return {
    info(obj: object | string, msg?: string) {
      if (typeof obj === 'string') {
        baseLogger.info(redactString(obj));
      } else {
        baseLogger.info(redactObjectValues(obj), msg ? redactString(msg) : undefined);
      }
    },
    error(obj: object | string, msg?: string) {
      if (typeof obj === 'string') {
        baseLogger.error(redactString(obj));
      } else {
        baseLogger.error(redactObjectValues(obj), msg ? redactString(msg) : undefined);
      }
    },
    warn(obj: object | string, msg?: string) {
      if (typeof obj === 'string') {
        baseLogger.warn(redactString(obj));
      } else {
        baseLogger.warn(redactObjectValues(obj), msg ? redactString(msg) : undefined);
      }
    },
    debug(obj: object | string, msg?: string) {
      if (typeof obj === 'string') {
        baseLogger.debug(redactString(obj));
      } else {
        baseLogger.debug(redactObjectValues(obj), msg ? redactString(msg) : undefined);
      }
    }
  };
}
