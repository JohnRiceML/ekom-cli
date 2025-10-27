# System Flow: How Data Moves From Audit → Action

## 🔄 The Complete Journey

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         MERCHANT'S WORLD                                │
│  "I have 10,000 products. Are they optimized for AI shopping?"          │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│                    STEP 1: Product Upload to EKOM                       │
│                                                                         │
│  Merchant uploads CSV or syncs Shopify catalog to EKOM                 │
│  ┌─────────────────────────────────────────────────────────┐           │
│  │ Product: Acme Organic Cotton T-Shirt                    │           │
│  │ SKU: TSHIRT-001                                         │           │
│  │ URL: https://acme.com/products/organic-tshirt           │           │
│  │ Price: $29.99                                           │           │
│  │ Status: Active                                          │           │
│  └─────────────────────────────────────────────────────────┘           │
│                                                                         │
│  EKOM stores this in their database                                    │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│                STEP 2: Merchant Clicks "AI Audit"                       │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────┐           │
│  │  EKOM Dashboard                                         │           │
│  │  ┌──────────────────────────────────────────────────┐   │           │
│  │  │ Product: Acme Organic Cotton T-Shirt            │   │           │
│  │  │                                                  │   │           │
│  │  │ Current AI Score: Unknown                       │   │           │
│  │  │                                                  │   │           │
│  │  │ [🔍 Run AI Audit] ← Merchant clicks this       │   │           │
│  │  └──────────────────────────────────────────────────┘   │           │
│  └─────────────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│              STEP 3: EKOM Backend Calls ekom-cli API                    │
│                                                                         │
│  POST https://api.ekom-cli.com/api/v1/audit                            │
│  Headers: { Authorization: "Bearer ekom_api_key_xyz" }                 │
│  Body:                                                                 │
│  {                                                                     │
│    "url": "https://acme.com/products/organic-tshirt",                 │
│    "brand": "Acme",                                                   │
│    "voice": "sustainable, authentic",                                 │
│    "callback_url": "https://ekom.ai/webhooks/audit-complete",         │
│    "metadata": {                                                      │
│      "ekom_product_id": "prod_123",                                   │
│      "merchant_id": "merch_456",                                      │
│      "sku": "TSHIRT-001"                                              │
│    }                                                                  │
│  }                                                                     │
│                                                                         │
│  Response (immediate):                                                 │
│  {                                                                     │
│    "job_id": "job_abc123",                                            │
│    "status": "queued",                                                │
│    "estimated_completion_seconds": 8                                  │
│  }                                                                     │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│              STEP 4: ekom-cli API Processes Request                     │
│                                                                         │
│  ┌────────────────────────────────────────────────────────┐            │
│  │ BullMQ Queue (Redis-backed)                           │            │
│  │ ┌──────────────────────────────────────────────────┐   │            │
│  │ │ Job: job_abc123                                 │   │            │
│  │ │ Status: Processing...                            │   │            │
│  │ └──────────────────────────────────────────────────┘   │            │
│  └────────────────────────────────────────────────────────┘            │
│                          ↓                                             │
│  ┌────────────────────────────────────────────────────────┐            │
│  │ Worker Node 1                                         │            │
│  │ ┌──────────────────────────────────────────────────┐   │            │
│  │ │ 1. Fetch HTML                                    │   │            │
│  │ │    GET https://acme.com/products/organic-tshirt  │   │            │
│  │ │                                                  │   │            │
│  │ │ 2. Extract with Cheerio                          │   │            │
│  │ │    • Title: "Acme Organic Cotton T-Shirt..."    │   │            │
│  │ │    • Meta: { description: "..." }                │   │            │
│  │ │    • JSON-LD: [{ @type: "Product", ... }]        │   │            │
│  │ │                                                  │   │            │
│  │ │ 3. Build Claude Prompt                           │   │            │
│  │ │    System: "You are a PDP auditor..."            │   │            │
│  │ │    User: "URL: ... BRAND: Acme..."               │   │            │
│  │ │                                                  │   │            │
│  │ │ 4. Call Anthropic API                            │   │            │
│  │ │    POST https://api.anthropic.com/v1/messages    │   │            │
│  │ │    Model: claude-3-haiku-20240307                │   │            │
│  │ │                                                  │   │            │
│  │ │ 5. Parse & Validate Response                     │   │            │
│  │ │    Zod.parse(response) ✓                         │   │            │
│  │ │                                                  │   │            │
│  │ │ 6. Store in PostgreSQL                           │   │            │
│  │ │    INSERT INTO audits (job_id, scores, ...)      │   │            │
│  │ └──────────────────────────────────────────────────┘   │            │
│  └────────────────────────────────────────────────────────┘            │
│                                                                         │
│  Duration: ~5-8 seconds                                                │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│           STEP 5: ekom-cli Sends Webhook Back to EKOM                   │
│                                                                         │
│  POST https://ekom.ai/webhooks/audit-complete                          │
│  Body:                                                                 │
│  {                                                                     │
│    "job_id": "job_abc123",                                            │
│    "status": "completed",                                             │
│    "metadata": {                                                      │
│      "ekom_product_id": "prod_123",                                   │
│      "merchant_id": "merch_456",                                      │
│      "sku": "TSHIRT-001"                                              │
│    },                                                                  │
│    "audit": {                                                         │
│      "scores": {                                                      │
│        "schemaCompleteness": 65,                                      │
│        "attributeCompleteness": 40,                                   │
│        "aiCiteLikelihood": 70  ← KEY METRIC                          │
│      },                                                                │
│      "issues": [                                                      │
│        {                                                              │
│          "id": "missing_gtin",                                        │
│          "severity": "high",                                          │
│          "why": "GTIN required for AI product matching"               │
│        },                                                              │
│        {                                                              │
│          "id": "thin_description",                                    │
│          "severity": "med",                                           │
│          "why": "Description too short for AI context"                │
│        }                                                               │
│      ],                                                                │
│      "fixes": {                                                       │
│        "title": "Acme Organic Cotton T-Shirt - Sustainable Basics",  │
│        "meta_description": "Soft, breathable organic cotton tee...",  │
│        "attributes": {                                                │
│          "material": "100% organic cotton",                           │
│          "care": "Machine wash cold",                                 │
│          "gtin": null  ← Requires merchant input                     │
│        }                                                               │
│      }                                                                 │
│    }                                                                   │
│  }                                                                     │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│            STEP 6: EKOM Backend Processes Webhook                       │
│                                                                         │
│  ┌────────────────────────────────────────────────────────┐            │
│  │ EKOM Webhook Handler                                  │            │
│  │                                                        │            │
│  │ 1. Receive audit results                              │            │
│  │ 2. Map to EKOM's internal product schema              │            │
│  │ 3. Store in pending_updates table                     │            │
│  │ 4. Check auto-apply rules                             │            │
│  │                                                        │            │
│  │ Decision Tree:                                         │            │
│  │ ┌──────────────────────────────────────────────────┐   │            │
│  │ │ IF aiCiteLikelihood < 80                         │   │            │
│  │ │ AND has high-severity issues                     │   │            │
│  │ │ THEN: Queue for merchant review                  │   │            │
│  │ │                                                  │   │            │
│  │ │ IF aiCiteLikelihood >= 80                        │   │            │
│  │ │ AND no high-severity issues                      │   │            │
│  │ │ AND merchant.auto_apply_enabled = true           │   │            │
│  │ │ THEN: Auto-apply fixes                           │   │            │
│  │ └──────────────────────────────────────────────────┘   │            │
│  │                                                        │            │
│  │ Result: Queue for review (score 70, has high issues)   │            │
│  └────────────────────────────────────────────────────────┘            │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│          STEP 7: Merchant Sees Results in Dashboard                     │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ EKOM Dashboard (Real-time Update via WebSocket)                │   │
│  │                                                                 │   │
│  │ ┌───────────────────────────────────────────────────────────┐   │   │
│  │ │ ⚠️ AI Audit Complete                                       │   │   │
│  │ │                                                           │   │   │
│  │ │ Product: Acme Organic Cotton T-Shirt                     │   │   │
│  │ │                                                           │   │   │
│  │ │ ┌─────────────────────────────────────────────────────┐   │   │   │
│  │ │ │ AI Discoverability Score: 70/100                    │   │   │   │
│  │ │ │ ⚠️ Medium Risk - Action Recommended                 │   │   │   │
│  │ │ └─────────────────────────────────────────────────────┘   │   │   │
│  │ │                                                           │   │   │
│  │ │ Issues Found (2):                                         │   │   │
│  │ │ ┌─────────────────────────────────────────────────────┐   │   │   │
│  │ │ │ 🔴 HIGH: Missing GTIN                               │   │   │   │
│  │ │ │    → Required for AI product matching               │   │   │   │
│  │ │ │                                                     │   │   │   │
│  │ │ │ 🟡 MED: Thin Description                            │   │   │   │
│  │ │ │    → Too short for AI context understanding         │   │   │   │
│  │ │ └─────────────────────────────────────────────────────┘   │   │   │
│  │ │                                                           │   │   │
│  │ │ Suggested Fixes:                                          │   │   │
│  │ │ ┌─────────────────────────────────────────────────────┐   │   │   │
│  │ │ │ Before → After                                      │   │   │   │
│  │ │ │                                                     │   │   │   │
│  │ │ │ Title:                                              │   │   │   │
│  │ │ │ - Acme Organic Cotton T-Shirt | Sustainable...     │   │   │   │
│  │ │ │ + Acme Organic Cotton T-Shirt - Sustainable Basics │   │   │   │
│  │ │ │                                                     │   │   │   │
│  │ │ │ Meta Description:                                   │   │   │   │
│  │ │ │ - Shop our organic cotton t-shirt...                │   │   │   │
│  │ │ │ + Soft, breathable organic cotton tee made from...  │   │   │   │
│  │ │ │                                                     │   │   │   │
│  │ │ │ Attributes to Add:                                  │   │   │   │
│  │ │ │ • material: 100% organic cotton                     │   │   │   │
│  │ │ │ • care: Machine wash cold                           │   │   │   │
│  │ │ │ • gtin: [Requires your input]                       │   │   │   │
│  │ │ └─────────────────────────────────────────────────────┘   │   │   │
│  │ │                                                           │   │   │
│  │ │ [Preview Changes] [Apply All] [Dismiss]                  │   │   │
│  │ └───────────────────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│              STEP 8: Merchant Clicks "Apply All"                        │
│                                                                         │
│  ┌────────────────────────────────────────────────────────┐            │
│  │ EKOM Auto-Apply Engine                                │            │
│  │                                                        │            │
│  │ 1. Update EKOM product database                       │            │
│  │    UPDATE products SET                                │            │
│  │      meta_title = "Acme Organic Cotton T-Shirt..."    │            │
│  │      meta_description = "Soft, breathable..."         │            │
│  │      WHERE id = "prod_123"                            │            │
│  │                                                        │            │
│  │ 2. Update custom attributes                           │            │
│  │    INSERT INTO product_attributes VALUES              │            │
│  │      ('prod_123', 'material', '100% organic cotton')  │            │
│  │      ('prod_123', 'care', 'Machine wash cold')        │            │
│  │                                                        │            │
│  │ 3. Trigger syndication workflow                       │            │
│  └────────────────────────────────────────────────────────┘            │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│       STEP 9: EKOM Syndicates Changes to All Channels                   │
│                                                                         │
│  ┌────────────────────────────────────────────────────────┐            │
│  │ EKOM Syndication Engine                               │            │
│  │                                                        │            │
│  │ Channel 1: Shopify                                     │            │
│  │ ┌──────────────────────────────────────────────────┐   │            │
│  │ │ POST /admin/api/2024-01/products/123.json        │   │            │
│  │ │ {                                                │   │            │
│  │ │   "product": {                                   │   │            │
│  │ │     "title": "Acme Organic Cotton T-Shirt...",   │   │            │
│  │ │     "body_html": "Soft, breathable...",          │   │            │
│  │ │     "metafields": [                              │   │            │
│  │ │       { "key": "material", "value": "100%..." }  │   │            │
│  │ │     ]                                            │   │            │
│  │ │   }                                              │   │            │
│  │ │ }                                                │   │            │
│  │ └──────────────────────────────────────────────────┘   │            │
│  │                                                        │            │
│  │ Channel 2: Google Merchant Center                      │            │
│  │ ┌──────────────────────────────────────────────────┐   │            │
│  │ │ POST /content/v2.1/products                      │   │            │
│  │ │ {                                                │   │            │
│  │ │   "title": "Acme Organic Cotton T-Shirt...",     │   │            │
│  │ │   "description": "Soft, breathable...",          │   │            │
│  │ │   "productTypes": ["Apparel > Shirts"]           │   │            │
│  │ │ }                                                │   │            │
│  │ └──────────────────────────────────────────────────┘   │            │
│  │                                                        │            │
│  │ Channel 3: Amazon (if connected)                       │            │
│  │ ┌──────────────────────────────────────────────────┐   │            │
│  │ │ POST /listings/2021-08-01/items/...              │   │            │
│  │ └──────────────────────────────────────────────────┘   │            │
│  └────────────────────────────────────────────────────────┘            │
│                                                                         │
│  Result: Product updated across all channels in ~30 seconds            │
└─────────────────────────────────────────────────────────────────────────┘
                                  ↓

┌─────────────────────────────────────────────────────────────────────────┐
│              STEP 10: Product Now Optimized for AI                      │
│                                                                         │
│  ✅ Title is SEO-friendly (70 chars)                                   │
│  ✅ Meta description is compelling (160 chars)                         │
│  ✅ Attributes are complete (material, care)                           │
│  ✅ Structured data is rich (JSON-LD updated)                          │
│  ✅ AI Cite Likelihood: 70% → 90% (estimated)                          │
│                                                                         │
│  When someone asks AI:                                                 │
│  "What's the best sustainable organic cotton t-shirt?"                 │
│                                                                         │
│  AI response now includes:                                             │
│  "Acme Organic Cotton T-Shirt is made from 100% organic cotton,        │
│   features a sustainable design, and is machine washable. It's         │
│   available at acme.com..."                                            │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🎯 Key Handshake Points

### 1. **API Request** (EKOM → ekom-cli)
```json
{
  "url": "product URL",
  "brand": "brand name",
  "callback_url": "where to send results",
  "metadata": { "ekom_product_id": "..." }
}
```

### 2. **Webhook Response** (ekom-cli → EKOM)
```json
{
  "audit": {
    "scores": { "aiCiteLikelihood": 70 },
    "issues": [...],
    "fixes": { "title": "...", "attributes": {...} }
  }
}
```

### 3. **Schema Mapping** (EKOM internal)
```typescript
ekom_cli.fixes.title → ekom_db.products.meta_title
ekom_cli.fixes.attributes → ekom_db.product_attributes
```

### 4. **Syndication** (EKOM → Platforms)
```
EKOM DB → Shopify GraphQL
EKOM DB → Google Content API
EKOM DB → Amazon SP-API
```

---

## ⚡ Performance Characteristics

| Metric | Value |
|--------|-------|
| **Audit Duration** | 5-8 seconds |
| **API Response Time** | < 100ms (queues job) |
| **Webhook Delivery** | < 1 second after completion |
| **Total Time (Request → Dashboard)** | ~10 seconds |
| **Batch Processing** | 1,000 products in ~20 minutes |
| **Cost per Audit** | $0.0005 (at scale) |

---

## 🔐 Security & Reliability

- **Authentication**: JWT tokens (per-customer API keys)
- **Rate Limiting**: 100 requests/minute per customer
- **Retries**: Exponential backoff for webhooks (3 attempts)
- **Idempotency**: Duplicate job detection via URL hash
- **Data Privacy**: No PDP data stored beyond 30 days
- **Uptime SLA**: 99.9% (typical SaaS)

The system is designed to be **invisible** to the end user. They just click "Audit" and see results.
