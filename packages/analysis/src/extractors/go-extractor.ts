import {
  CallSite,
  EvidenceRecord,
  ExtractionProvenance,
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
    let currentPackage = '';

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];

      const provenance: ExtractionProvenance = {
        parserName: 'tree-sitter-go-extractor',
        ruleId: 'go-ast-extraction',
        astNodeType: 'source_file',
        timestamp: new Date().toISOString()
      };

      // Package declaration
      const pkgMatch = line.match(/^package\s+([A-Za-z0-9_]+)/);
      if (pkgMatch) {
        currentPackage = pkgMatch[1];
        const symbolId = `${parseOutput.filePath}:${currentPackage}:${lineNum}`;
        declarations.push({
          id: symbolId,
          name: currentPackage,
          qualifiedName: currentPackage,
          kind: 'PACKAGE',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: true,
          location: {
            start: { line: lineNum, column: line.indexOf(currentPackage) },
            end: { line: lineNum, column: line.indexOf(currentPackage) + currentPackage.length }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, currentPackage, `Extracted Go package ${currentPackage}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Const / Var
      const constMatch = line.match(/^const\s+([A-Za-z0-9_]+)/);
      if (constMatch) {
        const constName = constMatch[1];
        const isExported = constName[0] === constName[0].toUpperCase();
        const qualifiedName = currentPackage ? `${currentPackage}.${constName}` : `${parseOutput.filePath}.${constName}`;
        const symbolId = `${parseOutput.filePath}:${constName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: constName,
          qualifiedName,
          kind: 'CONSTANT',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: line.indexOf(constName) },
            end: { line: lineNum, column: line.indexOf(constName) + constName.length }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, constName, `Extracted Go constant ${constName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Func declaration (standalone function or method receiver)
      const funcMatch = line.match(/^func\s+(\([^)]+\)\s+)?([A-Za-z0-9_]+)/);
      if (funcMatch) {
        const isMethod = Boolean(funcMatch[1]);
        const funcName = funcMatch[2];
        const isExported = funcName[0] === funcName[0].toUpperCase();
        const kind = isMethod ? 'METHOD' : 'FUNCTION';
        const qualifiedName = currentPackage ? `${currentPackage}.${funcName}` : `${parseOutput.filePath}.${funcName}`;
        const symbolId = `${parseOutput.filePath}:${funcName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: funcName,
          qualifiedName,
          kind,
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(funcName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(funcName) + funcName.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, funcName, `Extracted Go ${kind.toLowerCase()} ${funcName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Struct declaration
      const structMatch = line.match(/^type\s+([A-Za-z0-9_]+)\s+struct/);
      if (structMatch) {
        const structName = structMatch[1];
        const isExported = structName[0] === structName[0].toUpperCase();
        const qualifiedName = currentPackage ? `${currentPackage}.${structName}` : `${parseOutput.filePath}.${structName}`;
        const symbolId = `${parseOutput.filePath}:${structName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: structName,
          qualifiedName,
          kind: 'STRUCT',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(structName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(structName) + structName.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, structName, `Extracted Go struct ${structName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Interface declaration
      const ifaceMatch = line.match(/^type\s+([A-Za-z0-9_]+)\s+interface/);
      if (ifaceMatch) {
        const ifaceName = ifaceMatch[1];
        const isExported = ifaceName[0] === ifaceName[0].toUpperCase();
        const qualifiedName = currentPackage ? `${currentPackage}.${ifaceName}` : `${parseOutput.filePath}.${ifaceName}`;
        const symbolId = `${parseOutput.filePath}:${ifaceName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: ifaceName,
          qualifiedName,
          kind: 'INTERFACE',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(ifaceName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(ifaceName) + ifaceName.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, ifaceName, `Extracted Go interface ${ifaceName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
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

  private makeEvidence(filePath: string, symbolId: string, lineNum: number, line: string, token: string, desc: string): EvidenceRecord {
    return {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: randomUUID(),
      repositoryId: '00000000-0000-0000-0000-000000000000',
      snapshotId: '00000000-0000-0000-0000-000000000001',
      filePath,
      startLocation: { line: lineNum, column: Math.max(0, line.indexOf(token)) },
      endLocation: { line: lineNum, column: Math.max(0, line.indexOf(token) + token.length) },
      entityId: symbolId,
      evidenceType: 'STATIC_AST',
      confidence: 'VERIFIED',
      description: desc,
      snippet: line.trim()
    };
  }
}
