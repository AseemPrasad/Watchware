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

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];

      // Exported or internal functions
      const funcMatch = line.match(/(export\s+)?(async\s+)?function\s+([A-Za-z0-9_]+)/);
      if (funcMatch) {
        const isExported = Boolean(funcMatch[1]);
        const name = funcMatch[3];
        const symbolId = `${parseOutput.filePath}:${name}:${lineNum}`;
        const evidence: EvidenceRecord = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: randomUUID(),
          repositoryId: '00000000-0000-0000-0000-000000000000',
          snapshotId: '00000000-0000-0000-0000-000000000001',
          filePath: parseOutput.filePath,
          startLocation: { line: lineNum, column: Math.max(0, line.indexOf(name)) },
          endLocation: { line: lineNum, column: Math.max(0, line.indexOf(name) + name.length) },
          entityId: symbolId,
          evidenceType: 'STATIC_AST',
          confidence: 'VERIFIED',
          description: `Extracted function ${name}`,
          snippet: line.trim()
        };

        declarations.push({
          id: symbolId,
          name,
          kind: 'FUNCTION',
          filePath: parseOutput.filePath,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(name)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(name) + name.length) }
          },
          evidence,
          confidence: 'VERIFIED'
        });
      }

      // Classes and extends / implements
      const classMatch = line.match(/(export\s+)?class\s+([A-Za-z0-9_]+)(\s+extends\s+([A-Za-z0-9_]+))?(\s+implements\s+([A-Za-z0-9_]+))?/);
      if (classMatch) {
        const isExported = Boolean(classMatch[1]);
        const className = classMatch[2];
        const extendsName = classMatch[4];
        const implementsName = classMatch[6];
        const symbolId = `${parseOutput.filePath}:${className}:${lineNum}`;

        const evidence: EvidenceRecord = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: randomUUID(),
          repositoryId: '00000000-0000-0000-0000-000000000000',
          snapshotId: '00000000-0000-0000-0000-000000000001',
          filePath: parseOutput.filePath,
          startLocation: { line: lineNum, column: Math.max(0, line.indexOf(className)) },
          endLocation: { line: lineNum, column: Math.max(0, line.indexOf(className) + className.length) },
          entityId: symbolId,
          evidenceType: 'STATIC_AST',
          confidence: 'VERIFIED',
          description: `Extracted class ${className}`,
          snippet: line.trim()
        };

        declarations.push({
          id: symbolId,
          name: className,
          kind: 'CLASS',
          filePath: parseOutput.filePath,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(className)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(className) + className.length) }
          },
          evidence,
          confidence: 'VERIFIED'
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

        const evidence: EvidenceRecord = {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: randomUUID(),
          repositoryId: '00000000-0000-0000-0000-000000000000',
          snapshotId: '00000000-0000-0000-0000-000000000001',
          filePath: parseOutput.filePath,
          startLocation: { line: lineNum, column: Math.max(0, line.indexOf(interfaceName)) },
          endLocation: { line: lineNum, column: Math.max(0, line.indexOf(interfaceName) + interfaceName.length) },
          entityId: symbolId,
          evidenceType: 'STATIC_AST',
          confidence: 'VERIFIED',
          description: `Extracted interface ${interfaceName}`,
          snippet: line.trim()
        };

        declarations.push({
          id: symbolId,
          name: interfaceName,
          kind: 'INTERFACE',
          filePath: parseOutput.filePath,
          exported: isExported,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(interfaceName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(interfaceName) + interfaceName.length) }
          },
          evidence,
          confidence: 'VERIFIED'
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
      if (callMatch && !line.includes('function ') && !line.includes('class ')) {
        const calleeName = callMatch[1];
        if (!['if', 'for', 'while', 'switch', 'catch'].includes(calleeName)) {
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
