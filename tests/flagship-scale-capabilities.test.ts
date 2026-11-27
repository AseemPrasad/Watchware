import { describe, it, expect } from 'vitest';
import { ScipExtractor, ScipIndex } from '../packages/analysis/src/index.js';
import { ChunkedCheckpointManager } from '../packages/core/src/index.js';
import { CanvasGraphRenderer } from '../packages/renderer/src/index.js';
import { WatchwareDatabaseClient } from '../packages/db/src/index.js';
import { StageCheckpointArtifact } from '../packages/core/src/index.js';

describe('Flagship Additive Scale Capabilities', () => {
  describe('1. SCIP Compiler Extractor', () => {
    it('extracts verified symbols and dependency relationships from SCIP index', () => {
      const mockScipIndex: ScipIndex = {
        documents: [
          {
            relative_path: 'src/payment/processor.ts',
            language: 'typescript',
            occurrences: [
              {
                range: [10, 0, 45, 1],
                symbol: 'scip-typescript npm @watchware/payment 1.0.0 src/PaymentProcessor#',
                symbolRoles: 1 // definition
              },
              {
                range: [20, 2, 25, 3],
                symbol: 'scip-typescript npm @watchware/payment 1.0.0 src/PaymentProcessor#charge().',
                symbolRoles: 1
              }
            ],
            symbols: [
              {
                symbol: 'scip-typescript npm @watchware/payment 1.0.0 src/PaymentProcessor#',
                relationships: [
                  {
                    symbol: 'scip-typescript npm @watchware/core 1.0.0 src/BaseService#',
                    isImplementation: true
                  }
                ]
              }
            ]
          }
        ]
      };

      const extractor = new ScipExtractor();
      const result = extractor.extractFromIndex(mockScipIndex);

      expect(result.symbols.length).toBe(2);
      expect(result.symbols[0].confidence).toBe('VERIFIED');
      expect(result.symbols[0].resolutionStatus).toBe('DIRECTLY_VERIFIED');
      expect(result.symbols[0].name).toBe('PaymentProcessor');
      expect(result.symbols[0].kind).toBe('CLASS');

      expect(result.edges.length).toBe(1);
      expect(result.edges[0].edgeType).toBe('INHERITS');
      expect(result.edges[0].confidence).toBe('VERIFIED');
    });
  });

  describe('2. Chunked Checkpoint Manager', () => {
    it('saves monolithic checkpoint when payload is below threshold', async () => {
      const manager = new ChunkedCheckpointManager();

      const desc = await manager.saveStageCheckpoint(
        '11111111-2222-3333-4444-555555555555',
        '66666666-7777-8888-9999-000000000000',
        'PARSE',
        { filesParsed: 10, totalBytes: 5000 }
      );
      expect(desc.storageMode).toBe('MONOLITHIC');
      expect(desc.totalChunks).toBe(1);
      expect(desc.artifact.checksum).toBeDefined();
    });

    it('partitions and yields event-loop for simulated large payload', async () => {
      const manager = new ChunkedCheckpointManager();

      // Create a payload > 5MB to trigger chunked mode
      const largeData: Record<string, unknown> = {};
      const filler = 'x'.repeat(1024 * 100); // 100 KB
      for (let i = 0; i < 55; i++) {
        largeData[`key_${i}`] = filler; // ~5.5 MB total
      }

      const desc = await manager.saveStageCheckpoint(
        '22222222-3333-4444-5555-666666666666',
        '77777777-8888-9999-0000-111111111111',
        'GRAPH_BUILD',
        largeData
      );

      expect(desc.storageMode).toBe('CHUNKED');
      expect(desc.totalChunks).toBeGreaterThan(1);
      expect(desc.approxBytes).toBeGreaterThan(5 * 1024 * 1024);
      expect(desc.artifact.checksum).toBeDefined();
    });
  });

  describe('3. Canvas Graph Renderer (High Density)', () => {
    it('generates high-performance draw commands for canvas runtime', () => {
      const renderer = new CanvasGraphRenderer();
      const commands = renderer.generateDrawCommands(
        [
          {
            id: 'node-1',
            type: 'RECTANGLE',
            label: 'AuthService',
            position: { x: 10, y: 10, width: 120, height: 60 }
          },
          {
            id: 'edge-1',
            type: 'ARROW_EDGE',
            label: '',
            position: { x: 130, y: 40 },
            content: { targetX: 250, targetY: 40 }
          }
        ],
        [],
        {
          width: 800,
          height: 600,
          highlightedNodeId: 'node-1'
        }
      );

      expect(commands.length).toBeGreaterThan(0);
      // Background clear
      expect(commands[0].type).toBe('RECT');
      expect(commands[0].width).toBe(800);

      // Node command
      const nodeRect = commands.find(c => c.type === 'RECT' && c.x === 10);
      expect(nodeRect).toBeDefined();
      expect(nodeRect?.stroke).toBe('#22c55e'); // Highlighted

      // Line command for arrow
      const lineCmd = commands.find(c => c.type === 'LINE');
      expect(lineCmd).toBeDefined();
      expect(lineCmd?.width).toBe(250); // targetX
    });

    it('renders clean canvas HTML markup container', () => {
      const renderer = new CanvasGraphRenderer();
      const html = renderer.renderCanvasHtml(
        [
          {
            id: 'node-1',
            type: 'RECTANGLE',
            label: 'ServiceA',
            position: { x: 0, y: 0 }
          }
        ]
      );

      expect(html).toContain('<canvas id="watchware-canvas"');
      expect(html).toContain('ctx.fillRect');
      expect(html).toContain('ctx.fillText');
    });
  });
});
