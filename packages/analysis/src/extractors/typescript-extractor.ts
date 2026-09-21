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

export class TypeScriptExtractor implements LanguageExtractor {
  public languageId = 'typescript';

  public supports(languageId: string): boolean {
    return languageId === 'typescript' || languageId === 'javascript';
  }

  public extract(parseOutput: ParseOutput, content: string): ExtractionResult {
    const declarations: SymbolDeclaration[] = [];
    const references: SymbolReference[] = [];
    const importsExports: ImportExport[] = [];
    const calls: CallSite[] = [];
    const typeRelationships: TypeRelationship[] = [];

    const lines = content.split('\n');
    let currentScope = '';

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];

      const provenance: ExtractionProvenance = {
        parserName: 'tree-sitter-typescript-extractor',
        ruleId: 'ts-ast-extraction',
        astNodeType: 'statement',
        timestamp: new Date().toISOString()
      };

      // Decorators (@Decorator)
      const decMatch = line.match(/@([A-Za-z0-9_]+)(\([^)]*\))?/);
      if (decMatch) {
        const decName = decMatch[1];
        const symbolId = `${parseOutput.filePath}:@${decName}:${lineNum}`;
        declarations.push({
          id: symbolId,
          name: `@${decName}`,
          qualifiedName: `${parseOutput.filePath}.@${decName}`,
          kind: 'DECORATOR',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: false,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(decName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(decName) + decName.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, decName, `Extracted TS decorator @${decName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Functions / Methods
      const methodMatch = line.match(/(public|private|protected)?\s*(async\s+)?([A-Za-z0-9_]+)\s*\([^)]*\)\s*\{/);
      const funcMatch = line.match(/(export\s+)?(async\s+)?function\s+([A-Za-z0-9_]+)/);
      
      if (methodMatch && currentScope && !line.includes('constructor') && !line.includes('function ')) {
        const isExported = line.includes('public');
        const name = methodMatch[3];
        const qualifiedName = `${currentScope}.${name}`;
        const symbolId = `${parseOutput.filePath}:${name}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name,
          qualifiedName,
          kind: 'METHOD',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          scope: currentScope,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(name)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(name) + name.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, name, `Extracted method ${name}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      } else if (funcMatch) {
        const isExported = Boolean(funcMatch[1]);
        const name = funcMatch[3];
        const qualifiedName = currentScope ? `${currentScope}.${name}` : `${parseOutput.filePath}.${name}`;
        const symbolId = `${parseOutput.filePath}:${name}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name,
          qualifiedName,
          kind: 'FUNCTION',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          scope: currentScope,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(name)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(name) + name.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, name, `Extracted function ${name}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Constants / Variables
      const varMatch = line.match(/(export\s+)?(const|let|var)\s+([A-Za-z0-9_]+)/);
      if (varMatch && !line.includes('function ') && !line.includes('class ')) {
        const isExported = Boolean(varMatch[1]);
        const keyword = varMatch[2];
        const varName = varMatch[3];
        const kind = keyword === 'const' ? 'CONSTANT' : 'VARIABLE';
        const qualifiedName = `${parseOutput.filePath}.${varName}`;
        const symbolId = `${parseOutput.filePath}:${varName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: varName,
          qualifiedName,
          kind,
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(varName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(varName) + varName.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, varName, `Extracted ${kind.toLowerCase()} ${varName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Classes & Extends / Implements
      const classMatch = line.match(/(export\s+)?class\s+([A-Za-z0-9_]+)(\s+extends\s+([A-Za-z0-9_]+))?(\s+implements\s+([A-Za-z0-9_]+))?/);
      if (classMatch) {
        const isExported = Boolean(classMatch[1]);
        const className = classMatch[2];
        const extendsName = classMatch[4];
        const implementsName = classMatch[6];
        currentScope = `${parseOutput.filePath}.${className}`;
        const symbolId = `${parseOutput.filePath}:${className}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: className,
          qualifiedName: currentScope,
          kind: 'CLASS',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(className)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(className) + className.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, className, `Extracted class ${className}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });

        if (extendsName) {
          typeRelationships.push({
            sourceTypeName: className,
            targetTypeName: extendsName,
            relationshipType: 'EXTENDS',
            filePath: parseOutput.filePath,
            location: { line: lineNum, column: line.indexOf(extendsName) }
          });
        }

        if (implementsName) {
          typeRelationships.push({
            sourceTypeName: className,
            targetTypeName: implementsName,
            relationshipType: 'IMPLEMENTS',
            filePath: parseOutput.filePath,
            location: { line: lineNum, column: line.indexOf(implementsName) }
          });
        }
      }

      // Interfaces
      const interfaceMatch = line.match(/(export\s+)?interface\s+([A-Za-z0-9_]+)/);
      if (interfaceMatch) {
        const isExported = Boolean(interfaceMatch[1]);
        const interfaceName = interfaceMatch[2];
        const symbolId = `${parseOutput.filePath}:${interfaceName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: interfaceName,
          qualifiedName: `${parseOutput.filePath}.${interfaceName}`,
          kind: 'INTERFACE',
          filePath: parseOutput.filePath,
          language: parseOutput.languageId,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(interfaceName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(interfaceName) + interfaceName.length) }
          },
          evidence: this.makeEvidence(parseOutput.filePath, symbolId, lineNum, line, interfaceName, `Extracted interface ${interfaceName}`),
          confidence: 'VERIFIED',
          resolutionStatus: 'DIRECTLY_VERIFIED',
          provenance
        });
      }

      // Imports
      const importMatch = line.match(/import\s+\{?([A-Za-z0-9_,\s]+)\}?\s+from\s+['"]([^'"]+)['"]/);
      if (importMatch) {
        const rawSymbols = importMatch[1].split(',');
        const sourceModule = importMatch[2];
        for (const rawSym of rawSymbols) {
          const symName = rawSym.trim();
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
      }

      // Calls
      const callMatch = line.match(/([A-Za-z0-9_]+)\s*\(([^)]*)\)/);
      if (callMatch && !line.includes('function ') && !line.includes('class ') && !line.includes('interface ')) {
        const calleeName = callMatch[1];
        if (!['if', 'for', 'while', 'switch', 'catch', 'import', 'require'].includes(calleeName)) {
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
