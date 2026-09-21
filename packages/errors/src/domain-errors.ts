export abstract class WatchwareError extends Error {
  public abstract readonly statusCode: number;
  public abstract readonly errorCode: string;

  constructor(message: string, public readonly details?: Record<string, unknown>) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }

  public toJSON() {
    return {
      error: {
        code: this.errorCode,
        message: this.message,
        statusCode: this.statusCode,
        details: this.details
      }
    };
  }
}

export class ValidationError extends WatchwareError {
  public readonly statusCode = 400;
  public readonly errorCode = 'VALIDATION_ERROR';
}

export class NotFoundError extends WatchwareError {
  public readonly statusCode = 404;
  public readonly errorCode = 'NOT_FOUND';
}

export class PipelineStageExecutionError extends WatchwareError {
  public readonly statusCode = 500;
  public readonly errorCode = 'STAGE_EXECUTION_ERROR';
}

export class SecuritySandboxError extends WatchwareError {
  public readonly statusCode = 403;
  public readonly errorCode = 'SECURITY_SANDBOX_VIOLATION';
}
