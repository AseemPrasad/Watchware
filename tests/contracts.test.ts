import { describe, it, expect } from 'vitest';
import {
  ConfidenceLevelSchema,
  EvidenceRecordSchema,
  SoftwareModelSchema,
  JobCheckpointSchema
} from '../packages/contracts/src/index.js';
import { randomUUID } from 'crypto';

describe('Watchware Data Contracts & Schema Validation', () => {
  it('validates explicit confidence levels', () => {
    expect(ConfidenceLevelSchema.parse('VERIFIED')).toBe('VERIFIED');
    expect(ConfidenceLevelSchema.parse('INFERRED')).toBe('INFERRED');
    expect(ConfidenceLevelSchema.parse('UNKNOWN')).toBe('UNKNOWN');
    expect(() => ConfidenceLevelSchema.parse('GUESS')).toThrow();
  });

  it('enforces required evidence references with confidence ratings', () => {
    const validEvidence = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: randomUUID(),
      repositoryId: randomUUID(),
      snapshotId: randomUUID(),
      filePath: 'src/index.ts',
      startLocation: { line: 10, column: 0 },
      endLocation: { line: 25, column: 1 },
      evidenceType: 'STATIC_AST',
      confidence: 'VERIFIED',
      description: 'Extracted AST symbol node'
    };

    expect(EvidenceRecordSchema.parse(validEvidence)).toBeDefined();
  });

  it('fails software model validation when missing mandatory evidence or schema fields', () => {
    const invalidModel = {
      version: '1.0',
      repositoryUrl: 'not-a-url',
      commitHash: '',
      modules: [],
      dependencies: []
    };

    expect(() => SoftwareModelSchema.parse(invalidModel)).toThrow();
  });

  it('validates Job Checkpoints for resumable pipeline execution', () => {
    const checkpoint = {
      jobId: randomUUID(),
      repositoryUrl: 'https://github.com/example/repo',
      commitHash: '9f8e7d6c',
      currentStage: 'SOFTWARE_MODEL_COMPILATION',
      completedStages: ['REPOSITORY_INGESTION', 'EVIDENCE_EXTRACTION'],
      stageArtifactPaths: {
        REPOSITORY_INGESTION: '/s3/artifacts/ingest.json',
        EVIDENCE_EXTRACTION: '/s3/artifacts/evidence.json'
      },
      updatedAt: new Date().toISOString()
    };

    expect(JobCheckpointSchema.parse(checkpoint)).toBeDefined();
  });
});
