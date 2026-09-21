import { describe, it, expect } from 'vitest';
import {
  EvidenceResolver,
  ProvenanceValidator,
  TraceabilityEngine
} from '../packages/analysis/src/evidence-resolver.js';
import { EvidenceRecord, ProvenanceClaim } from '@watchware/contracts';

describe('Provenance & Evidence Traceability Subsystem', () => {
  const resolver = new EvidenceResolver();
  const validator = new ProvenanceValidator();
  const traceability = new TraceabilityEngine();

  const snapshotId = '00000000-0000-0000-0000-000000000001';
  const repositoryId = '00000000-0000-0000-0000-000000000000';

  const validEvidence: EvidenceRecord = {
    schemaVersion: '1.0',
    createdAt: new Date().toISOString(),
    id: '00000000-0000-0000-0000-000000000010',
    repositoryId,
    snapshotId,
    filePath: 'src/services/payment.ts',
    startLocation: { line: 42, column: 5 },
    endLocation: { line: 58, column: 2 },
    evidenceType: 'SOURCE_CODE',
    confidence: 'VERIFIED',
    snippet: 'export class PaymentService { process() {} }',
    description: 'PaymentService class declaration AST evidence'
  };

  const validClaim: ProvenanceClaim = {
    id: 'claim-1',
    claim: 'PaymentService processes credit card transactions securely',
    confidence: 'VERIFIED',
    evidenceReferences: [validEvidence.id],
    reasoningType: 'DETERMINISTIC_AST',
    sourceSnapshotId: snapshotId,
    producer: 'watchware/semantic-synthesizer',
    producerVersion: '1.0.0',
    timestamp: new Date().toISOString()
  };

  it('resolves evidence down to repository -> file -> exact line/column range', () => {
    const loc = resolver.resolveSourceLocation(validEvidence);

    expect(loc.repositoryId).toBe(repositoryId);
    expect(loc.snapshotId).toBe(snapshotId);
    expect(loc.filePath).toBe('src/services/payment.ts');
    expect(loc.startLine).toBe(42);
    expect(loc.startColumn).toBe(5);
    expect(loc.endLine).toBe(58);
    expect(loc.endColumn).toBe(2);
    expect(loc.snippet).toContain('PaymentService');
  });

  it('validates claim evidence references and detects missing evidence', () => {
    const validResult = validator.validateClaimEvidenceReferences([validClaim], [validEvidence]);
    expect(validResult.isValid).toBe(true);
    expect(validResult.missingEvidenceIds).toHaveLength(0);

    const brokenClaim: ProvenanceClaim = {
      ...validClaim,
      id: 'claim-broken',
      evidenceReferences: ['non-existent-evidence-id']
    };

    const invalidResult = validator.validateClaimEvidenceReferences([brokenClaim], [validEvidence]);
    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.missingEvidenceIds).toContain('non-existent-evidence-id');
  });

  it('fails traceability validation if a claim references non-existent evidence', () => {
    const brokenClaim: ProvenanceClaim = {
      ...validClaim,
      id: 'claim-broken',
      evidenceReferences: ['missing-ev-123']
    };

    expect(() =>
      traceability.buildTraceabilityChain(
        'q-1',
        'How does payment work?',
        'It uses PaymentService',
        [brokenClaim],
        [validEvidence]
      )
    ).toThrow('Traceability validation failed');
  });

  it('builds complete question -> answer -> claim -> evidence -> source location trace chain', () => {
    const trace = traceability.buildTraceabilityChain(
      'q-100',
      'Where is payment processing logic implemented?',
      'Payment processing is handled in PaymentService class.',
      [validClaim],
      [validEvidence]
    );

    expect(trace.questionId).toBe('q-100');
    expect(trace.claims).toHaveLength(1);
    expect(trace.claims[0].claim).toContain('PaymentService');
    expect(trace.evidence).toHaveLength(1);
    expect(trace.evidence[0].id).toBe(validEvidence.id);
    expect(trace.sourceLocations).toHaveLength(1);
    expect(trace.sourceLocations[0].filePath).toBe('src/services/payment.ts');
    expect(trace.sourceLocations[0].startLine).toBe(42);
  });
});
