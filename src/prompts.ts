import type { ExtractedData } from './schemas.js';

export interface PromptContext {
  brand: string;
  voice: string;
}

export function buildAuditPrompt(data: ExtractedData, ctx: PromptContext): { system: string; userMessage: string } {
  const system = `You are a PDP (Product Detail Page) auditor specializing in AI/SEO discoverability and structured-data health. You analyze e-commerce product pages and return actionable insights in strict JSON format.`;

  const userMessage = `URL: ${data.url}
BRAND: ${ctx.brand}
VOICE: ${ctx.voice}
TITLE: ${data.title}
META: ${JSON.stringify(data.metas, null, 2)}
JSONLD: ${JSON.stringify(data.jsonld, null, 2)}

Return strict JSON with the following schema (no other text):
{
  "scores": {
    "schemaCompleteness": 0-100,
    "attributeCompleteness": 0-100,
    "duplicateRisk": 0-100,
    "thinContentRisk": 0-100,
    "aiCiteLikelihood": 0-100
  },
  "issues": [ { "id": "string", "severity": "low|med|high", "why": "string" } ],
  "extracted": {
    "currentTitle": "string",
    "keyAttributesMissing": ["gtin","mpn","material"],
    "currentJSONLDTypes": ["Product","Offer"]
  },
  "nextBestActions": [
    {"action":"add_attribute","field":"material","suggest":"100% merino wool"}
  ]
}

Provide at least 5 issues and at least 3 next best actions. Be specific and actionable.`;

  return { system, userMessage };
}

export function buildFixPrompt(data: ExtractedData, ctx: PromptContext): { system: string; userMessage: string } {
  const system = `You are a PDP fixer that rewrites product copy and structured data in a brand-safe manner. You follow the brand voice exactly and never make unsubstantiated claims.`;

  const userMessage = `URL: ${data.url}
BRAND: ${ctx.brand}
VOICE: ${ctx.voice}
TITLE: ${data.title}
META: ${JSON.stringify(data.metas, null, 2)}
JSONLD: ${JSON.stringify(data.jsonld, null, 2)}

Return strict JSON with the following schema (no other text):
{
  "rewrite": {
    "title": "≤70 chars",
    "bullets": ["benefit 1","benefit 2","care"],
    "metaDescription": "≤160 chars",
    "altText": ["hero alt","lifestyle alt"],
    "attributes": {"material":"","fit":"","origin":""},
    "jsonldPatch": {
      "op":"merge",
      "path":"$.@graph[?(@['@type']=='Product')]",
      "value": {"gtin":"","mpn":"","material":""}
    }
  },
  "guardrails": {
    "prohibitedClaims": ["medical"],
    "brandVoiceNotes": "No hype. Plain and helpful."
  }
}

Ensure the title is ≤70 characters and the meta description is ≤160 characters. Use the brand voice: ${ctx.voice}.`;

  return { system, userMessage };
}

export function buildSimulatePrompt(data: ExtractedData, ctx: PromptContext, queries: string[]): { system: string; userMessage: string } {
  const system = `You are an AI shopping assistant simulator. You evaluate whether a product would be cited in AI-generated answers for specific buying-intent queries.`;

  const userMessage = `BRAND: ${ctx.brand}
PDP_CONTEXT_JSONLD: ${JSON.stringify(data.jsonld, null, 2)}
QUERIES: ${JSON.stringify(queries, null, 2)}

Return strict JSON with the following schema (no other text):
{
  "results": [
    { "query": "string", "likelyCited": true|false, "why":"string", "confidence": 0-100 }
  ],
  "summary": { "overallCiteLikelihood": 0-100, "topGaps": ["gap1","gap2"] }
}

For each query, determine if this product would likely be cited in an AI answer and explain why or why not.`;

  return { system, userMessage };
}
