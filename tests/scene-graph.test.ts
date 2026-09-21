import { describe, it, expect } from 'vitest';
import { SceneCompiler } from '../packages/scene/src/scene-compiler.js';
import { SceneGraphValidator } from '../packages/scene/src/scene-graph-validator.js';
import { ExplanationCompiler } from '../packages/learning/src/explanation-compiler.js';

describe('Canonical Visual-Interaction IR SceneGraph Subsystem', () => {
  const sceneCompiler = new SceneCompiler();
  const validator = new SceneGraphValidator();
  const explanationCompiler = new ExplanationCompiler();

  const sampleUnit = explanationCompiler.compileTeachingUnit({
    questionText: 'How are database transactions handled during order creation?',
    conceptTitle: 'Order Transaction Flow',
    candidateEvidence: [
      {
        schemaVersion: '1.0',
        id: '11111111-1111-4111-a111-111111111111',
        repositoryId: '22222222-2222-4222-a222-222222222222',
        snapshotId: '33333333-3333-4333-a333-333333333333',
        filePath: 'packages/db/src/orders.ts',
        startLocation: { line: 15, column: 1 },
        endLocation: { line: 30, column: 1 },
        evidenceType: 'STATIC_AST',
        confidence: 'VERIFIED',
        description: 'db transaction block',
        snippet: 'await db.transaction(async (tx) => { ... })',
        createdAt: new Date().toISOString()
      }
    ],
    visualSceneType: 'REQUEST_TRACE'
  });

  it('compiles a teaching unit into a valid CanonicalSceneGraph', () => {
    const graph = sceneCompiler.compileSceneGraph({
      chapterId: 'chap-101',
      teachingUnits: [sampleUnit]
    });

    expect(graph.version).toBe('1.0');
    expect(graph.chapterId).toBe('chap-101');
    expect(graph.scenes.length).toBe(1);
    expect(graph.scenes[0].type).toBe('REQUEST_TRACE');
    expect(graph.scenes[0].nodes.length).toBeGreaterThanOrEqual(2);
    expect(graph.scenes[0].semanticClaims.length).toBeGreaterThan(0);
  });

  it('strictly maps arbitrary or LLM-suggested types into the controlled vocabulary of 16 scene types', () => {
    expect(sceneCompiler.mapToControlledVocabulary('REQUEST_TRACE')).toBe('REQUEST_TRACE');
    expect(sceneCompiler.mapToControlledVocabulary('DATABASE_EXPLORATION')).toBe('DATABASE_EXPLORATION');
    expect(sceneCompiler.mapToControlledVocabulary('UNKNOWN_CUSTOM_WIDGET')).toBe('ARCHITECTURE_MAP');
  });

  it('rejects scene graphs with invalid scene types or dangling prerequisite IDs', () => {
    const invalidGraph: any = {
      version: '1.0',
      chapterId: 'chap-err',
      totalDurationMs: 5000,
      scenes: [
        {
          id: 'scene-1',
          sceneVersion: 1,
          type: 'INVALID_NONEXISTENT_TYPE',
          title: 'Invalid Scene',
          durationMs: 5000,
          prerequisiteSceneIds: ['scene-ghost-99'],
          nodes: [],
          transitions: [],
          narration: [],
          evidence: [],
          interactions: [
            {
              id: 'interact-bad',
              targetNodeId: 'nonexistent-node-id',
              interactionType: 'CLICK_EXPLORE',
              label: 'Bad Link',
              detailPayload: {}
            }
          ],
          semanticClaims: []
        }
      ],
      evidenceList: []
    };

    const validation = validator.validateGraph(invalidGraph);
    expect(validation.isValid).toBe(false);
    expect(validation.errors.some((e) => e.ruleId === 'INVALID_SCENE_TYPE')).toBe(true);
    expect(validation.errors.some((e) => e.ruleId === 'DANGLING_PREREQUISITE_SCENE')).toBe(true);
    expect(validation.errors.some((e) => e.ruleId === 'UNRESOLVED_INTERACTION_TARGET')).toBe(true);
  });
});
