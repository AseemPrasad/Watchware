import { z } from 'zod';

export const ConfidenceLevelSchema = z.enum([
  'VERIFIED',
  'OBSERVED',
  'INFERRED',
  'SPECULATIVE',
  'UNKNOWN'
]);

export const LocationSchema = z.object({
  filePath: z.string().min(1),
  startLine: z.number().int().positive(),
  startColumn: z.number().int().nonnegative(),
  endLine: z.number().int().positive(),
  endColumn: z.number().int().nonnegative()
});

export const BaseContractSchema = z.object({
  schemaVersion: z.literal('1.0'),
  createdAt: z.string().datetime()
});

export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;
export type Location = z.infer<typeof LocationSchema>;
export type BaseContract = z.infer<typeof BaseContractSchema>;
