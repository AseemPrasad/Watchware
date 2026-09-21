import { ConfigurationRecord, EvidenceRecord } from '@watchware/contracts';
import { AnalysisFile } from '../parser-interface.js';
import { SecretScanner } from '@watchware/sandbox';
import { randomUUID } from 'crypto';

export class ConfigurationExtractor {
  private secretScanner = new SecretScanner();

  public extractConfigurations(
    files: AnalysisFile[],
    repoId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): ConfigurationRecord[] {
    const records: ConfigurationRecord[] = [];

    for (const f of files) {
      const lines = f.content.split('\n');

      for (let i = 0; i < lines.length; i++) {
        const lineNum = i + 1;
        const line = lines[i];

        // Environment Variable References (process.env.VAR_NAME or os.getenv('VAR_NAME'))
        const envMatch = line.match(/(process\.env\.([A-Za-z0-9_]+))|(os\.getenv\(['"]([^'"]+)['"]\))/);
        if (envMatch) {
          const varName = envMatch[2] || envMatch[4];
          const scan = this.secretScanner.scanAndRedact(line);

          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: f.filePath,
            startLocation: { line: lineNum, column: line.indexOf(varName) },
            endLocation: { line: lineNum, column: line.indexOf(varName) + varName.length },
            entityId: `${f.filePath}:${varName}`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Environment variable reference ${varName}`,
            snippet: (scan.sanitizedContent || line).trim()
          };

          records.push({
            key: varName,
            filePath: f.filePath,
            isSecret: scan.hasSecrets || varName.includes('SECRET') || varName.includes('PASSWORD') || varName.includes('KEY'),
            redactedValue: scan.hasSecrets ? scan.sanitizedContent : undefined,
            isFeatureFlag: varName.startsWith('FEATURE_') || varName.includes('ENABLE_') || varName.includes('FLAG_'),
            evidence
          });
        }

        // Feature Flag Check (e.g. isFeatureEnabled('FLAG_NAME') or featureFlags.ENABLE_X)
        const flagMatch = line.match(/(isFeatureEnabled|hasFeature|featureFlag)\s*\(\s*['"]([^'"]+)['"]/i);
        if (flagMatch) {
          const flagName = flagMatch[2];
          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: f.filePath,
            startLocation: { line: lineNum, column: line.indexOf(flagName) },
            endLocation: { line: lineNum, column: line.indexOf(flagName) + flagName.length },
            entityId: `${f.filePath}:flag:${flagName}`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Feature flag reference ${flagName}`,
            snippet: line.trim()
          };

          records.push({
            key: flagName,
            filePath: f.filePath,
            isSecret: false,
            isFeatureFlag: true,
            evidence
          });
        }
      }
    }

    return records;
  }
}
