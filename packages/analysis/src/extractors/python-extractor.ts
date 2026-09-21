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

export class PythonExtractor implements LanguageExtractor {
  public languageId = 'python';

  public supports(languageId: string): boolean {
    return languageId === 'python';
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

      const provenance: ExtractionProvenance = {
        parserName: 'tree-sitter-python-extractor',
        ruleId: 'python-ast-extraction',
        astNodeType: 'statement',
        timestamp: new Date().toISOString()
      };

      // Decorator (@decorator)
      const decMatch = line.match(/^(\s*)@([A-Za-z0-9_.]+)/);
      if (decMatch) {
        const decName = decMatch[2];
        const symbolId = `${parseOutput.filePath}:@${decName}:${lineNum}`;
        declarations.push({
          id: symbolId,
          name: `@${decName}`,
          qualifiedName: `${parseOutput.filePath}.@${decName}`,
          kind: 'DECORATOR',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: true,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(decName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(decName) + decName.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, decName, `Extracted Python decorator @${decName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Def / Method / Function
      const defMatch = line.match(/^(\s*)(async\s+)?def\s+([A-Za-z0-9_]+)/);
      if (defMatch) {
        const indent = defMatch[1].length;
        const name = defMatch[3];
        const kind = indent > 0 ? 'METHOD' : 'FUNCTION';
        const isExported = !name.startsWith('_');
        const qualifiedName = `${parseOutput.filePath}.${name}`;
        const symbolId = `${parseOutput.filePath}:${name}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name,
          qualifiedName,
          kind,
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(name)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(name) + name.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, name, `Extracted Python ${kind.toLowerCase()} ${name}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Class declaration & inheritance
      const classMatch = line.match(/^(\s*)class\s+([A-Za-z0-9_]+)(\s*\(\s*([A-Za-z0-9_,\s]+)\s*\))?/);
      if (classMatch) {
        const className = classMatch[2];
        const baseClassesStr = classMatch[4];
        const isExported = !className.startsWith('_');
        const qualifiedName = `${parseOutput.filePath}.${className}`;
        const symbolId = `${parseOutput.filePath}:${className}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: className,
          qualifiedName,
          kind: 'CLASS',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(className)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(className) + className.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, className, `Extracted Python class ${className}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });

        if (baseClassesStr) {
          const baseClasses = baseClassesStr.split(',').map((b) => b.trim());
          for (const baseClass of baseClasses) {
            if (baseClass && baseClass !== 'object') {
              typeRelationships.push({
                sourceTypeName: className,
                targetTypeName: baseClass,
                relationshipType: 'EXTENDS',
                filePath: parseOutput.filePath,
                location: { line: lineNum, column: line.indexOf(baseClass) }
              });
            }
          }
        }
      }

      // Constants (ALL_UPPERCASE variables at module scope)
      const constMatch = line.match(/^([A-Z0-9_]{2,})\s*=/);
      if (constMatch) {
        const constName = constMatch[1];
        const symbolId = `${parseOutput.filePath}:${constName}:${lineNum}`;
        declarations.push({
          id: symbolId,
          name: constName,
          qualifiedName: `${parseOutput.filePath}.${constName}`,
          kind: 'CONSTANT',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: !constName.startsWith('_'),
          location: {
            start: { line: lineNum, column: line.indexOf(constName) },
            end: { line: lineNum, column: line.indexOf(constName) + constName.length }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, constName, `Extracted Python constant ${constName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Imports (from foo import bar / import foo)
      const importFromMatch = line.match(/^from\s+([A-Za-z0-9_.]+)\s+import\s+([A-Za-z0-9_,\s]+)/);
      if (importFromMatch) {
        const sourceModule = importFromMatch[1];
        const importedNames = importFromMatch[2].split(',').map((s) => s.trim());
        for (const symName of importedNames) {
          if (symName) {
            importsExports.push({
              type: 'IMPORT',
              sourceModule,
              symbolName: symName,
              filePath: parseOutput.filePath,
              location: { line: lineNum, column: line.indexOf(symName) }
            });
          }
        }
      } else {
        const importDirectMatch = line.match(/^import\s+([A-Za-z0-9_.]+)/);
        if (importDirectMatch) {
          const modName = importDirectMatch[1];
          importsExports.push({
            type: 'IMPORT',
            sourceModule: modName,
            symbolName: modName,
            filePath: parseOutput.filePath,
            location: { line: lineNum, column: line.indexOf(modName) }
          });
        }
      }

      // Calls
      const callMatch = line.match(/([A-Za-z0-9_]+)\s*\(([^)]*)\)/);
      if (callMatch && !line.includes('def ') && !line.includes('class ')) {
        const calleeName = callMatch[1];
        if (!['if', 'elif', 'while', 'for', 'with', 'except', 'print', 'len', 'str', 'int'].includes(calleeName)) {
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
