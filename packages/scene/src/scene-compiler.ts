import {
  CanonicalSceneGraph,
  CanonicalScene,
  CanonicalSceneType,
  CanonicalSceneTypeSchema,
  StructuredTeachingUnit,
  LearningChapter,
  CanonicalSceneGraphSchema
} from '@watchware/contracts';
import { SceneGraphValidator } from './scene-graph-validator.js';

export interface SceneCompilerInput {
  chapterId: string;
  teachingUnits?: StructuredTeachingUnit[];
  chapters?: LearningChapter[];
}

export class SceneCompiler {
  private validator = new SceneGraphValidator();

  /**
   * Compiles teaching units or chapters into a valid CanonicalSceneGraph.
   * Restricts all compiled scenes to the controlled vocabulary of 16 scene types.
   */
  public compileSceneGraph(input: SceneCompilerInput): CanonicalSceneGraph {
    const scenes: CanonicalScene[] = [];
    let cumulativeDurationMs = 0;

    // 1. Process Teaching Units into Scenes
    if (input.teachingUnits && input.teachingUnits.length > 0) {
      for (let i = 0; i < input.teachingUnits.length; i++) {
        const unit = input.teachingUnits[i];
        const sceneType = this.mapToControlledVocabulary(unit.visualPlan?.suggestedSceneType);
        const sceneId = `scene-${i + 1}-${sceneType.toLowerCase()}`;
        const prereqSceneIds = i > 0 ? [`scene-${i}-${this.mapToControlledVocabulary(input.teachingUnits[i - 1].visualPlan?.suggestedSceneType).toLowerCase()}`] : [];

        const scene: CanonicalScene = {
          id: sceneId,
          sceneVersion: 1,
          type: sceneType,
          title: unit.title || `Scene ${i + 1}`,
          durationMs: 12000,
          prerequisiteSceneIds: prereqSceneIds,
          nodes: [
            {
              id: `node-${sceneId}-question`,
              type: 'CALLOUT',
              label: unit.question,
              position: { x: 50, y: 50, width: 400, height: 100 },
              style: { fill: '#1e293b', stroke: '#3b82f6', color: '#f8fafc' },
              content: { text: unit.question }
            },
            {
              id: `node-${sceneId}-answer`,
              type: 'STEP_CARD',
              label: unit.answer,
              position: { x: 50, y: 180, width: 400, height: 120 },
              style: { fill: '#0f172a', stroke: '#22c55e', color: '#f8fafc' },
              content: { text: unit.answer }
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
              id: `narr-${sceneId}-1`,
              stepIndex: 0,
              subtitleText: unit.explanation
            }
          ],
          evidence: unit.evidence || [],
          interactions: [
            {
              id: `interact-${sceneId}-1`,
              targetNodeId: `node-${sceneId}-answer`,
              interactionType: 'CLICK_EXPLORE',
              label: 'Inspect Code Evidence',
              detailPayload: { takeaway: unit.takeaway }
            }
          ],
          semanticClaims: (unit.claims || []).map((c) => ({
            claim: c.statement,
            confidence: c.confidence
          }))
        };

        if (scene.semanticClaims.length === 0) {
          scene.semanticClaims.push({
            claim: unit.title,
            confidence: unit.confidence
          });
        }

        scenes.push(scene);
        cumulativeDurationMs += scene.durationMs;
      }
    }

    // 2. Fallback Scene if empty
    if (scenes.length === 0) {
      scenes.push({
        id: 'scene-default-overview',
        sceneVersion: 1,
        type: 'SYSTEM_OVERVIEW',
        title: 'System Architecture Overview',
        durationMs: 10000,
        prerequisiteSceneIds: [],
        nodes: [
          {
            id: 'node-overview-root',
            type: 'RECTANGLE',
            label: 'System Overview Node',
            position: { x: 100, y: 100, width: 300, height: 150 },
            content: { title: 'System Overview' }
          }
        ],
        transitions: [],
        narration: [
          {
            id: 'narr-overview-1',
            stepIndex: 0,
            subtitleText: 'Overview of the software repository architecture.'
          }
        ],
        evidence: [],
        interactions: [
          {
            id: 'interact-overview-1',
            targetNodeId: 'node-overview-root',
            interactionType: 'HOVER_INSPECT',
            label: 'Hover to Inspect',
            detailPayload: {}
          }
        ],
        semanticClaims: [
          {
            claim: 'System Overview Scene initialized',
            confidence: 'VERIFIED'
          }
        ]
      });
      cumulativeDurationMs = 10000;
    }

    const sceneGraph: CanonicalSceneGraph = {
      version: '1.0',
      chapterId: input.chapterId,
      totalDurationMs: cumulativeDurationMs,
      scenes,
      evidenceList: scenes.flatMap((s) => s.evidence)
    };

    // 3. Strict Graph Validation
    const validationResult = this.validator.validateGraph(sceneGraph);
    if (!validationResult.isValid) {
      const errMsgs = validationResult.errors.map((e) => `[${e.ruleId}] ${e.message}`).join('; ');
      throw new Error(`SceneGraph Validation Failed: ${errMsgs}`);
    }

    return CanonicalSceneGraphSchema.parse(sceneGraph);
  }

  /**
   * Maps an arbitrary or LLM-suggested scene string strictly into one of the 16 controlled scene types.
   */
  public mapToControlledVocabulary(suggested?: string): CanonicalSceneType {
    if (!suggested) return 'ARCHITECTURE_MAP';
    const normalized = suggested.trim().toUpperCase().replace(/[-\s]+/g, '_');
    const parseResult = CanonicalSceneTypeSchema.safeParse(normalized);
    if (parseResult.success) {
      return parseResult.data;
    }
    // Controlled fallback
    return 'ARCHITECTURE_MAP';
  }
}
