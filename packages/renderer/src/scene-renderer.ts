import { CanonicalScene } from '@watchware/contracts';
import { SvgDiagramRenderer } from './svg-diagram-renderer.js';
import { CodeHighlightRenderer } from './code-highlight-renderer.js';

export interface SceneRenderOptions {
  activeStepIndex?: number;
  highlightedNodeId?: string;
  focusedNodeIds?: string[];
  rendererVersion?: string;
  assetVersions?: Record<string, string>;
  width?: number;
  height?: number;
  theme?: 'dark' | 'light';
}

export interface RenderedSceneOutput {
  sceneId: string;
  sceneType: string;
  rendererVersion: string;
  htmlMarkup: string;
  svgMarkup: string;
  activeStepIndex: number;
}

export class SceneRenderer {
  private svgRenderer = new SvgDiagramRenderer();
  private codeRenderer = new CodeHighlightRenderer();
  public static readonly RENDERER_VERSION = '1.0.0';

  /**
   * Deterministically renders a CanonicalScene into pure HTML & SVG visual output.
   * Identical (Scene + RendererVersion + AssetVersions) guarantees identical markup output.
   */
  public renderScene(scene: CanonicalScene, options: SceneRenderOptions = {}): RenderedSceneOutput {
    const version = options.rendererVersion || SceneRenderer.RENDERER_VERSION;
    const activeStep = options.activeStepIndex ?? 0;
    const theme = options.theme || 'dark';

    // 1. Render SVG diagram layer
    const svgMarkup = this.svgRenderer.renderSvg(scene.nodes || [], scene.transitions || [], {
      width: options.width || 800,
      height: options.height || 500,
      activeStepIndex: activeStep,
      highlightedNodeId: options.highlightedNodeId,
      focusedNodeIds: options.focusedNodeIds,
      theme
    });

    // 2. Render Code / Text / Question Overlays based on scene type
    const htmlParts: string[] = [];

    htmlParts.push(`<div id="watchware-scene-${scene.id}" class="watchware-scene-container scene-type-${scene.type.toLowerCase()}" data-scene-type="${scene.type}" data-renderer-version="${version}" style="background-color: #0b0f19; color: #f8fafc; padding: 24px; border-radius: 12px; font-family: system-ui, sans-serif;">`);

    // Title & Header Bar
    htmlParts.push(`  <div class="scene-header" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1e293b; padding-bottom: 12px; margin-bottom: 16px;">`);
    htmlParts.push(`    <h2 class="scene-title" style="margin: 0; font-size: 20px; font-weight: 700; color: #60a5fa;">${this.escapeHtml(scene.title)}</h2>`);
    htmlParts.push(`    <span class="scene-badge" style="background-color: #1e3a8a; color: #93c5fd; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600;">${scene.type}</span>`);
    htmlParts.push(`  </div>`);

    // Main Canvas Layout
    htmlParts.push(`  <div class="scene-canvas-wrapper" style="margin-bottom: 16px; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">`);
    htmlParts.push(svgMarkup);
    htmlParts.push(`  </div>`);

    // Code Highlight panel if scene contains code snippet or is CODE_HIGHLIGHT
    const codeNode = (scene.nodes || []).find((n: { type?: string; content?: Record<string, unknown> }) => n.type === 'CODE_BLOCK' || (n.content && n.content.code));
    if (codeNode && codeNode.content?.code) {
      const codeHtml = this.codeRenderer.renderCodeHtml(codeNode.content.code as string, {
        language: (codeNode.content.language as string) || 'typescript',
        title: codeNode.label || 'Evidence Code',
        highlightLines: (codeNode.content.highlightLines as number[]) || [1, 2]
      });
      htmlParts.push(codeHtml);
    }

    // Narration Subtitles & Progressive Reveal
    const activeNarration = (scene.narration || []).find((n: { stepIndex?: number }) => n.stepIndex === activeStep) || (scene.narration || [])[0];
    if (activeNarration) {
      htmlParts.push(`  <div class="scene-narration-box" style="background-color: #1e293b; border-left: 4px solid #3b82f6; padding: 12px 16px; border-radius: 4px; margin-top: 12px;">`);
      htmlParts.push(`    <p class="narration-text" style="margin: 0; font-size: 14px; line-height: 1.6; color: #e2e8f0;">🎙️ ${this.escapeHtml(activeNarration.subtitleText)}</p>`);
      htmlParts.push(`  </div>`);
    }

    // Interactive Targets
    if (scene.interactions && scene.interactions.length > 0) {
      htmlParts.push(`  <div class="scene-interactions" style="margin-top: 16px; display: flex; gap: 8px; flex-wrap: wrap;">`);
      for (const target of scene.interactions) {
        htmlParts.push(`    <button class="scene-interaction-btn" data-target-node-id="${target.targetNodeId}" data-action="${target.interactionType}" style="background-color: #2563eb; color: #ffffff; border: none; padding: 6px 14px; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;">🔍 ${this.escapeHtml(target.label)}</button>`);
      }
      htmlParts.push(`  </div>`);
    }

    // Semantic Claims
    if (scene.semanticClaims && scene.semanticClaims.length > 0) {
      htmlParts.push(`  <div class="scene-semantic-claims" style="margin-top: 16px; padding-top: 12px; border-top: 1px solid #1e293b; font-size: 12px; color: #94a3b8;">`);
      htmlParts.push(`    <span style="font-weight: 600;">Verified Claims:</span>`);
      htmlParts.push(`    <ul style="margin: 4px 0 0 0; padding-left: 20px;">`);
      for (const claim of scene.semanticClaims) {
        htmlParts.push(`      <li>${this.escapeHtml(claim.claim)} <span style="color: #22c55e;">[${claim.confidence}]</span></li>`);
      }
      htmlParts.push(`    </ul>`);
      htmlParts.push(`  </div>`);
    }

    htmlParts.push(`</div>`);

    const htmlMarkup = htmlParts.join('\n');

    return {
      sceneId: scene.id,
      sceneType: scene.type,
      rendererVersion: version,
      htmlMarkup,
      svgMarkup,
      activeStepIndex: activeStep
    };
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
