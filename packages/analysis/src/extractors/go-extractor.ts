import {
  CallSite,
  EvidenceRecord,
  ImportExport,
  SymbolDeclaration,
  SymbolReference,
  TypeRelationship
} from '@watchware/contracts';
import { ExtractionResult, LanguageExtractor } from './base-extractor.js';
import { ParseOutput } from '../tree-sitter-parser.js';
import { randomUUID } from 'crypto';

export class GoExtractor implements LanguageExtractor {
  public languageId = 'go';

  public supports(languageId: string): boolean {
    return languageId === 'go';
  }

  public extract(parseOutput: ParseOutput, content: string): ExtractionResult {
    const declarations: SymbolDeclaration[] = [];
    const references: SymbolReference[] = [];
    const importsExports: ImportExport[] = [];
    const calls: CallSite[] = [];
    const typeRelationships: TypeRelationship[] = [];

    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];

      // Package declaration
      const pkgMatch = line.match(/^package\s+([A-Za-z0-9_]+)/);
      if (pkgMatch) {
        const pkgName = pkgMatch[1];
        const symbolId = `${parseOutput.filePath}:${pkgName}:${lineNum}`;
        declarations.push({
          id: symbolId,
          name: pkgName,
          kind: 'PACKAGE',
          filePath: parseOutput.filePath,
          exported: true,
          location: {
            start: { line: lineNum, column: line.indexOf(pkgName) },
            end: { line: lineNum, column: line.indexOf(pkgName) + pkgName.length }
          },
          evidence: {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: '00000000-0000-0000-0000-000000000000',
            snapshotId: '00000000-0000-0000-0000-000000000001',
            filePath: parseOutput.filePath,
            startLocation: { line: lineNum, column: line.indexOf(pkgName) },
            endLocation: { line: lineNum, column: line.indexOf(pkgName) + pkgName.length },
            entityId: symbolId,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted Go package ${pkgName}`,
            snippet: line.trim()
          },
          confidence: 'VERIFIED'
        });
      }

      // Func declaration (standalone function or method receiver)
      const funcMatch = line.match(/^func\s+(\([^)]+\)\s+)?([A-Za-z0-9_]+)/);
      if (funcMatch) {
        const isMethod = Boolean(funcMatch[1]);
        const funcName = funcMatch[2];
        const isExported = funcName[0] === funcName[0].toUpperCase();
        const kind = isMethod ? 'METHOD' : 'FUNCTION';
        const symbolId = `${parseOutput.filePath}:${funcName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: funcName,
          kind,
          filePath: parseOutput.filePath,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(funcName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(funcName) + funcName.length) }
          },
          evidence: {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: '00000000-0000-0000-0000-000000000000',
            snapshotId: '00000000-0000-0000-0000-000000000001',
            filePath: parseOutput.filePath,
            startLocation: { line: lineNum, column: Math.max(0, line.indexOf(funcName)) },
            endLocation: { line: lineNum, column: Math.max(0, line.indexOf(funcName) + funcName.length) },
            entityId: symbolId,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted Go ${kind.toLowerCase()} ${funcName}`,
            snippet: line.trim()
          },
          confidence: 'VERIFIED'
        });
      }

      // Struct declaration
      const structMatch = line.match(/^type\s+([A-Za-z0-9_]+)\s+struct/);
      if (structMatch) {
        const structName = structMatch[1];
        const isExported = structName[0] === structName[0].toUpperCase();
        const symbolId = `${parseOutput.filePath}:${structName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: structName,
          kind: 'STRUCT',
          filePath: parseOutput.filePath,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(structName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(structName) + structName.length) }
          },
          evidence: {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: '00000000-0000-0000-0000-000000000000',
            snapshotId: '00000000-0000-0000-0000-000000000001',
            filePath: parseOutput.filePath,
            startLocation: { line: lineNum, column: Math.max(0, line.indexOf(structName)) },
            endLocation: { line: lineNum, column: Math.max(0, line.indexOf(structName) + structName.length) },
            entityId: symbolId,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted Go struct ${structName}`,
            snippet: line.trim()
          },
          confidence: 'VERIFIED'
        });
      }

      // Interface declaration
      const ifaceMatch = line.match(/^type\s+([A-Za-z0-9_]+)\s+interface/);
      if (ifaceMatch) {
        const ifaceName = ifaceMatch[1];
        const isExported = ifaceName[0] === ifaceName[0].toUpperCase();
        const symbolId = `${parseOutput.filePath}:${ifaceName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: ifaceName,
          kind: 'INTERFACE',
          filePath: parseOutput.filePath,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(ifaceName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(ifaceName) + ifaceName.length) }
          },
          evidence: {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: '00000000-0000-0000-0000-000000000000',
            snapshotId: '00000000-0000-0000-0000-000000000001',
            filePath: parseOutput.filePath,
            startLocation: { line: lineNum, column: Math.max(0, line.indexOf(ifaceName)) },
            endLocation: { line: lineNum, column: Math.max(0, line.indexOf(ifaceName) + ifaceName.length) },
            entityId: symbolId,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted Go interface ${ifaceName}`,
            snippet: line.trim()
          },
          confidence: 'VERIFIED'
        });
      }

      // Imports
      const importSingleMatch = line.match(/^import\s+['"]([^'"]+)['"]/);
      if (importSingleMatch) {
        const modPath = importSingleMatch[1];
        const parts = modPath.split('/');
        const symName = parts[parts.length - 1];
        importsExports.push({
          type: 'IMPORT',
          sourceModule: modPath,
          symbolName: symName,
          filePath: parseOutput.filePath,
          location: { line: lineNum, column: line.indexOf(modPath) }
        });
      }

      // Calls
      const callMatch = line.match(/([A-Za-z0-9_]+)\s*\(([^)]*)\)/);
      if (callMatch && !line.includes('func ') && !line.includes('type ')) {
        const calleeName = callMatch[1];
        if (!['if', 'for', 'switch', 'select', 'return', 'make', 'new', 'append', 'len'].includes(calleeName)) {
          calls.push({
            calleeName,
            filePath: parseOutput.filePath,
            location: { line: lineNum, column: line.indexOf(calleeName) },
            argumentCount: callMatch[2].trim() ? callMatch[2].split(',').length : 0
          });
        }
      }
    }

    return {
      filePath: parseOutput.filePath,
      languageId: parseOutput.languageId,
      declarations,
      references,
      importsExports,
      calls,
      typeRelationships
    };
  }
}
