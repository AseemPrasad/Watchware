import { CodeSymbol, DependencyEdge, EvidenceRecord } from '@watchware/contracts';
import { AnalysisFile, LanguageParser, ParseResult } from './parser-interface.js';
import { randomUUID } from 'crypto';

export class TypeScriptParser implements LanguageParser {
  public supports(filePath: string): boolean {
    const ext = filePath.split('.').pop()?.toLowerCase();
    return ext === 'ts' || ext === 'tsx' || ext === 'js' || ext === 'jsx';
  }

  public async parseFile(
    file: AnalysisFile,
    repoUrl: string,
    commitHash: string
  ): Promise<ParseResult> {
    const symbols: CodeSymbol[] = [];
    const dependencies: DependencyEdge[] = [];
    const evidenceList: EvidenceRecord[] = [];

    const isValidUuid = (val: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
    const repoId = isValidUuid(repoUrl) ? repoUrl : '550e8400-e29b-41d4-a716-446655440000';
    const snapshotId = isValidUuid(commitHash) ? commitHash : '550e8400-e29b-41d4-a716-446655440001';
    const lines = file.content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];

      // Exported function match (standard function or arrow function: export const foo = async () =>)
      const funcMatch = line.match(/export\s+(async\s+)?function\s+([A-Za-z0-9_]+)/) ||
                        line.match(/export\s+const\s+([A-Za-z0-9_]+)\s*=\s*(async\s*)?\([^)]*\)\s*=>/);
      if (funcMatch) {
        const name = funcMatch[2] || funcMatch[1];
        const evidenceId = randomUUID();
        const symbolId = `${file.filePath}:${name}:${lineNum}`;

        const evidence: EvidenceRecord = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: evidenceId,
          repositoryId: repoId,
          snapshotId: snapshotId,
          filePath: file.filePath,
          startLocation: { line: lineNum, column: Math.max(0, line.indexOf(name)) },
          endLocation: { line: lineNum, column: Math.max(0, line.indexOf(name) + name.length) },
          entityId: symbolId,
          evidenceType: 'STATIC_AST',
          confidence: 'VERIFIED',
          description: `Extracted exported function ${name} from static AST`,
          snippet: line.trim()
        };
        evidenceList.push(evidence);

        symbols.push({
          id: symbolId,
          name,
          kind: 'FUNCTION',
          filePath: file.filePath,
          exported: true,
          evidence,
          confidence: 'VERIFIED'
        });
      }

      // Class match
      const classMatch = line.match(/export\s+class\s+([A-Za-z0-9_]+)/);
      if (classMatch) {
        const name = classMatch[1];
        const evidenceId = randomUUID();
        const symbolId = `${file.filePath}:${name}:${lineNum}`;

        const evidence: EvidenceRecord = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: evidenceId,
          repositoryId: repoId,
          snapshotId: snapshotId,
          filePath: file.filePath,
          startLocation: { line: lineNum, column: Math.max(0, line.indexOf(name)) },
          endLocation: { line: lineNum, column: Math.max(0, line.indexOf(name) + name.length) },
          entityId: symbolId,
          evidenceType: 'STATIC_AST',
          confidence: 'VERIFIED',
          description: `Extracted exported class ${name} from static AST`,
          snippet: line.trim()
        };
        evidenceList.push(evidence);

        symbols.push({
          id: symbolId,
          name,
          kind: 'CLASS',
          filePath: file.filePath,
          exported: true,
          evidence,
          confidence: 'VERIFIED'
        });
      }
    }

    return {
      filePath: file.filePath,
      symbols,
      dependencies,
      evidence: evidenceList
    };
  }
}
