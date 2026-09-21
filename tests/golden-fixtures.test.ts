import { describe, expect, it } from 'vitest';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { AnalysisFile } from '../packages/analysis/src/parser-interface.js';
import * as fs from 'fs';
import * as path from 'path';

describe('Golden Fixtures & Deterministic Symbol Extractor', () => {
  const analyzer = new LanguageAnalyzer();

  it('matches TypeScript extraction against golden reference snapshot', () => {
    const codePath = path.join(__dirname, 'fixtures/sample-ts/index.ts');
    const goldenPath = path.join(__dirname, 'fixtures/golden/typescript-golden.json');

    const content = fs.readFileSync(codePath, 'utf-8');
    const golden = JSON.parse(fs.readFileSync(goldenPath, 'utf-8'));

    const file: AnalysisFile = {
      filePath: 'src/index.ts',
      content,
      language: 'typescript'
    };

    const res = analyzer.analyzeFile(file);

    expect(res.languageId).toBe(golden.languageId);

    // Verify extracted symbols match golden expectations
    for (const expectedSym of golden.expectedSymbols) {
      const match = res.extraction.declarations.find((d) => d.name === expectedSym.name);
      expect(match).toBeDefined();
      expect(match?.kind).toBe(expectedSym.kind);
      expect(match?.exported).toBe(expectedSym.exported);
      expect(match?.resolutionStatus).toBe('DIRECTLY_VERIFIED');
      expect(match?.provenance).toBeDefined();
      expect(match?.qualifiedName).toBeDefined();
    }

    // Verify type relationships match golden expectations
    for (const expectedRel of golden.expectedRelationships) {
      const match = res.extraction.typeRelationships.find(
        (r) => r.sourceTypeName === expectedRel.sourceTypeName && r.targetTypeName === expectedRel.targetTypeName
      );
      expect(match).toBeDefined();
      expect(match?.relationshipType).toBe(expectedRel.relationshipType);
    }
  });

  it('matches Python extraction against golden reference snapshot', () => {
    const codePath = path.join(__dirname, 'fixtures/sample-py/app.py');
    const goldenPath = path.join(__dirname, 'fixtures/golden/python-golden.json');

    const content = fs.readFileSync(codePath, 'utf-8');
    const golden = JSON.parse(fs.readFileSync(goldenPath, 'utf-8'));

    const file: AnalysisFile = {
      filePath: 'app.py',
      content,
      language: 'python'
    };

    const res = analyzer.analyzeFile(file);

    expect(res.languageId).toBe(golden.languageId);

    for (const expectedSym of golden.expectedSymbols) {
      const match = res.extraction.declarations.find((d) => d.name === expectedSym.name);
      expect(match).toBeDefined();
      expect(match?.kind).toBe(expectedSym.kind);
      expect(match?.resolutionStatus).toBe('DIRECTLY_VERIFIED');
      expect(match?.provenance?.parserName).toContain('python');
    }

    for (const expectedRel of golden.expectedRelationships) {
      const match = res.extraction.typeRelationships.find(
        (r) => r.sourceTypeName === expectedRel.sourceTypeName && r.targetTypeName === expectedRel.targetTypeName
      );
      expect(match).toBeDefined();
      expect(match?.relationshipType).toBe(expectedRel.relationshipType);
    }
  });

  it('explicitly records UNRESOLVED references when symbols cannot be statically bound across files', () => {
    const fileWithUnresolvedCall: AnalysisFile = {
      filePath: 'consumer.ts',
      content: 'export function runProcess() {\n  nonExistentExternalFunction();\n}',
      language: 'typescript'
    };

    const repoRes = analyzer.analyzeRepository([fileWithUnresolvedCall]);

    expect(repoRes.unresolvedReferences).toBeDefined();
    expect(repoRes.unresolvedReferences.length).toBeGreaterThan(0);

    const unresolvedCall = repoRes.unresolvedReferences.find((u) => u.referencedName === 'nonExistentExternalFunction');
    expect(unresolvedCall).toBeDefined();
    expect(unresolvedCall?.resolutionStatus).toBe('UNRESOLVED');
    expect(unresolvedCall?.reason).toContain('not found');

    // Asserts no fabricated dependency edges were created for unresolved reference
    expect(repoRes.dependencies.some((d) => d.targetSymbolId.includes('nonExistentExternalFunction'))).toBe(false);
  });
});
