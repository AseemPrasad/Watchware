export interface CodeHighlightOptions {
  language?: string;
  highlightLines?: number[];
  title?: string;
  theme?: 'dark' | 'light';
}

export class CodeHighlightRenderer {
  /**
   * Deterministically renders HTML markup for code panels with line numbers & highlighting.
   */
  public renderCodeHtml(codeContent: string, options: CodeHighlightOptions = {}): string {
    const lang = options.language || 'typescript';
    const highlightSet = new Set(options.highlightLines || []);
    const title = options.title || 'Source Code';
    const lines = codeContent.split('\n');

    const htmlParts: string[] = [];
    htmlParts.push(`<div class="code-panel-container" style="background-color: #0d1117; color: #e6edf3; border-radius: 8px; border: 1px solid #30363d; font-family: ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace; overflow: hidden; margin: 8px 0;">`);
    htmlParts.push(`  <div class="code-panel-header" style="background-color: #161b22; padding: 8px 16px; border-bottom: 1px solid #30363d; display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 600;">`);
    htmlParts.push(`    <span class="code-title">📄 ${this.escapeHtml(title)}</span>`);
    htmlParts.push(`    <span class="code-lang" style="background: #21262d; padding: 2px 8px; border-radius: 4px; font-size: 11px; text-transform: uppercase;">${this.escapeHtml(lang)}</span>`);
    htmlParts.push(`  </div>`);
    htmlParts.push(`  <div class="code-body" style="padding: 12px 0; overflow-x: auto; font-size: 13px; line-height: 1.5;">`);

    lines.forEach((line, idx) => {
      const lineNum = idx + 1;
      const isHighlighted = highlightSet.has(lineNum);
      const bg = isHighlighted ? 'rgba(56, 139, 253, 0.15)' : 'transparent';
      const border = isHighlighted ? '3px solid #2f81f7' : '3px solid transparent';

      htmlParts.push(`    <div class="code-line" style="display: flex; background-color: ${bg}; border-left: ${border}; padding: 0 16px;">`);
      htmlParts.push(`      <span class="line-num" style="width: 32px; color: #484f58; user-select: none; text-align: right; margin-right: 16px;">${lineNum}</span>`);
      htmlParts.push(`      <span class="line-text">${this.escapeHtml(line)}</span>`);
      htmlParts.push(`    </div>`);
    });

    htmlParts.push(`  </div>`);
    htmlParts.push(`</div>`);

    return htmlParts.join('\n');
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
