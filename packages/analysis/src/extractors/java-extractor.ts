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

export class JavaExtractor implements LanguageExtractor {
  public languageId = 'java';

  public supports(languageId: string): boolean {
    return languageId === 'java';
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
      const pkgMatch = line.match(/^package\s+([A-Za-z0-9_.]+);/);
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
            description: `Extracted Java package ${pkgName}`,
            snippet: line.trim()
          },
          confidence: 'VERIFIED'
        });
      }

      // Class / Interface / Enum
      const classMatch = line.match(/(public|protected|private)?\s*(class|interface|enum)\s+([A-Za-z0-9_]+)(\s+extends\s+([A-Za-z0-9_]+))?(\s+implements\s+([A-Za-z0-9_,\s]+))?/);
      if (classMatch) {
        const modifier = classMatch[1] || '';
        const kindKeyword = classMatch[2]; // class | interface | enum
        const className = classMatch[3];
        const extendsName = classMatch[5];
        const implementsStr = classMatch[7];
        const isPublic = modifier === 'public';
        const symbolId = `${parseOutput.filePath}:${className}:${lineNum}`;

        const kind = kindKeyword === 'interface' ? 'INTERFACE' : kindKeyword === 'enum' ? 'ENUM' : 'CLASS';

        declarations.push({
          id: symbolId,
          name: className,
          kind,
          filePath: parseOutput.filePath,
          exported: isPublic,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(className)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(className) + className.length) }
          },
          evidence: {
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
            description: `Extracted Java ${kindKeyword} ${className}`,
            snippet: line.trim()
          },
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

        if (implementsStr) {
          const interfaces = implementsStr.split(',').map((s) => s.trim());
          for (const iface of interfaces) {
            if (iface) {
              typeRelationships.push({
                sourceTypeName: className,
                targetTypeName: iface,
                relationshipType: 'IMPLEMENTS',
                filePath: parseOutput.filePath,
                location: { line: lineNum, column: line.indexOf(iface) }
              });
            }
          }
        }
      }

      // Method declaration
      const methodMatch = line.match(/(public|protected|private)\s+(static\s+)?([A-Za-z0-9_<>]+)\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)\s*\{?/);
      if (methodMatch && !line.includes('class ') && !line.includes('interface ')) {
        const modifier = methodMatch[1];
        const methodName = methodMatch[4];
        const isPublic = modifier === 'public';
        const symbolId = `${parseOutput.filePath}:${methodName}:${lineNum}`;

        declarations.push({
          id: symbolId,
          name: methodName,
          kind: 'METHOD',
          filePath: parseOutput.filePath,
          exported: isPublic,
          location: {
            start: { line: lineNum, column: Math.max(0, line.indexOf(methodName)) },
            end: { line: lineNum, column: Math.max(0, line.indexOf(methodName) + methodName.length) }
          },
          evidence: {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: '00000000-0000-0000-0000-000000000000',
            snapshotId: '00000000-0000-0000-0000-000000000001',
            filePath: parseOutput.filePath,
            startLocation: { line: lineNum, column: Math.max(0, line.indexOf(methodName)) },
            endLocation: { line: lineNum, column: Math.max(0, line.indexOf(methodName) + methodName.length) },
            entityId: symbolId,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted Java method ${methodName}`,
            snippet: line.trim()
          },
          confidence: 'VERIFIED'
        });
      }

      // Imports
      const importMatch = line.match(/^import\s+(static\s+)?([A-Za-z0-9_.]+);/);
      if (importMatch) {
        const importPath = importMatch[2];
        const parts = importPath.split('.');
        const symName = parts[parts.length - 1];
        importsExports.push({
          type: 'IMPORT',
          sourceModule: importPath,
          symbolName: symName,
          filePath: parseOutput.filePath,
          location: { line: lineNum, column: line.indexOf(importPath) }
        });
      }

      // Calls
      const callMatch = line.match(/([A-Za-z0-9_]+)\s*\(([^)]*)\)/);
      if (callMatch && !line.includes('class ') && !line.includes('void ') && !line.includes('public ')) {
        const calleeName = callMatch[1];
        if (!['if', 'for', 'while', 'switch', 'catch', 'System'].includes(calleeName)) {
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
