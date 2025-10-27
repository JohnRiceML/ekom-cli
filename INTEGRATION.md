# Data Handshake & System Integration Guide

## 🔄 Current State: How Data Flows Now

### CLI Workflow (MVP)

```
┌──────────────────────────────────────────────────────────────┐
│                     USER INPUT                               │
│  $ ekom-cli audit https://shop.com/product --brand "Acme"   │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│                   1. FETCH & EXTRACT                         │
│  • HTTP GET → HTML                                           │
│  • Parse with Cheerio                                        │
│  • Extract: title, meta tags, JSON-LD                        │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│                   2. AI ANALYSIS                             │
│  • Build prompt with extracted data                          │
│  • Call Claude API                                           │
│  • Get back strict JSON response                             │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│                   3. VALIDATE & STRUCTURE                    │
│  • Parse JSON response                                       │
│  • Validate with Zod schemas                                 │
│  • Fail fast if invalid                                      │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│                   4. OUTPUT                                  │
│  • Write audit.json (machine-readable)                       │
│  • Write diff.md (human-readable)                            │
│  • Print summary to console                                  │
└──────────────────────────────────────────────────────────────┘
```

**Problem**: Data lives in local files. No way to automatically apply changes.

---

## 🎯 Target State: Seamless Integration

### Architecture Options

#### **Option 1: API-First (Recommended)**

```
┌─────────────────────────────────────────────────────────────────────┐
│                        EKOM PLATFORM                                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Product Management Dashboard                                 │  │
│  │  • Merchant uploads catalog (CSV/API)                         │  │
│  │  • EKOM normalizes & stores in their DB                       │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                              ↓                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  [Audit Button] ← NEW FEATURE                                 │  │
│  │  Merchant clicks: "Audit for AI Discoverability"              │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
                    EKOM Backend API Call
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                     EKOM-CLI API SERVICE                            │
│  POST /api/v1/audit                                                 │
│  {                                                                  │
│    "url": "https://shop.com/product",                               │
│    "brand": "Acme",                                                 │
│    "voice": "confident, helpful",                                   │
│    "callback_url": "https://ekom.ai/webhooks/audit-complete"       │
│  }                                                                  │
│                              ↓                                      │
│  1. Queue job (BullMQ)                                              │
│  2. Worker processes async                                          │
│  3. Store results in PostgreSQL                                     │
│  4. POST results back to callback_url                               │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
                      Webhook Response
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                     EKOM BACKEND                                    │
│  Receives:                                                          │
│  {                                                                  │
│    "audit_id": "audit_123",                                         │
│    "product_url": "https://shop.com/product",                       │
│    "scores": { "aiCiteLikelihood": 70, ... },                       │
│    "issues": [...],                                                 │
│    "suggested_fixes": {                                             │
│      "title": "New SEO-optimized title",                            │
│      "meta_description": "New description",                         │
│      "attributes": {                                                │
│        "gtin": "1234567890123",                                     │
│        "material": "100% cotton"                                    │
│      }                                                               │
│    }                                                                │
│  }                                                                  │
│                              ↓                                      │
│  • Map suggested fixes to EKOM's internal product schema            │
│  • Store in "pending_updates" table                                 │
│  • Trigger notification to merchant                                 │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                   MERCHANT DASHBOARD                                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  ⚠️ Audit Complete: 5 Issues Found                            │  │
│  │                                                                │  │
│  │  AI Cite Score: 70/100 (Medium Risk)                          │  │
│  │                                                                │  │
│  │  Suggested Fixes:                                              │  │
│  │  ✓ Update title to: "Acme Cotton T-Shirt - Organic..."        │  │
│  │  ✓ Add GTIN: 1234567890123                                    │  │
│  │  ✓ Add material: 100% cotton                                  │  │
│  │                                                                │  │
│  │  [Preview Changes] [Apply All] [Dismiss]                      │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
                    Merchant clicks "Apply All"
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                     EKOM AUTO-APPLY                                 │
│  1. Update product record in EKOM DB                                │
│  2. Trigger syndication workflow                                    │
│  3. Push changes to:                                                │
│     • Shopify (via GraphQL)                                         │
│     • BigCommerce (via REST API)                                    │
│     • Google Merchant Center (via Content API)                      │
│     • Amazon (via SP-API)                                           │
│  4. Mark audit as "resolved"                                        │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🔌 Integration Points: The Data Handshake

### **1. API Contract**

#### **Audit Endpoint**

```typescript
POST /api/v1/audit

Request:
{
  "url": "https://shop.com/product",
  "brand": "Acme",
  "voice": "confident, helpful",
  "callback_url": "https://ekom.ai/webhooks/audit-complete",
  "metadata": {
    "ekom_product_id": "prod_12345",
    "merchant_id": "merch_789",
    "sku": "TSHIRT-001"
  }
}

Response (immediate):
{
  "job_id": "job_abc123",
  "status": "queued",
  "estimated_completion_seconds": 8
}

Webhook Callback (async):
POST https://ekom.ai/webhooks/audit-complete
{
  "job_id": "job_abc123",
  "status": "completed",
  "metadata": {
    "ekom_product_id": "prod_12345",
    "merchant_id": "merch_789",
    "sku": "TSHIRT-001"
  },
  "audit": {
    "scores": {
      "schemaCompleteness": 65,
      "attributeCompleteness": 40,
      "duplicateRisk": 20,
      "thinContentRisk": 55,
      "aiCiteLikelihood": 70
    },
    "issues": [
      {
        "id": "missing_gtin",
        "severity": "high",
        "field": "gtin",
        "why": "GTIN is required for product matching",
        "impact": "Product may not be cited in AI answers"
      }
    ],
    "fixes": {
      "title": "Acme Organic Cotton T-Shirt - Sustainable Basics",
      "meta_description": "Soft, breathable organic cotton tee...",
      "attributes": {
        "gtin": null,  // Can't auto-generate
        "material": "100% organic cotton",
        "care": "Machine wash cold"
      },
      "jsonld_patch": {
        "op": "merge",
        "path": "$.@graph[?(@['@type']=='Product')]",
        "value": {
          "material": "100% organic cotton",
          "brand": {
            "@type": "Brand",
            "name": "Acme"
          }
        }
      }
    }
  }
}
```

#### **Fix Endpoint**

```typescript
POST /api/v1/fix

Request:
{
  "url": "https://shop.com/product",
  "brand": "Acme",
  "voice": "confident, helpful",
  "callback_url": "https://ekom.ai/webhooks/fix-complete",
  "metadata": { "ekom_product_id": "prod_12345" }
}

Response: Similar to audit, returns fix suggestions
```

#### **Simulate Endpoint**

```typescript
POST /api/v1/simulate

Request:
{
  "url": "https://shop.com/product",
  "queries": [
    "best organic cotton t-shirt",
    "sustainable basics tee"
  ],
  "callback_url": "https://ekom.ai/webhooks/simulate-complete"
}

Response: Per-query cite likelihood predictions
```

---

### **2. Data Mapping: ekom-cli → EKOM Platform**

EKOM likely has their own product schema. We need to map our outputs to their fields.

#### **Example Mapping**

```typescript
// ekom-cli audit output
{
  "fixes": {
    "title": "Acme Organic Cotton T-Shirt",
    "meta_description": "Soft, breathable...",
    "attributes": {
      "material": "100% organic cotton",
      "gtin": null
    }
  }
}

// Maps to EKOM's schema
{
  "ekom_product": {
    "meta_title": "Acme Organic Cotton T-Shirt",  // title → meta_title
    "meta_description": "Soft, breathable...",
    "custom_attributes": [
      { "key": "material", "value": "100% organic cotton" },
      { "key": "gtin", "value": null, "requires_merchant_input": true }
    ]
  }
}

// EKOM then syndicates to platforms
{
  "shopify": {
    "product": {
      "title": "Acme Organic Cotton T-Shirt",
      "body_html": "Soft, breathable...",
      "metafields": [
        { "namespace": "global", "key": "material", "value": "100% organic cotton" }
      ]
    }
  },
  "google_merchant_center": {
    "product": {
      "title": "Acme Organic Cotton T-Shirt",
      "description": "Soft, breathable...",
      "gtin": null  // Flagged for merchant to provide
    }
  }
}
```

---

### **3. Auto-Apply Workflow**

#### **Scenario 1: Full Auto-Apply (Low Risk)**

```
Audit finds: Missing "material" attribute

ekom-cli suggests: "100% organic cotton"

EKOM checks confidence:
• Field: material
• Severity: medium
• Confidence: 85%
• Merchant preference: auto_apply_medium_confidence = true

✅ Auto-applies without confirmation
```

#### **Scenario 2: Requires Approval (High Risk)**

```
Audit finds: Title needs rewrite

ekom-cli suggests: "Acme Organic Cotton T-Shirt - Sustainable Basics"

EKOM checks confidence:
• Field: title
• Severity: high
• Confidence: 90%
• Merchant preference: require_approval_for_titles = true

⚠️ Queues for merchant review
```

#### **Scenario 3: Cannot Auto-Fill (Missing Data)**

```
Audit finds: Missing GTIN

ekom-cli suggests: null (cannot auto-generate)

EKOM action:
• Flags product with "GTIN Required" status
• Sends notification to merchant
• Blocks Google Shopping sync until filled
```

---

## 🔧 Technical Implementation

### **Phase 1: REST API (Week 1-2)**

**Stack:**
- **Framework**: Express.js (Node/TypeScript)
- **Database**: PostgreSQL (store audit history)
- **Queue**: BullMQ + Redis (async job processing)
- **Auth**: JWT tokens (per-customer API keys)

**Endpoints:**
```
POST   /api/v1/audit
POST   /api/v1/fix
POST   /api/v1/simulate
GET    /api/v1/jobs/:id
GET    /api/v1/audits (list history)
```

**Example Code:**

```typescript
// src/api/routes/audit.ts
import { Router } from 'express';
import { auditQueue } from '../queues/audit';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/audit', authenticate, async (req, res) => {
  const { url, brand, voice, callback_url, metadata } = req.body;

  // Add job to queue
  const job = await auditQueue.add('audit-pdp', {
    url,
    brand,
    voice,
    callback_url,
    metadata,
    customer_id: req.user.id,
  });

  res.json({
    job_id: job.id,
    status: 'queued',
    estimated_completion_seconds: 8,
  });
});

export default router;
```

```typescript
// src/workers/audit.worker.ts
import { Worker } from 'bullmq';
import { fetchHTML } from '../lib/http';
import { extractPDPData } from '../lib/extract';
import { callClaude } from '../lib/anthro';
import { buildAuditPrompt } from '../lib/prompts';
import { AuditResultSchema } from '../lib/schemas';
import { db } from '../lib/db';
import axios from 'axios';

const worker = new Worker('audit-pdp', async (job) => {
  const { url, brand, voice, callback_url, metadata } = job.data;

  // Execute audit
  const html = await fetchHTML(url);
  const data = extractPDPData(url, html);
  const prompt = buildAuditPrompt(data, { brand, voice });
  const response = await callClaude(prompt);
  const result = AuditResultSchema.parse(JSON.parse(response));

  // Store in database
  await db.audits.insert({
    job_id: job.id,
    url,
    brand,
    scores: result.scores,
    issues: result.issues,
    fixes: result.nextBestActions,
    metadata,
    created_at: new Date(),
  });

  // Send webhook callback
  if (callback_url) {
    await axios.post(callback_url, {
      job_id: job.id,
      status: 'completed',
      metadata,
      audit: result,
    });
  }

  return result;
});
```

---

### **Phase 2: EKOM Platform Integration (Week 3-4)**

**EKOM's Side:**

```typescript
// ekom-platform/services/ai-audit.service.ts
import axios from 'axios';

export class AIAuditService {
  private apiKey = process.env.EKOM_CLI_API_KEY;
  private baseUrl = 'https://api.ekom-cli.com';

  async auditProduct(productId: string) {
    const product = await this.db.products.findById(productId);

    // Call ekom-cli API
    const response = await axios.post(
      `${this.baseUrl}/api/v1/audit`,
      {
        url: product.canonical_url,
        brand: product.brand_name,
        voice: product.brand_voice || 'professional',
        callback_url: `${process.env.EKOM_WEBHOOK_BASE}/ai-audit/complete`,
        metadata: {
          ekom_product_id: productId,
          merchant_id: product.merchant_id,
        },
      },
      {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      }
    );

    // Store job reference
    await this.db.audit_jobs.insert({
      product_id: productId,
      external_job_id: response.data.job_id,
      status: 'pending',
    });

    return response.data;
  }

  async handleWebhook(payload: any) {
    const { job_id, audit, metadata } = payload;

    // Update job status
    await this.db.audit_jobs.update({
      where: { external_job_id: job_id },
      data: { status: 'completed', results: audit },
    });

    // Create pending updates
    const fixes = this.mapFixesToEkomSchema(audit.fixes);
    await this.db.pending_updates.insert({
      product_id: metadata.ekom_product_id,
      proposed_changes: fixes,
      ai_confidence: audit.scores.aiCiteLikelihood,
      requires_approval: this.requiresApproval(audit),
    });

    // Auto-apply if low-risk
    if (this.canAutoApply(audit)) {
      await this.applyFixes(metadata.ekom_product_id, fixes);
    } else {
      // Notify merchant
      await this.notifyMerchant(metadata.merchant_id, audit);
    }
  }

  private mapFixesToEkomSchema(fixes: any) {
    return {
      meta_title: fixes.title,
      meta_description: fixes.metaDescription,
      custom_attributes: Object.entries(fixes.attributes).map(
        ([key, value]) => ({ key, value })
      ),
    };
  }

  private requiresApproval(audit: any): boolean {
    // High-severity issues require approval
    return audit.issues.some((i: any) => i.severity === 'high');
  }

  private canAutoApply(audit: any): boolean {
    // Auto-apply if confidence > 80% and no high-severity issues
    return (
      audit.scores.aiCiteLikelihood > 80 &&
      !this.requiresApproval(audit)
    );
  }

  private async applyFixes(productId: string, fixes: any) {
    const product = await this.db.products.findById(productId);

    // Update EKOM database
    await this.db.products.update({
      where: { id: productId },
      data: fixes,
    });

    // Trigger syndication
    await this.syncService.syncProduct(productId, ['shopify', 'google']);
  }
}
```

---

### **Phase 3: Merchant UI (Week 5-6)**

**EKOM Dashboard Component:**

```typescript
// ekom-platform/components/AIAuditPanel.tsx
export function AIAuditPanel({ productId }: { productId: string }) {
  const [audit, setAudit] = useState<Audit | null>(null);
  const [applying, setApplying] = useState(false);

  async function runAudit() {
    await api.products.runAIAudit(productId);
    // Webhook will update in real-time via WebSocket
  }

  async function applyFixes() {
    setApplying(true);
    await api.products.applyAIFixes(productId);
    toast.success('Fixes applied! Syncing to channels...');
  }

  if (!audit) {
    return <Button onClick={runAudit}>Run AI Audit</Button>;
  }

  return (
    <Card>
      <CardHeader>
        <h3>AI Discoverability Score</h3>
        <Badge variant={getScoreColor(audit.scores.aiCiteLikelihood)}>
          {audit.scores.aiCiteLikelihood}/100
        </Badge>
      </CardHeader>

      <CardContent>
        <h4>Issues Found ({audit.issues.length})</h4>
        {audit.issues.map((issue) => (
          <Alert key={issue.id} severity={issue.severity}>
            <strong>{issue.id}</strong>: {issue.why}
          </Alert>
        ))}

        <h4>Suggested Fixes</h4>
        <DiffView
          before={audit.current}
          after={audit.fixes}
        />

        <Button onClick={applyFixes} disabled={applying}>
          {applying ? 'Applying...' : 'Apply All Fixes'}
        </Button>
      </CardContent>
    </Card>
  );
}
```

---

## 🎯 Seamless Data Flow: End-to-End Example

```
1. Merchant uploads product to EKOM
   → Product ID: prod_123
   → URL: https://acme.com/organic-tshirt

2. EKOM detects new product
   → Auto-triggers audit via webhook
   → POST https://api.ekom-cli.com/api/v1/audit

3. ekom-cli API receives request
   → Queues job in BullMQ
   → Worker fetches HTML
   → Extracts data
   → Calls Claude
   → Returns audit results

4. ekom-cli sends webhook back to EKOM
   → POST https://ekom.ai/webhooks/audit-complete
   → Payload includes fixes

5. EKOM receives webhook
   → Maps fixes to internal schema
   → Checks if can auto-apply
   → If yes: updates product + syncs to Shopify
   → If no: queues for merchant approval

6. Merchant sees notification
   → "AI Audit complete: 5 issues found"
   → Reviews suggested fixes
   → Clicks "Apply All"

7. EKOM applies fixes
   → Updates Shopify via GraphQL
   → Updates Google Merchant Center
   → Marks audit as resolved

8. Product now optimized for AI
   → 70% → 90% cite likelihood
   → Shows up in ChatGPT/Perplexity answers
```

---

## 📊 Data Schema: The Handshake Contract

### **Audit Response Schema**

```json
{
  "job_id": "string",
  "status": "completed",
  "metadata": {
    "ekom_product_id": "string",
    "merchant_id": "string",
    "sku": "string"
  },
  "audit": {
    "url": "string",
    "timestamp": "ISO8601",
    "scores": {
      "schemaCompleteness": 0-100,
      "attributeCompleteness": 0-100,
      "duplicateRisk": 0-100,
      "thinContentRisk": 0-100,
      "aiCiteLikelihood": 0-100
    },
    "issues": [
      {
        "id": "string",
        "severity": "low|med|high",
        "field": "string",
        "why": "string",
        "impact": "string"
      }
    ],
    "fixes": {
      "title": "string",
      "meta_description": "string",
      "bullets": ["string"],
      "attributes": {
        "key": "value"
      },
      "jsonld_patch": {
        "op": "merge|add|replace",
        "path": "JSONPath expression",
        "value": {}
      }
    },
    "current_state": {
      "title": "string",
      "meta_description": "string",
      "attributes": {},
      "jsonld": []
    }
  }
}
```

This becomes the "contract" between ekom-cli and EKOM platform. Both systems agree on this structure.

---

## 🚀 Summary: The Handshake

**The handshake happens at 3 levels:**

1. **API Level**: REST endpoints with JWT auth
2. **Data Level**: JSON schema contract (Zod-validated)
3. **Process Level**: Webhook callbacks for async completion

**The key to seamlessness:**
- EKOM doesn't need to understand PDPs → we do that
- We don't need to understand Shopify/BigCommerce → EKOM does that
- The handshake is clean JSON that both sides can process

**Integration time**: 2-4 weeks for full seamless workflow.
