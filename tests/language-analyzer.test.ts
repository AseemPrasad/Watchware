import { describe, expect, it } from 'vitest';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';
import * as fs from 'fs';
import * as path from 'path';

describe('LanguageAnalyzer Engine (Tree-sitter AST & Extractor Abstractions)', () => {
  const analyzer = new LanguageAnalyzer();

  it('analyzes TypeScript fixture repository with declarations, type relationships, and imports', () => {
    const filePath = path.join(__dirname, 'fixtures/sample-ts/index.ts');
    const content = fs.readFileSync(filePath, 'utf-8');

    const file: AnalysisFile = {
      filePath: 'src/index.ts',
      content,
      language: 'typescript'
    };

    const res = analyzer.analyzeFile(file);

    expect(res.languageId).toBe('typescript');
    expect(res.capability?.supportsDeclarations).toBe(true);

    const names = res.extraction.declarations.map((d) => d.name);
    expect(names).toContain('Service');
    expect(names).toContain('BaseService');
    expect(names).toContain('UserService');
    expect(names).toContain('createService');

    // Type relationships (UserService extends BaseService implements Service)
    const rels = res.extraction.typeRelationships;
    expect(rels.some((r) => r.sourceTypeName === 'UserService' && r.targetTypeName === 'BaseService')).toBe(true);
    expect(rels.some((r) => r.sourceTypeName === 'UserService' && r.targetTypeName === 'Service')).toBe(true);

    // Source locations present
    const userDecl = res.extraction.declarations.find((d) => d.name === 'UserService');
    expect(userDecl?.location.start.line).toBeGreaterThan(0);
  });

  it('analyzes Python fixture repository with defs, classes, inheritance, and imports', () => {
    const filePath = path.join(__dirname, 'fixtures/sample-py/app.py');
    const content = fs.readFileSync(filePath, 'utf-8');

    const file: AnalysisFile = {
      filePath: 'app.py',
      content,
      language: 'python'
    };

    const res = analyzer.analyzeFile(file);

    expect(res.languageId).toBe('python');
    const names = res.extraction.declarations.map((d) => d.name);
    expect(names).toContain('BaseHandler');
    expect(names).toContain('DataProcessor');
    expect(names).toContain('handle');
    expect(names).toContain('process');
    expect(names).toContain('run_app');

    // Inheritance (DataProcessor extends BaseHandler)
    const rels = res.extraction.typeRelationships;
    expect(rels.some((r) => r.sourceTypeName === 'DataProcessor' && r.targetTypeName === 'BaseHandler')).toBe(true);

    // Imports
    expect(res.extraction.importsExports.some((i) => i.symbolName === 'sqrt')).toBe(true);
  });

  it('analyzes Java fixture repository with package, classes, interfaces, and methods', () => {
    const filePath = path.join(__dirname, 'fixtures/sample-java/Main.java');
    const content = fs.readFileSync(filePath, 'utf-8');

    const file: AnalysisFile = {
      filePath: 'src/main/java/Main.java',
      content,
      language: 'java'
    };

    const res = analyzer.analyzeFile(file);

    expect(res.languageId).toBe('java');
    const names = res.extraction.declarations.map((d) => d.name);
    expect(names).toContain('com.watchware.demo');
    expect(names).toContain('Worker');
    expect(names).toContain('BaseWorker');
    expect(names).toContain('AppWorker');
    expect(names).toContain('runTask');
  });

  it('analyzes Go fixture repository with package, funcs, structs, and interfaces', () => {
    const filePath = path.join(__dirname, 'fixtures/sample-go/main.go');
    const content = fs.readFileSync(filePath, 'utf-8');

    const file: AnalysisFile = {
      filePath: 'main.go',
      content,
      language: 'go'
    };

    const res = analyzer.analyzeFile(file);

    expect(res.languageId).toBe('go');
    const names = res.extraction.declarations.map((d) => d.name);
    expect(names).toContain('main');
    expect(names).toContain('ServerInterface');
    expect(names).toContain('Server');
    expect(names).toContain('Start');
    expect(names).toContain('NewServer');
  });

  it('gracefully degrades unsupported/plugin languages without crashing', () => {
    const file: AnalysisFile = {
      filePath: 'lib.rs',
      content: 'pub fn rust_function() { println!("hello"); }',
      language: 'rust'
    };

    const res = analyzer.analyzeFile(file);

    expect(res.languageId).toBe('rust');
    expect(res.capability?.isPlugin).toBe(true);
    // Extractor fallback returns empty declarations safely
    expect(res.extraction.declarations).toBeDefined();
  });

  it('persists parser diagnostics on syntax errors and prevents repository analysis crash', () => {
    const validFile: AnalysisFile = {
      filePath: 'valid.ts',
      content: 'export function validFunc() { return 42; }',
      language: 'typescript'
    };

    const brokenFile: AnalysisFile = {
      filePath: 'broken.ts',
      content: 'export function brokenFunc() {\n<<<SYNTAX_ERROR>>>\n}',
      language: 'typescript'
    };

    const repoResult = analyzer.analyzeRepository([validFile, brokenFile]);

    // Parse error in broken.ts must NOT crash repository analysis
    expect(repoResult.softwareModel).toBeDefined();
    expect(repoResult.symbols.some((s) => s.name === 'validFunc')).toBe(true);

    // Diagnostics persisted
    expect(repoResult.diagnostics.length).toBeGreaterThan(0);
    expect(repoResult.diagnostics.some((d) => d.filePath === 'broken.ts' && d.severity === 'ERROR')).toBe(true);
  });
});
