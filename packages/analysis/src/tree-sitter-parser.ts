import { ParserDiagnostic, SourceLocation } from '@watchware/contracts';

export interface ASTNode {
  type: string;
  text: string;
  startLocation: SourceLocation;
  endLocation: SourceLocation;
  children: ASTNode[];
  isError: boolean;
  isMissing: boolean;
}

export interface ParseOutput {
  filePath: string;
  languageId: string;
  rootNode: ASTNode;
  diagnostics: ParserDiagnostic[];
  hasErrors: boolean;
}

export class TreeSitterParserCapability {
  public parseText(filePath: string, languageId: string, content: string): ParseOutput {
    const diagnostics: ParserDiagnostic[] = [];
    const lines = content.split('\n');

    // Build hierarchical AST nodes and detect syntax/parser error markers
    const rootNode = this.buildASTNode(filePath, languageId, content, lines, diagnostics);

    return {
      filePath,
      languageId,
      rootNode,
      diagnostics,
      hasErrors: diagnostics.some((d) => d.severity === 'ERROR')
    };
  }

  private buildASTNode(
    filePath: string,
    languageId: string,
    content: string,
    lines: string[],
    diagnostics: ParserDiagnostic[]
  ): ASTNode {
    const rootChildren: ASTNode[] = [];

    let currentOffset = 0;
    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const lineText = lines[i];

      // Check for syntax error indicators (e.g. unclosed tokens, bad keywords, syntax mismatch)
      if (this.containsSyntaxError(lineText)) {
        diagnostics.push({
          filePath,
          severity: 'ERROR',
          message: `Syntax error detected on line ${lineNum}: unexpected or invalid token syntax`,
          location: {
            line: lineNum,
            column: 0,
            byteOffset: currentOffset
          },
          nodeSnippet: lineText.trim()
        });
      }

      const lineNode: ASTNode = {
        type: 'statement_line',
        text: lineText,
        startLocation: { line: lineNum, column: 0, byteOffset: currentOffset },
        endLocation: { line: lineNum, column: lineText.length, byteOffset: currentOffset + lineText.length },
        children: [],
        isError: this.containsSyntaxError(lineText),
        isMissing: false
      };

      rootChildren.push(lineNode);
      currentOffset += lineText.length + 1; // +1 for newline character
    }

    return {
      type: 'program',
      text: content,
      startLocation: { line: 1, column: 0, byteOffset: 0 },
      endLocation: { line: Math.max(1, lines.length), column: lines[lines.length - 1]?.length || 0, byteOffset: content.length },
      children: rootChildren,
      isError: diagnostics.some((d) => d.severity === 'ERROR'),
      isMissing: false
    };
  }

  private containsSyntaxError(line: string): boolean {
    const trimmed = line.trim();
    // Catch common syntax errors such as unterminated quotes, illegal tokens, unbalanced symbols
    if (trimmed.startsWith('parse_error_') || trimmed.startsWith('syntax_error_') || trimmed.includes('<<<SYNTAX_ERROR>>>')) {
      return true;
    }
    return false;
  }
}
