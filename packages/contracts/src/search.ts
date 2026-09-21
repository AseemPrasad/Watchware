import { z } from 'zod';
import { GraphNodeCategorySchema } from './knowledge-graph.js';

export const SearchCategorySchema = z.enum([
  'SYMBOL',
  'FILE',
  'SERVICE',
  'API',
  'TABLE',
  'EVENT',
  'FLOW',
  'CONCEPT',
  'QUESTION'
]);
export type SearchCategory = z.infer<typeof SearchCategorySchema>;

export const StructuredSearchQuerySchema = z.object({
  query: z.string().min(1),
  categories: z.array(SearchCategorySchema).optional(),
  repositoryArea: z.string().optional(),
  limit: z.number().optional().default(20),
  offset: z.number().optional().default(0)
});
export type StructuredSearchQuery = z.infer<typeof StructuredSearchQuerySchema>;

export const StructuredSearchResultItemSchema = z.object({
  id: z.string(),
  category: SearchCategorySchema,
  title: z.string(),
  snippet: z.string(),
  score: z.number(),
  entityId: z.string(),
  filePath: z.string().optional(),
  lineRange: z.object({
    startLine: z.number(),
    endLine: z.number()
  }).optional(),
  relationships: z.array(z.object({
    type: z.string(),
    targetTitle: z.string()
  })),
  evidence: z.array(z.object({
    filePath: z.string(),
    snippet: z.string()
  })),
  relevantChapterId: z.string().optional(),
  relevantSceneId: z.string().optional()
});
export type StructuredSearchResultItem = z.infer<typeof StructuredSearchResultItemSchema>;

export const StructuredSearchResponseSchema = z.object({
  query: z.string(),
  total: z.number(),
  results: z.array(StructuredSearchResultItemSchema)
});
export type StructuredSearchResponse = z.infer<typeof StructuredSearchResponseSchema>;
