import { LanguageExtractor, ExtractionResult } from '../extractors/base-extractor.js';
import { ParseOutput } from '../tree-sitter-parser.js';
import { LanguageCapability } from '@watchware/contracts';

export interface LanguagePlugin {
  capability: LanguageCapability;
  extractor: LanguageExtractor;
}

export class FallbackExtractor implements LanguageExtractor {
  public languageId: string;

  constructor(languageId: string = 'unknown') {
    this.languageId = languageId;
  }

  public supports(languageId: string): boolean {
    return true; // Fallback supports any language gracefully
  }

  public extract(parseOutput: ParseOutput, content: string): ExtractionResult {
    // Return empty declarations/relationships safely without failing
    return {
      filePath: parseOutput.filePath,
      languageId: parseOutput.languageId,
      declarations: [],
      references: [],
      importsExports: [],
      calls: [],
      typeRelationships: []
    };
  }
}
