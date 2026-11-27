import { describe, it, expect } from 'vitest';
import { OtelTraceExtractor, RawOtelSpan } from '../packages/analysis/src/index.js';
import { StageEventBroadcaster, StageProgressEvent } from '../packages/core/src/index.js';
import { HierarchicalLayoutClusterer } from '../packages/renderer/src/index.js';
import { CanonicalSceneVisualNode as SceneVisualNode } from '../packages/contracts/src/index.js';

describe('Flagship Observability, Real-Time Streaming & Clustering', () => {
  describe('1. OpenTelemetry Trace Extractor', () => {
    it('computes exact latency percentiles (p50, p95, p99) and error rate from raw OTel spans', () => {
      const extractor = new OtelTraceExtractor();
      const mockSpans: RawOtelSpan[] = [
        { traceId: 't1', spanId: 's1', name: 'GET /api/v1/orders', durationMs: 40 },
        { traceId: 't2', spanId: 's2', name: 'GET /api/v1/orders', durationMs: 50 },
        { traceId: 't3', spanId: 's3', name: 'GET /api/v1/orders', durationMs: 60 },
        { traceId: 't4', spanId: 's4', name: 'GET /api/v1/orders', durationMs: 120, statusCode: 'ERROR' },
        { traceId: 't5', spanId: 's5', name: 'POST /api/v1/checkout', durationMs: 150 }
      ];

      const overlay = extractor.extractTelemetryOverlay(mockSpans, 30);

      expect(overlay.sampleWindowMinutes).toBe(30);
      expect(overlay.metrics['GET /api/v1/orders']).toBeDefined();

      const orderMetric = overlay.metrics['GET /api/v1/orders'];
      expect(orderMetric.callCount).toBe(4);
      expect(orderMetric.p50Ms).toBe(60);
      expect(orderMetric.p95Ms).toBe(120);
      expect(orderMetric.errorRate).toBe(0.25); // 1 error out of 4 calls

      const checkoutMetric = overlay.metrics['POST /api/v1/checkout'];
      expect(checkoutMetric.callCount).toBe(1);
      expect(checkoutMetric.p50Ms).toBe(150);
      expect(checkoutMetric.errorRate).toBe(0);
    });
  });

  describe('2. Real-Time Stage Event Broadcaster (SSE Backbone)', () => {
    it('publishes and receives real-time stage progression events', () => {
      const broadcaster = StageEventBroadcaster.getInstance();
      const receivedEvents: StageProgressEvent[] = [];

      const unsubscribe = broadcaster.subscribe('job-1234', (event) => {
        receivedEvents.push(event);
      });

      broadcaster.emitStageEvent({
        jobId: 'job-1234',
        stageType: 'GRAPH_BUILD',
        status: 'IN_PROGRESS',
        progressPercent: 50,
        timestamp: new Date().toISOString()
      });

      broadcaster.emitStageEvent({
        jobId: 'job-1234',
        stageType: 'GRAPH_BUILD',
        status: 'COMPLETED',
        progressPercent: 100,
        timestamp: new Date().toISOString()
      });

      expect(receivedEvents.length).toBe(2);
      expect(receivedEvents[0].status).toBe('IN_PROGRESS');
      expect(receivedEvents[1].status).toBe('COMPLETED');
      expect(receivedEvents[1].progressPercent).toBe(100);

      unsubscribe();
    });
  });

  describe('3. Hierarchical Layout Clusterer', () => {
    it('partitions scene nodes into compound bounding boxes without node overlap', () => {
      const clusterer = new HierarchicalLayoutClusterer();
      const nodes: SceneVisualNode[] = [
        {
          id: 'auth/controller',
          type: 'RECTANGLE',
          label: 'auth/AuthController',
          position: { x: 0, y: 0, width: 150, height: 50 }
        },
        {
          id: 'auth/service',
          type: 'RECTANGLE',
          label: 'auth/AuthService',
          position: { x: 0, y: 0, width: 150, height: 50 }
        },
        {
          id: 'billing/orders',
          type: 'RECTANGLE',
          label: 'billing/OrderManager',
          position: { x: 0, y: 0, width: 160, height: 60 }
        }
      ];

      const result = clusterer.clusterNodes(nodes);

      expect(result.clusters.length).toBe(2); // 'auth' cluster and 'billing' cluster
      const authCluster = result.clusters.find(c => c.clusterId === 'auth');
      const billingCluster = result.clusters.find(c => c.clusterId === 'billing');

      expect(authCluster).toBeDefined();
      expect(billingCluster).toBeDefined();

      // Clusters should be placed side-by-side with positive spacing (no overlap)
      expect(billingCluster!.x).toBeGreaterThan(authCluster!.x + authCluster!.width);
      expect(result.positionedNodes.length).toBe(3);
    });
  });
});
