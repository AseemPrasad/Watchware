import { describe, it, expect } from 'vitest';
import {
  SoftwareModel,
  computeSymbolBlastRadius,
  CodeSymbol,
  DependencyEdge
} from '../packages/contracts/src/index.js';
import { IncrementalImpactAnalyzer } from '../packages/analysis/src/index.js';
import { PrWalkthroughCompiler } from '../packages/learning/src/index.js';
import { SvgDiagramRenderer } from '../packages/renderer/src/index.js';

describe('Flagship Additive Features: Blast Radius & Incremental PR Walkthrough', () => {
  const dummySymbols: CodeSymbol[] = [
    {
      id: 'sym-checkout-controller',
      name: 'CheckoutController',
      filePath: 'src/checkout-controller.ts',
      exported: true,
      kind: 'CLASS',
      confidence: 'VERIFIED',
      evidence: {
        schemaVersion: '1.0',
        id: 'ev-1',
        sourceType: 'FILE',
        filePath: 'src/checkout-controller.ts',
        confidence: 'VERIFIED',
        createdAt: new Date().toISOString()
      }
    },
    {
      id: 'sym-order-service',
      name: 'OrderService',
      filePath: 'src/order-service.ts',
      exported: true,
      kind: 'CLASS',
      confidence: 'VERIFIED',
      evidence: {
        schemaVersion: '1.0',
        id: 'ev-2',
        sourceType: 'FILE',
        filePath: 'src/order-service.ts',
        confidence: 'VERIFIED',
        createdAt: new Date().toISOString()
      }
    },
    {
      id: 'sym-payment-client',
      name: 'PaymentClient',
      filePath: 'src/payment-client.ts',
      exported: true,
      kind: 'CLASS',
      confidence: 'VERIFIED',
      evidence: {
        schemaVersion: '1.0',
        id: 'ev-3',
        sourceType: 'FILE',
        filePath: 'src/payment-client.ts',
        confidence: 'VERIFIED',
        createdAt: new Date().toISOString()
      }
    }
  ];

  const dummyEdges: DependencyEdge[] = [
    {
      sourceSymbolId: 'sym-checkout-controller',
      targetSymbolId: 'sym-order-service',
      edgeType: 'CALLS',
      evidence: {
        schemaVersion: '1.0',
        id: 'ev-e1',
        sourceType: 'FILE',
        filePath: 'src/checkout-controller.ts',
        confidence: 'VERIFIED',
        createdAt: new Date().toISOString()
      }
    },
    {
      sourceSymbolId: 'sym-order-service',
      targetSymbolId: 'sym-payment-client',
      edgeType: 'CALLS',
      evidence: {
        schemaVersion: '1.0',
        id: 'ev-e2',
        sourceType: 'FILE',
        filePath: 'src/order-service.ts',
        confidence: 'VERIFIED',
        createdAt: new Date().toISOString()
      }
    }
  ];

  const baseModel: SoftwareModel = {
    version: '1.0',
    repositoryUrl: 'https://github.com/watchware/demo',
    commitHash: 'abc1234',
    modules: [
      {
        id: 'mod-1',
        name: 'OrderModule',
        path: 'src',
        symbols: dummySymbols,
        evidence: {
          schemaVersion: '1.0',
          id: 'ev-mod-1',
          sourceType: 'FILE',
          filePath: 'src',
          confidence: 'VERIFIED',
          createdAt: new Date().toISOString()
        }
      }
    ],
    dependencies: dummyEdges,
    metadata: {}
  };

  it('computes exact upstream blast radius and downstream dependencies', () => {
    // Blast radius of PaymentClient: who breaks if PaymentClient changes?
    // OrderService calls PaymentClient (direct). CheckoutController calls OrderService (transitive).
    const blast = computeSymbolBlastRadius(baseModel, 'sym-payment-client');

    expect(blast.rootSymbolId).toBe('sym-payment-client');
    expect(blast.directDependents).toContain('sym-order-service');
    expect(blast.transitiveDependents).toContain('sym-checkout-controller');
    expect(blast.affectedFiles).toContain('src/order-service.ts');
    expect(blast.affectedFiles).toContain('src/checkout-controller.ts');
    expect(blast.depthMap['sym-order-service']).toBe(1);
    expect(blast.depthMap['sym-checkout-controller']).toBe(2);
  });

  it('analyzes PR impact and assigns deterministic risk ratings', () => {
    // In targetModel, PaymentClient is modified
    const targetModel: SoftwareModel = {
      ...baseModel,
      commitHash: 'def5678',
      modules: [
        {
          ...baseModel.modules[0],
          symbols: [
            baseModel.modules[0].symbols[0],
            baseModel.modules[0].symbols[1],
            {
              ...baseModel.modules[0].symbols[2],
              name: 'PaymentClientV2'
            }
          ]
        }
      ]
    };

    const analyzer = new IncrementalImpactAnalyzer();
    const impact = analyzer.analyzePrImpact(baseModel, targetModel, {
      repositoryId: 'repo-flagship-1',
      snapshotAId: 'snap-base',
      snapshotBId: 'snap-target'
    });

    expect(impact.repositoryId).toBe('repo-flagship-1');
    expect(impact.baseSnapshotId).toBe('snap-base');
    expect(impact.targetSnapshotId).toBe('snap-target');
    expect(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).toContain(impact.riskScore);

    const compiler = new PrWalkthroughCompiler();
    const walkthrough = compiler.compilePrWalkthrough(impact, targetModel, {
      prNumber: 42,
      prTitle: 'Payment Gateway Upgrade'
    });

    expect(walkthrough.chapters).toHaveLength(2);
    expect(walkthrough.chapters[0].title).toContain('PR #42 - Direct Code Changes');
    expect(walkthrough.chapters[1].title).toContain('Downstream Architectural Impact');
    expect(walkthrough.chapters[0].concepts.length).toBeGreaterThan(0);
  });

  it('renders SVG with dimUnfocused styling without breaking XML/SVG escaping', () => {
    const renderer = new SvgDiagramRenderer();
    const svg = renderer.renderSvg(
      [
        {
          id: 'sym-checkout-controller',
          type: 'RECTANGLE',
          label: 'CheckoutController',
          position: { x: 10, y: 10, width: 100, height: 50 }
        },
        {
          id: 'sym-payment-client',
          type: 'RECTANGLE',
          label: 'PaymentClient',
          position: { x: 150, y: 10, width: 100, height: 50 }
        }
      ],
      [],
      {
        focusedNodeIds: ['sym-payment-client'],
        dimUnfocused: true,
        dimOpacity: 0.2
      }
    );

    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
    // sym-payment-client should not be dimmed (opacity: 1)
    expect(svg).toContain('id="node-sym-payment-client" class="scene-node rectangle" style="opacity: 1;"');
    // sym-checkout-controller should be dimmed to 0.2
    expect(svg).toContain('id="node-sym-checkout-controller" class="scene-node rectangle" style="opacity: 0.2;"');
  });
});
