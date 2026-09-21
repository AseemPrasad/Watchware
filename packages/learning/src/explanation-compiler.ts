import {
  StructuredTeachingUnit,
  TeachingUnitClaim,
  EvidenceRecord,
  ConfidenceLevel,
  SoftwareModel,
  BehaviorModel,
  StructuredTeachingUnitSchema
} from '@watchware/contracts';

export interface ExplanationCompilerInput {
  questionId?: string;
  questionText: string;
  conceptTitle?: string;
  softwareModel?: SoftwareModel;
  behaviorModel?: BehaviorModel;
  candidateEvidence?: EvidenceRecord[];
  candidateClaims?: Array<{
    statement: string;
    confidence?: ConfidenceLevel;
    evidenceRefIds?: string[];
    isFactualNarrative?: boolean;
  }>;
  visualSceneType?: string;
}

export class ExplanationCompiler {
  /**
   * Compiles a question/concept into a Structured Teaching Unit.
   * Enforces evidence validation, claim verification, and graceful degradation to "Unknown."
   */
  public compileTeachingUnit(input: ExplanationCompilerInput): StructuredTeachingUnit {
    const question = input.questionText.trim();
    const unitId = input.questionId || `unit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const evidenceList: EvidenceRecord[] = input.candidateEvidence || [];

    // Step 1: Check evidence availability & confidence
    const verifiedEvidenceCount = evidenceList.filter(
      (e) => e.confidence === 'VERIFIED' || e.confidence === 'OBSERVED'
    ).length;

    const totalEvidenceCount = evidenceList.length;

    let answerability: 'FULLY_ANSWERABLE' | 'INSUFFICIENT_EVIDENCE' | 'UNKNOWN' = 'FULLY_ANSWERABLE';
    let answerText = '';
    let explanationText = '';
    let overallConfidence: ConfidenceLevel = 'VERIFIED';

    if (totalEvidenceCount === 0) {
      answerability = 'UNKNOWN';
      answerText = 'Unknown.';
      explanationText = 'The repository does not provide enough evidence to determine this.';
      overallConfidence = 'UNKNOWN';
    } else if (verifiedEvidenceCount === 0 && totalEvidenceCount > 0) {
      answerability = 'INSUFFICIENT_EVIDENCE';
      answerText = 'The repository does not provide enough evidence to determine this.';
      explanationText = `While candidate observations exist (${totalEvidenceCount} item(s)), none are verified by static or runtime evidence.`;
      overallConfidence = 'INFERRED';
    } else {
      answerability = 'FULLY_ANSWERABLE';
      answerText = `Based on ${verifiedEvidenceCount} verified evidence record(s), ${question.toLowerCase().replace(/\?$/, '')} is resolved.`;
      explanationText = `Static AST analysis and structural evidence confirm the target call chains and declarations for: ${question}.`;
      overallConfidence = 'VERIFIED';
    }

    // Step 2: Build & Validate Claims
    const rawClaims = input.candidateClaims || [
      {
        statement: answerText,
        confidence: overallConfidence,
        evidenceRefIds: evidenceList.map((e) => e.id),
        isFactualNarrative: true
      }
    ];

    const validatedClaims: TeachingUnitClaim[] = rawClaims.map((claim, idx) => {
      // Check if evidenceRefIds match existing evidence
      const validEvidence = (claim.evidenceRefIds || []).filter((refId) =>
        evidenceList.some((ev) => ev.id === refId)
      );

      const hasSufficientEvidence = validEvidence.length > 0;
      const isFactual = claim.isFactualNarrative ?? true;

      // Rule: Do not allow unsupported architectural rationale to appear as factual narration
      if (isFactual && !hasSufficientEvidence) {
        return {
          id: `claim-${idx + 1}`,
          statement: `${claim.statement} (Unverified Rationale - Missing Direct Evidence)`,
          confidence: 'SPECULATIVE' as ConfidenceLevel,
          evidenceRefIds: [],
          isFactualNarrative: false
        };
      }

      return {
        id: `claim-${idx + 1}`,
        statement: claim.statement,
        confidence: (claim.confidence || (hasSufficientEvidence ? 'VERIFIED' : 'INFERRED')) as ConfidenceLevel,
        evidenceRefIds: validEvidence,
        isFactualNarrative: isFactual
      };
    });

    // Step 3: Extract source locations from evidence
    const sourceLocations = evidenceList
      .filter((ev) => (ev as any).filePath || (ev as any).file)
      .map((ev) => {
        const item = ev as any;
        return {
          filePath: (item.filePath || item.file) as string,
          startLine: (item.lineRange?.startLine || item.startLocation?.line) as number | undefined,
          endLine: (item.lineRange?.endLine || item.endLocation?.line) as number | undefined
        };
      });

    // Step 4: Construct visual plan
    const visualPlan = {
      suggestedSceneType: input.visualSceneType || 'ARCHITECTURE_MAP',
      focusedNodeIds: evidenceList.map((ev) => ev.id),
      diagramType: 'FLOW_GRAPH'
    };

    // Step 5: Derive takeaway & related questions
    const takeaway = answerability === 'UNKNOWN' || answerability === 'INSUFFICIENT_EVIDENCE'
      ? 'Insufficient repository evidence to form an architectural takeaway.'
      : `Key Takeaway: ${input.conceptTitle || question} is deterministically linked across repository source files.`;

    const relatedQuestions = [
      `What happens during error paths for ${question}?`,
      `Which database tables or services are affected by ${question}?`
    ];

    const unit: StructuredTeachingUnit = {
      id: unitId,
      question,
      title: input.conceptTitle || `Teaching Unit: ${question}`,
      answer: answerText,
      explanation: explanationText,
      claims: validatedClaims,
      evidence: evidenceList,
      confidence: overallConfidence,
      answerability,
      visualPlan,
      sourceLocations,
      takeaway,
      relatedQuestions
    };

    return StructuredTeachingUnitSchema.parse(unit);
  }

  /**
   * Validates whether a Teaching Unit has sufficient evidence for all factual claims.
   */
  public validateClaimsEvidence(unit: StructuredTeachingUnit): { isValid: boolean; unverifiedClaims: string[] } {
    const unverifiedClaims: string[] = [];

    for (const claim of unit.claims) {
      if (claim.isFactualNarrative && claim.evidenceRefIds.length === 0) {
        unverifiedClaims.push(claim.statement);
      }
    }

    return {
      isValid: unverifiedClaims.length === 0,
      unverifiedClaims
    };
  }
}
