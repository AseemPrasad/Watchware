import {
  TelemetryOverlayModel,
  TelemetrySpanMetric
} from '@watchware/contracts';

export interface RawOtelSpan {
  traceId: string;
  spanId: string;
  name: string;
  durationMs: number;
  statusCode?: 'OK' | 'ERROR' | 'UNSET';
  attributes?: Record<string, string | number | boolean>;
}

export class OtelTraceExtractor {
  /**
   * Deterministically ingests OpenTelemetry span batches, computes percentile metrics
   * (p50, p95, p99), call counts, and error rates per endpoint or symbol.
   */
  public extractTelemetryOverlay(
    spans: RawOtelSpan[],
    sampleWindowMinutes: number = 60
  ): TelemetryOverlayModel {
    const spanBuckets = new Map<string, { durations: number[]; errorCount: number }>();

    for (const span of spans) {
      // Determine canonical key: either http.route attribute or span name
      const key = (span.attributes?.['http.route'] as string) || span.name;
      if (!spanBuckets.has(key)) {
        spanBuckets.set(key, { durations: [], errorCount: 0 });
      }

      const bucket = spanBuckets.get(key)!;
      bucket.durations.push(span.durationMs);
      if (span.statusCode === 'ERROR' || (span.attributes?.['http.status_code'] && Number(span.attributes['http.status_code']) >= 500)) {
        bucket.errorCount++;
      }
    }

    const metrics: Record<string, TelemetrySpanMetric> = {};

    for (const [key, bucket] of spanBuckets.entries()) {
      const sorted = [...bucket.durations].sort((a, b) => a - b);
      const count = sorted.length;

      const p50 = this.getPercentile(sorted, 0.50);
      const p95 = this.getPercentile(sorted, 0.95);
      const p99 = this.getPercentile(sorted, 0.99);
      const errorRate = count > 0 ? bucket.errorCount / count : 0;

      metrics[key] = {
        endpointOrSymbol: key,
        p50Ms: Math.round(p50 * 100) / 100,
        p95Ms: Math.round(p95 * 100) / 100,
        p99Ms: Math.round(p99 * 100) / 100,
        callCount: count,
        errorRate: Math.round(errorRate * 1000) / 1000
      };
    }

    return {
      collectedAt: new Date().toISOString(),
      sampleWindowMinutes,
      metrics
    };
  }

  private getPercentile(sortedValues: number[], percentile: number): number {
    if (sortedValues.length === 0) return 0;
    const index = Math.min(
      Math.floor(sortedValues.length * percentile),
      sortedValues.length - 1
    );
    return sortedValues[index];
  }
}
