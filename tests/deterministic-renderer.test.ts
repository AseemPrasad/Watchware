import { describe, it, expect } from 'vitest';
import { SceneRenderer } from '../packages/renderer/src/scene-renderer.js';
import { CanonicalScene } from '@watchware/contracts';

describe('Deterministic Visual Renderer Subsystem', () => {
  const renderer = new SceneRenderer();

  const createTestScene = (type: any, title: string): CanonicalScene => ({
    id: `scene-${type.toLowerCase()}`,
    sceneVersion: 1,
    type,
    title,
    durationMs: 12000,
    prerequisiteSceneIds: [],
    nodes: [
      {
        id: `node-${type}-1`,
        type: type === 'DATABASE_EXPLORATION' ? 'DATABASE_TABLE' : 'RECTANGLE',
        label: `${title} Primary Node`,
        position: { x: 100, y: 100, width: 220, height: 90 },
        style: { fill: '#1e293b', stroke: '#3b82f6', color: '#f8fafc' },
        content: {
          code: 'function execute() { return true; }',
          language: 'typescript'
        }
      },
      {
        id: `node-${type}-2`,
        type: 'STATE_BADGE',
        label: 'ACTIVE_STATE',
        position: { x: 380, y: 100, width: 140, height: 40 },
        style: { fill: '#0f172a', stroke: '#22c55e', color: '#22c55e' }
      }
    ],
    transitions: [
      {
        fromStepIndex: 0,
        toStepIndex: 1,
        durationMs: 1000,
        easing: 'EASE_IN_OUT',
        action: 'HIGHLIGHT'
      }
    ],
    narration: [
      {
        id: `narr-${type}-1`,
        stepIndex: 0,
        subtitleText: `Explaining ${title} visual step.`
      }
    ],
    evidence: [
      {
        schemaVersion: '1.0',
        id: '11111111-1111-4111-a111-111111111111',
        repositoryId: '22222222-2222-4222-a222-222222222222',
        snapshotId: '33333333-3333-4333-a333-333333333333',
        filePath: 'src/main.ts',
        startLocation: { line: 1, column: 1 },
        endLocation: { line: 10, column: 1 },
        evidenceType: 'STATIC_AST',
        confidence: 'VERIFIED',
        description: 'execute definition',
        snippet: 'execute()',
        createdAt: new Date().toISOString()
      }
    ],
    interactions: [
      {
        id: `interact-${type}-1`,
        targetNodeId: `node-${type}-1`,
        interactionType: 'CLICK_EXPLORE',
        label: 'Explore Node',
        detailPayload: { key: 'value' }
      }
    ],
    semanticClaims: [
      {
        claim: `${title} is verified by static analysis.`,
        confidence: 'VERIFIED'
      }
    ]
  });

  const representativeTypes = [
    'ARCHITECTURE_MAP',
    'REQUEST_TRACE',
    'CODE_HIGHLIGHT',
    'DATABASE_EXPLORATION',
    'FAILURE_BRANCH',
    'QUESTION_CARD'
  ] as const;

  representativeTypes.forEach((sceneType) => {
    it(`renders representative scene ${sceneType} deterministically`, () => {
      const scene = createTestScene(sceneType, `${sceneType} Demonstration`);

      const render1 = renderer.renderScene(scene, {
        rendererVersion: '1.0.0',
        activeStepIndex: 0
      });

      const render2 = renderer.renderScene(scene, {
        rendererVersion: '1.0.0',
        activeStepIndex: 0
      });

      expect(render1.sceneType).toBe(sceneType);
      expect(render1.htmlMarkup).toBe(render2.htmlMarkup);
      expect(render1.svgMarkup).toBe(render2.svgMarkup);
      expect(render1.htmlMarkup).toContain(`data-scene-type="${sceneType}"`);
      expect(render1.svgMarkup).toContain('<svg');
    });
  });

  it('guarantees identical output across multiple render calls (pure visual function)', () => {
    const scene = createTestScene('ARCHITECTURE_MAP', 'Pure Function Test');
    const resultA = renderer.renderScene(scene);
    const resultB = renderer.renderScene(scene);

    expect(resultA.htmlMarkup).toEqual(resultB.htmlMarkup);
  });
});
