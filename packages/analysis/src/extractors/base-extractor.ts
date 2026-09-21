import {
  CallSite,
  ImportExport,
  SymbolDeclaration,
  SymbolReference,
  TypeRelationship
} from '@watchware/contracts';
import { ParseOutput } from '../tree-sitter-parser.js';

export interface ExtractionResult {
  filePath: string;
  languageId: string;
  declarations: SymbolDeclaration[];
  references: SymbolReference[];
  importsExports: ImportExport[];
  calls: CallSite[];
  typeRelationships: TypeRelationship[];
}

export interface LanguageExtractor {
  languageId: string;
  supports(languageId: string): boolean;
  extract(parseOutput: ParseOutput, content: string): ExtractionResult;
}
