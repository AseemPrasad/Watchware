import { z } from 'zod';

export const TelemetrySpanMetricSchema = z.object({
  endpointOrSymbol: z.string().min(1),
  p50Ms: z.number().nonnegative(),
  p95Ms: z.number().nonnegative(),
  p99Ms: z.number().nonnegative(),
  callCount: z.number().int().nonnegative(),
  errorRate: z.number().min(0).max(1)
});

export const TelemetryOverlayModelSchema = z.object({
  collectedAt: z.string().datetime(),
  sampleWindowMinutes: z.number().positive(),
  metrics: z.record(TelemetrySpanMetricSchema)
});

export type TelemetrySpanMetric = z.infer<typeof TelemetrySpanMetricSchema>;
export type TelemetryOverlayModel = z.infer<typeof TelemetryOverlayModelSchema>;
