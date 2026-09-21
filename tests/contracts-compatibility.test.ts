import { describe, it, expect } from 'vitest';
import {
  EvidenceRecordSchema,
  SoftwareEntitySchema,
  LearningModelSchema,
  ArtifactSchema,
  generateJsonSchemas
} from '../packages/contracts/src/index.js';
import { randomUUID } from 'crypto';

describe('Watchware Cross-Service Contracts & Transport Compatibility', () => {
  it('generates machine-readable JSON Schemas for all 21 cross-process contracts', () => {
    const schemas = generateJsonSchemas();
    expect(Object.keys(schemas).length).toBe(21);
    expect(schemas.Repository).toBeDefined();
    expect(schemas.EvidenceRecord).toBeDefined();
    expect(schemas.SoftwareEntity).toBeDefined();
    expect(schemas.LearningModel).toBeDefined();
    expect(schemas.Session).toBeDefined();
  });

  it('rejects deliberately malformed artifacts before persistence/publishing', () => {
    const malformedEvidence = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: 'not-a-uuid', // Invalid UUID
      repositoryId: randomUUID(),
      snapshotId: randomUUID(),
      filePath: 'src/main.ts',
      startLocation: { line: 1, column: 0 },
      endLocation: { line: 10, column: 5 },
      evidenceType: 'STATIC_AST',
      confidence: 'SUPER_HIGH', // Invalid confidence level
      description: 'Malformed'
    };

    expect(() => EvidenceRecordSchema.parse(malformedEvidence)).toThrow();
  });

  it('survives worker-to-API transport cycle (Worker Output -> JSON Stringify -> Transport -> JSON Parse -> API Deserialization -> Zod Validation)', () => {
    const repoId = randomUUID();
    const snapId = randomUUID();
    const evId = randomUUID();

    const workerEvidenceRecord = {
      schemaVersion: '1.0' as const,
      createdAt: new Date().toISOString(),
      id: evId,
      repositoryId: repoId,
      snapshotId: snapId,
      filePath: 'src/services/compiler.ts',
      startLocation: { line: 15, column: 2 },
      endLocation: { line: 45, column: 3 },
      evidenceType: 'STATIC_AST' as const,
      confidence: 'VERIFIED' as const,
      snippet: 'export function compileSession() {}',
      description: 'Extracted exported compiler function'
    };

    const workerSoftwareEntity = {
      schemaVersion: '1.0' as const,
      createdAt: new Date().toISOString(),
      id: 'src/services/compiler.ts:compileSession:15',
      snapshotId: snapId,
      kind: 'FUNCTION' as const,
      name: 'compileSession',
      filePath: 'src/services/compiler.ts',
      exported: true,
      evidence: workerEvidenceRecord,
      confidence: 'VERIFIED' as const
    };

    // Worker serializes output to JSON (Artifact file or network stream)
    const jsonSerialized = JSON.stringify(workerSoftwareEntity);

    // API / Player receives and parses JSON payload
    const receivedPayload = JSON.parse(jsonSerialized);

    // Strict Zod schema validation on API/Player consumption
    const validatedEntity = SoftwareEntitySchema.parse(receivedPayload);

    expect(validatedEntity.name).toBe('compileSession');
    expect(validatedEntity.evidence.confidence).toBe('VERIFIED');
    expect(validatedEntity.evidence.startLocation.line).toBe(15);
  });
});
