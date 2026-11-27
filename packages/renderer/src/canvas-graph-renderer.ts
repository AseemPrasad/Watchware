import { CanonicalSceneVisualNode as SceneVisualNode, SceneTransition } from '@watchware/contracts';

export interface CanvasRenderOptions {
  width?: number;
  height?: number;
  activeStepIndex?: number;
  highlightedNodeId?: string;
  focusedNodeIds?: string[];
  dimUnfocused?: boolean;
  dimOpacity?: number;
  theme?: 'dark' | 'light';
  scale?: number;
}

export interface CanvasDrawCommand {
  type: 'RECT' | 'LINE' | 'TEXT' | 'BADGE';
  x: number;
  y: number;
  width?: number;
  height?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  text?: string;
  fontSize?: number;
}

/**
 * High-performance 2D Canvas graph renderer for massive topologies (>250 nodes).
 * Generates serializable 60 FPS draw command lists and HTML5 Canvas bootstrap scripts.
 */
export class CanvasGraphRenderer {
  public generateDrawCommands(
    nodes: SceneVisualNode[],
    transitions: SceneTransition[] = [],
    options: CanvasRenderOptions = {}
  ): CanvasDrawCommand[] {
    const commands: CanvasDrawCommand[] = [];
    const theme = options.theme || 'dark';
    const focusedSet = new Set(options.focusedNodeIds || []);
    const sortedNodes = [...nodes].sort((a, b) => a.id.localeCompare(b.id));

    // Background Clear
    const width = options.width || 1200;
    const height = options.height || 800;
    commands.push({
      type: 'RECT',
      x: 0,
      y: 0,
      width,
      height,
      fill: theme === 'dark' ? '#0f172a' : '#ffffff',
      opacity: 1
    });

    for (const node of sortedNodes) {
      const isHighlighted = node.id === options.highlightedNodeId || focusedSet.has(node.id) || (node.style && node.style.highlighted);
      const isDimmed = options.dimUnfocused && focusedSet.size > 0 && !focusedSet.has(node.id) && node.id !== options.highlightedNodeId;
      const opacity = isDimmed ? (options.dimOpacity ?? 0.2) : 1.0;
      const stroke = isHighlighted ? '#22c55e' : (node.style?.stroke || '#334155');
      const strokeWidth = isHighlighted ? 3 : 1.5;
      const fill = node.style?.fill || (theme === 'dark' ? '#1e293b' : '#f8fafc');
      const textColor = node.style?.color || (theme === 'dark' ? '#f8fafc' : '#0f172a');

      const x = node.position.x;
      const y = node.position.y;
      const w = node.position.width || 180;
      const h = node.position.height || 80;

      if (node.type === 'ARROW_EDGE') {
        const targetX = (node.content?.targetX as number) || (x + w);
        const targetY = (node.content?.targetY as number) || y;
        commands.push({
          type: 'LINE',
          x,
          y,
          width: targetX,
          height: targetY,
          stroke,
          strokeWidth,
          opacity
        });
      } else {
        // Node rectangle
        commands.push({
          type: 'RECT',
          x,
          y,
          width: w,
          height: h,
          fill,
          stroke,
          strokeWidth,
          opacity
        });

        // Node text label
        commands.push({
          type: 'TEXT',
          x: x + 12,
          y: y + 24,
          text: node.label,
          fill: textColor,
          fontSize: 13,
          opacity
        });
      }
    }

    return commands;
  }

  /**
   * Renders an interactive HTML5 <canvas> element with an embedded execution script
   * suitable for high-density node clusters.
   */
  public renderCanvasHtml(
    nodes: SceneVisualNode[],
    transitions: SceneTransition[] = [],
    options: CanvasRenderOptions = {}
  ): string {
    const width = options.width || 1200;
    const height = options.height || 800;
    const commands = this.generateDrawCommands(nodes, transitions, options);
    const commandsJson = JSON.stringify(commands);

    return `
<div class="canvas-graph-container" style="position:relative; width:100%; height:100%; overflow:hidden;">
  <canvas id="watchware-canvas" width="${width}" height="${height}" style="width:100%; height:auto; display:block;"></canvas>
  <script>
    (function() {
      const canvas = document.getElementById('watchware-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const cmds = ${commandsJson};
      for (const cmd of cmds) {
        ctx.globalAlpha = cmd.opacity !== undefined ? cmd.opacity : 1.0;
        if (cmd.type === 'RECT') {
          if (cmd.fill) {
            ctx.fillStyle = cmd.fill;
            ctx.fillRect(cmd.x, cmd.y, cmd.width, cmd.height);
          }
          if (cmd.stroke) {
            ctx.strokeStyle = cmd.stroke;
            ctx.lineWidth = cmd.strokeWidth || 1;
            ctx.strokeRect(cmd.x, cmd.y, cmd.width, cmd.height);
          }
        } else if (cmd.type === 'LINE') {
          ctx.beginPath();
          ctx.moveTo(cmd.x, cmd.y);
          ctx.lineTo(cmd.width, cmd.height);
          ctx.strokeStyle = cmd.stroke || '#334155';
          ctx.lineWidth = cmd.strokeWidth || 1.5;
          ctx.stroke();
        } else if (cmd.type === 'TEXT') {
          ctx.fillStyle = cmd.fill || '#ffffff';
          ctx.font = (cmd.fontSize || 13) + 'px system-ui, sans-serif';
          ctx.fillText(cmd.text, cmd.x, cmd.y);
        }
      }
      ctx.globalAlpha = 1.0;
    })();
  </script>
</div>`.trim();
  }
}
