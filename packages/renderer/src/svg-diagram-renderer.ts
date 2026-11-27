import { CanonicalSceneVisualNode as SceneVisualNode, SceneTransition } from '@watchware/contracts';

export interface SvgRenderOptions {
  width?: number;
  height?: number;
  activeStepIndex?: number;
  highlightedNodeId?: string;
  focusedNodeIds?: string[];
  dimUnfocused?: boolean;
  dimOpacity?: number;
  theme?: 'dark' | 'light';
}

export class SvgDiagramRenderer {
  /**
   * Deterministically renders SVG markup for scene visual nodes, connections, and state transitions.
   */
  public renderSvg(nodes: SceneVisualNode[], transitions: SceneTransition[] = [], options: SvgRenderOptions = {}): string {
    const width = options.width || 800;
    const height = options.height || 600;
    const theme = options.theme || 'dark';
    const bgColor = theme === 'dark' ? '#0f172a' : '#ffffff';
    const activeStep = options.activeStepIndex ?? 0;
    const focusedSet = new Set(options.focusedNodeIds || []);

    const svgParts: string[] = [];
    svgParts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background-color: ${bgColor}; font-family: system-ui, sans-serif;">`);
    svgParts.push(`  <defs>`);
    svgParts.push(`    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">`);
    svgParts.push(`      <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" />`);
    svgParts.push(`    </marker>`);
    svgParts.push(`    <marker id="arrowhead-highlight" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">`);
    svgParts.push(`      <polygon points="0 0, 10 3.5, 0 7" fill="#22c55e" />`);
    svgParts.push(`    </marker>`);
    svgParts.push(`  </defs>`);

    // Render Nodes deterministically sorted by ID
    const sortedNodes = [...nodes].sort((a, b) => a.id.localeCompare(b.id));

    for (const node of sortedNodes) {
      const isHighlighted = node.id === options.highlightedNodeId || focusedSet.has(node.id) || (node.style && node.style.highlighted);
      const isDimmed = options.dimUnfocused && focusedSet.size > 0 && !focusedSet.has(node.id) && node.id !== options.highlightedNodeId;
      const nodeOpacity = isDimmed ? (options.dimOpacity ?? 0.25) : 1.0;
      const strokeColor = isHighlighted ? '#22c55e' : (node.style?.stroke || '#334155');
      const strokeWidth = isHighlighted ? 3 : 1.5;
      const fillColor = node.style?.fill || (theme === 'dark' ? '#1e293b' : '#f8fafc');
      const textColor = node.style?.color || (theme === 'dark' ? '#f8fafc' : '#0f172a');
      const x = node.position.x;
      const y = node.position.y;
      const w = node.position.width || 180;
      const h = node.position.height || 80;

      if (node.type === 'DATABASE_TABLE') {
        svgParts.push(`  <g id="node-${node.id}" class="scene-node db-table" style="opacity: ${nodeOpacity};">`);
        svgParts.push(`    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`);
        svgParts.push(`    <rect x="${x}" y="${y}" width="${w}" height="28" rx="6" fill="#3b82f6" opacity="0.2" />`);
        svgParts.push(`    <text x="${x + 12}" y="${y + 19}" fill="${textColor}" font-weight="600" font-size="14">🗄️ ${this.escapeXml(node.label)}</text>`);
        svgParts.push(`  </g>`);
      } else if (node.type === 'STATE_BADGE') {
        svgParts.push(`  <g id="node-${node.id}" class="scene-node state-badge" style="opacity: ${nodeOpacity};">`);
        svgParts.push(`    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`);
        svgParts.push(`    <text x="${x + w / 2}" y="${y + h / 2 + 5}" fill="${textColor}" font-weight="bold" font-size="13" text-anchor="middle">⚡ ${this.escapeXml(node.label)}</text>`);
        svgParts.push(`  </g>`);
      } else if (node.type === 'ARROW_EDGE') {
        const targetX = (node.content?.targetX as number) || (x + w);
        const targetY = (node.content?.targetY as number) || y;
        const marker = isHighlighted ? 'url(#arrowhead-highlight)' : 'url(#arrowhead)';
        svgParts.push(`  <line x1="${x}" y1="${y}" x2="${targetX}" y2="${targetY}" stroke="${strokeColor}" stroke-width="${strokeWidth + 0.5}" marker-end="${marker}" opacity="${nodeOpacity}" />`);
      } else {
        svgParts.push(`  <g id="node-${node.id}" class="scene-node rectangle" style="opacity: ${nodeOpacity};">`);
        svgParts.push(`    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`);
        svgParts.push(`    <text x="${x + 15}" y="${y + 30}" fill="${textColor}" font-weight="500" font-size="14">${this.escapeXml(node.label)}</text>`);
        svgParts.push(`  </g>`);
      }
    }

    svgParts.push(`</svg>`);
    return svgParts.join('\n');
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
