import pino, { LoggerOptions } from 'pino';

export interface WatchwareLogger {
  info(obj: object | string, msg?: string): void;
  error(obj: object | string, msg?: string): void;
  warn(obj: object | string, msg?: string): void;
  debug(obj: object | string, msg?: string): void;
}

export function createLogger(name: string, level: string = 'info'): WatchwareLogger {
  const options: LoggerOptions = {
    name,
    level,
    timestamp: pino.stdTimeFunctions.isoTime
  };

  return pino(options);
}
