import { EvidenceRecord, ProvenanceClaim, QuestionAnswerTrace } from '@watchware/contracts';

export interface ResolvedSourceLocation {
  repositoryId: string;
  snapshotId: string;
  filePath: string;
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
  snippet?: string;
  description: string;
}

export class EvidenceResolver {
  public resolveSourceLocation(evidence: EvidenceRecord): ResolvedSourceLocation {
    return {
      repositoryId: evidence.repositoryId,
      snapshotId: evidence.snapshotId,
      filePath: evidence.filePath,
      startLine: evidence.startLocation.line,
      startColumn: evidence.startLocation.column,
      endLine: evidence.endLocation.line,
      endColumn: evidence.endLocation.column,
      snippet: evidence.snippet,
      description: evidence.description
    };
  }
}

export class ProvenanceValidator {
  public validateClaimEvidenceReferences(
    claims: ProvenanceClaim[],
    evidenceList: EvidenceRecord[]
  ): { isValid: boolean; missingEvidenceIds: string[] } {
    const existingEvidenceIds = new Set(evidenceList.map((e) => e.id));
    const missingEvidenceIds: string[] = [];

    for (const claim of claims) {
      for (const refId of claim.evidenceReferences) {
        if (!existingEvidenceIds.has(refId)) {
          missingEvidenceIds.push(refId);
        }
      }
    }

    return {
      isValid: missingEvidenceIds.length === 0,
      missingEvidenceIds
    };
  }
}

export class TraceabilityEngine {
  private evidenceResolver = new EvidenceResolver();
  private provenanceValidator = new ProvenanceValidator();

  public buildTraceabilityChain(
    questionId: string,
    question: string,
    answer: string,
    claims: ProvenanceClaim[],
    evidenceList: EvidenceRecord[]
  ): QuestionAnswerTrace {
    // 1. Strict Validation: Validation fails if evidence does not exist
    const valResult = this.provenanceValidator.validateClaimEvidenceReferences(claims, evidenceList);
    if (!valResult.isValid) {
      throw new Error(
        `Traceability validation failed: Claims reference missing evidence IDs [${valResult.missingEvidenceIds.join(', ')}]`
      );
    }

    // 2. Resolve source locations down to repository -> file -> exact line/column
    const evidenceMap = new Map<string, EvidenceRecord>(evidenceList.map((e) => [e.id, e]));
    const referencedEvidenceIds = new Set<string>();

    for (const claim of claims) {
      for (const refId of claim.evidenceReferences) {
        referencedEvidenceIds.add(refId);
      }
    }

    const referencedEvidence = Array.from(referencedEvidenceIds)
      .map((id) => evidenceMap.get(id))
      .filter((e): e is EvidenceRecord => Boolean(e));

    const sourceLocations = referencedEvidence.map((ev) => {
      const loc = this.evidenceResolver.resolveSourceLocation(ev);
      return {
        filePath: loc.filePath,
        startLine: loc.startLine,
        endLine: loc.endLine,
        snippet: loc.snippet
      };
    });

    return {
      questionId,
      question,
      answer,
      claims,
      evidence: referencedEvidence,
      sourceLocations
    };
  }
}
