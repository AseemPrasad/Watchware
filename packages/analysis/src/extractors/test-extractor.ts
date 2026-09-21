import { CodeSymbol, EvidenceRecord, TestCase } from '@watchware/contracts';
import { AnalysisFile } from '../parser-interface.js';
import { randomUUID } from 'crypto';

export class TestExtractor {
  public extractTests(
    files: AnalysisFile[],
    symbols: CodeSymbol[],
    repoId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): TestCase[] {
    const testCases: TestCase[] = [];

    const symbolLookup = new Map<string, CodeSymbol>();
    for (const s of symbols) {
      symbolLookup.set(s.name.toLowerCase(), s);
    }

    for (const f of files) {
      const isTestFile =
        f.filePath.includes('.test.') ||
        f.filePath.includes('.spec.') ||
        f.filePath.includes('/tests/') ||
        f.filePath.startsWith('test_') ||
        f.filePath.endsWith('_test.go');

      if (!isTestFile) continue;

      const lines = f.content.split('\n');
      let currentSuite = f.filePath;

      for (let i = 0; i < lines.length; i++) {
        const lineNum = i + 1;
        const line = lines[i];

        // Describe suite match
        const describeMatch = line.match(/(describe|suite)\s*\(\s*['"]([^'"]+)['"]/);
        if (describeMatch) {
          currentSuite = describeMatch[2];
        }

        // Test case match (it/test / def test_)
        const testMatch = line.match(/(it|test|def\s+test_)\s*\(\s*['"]?([^'"]+)['"]?/);
        if (testMatch) {
          const testName = testMatch[2];
          const isIntegration = f.filePath.includes('integration') || testName.toLowerCase().includes('integration');

          // Link symbols under test statically
          const symbolsUnderTest: string[] = [];
          for (const s of symbols) {
            if (line.includes(s.name) || testName.includes(s.name) || currentSuite.includes(s.name)) {
              symbolsUnderTest.push(s.id);
            }
          }

          const linkStatus = symbolsUnderTest.length > 0 ? 'STATICALLY_LINKED_TO_TEST' : 'DOCUMENTED';

          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: f.filePath,
            startLocation: { line: lineNum, column: line.indexOf(testName) },
            endLocation: { line: lineNum, column: Math.max(0, line.indexOf(testName)) + testName.length },
            entityId: `${f.filePath}:${currentSuite}:${testName}`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted test case: ${testName} in suite ${currentSuite}`,
            snippet: line.trim()
          };

          testCases.push({
            id: `${f.filePath}:${lineNum}`,
            suiteName: currentSuite,
            testName,
            filePath: f.filePath,
            isIntegrationTest: isIntegration,
            symbolsUnderTest,
            linkStatus,
            evidence
          });
        }
      }
    }

    return testCases;
  }
}
