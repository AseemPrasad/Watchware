import { CodeSymbol, DependencyEdge, EvidenceRecord } from '@watchware/contracts';

export interface AnalysisFile {
  filePath: string;
  content: string;
  language: string;
}

export interface ParseResult {
  filePath: string;
  symbols: CodeSymbol[];
  dependencies: DependencyEdge[];
  evidence: EvidenceRecord[];
}

export interface LanguageParser {
  supports(filePath: string): boolean;
  parseFile(file: AnalysisFile, repoUrl: string, commitHash: string): Promise<ParseResult>;
}
