import { describe, it, expect } from 'vitest';
import { ExplanationCompiler } from '../packages/learning/src/explanation-compiler.js';
import { EvidenceRecord } from '@watchware/contracts';

describe('ExplanationCompiler Subsystem', () => {
  const compiler = new ExplanationCompiler();

  const mockEvidence: EvidenceRecord[] = [
    {
      schemaVersion: '1.0',
      id: '11111111-1111-4111-a111-111111111111',
      repositoryId: '22222222-2222-4222-a222-222222222222',
      snapshotId: '33333333-3333-4333-a333-333333333333',
      filePath: 'packages/api/src/orders.ts',
      startLocation: { line: 10, column: 1 },
      endLocation: { line: 25, column: 1 },
      evidenceType: 'STATIC_AST',
      confidence: 'VERIFIED',
      description: 'processOrder AST definition',
      snippet: 'export function processOrder(order: Order) { ... }',
      createdAt: new Date().toISOString()
    }
  ];

  it('compiles a question into a Structured Teaching Unit when verified evidence is present', () => {
    const unit = compiler.compileTeachingUnit({
      questionText: 'How are orders processed in the system?',
      conceptTitle: 'Order Processing Pipeline',
      candidateEvidence: mockEvidence,
      candidateClaims: [
        {
          statement: 'Order processing entry point is processOrder function in orders.ts.',
          confidence: 'VERIFIED',
          evidenceRefIds: ['11111111-1111-4111-a111-111111111111'],
          isFactualNarrative: true
        }
      ]
    });

    expect(unit.answerability).toBe('FULLY_ANSWERABLE');
    expect(unit.question).toBe('How are orders processed in the system?');
    expect(unit.claims.length).toBe(1);
    expect(unit.claims[0].confidence).toBe('VERIFIED');
    expect(unit.evidence.length).toBe(1);
    expect(unit.takeaway).toContain('Order Processing Pipeline');
  });

  it('outputs "Unknown." and "The repository does not provide enough evidence" when evidence is missing', () => {
    const unit = compiler.compileTeachingUnit({
      questionText: 'What is the private encryption key secret?',
      candidateEvidence: []
    });

    expect(unit.answerability).toBe('UNKNOWN');
    expect(unit.answer).toBe('Unknown.');
    expect(unit.explanation).toBe('The repository does not provide enough evidence to determine this.');
    expect(unit.confidence).toBe('UNKNOWN');
  });

  it('flags unverified factual claims during evidence validation', () => {
    const unit = compiler.compileTeachingUnit({
      questionText: 'Why was this database migration created?',
      candidateEvidence: mockEvidence,
      candidateClaims: [
        {
          statement: 'The architect chose PostgreSQL because MySQL was too slow.',
          isFactualNarrative: true,
          evidenceRefIds: [] // Missing direct evidence
        }
      ]
    });

    expect(unit.claims[0].isFactualNarrative).toBe(false);
    expect(unit.claims[0].confidence).toBe('SPECULATIVE');
    expect(unit.claims[0].statement).toContain('Unverified Rationale');
  });

  it('validates claim evidence consistency', () => {
    const unit = compiler.compileTeachingUnit({
      questionText: 'How does authentication work?',
      candidateEvidence: mockEvidence
    });

    const validation = compiler.validateClaimsEvidence(unit);
    expect(validation.isValid).toBe(true);
  });
});
