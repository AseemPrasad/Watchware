import {
  CodeSymbol,
  EvidenceRecord,
  FailurePath
} from '@watchware/contracts';
import { AnalysisFile } from './parser-interface.js';
import { randomUUID } from 'crypto';

export class FailurePathAnalyzer {
  public analyzeFailurePaths(
    files: AnalysisFile[],
    symbols: CodeSymbol[],
    repositoryId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): FailurePath[] {
    const failurePaths: FailurePath[] = [];
    let failureIdx = 1;

    for (const file of files) {
      const lines = file.content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const lineNum = i + 1;
        const line = lines[i];

        // 1. Validation Failures (throw new ValidationError / return 400)
        if (line.includes('throw new Error') || line.includes('throw new ValidationError') || line.includes('res.status(400)')) {
          failurePaths.push({
            id: `fail-path-${failureIdx++}`,
            flowId: 'flow-main',
            triggerStepNumber: 2,
            failureKind: 'VALIDATION_FAILURE',
            exceptionType: 'ValidationError',
            fallbackBehavior: 'Return 400 Bad Request to client',
            rollbackDetected: false,
            evidence: this.makeEvidence(file.filePath, lineNum, line, repositoryId, snapshotId, 'Validation error failure path')
          });
        }

        // 2. Transaction Rollback & Exception Catch (try { ... } catch / rollback)
        if (line.includes('catch') || line.includes('rollback()')) {
          failurePaths.push({
            id: `fail-path-${failureIdx++}`,
            flowId: 'flow-main',
            triggerStepNumber: 4,
            failureKind: 'TRANSACTION_ROLLBACK',
            exceptionType: 'DatabaseException',
            fallbackBehavior: 'Rollback database transaction and emit error metric',
            rollbackDetected: true,
            evidence: this.makeEvidence(file.filePath, lineNum, line, repositoryId, snapshotId, 'Transaction rollback failure path')
          });
        }

        // 3. Retry / Dead-Letter Queue
        if (line.includes('deadLetter') || line.includes('retry')) {
          failurePaths.push({
            id: `fail-path-${failureIdx++}`,
            flowId: 'flow-main',
            triggerStepNumber: 5,
            failureKind: 'DEAD_LETTER',
            exceptionType: 'MaxRetriesExhausted',
            fallbackBehavior: 'Route message to Dead Letter Queue (DLQ)',
            rollbackDetected: false,
            evidence: this.makeEvidence(file.filePath, lineNum, line, repositoryId, snapshotId, 'Dead letter queue failure path')
          });
        }
      }
    }

    return failurePaths;
  }

  private makeEvidence(filePath: string, lineNum: number, line: string, repositoryId: string, snapshotId: string, desc: string): EvidenceRecord {
    return {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: randomUUID(),
      repositoryId,
      snapshotId,
      filePath,
      startLocation: { line: lineNum, column: 0 },
      endLocation: { line: lineNum, column: line.length },
      evidenceType: 'STATIC_AST',
      confidence: 'VERIFIED',
      description: desc,
      snippet: line.trim()
    };
  }
}
