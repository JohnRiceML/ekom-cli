import { z } from 'zod';

// Audit schemas
export const IssueSchema = z.object({
  id: z.string(),
  severity: z.enum(['low', 'med', 'high']),
  why: z.string(),
});

export const NextBestActionSchema = z.object({
  action: z.string(),
  field: z.string().optional(),
  suggest: z.union([z.string(), z.array(z.string())]).optional().transform(val =>
    Array.isArray(val) ? val.join('; ') : val
  ),
});

export const AuditScoresSchema = z.object({
  schemaCompleteness: z.number().min(0).max(100),
  attributeCompleteness: z.number().min(0).max(100),
  duplicateRisk: z.number().min(0).max(100),
  thinContentRisk: z.number().min(0).max(100),
  aiCiteLikelihood: z.number().min(0).max(100),
  demandPrediction: z.number().min(0).max(100).optional(),
  stockoutRisk: z.enum(['low', 'medium', 'high']).optional(),
});

export const AuditExtractedSchema = z.object({
  currentTitle: z.string(),
  keyAttributesMissing: z.array(z.string()),
  currentJSONLDTypes: z.array(z.string()),
});

export const InventoryRecommendationSchema = z.object({
  currentStock: z.number(),
  recommendedSafetyStock: z.number(),
  unitsNeeded: z.number(),
  reorderPoint: z.number(),
  leadTimeBuffer: z.number(),
});

export const DemandDriverSchema = z.object({
  factor: z.string(),
  impact: z.string(),
  detected: z.boolean(),
});

export const DemandTimelineSchema = z.object({
  next7Days: z.string(),
  next30Days: z.string(),
  peakWindow: z.string().optional(),
});

export const DemandInsightsSchema = z.object({
  predictedVelocity: z.string(),
  riskLevel: z.enum(['low', 'medium', 'high']),
  reasoning: z.string(),
  recommendation: z.string(),
  inventoryRecommendation: InventoryRecommendationSchema.optional(),
  demandDrivers: z.array(DemandDriverSchema).optional(),
  timeline: DemandTimelineSchema.optional(),
});

export const AuditResultSchema = z.object({
  scores: AuditScoresSchema,
  issues: z.array(IssueSchema),
  extracted: AuditExtractedSchema,
  nextBestActions: z.array(NextBestActionSchema),
  demandInsights: DemandInsightsSchema.optional(),
});

// Fix schemas
export const JSONLDPatchSchema = z.object({
  op: z.string(),
  path: z.string(),
  value: z.record(z.any()),
});

export const RewriteSchema = z.object({
  title: z.string(),
  bullets: z.array(z.string()),
  metaDescription: z.string(),
  altText: z.array(z.string()),
  attributes: z.record(z.string()),
  jsonldPatch: JSONLDPatchSchema,
});

export const GuardrailsSchema = z.object({
  prohibitedClaims: z.array(z.string()),
  brandVoiceNotes: z.string(),
});

export const FixResultSchema = z.object({
  rewrite: RewriteSchema,
  guardrails: GuardrailsSchema,
});

// Simulate schemas
export const SimulateQueryResultSchema = z.object({
  query: z.string(),
  likelyCited: z.boolean(),
  why: z.string(),
  confidence: z.number().min(0).max(100),
});

export const SimulateSummarySchema = z.object({
  overallCiteLikelihood: z.number().min(0).max(100),
  topGaps: z.array(z.string()),
});

export const SimulateResultSchema = z.object({
  results: z.array(SimulateQueryResultSchema),
  summary: SimulateSummarySchema,
});

// TypeScript types
export type Issue = z.infer<typeof IssueSchema>;
export type NextBestAction = z.infer<typeof NextBestActionSchema>;
export type AuditScores = z.infer<typeof AuditScoresSchema>;
export type AuditExtracted = z.infer<typeof AuditExtractedSchema>;
export type InventoryRecommendation = z.infer<typeof InventoryRecommendationSchema>;
export type DemandDriver = z.infer<typeof DemandDriverSchema>;
export type DemandTimeline = z.infer<typeof DemandTimelineSchema>;
export type DemandInsights = z.infer<typeof DemandInsightsSchema>;
export type AuditResult = z.infer<typeof AuditResultSchema>;

export type JSONLDPatch = z.infer<typeof JSONLDPatchSchema>;
export type Rewrite = z.infer<typeof RewriteSchema>;
export type Guardrails = z.infer<typeof GuardrailsSchema>;
export type FixResult = z.infer<typeof FixResultSchema>;

export type SimulateQueryResult = z.infer<typeof SimulateQueryResultSchema>;
export type SimulateSummary = z.infer<typeof SimulateSummarySchema>;
export type SimulateResult = z.infer<typeof SimulateResultSchema>;

export interface PDPSignals {
  price?: number;
  currency?: string;
  availability?: string;
  reviewCount?: number;
  rating?: number;
  brand?: string;
  inStock?: boolean;
}

export interface ExtractedData {
  url: string;
  title: string;
  metas: Record<string, string>;
  jsonld: any[];
  signals?: PDPSignals;
}
