import {
  SoftwareModel,
  BehaviorModel,
  AnalysisCompletenessReport,
  LimitationExplanation
} from '@watchware/contracts';

export interface CompletenessAnalyzerOptions {
  repositoryId: string;
  snapshotId: string;
  runtimeStatus?: 'SUPPORTED' | 'PARTIALLY_SUPPORTED' | 'SKIPPED' | 'FAILED';
  runtimeFailureReason?: string;
  unsupportedAreas?: string[];
}

export class CompletenessAnalyzer {
  public analyzeCompleteness(
    softwareModel: SoftwareModel,
    behaviorModel?: BehaviorModel,
    options?: CompletenessAnalyzerOptions
  ): AnalysisCompletenessReport {
    const allSymbols = softwareModel.modules.flatMap(m => m.symbols || []);
    const totalSymbols = allSymbols.length || 1;
    const allFilePaths = new Set(allSymbols.map(s => s.filePath));
    const totalFiles = allFilePaths.size || 1;

    // Parse coverage ratio
    const parseCoverage = 1.0;

    // Unresolved symbol ratio
    const unresolvedCount = softwareModel.unresolvedReferences?.length || 0;
    const unresolvedSymbolRatio = Math.min(1, Math.round((unresolvedCount / totalSymbols) * 100) / 100);

    // Repository coverage
    const repositoryCoverage = parseCoverage;

    // Structural certainty
    const verifiedSymbols = allSymbols.filter(s => s.resolutionStatus === 'DIRECTLY_VERIFIED' || s.resolutionStatus === 'RESOLVED').length;
    const structuralCertainty = Math.round((verifiedSymbols / totalSymbols) * 100) / 100;

    // Behavioral certainty
    let behavioralCertainty = 0.5;
    if (behaviorModel && behaviorModel.flows.length > 0) {
      const deterministicSteps = behaviorModel.flows.flatMap(f => f.steps).filter(s => s.confidence === 'VERIFIED' || s.confidence === 'OBSERVED').length;
      const totalSteps = behaviorModel.flows.flatMap(f => f.steps).length || 1;
      behavioralCertainty = Math.round((deterministicSteps / totalSteps) * 100) / 100;
    }

    // Runtime evidence availability
    let runtimeEvidenceAvailability = 0;
    const runtimeStatus = options?.runtimeStatus || 'SKIPPED';
    if (runtimeStatus === 'SUPPORTED') runtimeEvidenceAvailability = 1.0;
    else if (runtimeStatus === 'PARTIALLY_SUPPORTED') runtimeEvidenceAvailability = 0.5;
    else runtimeEvidenceAvailability = 0.0;

    // Semantic evidence coverage
    const semanticEvidenceCoverage = Math.round(((structuralCertainty + behavioralCertainty) / 2) * 100) / 100;

    // Aggregate overall quality score
    const overallScore = Math.round(
      (repositoryCoverage * 0.2 +
        parseCoverage * 0.2 +
        structuralCertainty * 0.2 +
        behavioralCertainty * 0.2 +
        semanticEvidenceCoverage * 0.2) * 100
    ) / 100;

    // Explanations for limitations
    const limitations: LimitationExplanation[] = [];

    if (unresolvedCount > 0) {
      limitations.push({
        category: 'COVERAGE',
        title: 'Unresolved Cross-File Symbol Dependencies',
        explanation: `${unresolvedCount} import or call references could not be statically resolved to exact definition lines.`,
        impact: 'Relationships for these symbols are classified as INFERRED rather than DIRECTLY_VERIFIED.'
      });
    }

    if (runtimeStatus !== 'SUPPORTED') {
      limitations.push({
        category: 'RUNTIME',
        title: 'Runtime Tracing Unavailable',
        explanation: options?.runtimeFailureReason || 'Runtime analysis was skipped because isolated test execution is disabled or environment credentials are missing.',
        impact: 'Dynamic call paths and live HTTP/DB traces rely solely on static control flow analysis.'
      });
    }

    const unsupportedAreas = options?.unsupportedAreas || [];

    return {
      repositoryId: options?.repositoryId || 'repo-1',
      snapshotId: options?.snapshotId || softwareModel.commitHash,
      overallScore,
      metrics: {
        repositoryCoverage,
        parseCoverage,
        unresolvedSymbolRatio,
        structuralCertainty,
        behavioralCertainty,
        runtimeEvidenceAvailability,
        semanticEvidenceCoverage
      },
      unsupportedAreas,
      limitations,
      generatedAt: new Date().toISOString()
    };
  }
}
