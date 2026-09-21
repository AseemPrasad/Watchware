import {
  CanonicalSceneGraph,
  CanonicalScene,
  CanonicalSceneTypeSchema,
  EvidenceRecord
} from '@watchware/contracts';

export interface SceneGraphValidationError {
  sceneId?: string;
  ruleId: string;
  message: string;
}

export interface SceneGraphValidationResult {
  isValid: boolean;
  errors: SceneGraphValidationError[];
}

export class SceneGraphValidator {
  /**
   * Validates a CanonicalSceneGraph against strict visual IR and graph constraints.
   */
  public validateGraph(graph: CanonicalSceneGraph): SceneGraphValidationResult {
    const errors: SceneGraphValidationError[] = [];
    const validSceneIds = new Set<string>(graph.scenes.map((s) => s.id));
    const globalEvidenceIds = new Set<string>((graph.evidenceList || []).map((e) => e.id));

    if (graph.scenes.length === 0) {
      errors.push({
        ruleId: 'EMPTY_SCENE_GRAPH',
        message: 'Scene graph must contain at least one scene.'
      });
    }

    for (const scene of graph.scenes) {
      this.validateScene(scene, validSceneIds, globalEvidenceIds, errors);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  private validateScene(
    scene: CanonicalScene,
    validSceneIds: Set<string>,
    globalEvidenceIds: Set<string>,
    errors: SceneGraphValidationError[]
  ): void {
    // 1. Controlled Vocabulary Check
    const typeResult = CanonicalSceneTypeSchema.safeParse(scene.type);
    if (!typeResult.success) {
      errors.push({
        sceneId: scene.id,
        ruleId: 'INVALID_SCENE_TYPE',
        message: `Scene type "${scene.type}" is not in the controlled vocabulary of 16 scene types.`
      });
    }

    // 2. Prerequisite Scene Existence
    for (const prereqId of scene.prerequisiteSceneIds || []) {
      if (!validSceneIds.has(prereqId)) {
        errors.push({
          sceneId: scene.id,
          ruleId: 'DANGLING_PREREQUISITE_SCENE',
          message: `Prerequisite scene ID "${prereqId}" referenced by scene "${scene.id}" does not exist in graph.`
        });
      }
      if (prereqId === scene.id) {
        errors.push({
          sceneId: scene.id,
          ruleId: 'SELF_REFERENTIAL_PREREQUISITE',
          message: `Scene "${scene.id}" cannot list itself as a prerequisite.`
        });
      }
    }

    // 3. Interactive Target Node Resolution
    const nodeIds = new Set<string>((scene.nodes || []).map((n) => n.id));
    for (const target of scene.interactions || []) {
      if (!nodeIds.has(target.targetNodeId)) {
        errors.push({
          sceneId: scene.id,
          ruleId: 'UNRESOLVED_INTERACTION_TARGET',
          message: `Interaction target "${target.id}" references targetNodeId "${target.targetNodeId}" which is not in scene nodes.`
        });
      }
    }

    // 4. Evidence Integrity Check
    for (const ev of scene.evidence || []) {
      const path = (ev as any).filePath || (ev as any).file;
      if (!ev.id || (!path && !ev.snippet)) {
        errors.push({
          sceneId: scene.id,
          ruleId: 'MALFORMED_SCENE_EVIDENCE',
          message: `Scene "${scene.id}" contains evidence missing mandatory file path or snippet.`
        });
      }
    }

    // 5. Semantic Claims Presence
    if (!scene.semanticClaims || scene.semanticClaims.length === 0) {
      errors.push({
        sceneId: scene.id,
        ruleId: 'MISSING_SEMANTIC_CLAIMS',
        message: `Scene "${scene.id}" must contain at least one evidence-grounded semantic claim.`
      });
    }
  }
}
