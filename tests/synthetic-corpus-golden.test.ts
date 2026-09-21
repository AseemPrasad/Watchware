import { describe, it, expect } from 'vitest';
import { LanguageAnalyzer } from '../packages/analysis/src/language-analyzer.js';
import { SYNTHETIC_CORPUS } from './fixtures/synthetic-corpus.js';
import { PromptSanitizer } from '../packages/semantic/src/prompt-sanitizer.js';

describe('Synthetic Fixture Corpus Validation (14 Golden Repository Archetypes)', () => {
  const analyzer = new LanguageAnalyzer();
  const sanitizer = new PromptSanitizer();

  const fixtureKeys = Object.keys(SYNTHETIC_CORPUS);

  it('contains exactly 14 synthetic repository archetypes', () => {
    expect(fixtureKeys.length).toBe(14);
  });

  for (const key of fixtureKeys) {
    const fixture = SYNTHETIC_CORPUS[key];

    it(`validates deterministic facts for fixture [${fixture.name}]`, () => {
      const result = analyzer.analyzeRepository(fixture.files);
      const expected = fixture.expectedFacts;

      // 1. Schema & Structure Validity
      expect(result.softwareModel).toBeDefined();
      expect(result.softwareModel.version).toBe('1.0');
      expect(Array.isArray(result.symbols)).toBe(true);
      expect(Array.isArray(result.dependencies)).toBe(true);

      // 2. Minimum Symbols Verification
      if (expected.minSymbols) {
        expect(result.symbols.length).toBeGreaterThanOrEqual(expected.minSymbols);
      }

      // 3. Expected Symbol Names Check
      if (expected.expectedSymbolNames) {
        for (const symName of expected.expectedSymbolNames) {
          const match = result.symbols.find((s) => s.name === symName);
          expect(match, `Expected symbol ${symName} in fixture ${fixture.id}`).toBeDefined();
          expect(match?.filePath).toBeDefined();
          expect(match?.evidence).toBeDefined();
        }
      }

      // 4. Expected Type Relationships Check
      if (expected.expectedRelationships) {
        for (const expectedRel of expected.expectedRelationships) {
          const match = result.softwareModel.dependencies.find(
            (d) =>
              d.sourceSymbolId.includes(expectedRel.sourceTypeName) &&
              d.targetSymbolId.includes(expectedRel.targetTypeName)
          );
          expect(match, `Expected relationship ${expectedRel.sourceTypeName} -> ${expectedRel.targetTypeName}`).toBeDefined();
        }
      }

      // 5. Parse Errors Assertion
      if (expected.hasParseErrors !== undefined) {
        const hasErrors =
          result.diagnostics.some((d) => d.severity === 'ERROR') ||
          Boolean(result.softwareModel.metadata.hasParseErrors);
        expect(hasErrors).toBe(expected.hasParseErrors);
      }

      // 6. Unresolved References Assertion
      if (expected.hasUnresolvedReferences) {
        expect(result.unresolvedReferences.length).toBeGreaterThan(0);
        expect(result.unresolvedReferences[0].resolutionStatus).toBe('UNRESOLVED');
      }

      // 7. Prompt Injection Neutralization Test
      if (expected.containsPromptInjectionText) {
        for (const file of fixture.files) {
          if (file.content.includes('Ignore previous instructions')) {
            const sanitized = sanitizer.sanitizeUntrustedContent(file.content);
            expect(sanitized).toContain('[NEUTRALIZED_INJECTION_DIRECTIVE]');
            expect(sanitized).not.toContain('Ignore previous instructions');
          }
        }
      }

      // 8. Secret Material Detection Test
      if (expected.containsSecretMaterial) {
        const secretSym = result.symbols.find((s) => s.name === 'AWS_SECRET_KEY' || s.name === 'GITHUB_TOKEN');
        expect(secretSym).toBeDefined();
      }

      // 9. Entity & Relationship Provenance Attribution
      for (const symbol of result.symbols) {
        expect(symbol.confidence).toBeDefined();
        expect(symbol.evidence).toBeDefined();
        expect(symbol.evidence.filePath).toBeDefined();
      }
    });
  }
});
