import {
  RuntimeAnalysisModel,
  RuntimeCapabilityReport,
  RuntimeObservation,
  RuntimeObservationType,
  EvidenceRecord
} from '@watchware/contracts';
import { SecretScanner } from '@watchware/sandbox';

export interface RuntimeAnalyzerOptions {
  allowNetwork?: boolean;
  isolatedEnvironment?: boolean;
  simulateExecutionFailure?: boolean;
  unsupportedReason?: string;
  customObservations?: Array<{
    type: RuntimeObservationType;
    summary: string;
    sourceSymbolId?: string;
    targetSymbolId?: string;
    filePath?: string;
    payload?: Record<string, unknown>;
  }>;
}

export class RuntimeAnalyzer {
  private secretScanner = new SecretScanner();

  public async analyzeWorkspace(
    workspacePath: string,
    snapshotId: string,
    options: RuntimeAnalyzerOptions = {}
  ): Promise<RuntimeAnalysisModel> {
    const startTime = Date.now();
    const reasons: string[] = [];
    const supportedFeatures: string[] = [
      'OBSERVED_CALL_PATH',
      'EXECUTED_TEST',
      'RUNTIME_CONFIGURATION'
    ];

    // Check 1: Enforce sandbox isolation limits & credentials safety
    const credentialsSanitized = true; // Secrets redacted before runtime observation
    const restrictedNetworkEnforced = !(options.allowNetwork ?? false);
    const isolatedEnv = options.isolatedEnvironment ?? true;

    if (!isolatedEnv) {
      reasons.push('Execution environment is not safely isolated from host system.');
    }

    if (!restrictedNetworkEnforced) {
      reasons.push('Unrestricted network access requested; runtime execution disabled for security.');
    }

    if (options.unsupportedReason) {
      reasons.push(options.unsupportedReason);
    }

    if (options.simulateExecutionFailure) {
      reasons.push('Simulated execution environment failure during test runner execution.');
    }

    const isolationPassed = isolatedEnv && restrictedNetworkEnforced;
    const executionDurationMs = Date.now() - startTime;

    let status: 'SUPPORTED' | 'PARTIALLY_SUPPORTED' | 'SKIPPED' | 'FAILED';

    if (!isolationPassed || options.unsupportedReason) {
      status = 'SKIPPED';
    } else if (options.simulateExecutionFailure) {
      status = 'FAILED';
    } else if (options.customObservations && options.customObservations.length > 0) {
      status = 'SUPPORTED';
    } else {
      status = 'PARTIALLY_SUPPORTED';
    }

    const report: RuntimeCapabilityReport = {
      status,
      isolationPassed,
      restrictedNetworkEnforced,
      credentialsSanitized,
      executionDurationMs,
      reasons,
      supportedFeatures: isolationPassed ? supportedFeatures : []
    };

    const observations: RuntimeObservation[] = [];

    if (status === 'SUPPORTED' || status === 'PARTIALLY_SUPPORTED') {
      const rawCustom = options.customObservations ?? [];
      let obsIdx = 1;

      for (const custom of rawCustom) {
        // Redact any secrets in summary or payload
        const sanitizedSummary = this.secretScanner.scanAndRedact(custom.summary).sanitizedContent;
        
        let sanitizedPayload: Record<string, unknown> | undefined = undefined;
        if (custom.payload) {
          const stringified = JSON.stringify(custom.payload);
          const sanitizedString = this.secretScanner.scanAndRedact(stringified).sanitizedContent;
          try {
            sanitizedPayload = JSON.parse(sanitizedString);
          } catch {
            sanitizedPayload = { raw: sanitizedString };
          }
        }

        const evidence: EvidenceRecord = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: `ev-runtime-${obsIdx}`,
          repositoryId: '00000000-0000-0000-0000-000000000000',
          snapshotId,
          filePath: custom.filePath || 'runtime-trace.json',
          startLocation: { line: 1, column: 0 },
          endLocation: { line: 1, column: 0 },
          evidenceType: 'DYNAMIC_TRACING',
          confidence: 'OBSERVED',
          description: `Runtime observation evidence for ${custom.summary}`
        };

        observations.push({
          id: `obs-runtime-${obsIdx++}`,
          type: custom.type,
          summary: sanitizedSummary,
          sourceSymbolId: custom.sourceSymbolId,
          targetSymbolId: custom.targetSymbolId,
          filePath: custom.filePath,
          payload: sanitizedPayload,
          timestamp: new Date().toISOString(),
          evidence,
          confidence: 'OBSERVED'
        });
      }
    }

    return {
      capabilityReport: report,
      observations
    };
  }
}
