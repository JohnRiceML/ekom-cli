# Data Storage Strategy

## 🔍 Current State (MVP/CLI): 100% Ephemeral

### What Gets Stored
**Local filesystem only** - No database, no cloud storage.

```
ekom/
├── audit.json          ← Overwrites on each audit
├── fix.json            ← Overwrites on each fix
├── sim.json            ← Overwrites on each simulate
└── diff.md             ← Overwrites on each fix
```

### Data Lifecycle

```
┌─────────────────────────────────────────────────────┐
│  User runs: ekom-cli audit <url>                   │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  1. Fetch HTML (HTTP GET)                           │
│     → Stored in memory (Node.js Buffer)             │
│     → Discarded after parsing                       │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  2. Extract data (Cheerio)                          │
│     → JavaScript objects in RAM                     │
│     → Example:                                      │
│       {                                             │
│         title: "Product Title",                     │
│         metas: { description: "..." },              │
│         jsonld: [...]                               │
│       }                                             │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  3. Call Claude API                                 │
│     → Request sent to Anthropic                     │
│     → Response stored in memory                     │
│     → Anthropic stores on their side (their logs)   │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  4. Validate & Write to File                        │
│     → fs.writeFile('audit.json', ...)               │
│     → Overwrites existing file if present           │
│     → Persists on local disk                        │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  5. Process exits                                   │
│     → All in-memory data destroyed                  │
│     → Only audit.json remains                       │
└─────────────────────────────────────────────────────┘
```

### What Happens to the Data

| Data Type | Storage Location | Duration | Shared? |
|-----------|-----------------|----------|---------|
| **HTML Content** | Memory only | ~2 seconds | No |
| **Extracted Data** | Memory only | ~5 seconds | No |
| **Claude Prompts** | Anthropic's servers | 30 days (their policy) | No |
| **Claude Responses** | Memory → JSON file | Until next audit | No |
| **Audit Results** | `audit.json` (local) | Until deleted | No |
| **Fix Results** | `fix.json` (local) | Until deleted | No |
| **Simulation Results** | `sim.json` (local) | Until deleted | No |

### Key Characteristics

✅ **Privacy-First**: No data leaves your machine (except API calls to Anthropic)
✅ **No Tracking**: We don't know what URLs you audit
✅ **Stateless**: Each run is independent
❌ **No History**: Can't compare "before vs. after" audits
❌ **No Analytics**: Can't see trends across products
❌ **No Collaboration**: Can't share results with team

---

## 🗄️ Future State: Persistent Storage Strategy

### Phase 1: API Service (Weeks 1-2)

**Storage Stack:**
- **PostgreSQL** - Primary datastore
- **Redis** - Job queue + cache
- **S3** - HTML snapshots (optional)

#### Database Schema

```sql
-- Customers (EKOM merchants)
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  api_key TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  settings JSONB DEFAULT '{}'
);

-- Audit Jobs
CREATE TABLE audit_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id),
  url TEXT NOT NULL,
  brand TEXT,
  voice TEXT,
  status TEXT CHECK (status IN ('queued', 'processing', 'completed', 'failed')),

  -- Metadata from caller (e.g., EKOM product ID)
  external_metadata JSONB,

  -- Timing
  queued_at TIMESTAMP DEFAULT NOW(),
  started_at TIMESTAMP,
  completed_at TIMESTAMP,

  -- Cost tracking
  tokens_used INTEGER,
  api_cost_usd DECIMAL(10, 6),

  -- Error handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,

  INDEX idx_customer_id (customer_id),
  INDEX idx_status (status),
  INDEX idx_created_at (queued_at)
);

-- Audit Results
CREATE TABLE audit_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES audit_jobs(id) ON DELETE CASCADE,

  -- Scores
  schema_completeness INTEGER CHECK (schema_completeness BETWEEN 0 AND 100),
  attribute_completeness INTEGER CHECK (attribute_completeness BETWEEN 0 AND 100),
  duplicate_risk INTEGER CHECK (duplicate_risk BETWEEN 0 AND 100),
  thin_content_risk INTEGER CHECK (thin_content_risk BETWEEN 0 AND 100),
  ai_cite_likelihood INTEGER CHECK (ai_cite_likelihood BETWEEN 0 AND 100),

  -- Issues (JSONB for flexibility)
  issues JSONB NOT NULL DEFAULT '[]',

  -- Suggested fixes
  suggested_fixes JSONB NOT NULL DEFAULT '{}',

  -- Extracted current state
  current_state JSONB NOT NULL DEFAULT '{}',

  created_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_job_id (job_id),
  INDEX idx_ai_cite_likelihood (ai_cite_likelihood)
);

-- Product History (track changes over time)
CREATE TABLE product_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id),
  product_url TEXT NOT NULL,

  -- Track changes
  audit_result_id UUID REFERENCES audit_results(id),
  ai_cite_likelihood INTEGER,
  issues_count INTEGER,

  -- Snapshot of the page
  html_snapshot_url TEXT, -- S3 URL if enabled

  created_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_customer_product (customer_id, product_url),
  INDEX idx_created_at (created_at)
);

-- Applied Fixes (track what was actually implemented)
CREATE TABLE applied_fixes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_result_id UUID REFERENCES audit_results(id),
  customer_id UUID REFERENCES customers(id),

  applied_by TEXT, -- User ID or 'auto'
  applied_at TIMESTAMP DEFAULT NOW(),

  -- What was applied
  changes_applied JSONB NOT NULL,

  -- Outcome tracking
  before_score INTEGER,
  after_score INTEGER, -- From next audit

  INDEX idx_customer_id (customer_id),
  INDEX idx_applied_at (applied_at)
);

-- Simulations
CREATE TABLE simulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id),
  product_url TEXT NOT NULL,

  queries TEXT[] NOT NULL,
  results JSONB NOT NULL,
  overall_cite_likelihood INTEGER,

  created_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_customer_url (customer_id, product_url)
);
```

#### Redis Storage

```
Key Pattern                          | Type   | TTL     | Purpose
-------------------------------------|--------|---------|------------------
job:{job_id}                         | Hash   | 7 days  | Job metadata
queue:audit                          | List   | -       | BullMQ job queue
cache:html:{url_hash}                | String | 1 hour  | Cached HTML
cache:audit:{url_hash}:{brand_hash}  | String | 24 hrs  | Cached audit results
rate_limit:{customer_id}             | String | 1 min   | Rate limiting
```

#### S3 Storage (Optional)

```
s3://ekom-cli-snapshots/
  └── {customer_id}/
      └── {year}/{month}/{day}/
          └── {job_id}/
              ├── page.html           ← Full HTML snapshot
              ├── screenshot.png      ← Optional: Playwright screenshot
              └── extracted.json      ← Extracted data
```

**Retention Policy**: 30 days, then auto-delete (lifecycle rule)

---

## 📊 Data Flow: Persistent Version

```
┌──────────────────────────────────────────────────────┐
│  POST /api/v1/audit                                  │
│  { url: "...", brand: "..." }                        │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  1. Create audit_job record (PostgreSQL)             │
│     INSERT INTO audit_jobs (...)                     │
│     → Returns job_id                                 │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  2. Add to BullMQ queue (Redis)                      │
│     LPUSH queue:audit {job_id}                       │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  3. Worker picks up job                              │
│     UPDATE audit_jobs SET status='processing'        │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  4. Check cache (Redis)                              │
│     GET cache:audit:{url_hash}:{brand_hash}          │
│     → Cache hit? Return cached result                │
│     → Cache miss? Continue...                        │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  5. Fetch & process (same as MVP)                    │
│     • Fetch HTML                                     │
│     • Extract data                                   │
│     • Call Claude                                    │
│     • Validate response                              │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  6. Store results (PostgreSQL)                       │
│     INSERT INTO audit_results (...)                  │
│     INSERT INTO product_audits (...)                 │
│     UPDATE audit_jobs SET status='completed'         │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  7. Cache result (Redis)                             │
│     SET cache:audit:{hash} {result} EX 86400         │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  8. Optional: Save snapshot (S3)                     │
│     PUT s3://.../job_id/page.html                    │
└──────────────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────────────┐
│  9. Send webhook callback                            │
│     POST {callback_url} with results                 │
└──────────────────────────────────────────────────────┘
```

---

## 🎯 Storage Benefits by Phase

### Current (CLI) - Ephemeral
✅ **Zero infrastructure cost**
✅ **Maximum privacy**
✅ **Simple deployment**
❌ No historical tracking
❌ No team collaboration
❌ No analytics

### Phase 1 (API) - PostgreSQL + Redis
✅ **Audit history**: Compare before/after
✅ **Caching**: 50% faster for re-audits
✅ **Analytics**: "70% of products missing GTINs"
✅ **Cost tracking**: Know API spend per customer
❌ Still no long-term snapshots

### Phase 2 (Platform) - Add S3
✅ **Compliance**: Prove what was on page at time X
✅ **Debugging**: "Why did the audit change?"
✅ **A/B Testing**: Compare original vs. fixed HTML
✅ **Legal**: Evidence for disputes

### Phase 3 (Enterprise) - Add Analytics DB
✅ **Benchmarking**: "Your score vs. industry avg"
✅ **Trends**: "Score improved 20% over 90 days"
✅ **Recommendations**: "Products like yours typically..."
✅ **ROI Tracking**: "Fixes drove 15% lift in cite rate"

---

## 💾 Storage Costs (Estimates)

### Current (MVP)
- **Storage**: $0/month (local disk only)
- **Backup**: None
- **Total**: **$0/month**

### Phase 1 (API Service - 100 customers)
- **PostgreSQL (RDS)**: $50/month (db.t3.medium)
- **Redis (ElastiCache)**: $30/month (cache.t3.micro)
- **Data Transfer**: $10/month
- **Total**: **~$90/month**

### Phase 2 (Platform - 500 customers)
- **PostgreSQL (RDS)**: $200/month (db.r6g.large)
- **Redis (ElastiCache)**: $100/month (cache.r6g.large)
- **S3 Storage**: $50/month (10TB at $0.023/GB)
- **Data Transfer**: $50/month
- **Total**: **~$400/month**

### Phase 3 (Enterprise - 5,000 customers)
- **PostgreSQL (RDS)**: $1,500/month (Multi-AZ, read replicas)
- **Redis (ElastiCache)**: $500/month (Cluster mode)
- **S3 Storage**: $500/month (100TB)
- **Analytics DB (ClickHouse)**: $800/month
- **Data Transfer**: $300/month
- **Total**: **~$3,600/month**

**Key Insight**: Storage is cheap. At 5,000 customers, it's only ~$0.72/customer/month.

---

## 🔐 Data Retention Policy

| Data Type | Retention | Why |
|-----------|-----------|-----|
| **Audit Results** | 2 years | Historical analysis, compliance |
| **HTML Snapshots** | 30 days | Debugging, dispute resolution |
| **Job Logs** | 90 days | Error tracking, SLA monitoring |
| **Redis Cache** | 24 hours | Performance optimization |
| **Claude API Logs** | N/A (Anthropic's) | We don't control this |
| **Applied Fixes** | Forever | ROI tracking, long-term trends |

### GDPR Compliance

```typescript
// Customer requests data deletion
DELETE FROM applied_fixes WHERE customer_id = ?;
DELETE FROM simulations WHERE customer_id = ?;
DELETE FROM product_audits WHERE customer_id = ?;
DELETE FROM audit_results WHERE job_id IN (
  SELECT id FROM audit_jobs WHERE customer_id = ?
);
DELETE FROM audit_jobs WHERE customer_id = ?;
DELETE FROM customers WHERE id = ?;

// Also delete S3 snapshots
s3.deleteObjects({
  Bucket: 'ekom-cli-snapshots',
  Delete: { Objects: [{ Key: `${customer_id}/*` }] }
});
```

---

## 🎯 Recommendation for EKOM Integration

### Immediate (MVP Demo)
**Keep it ephemeral** - No storage needed for proof-of-concept.

### Month 1-2 (Pilot with 3 customers)
**Add PostgreSQL + Redis** for:
- Historical tracking ("Your score improved from 70 → 90")
- Caching (faster re-audits)
- Analytics dashboard

### Month 3-6 (Production with 50+ customers)
**Add S3 snapshots** for:
- Compliance (some industries require audit trails)
- Debugging (when results seem wrong)

### Month 6+ (Scale to 500+ customers)
**Add analytics layer** for:
- Competitive benchmarking
- Trend analysis
- Predictive recommendations

---

## 📝 Current State: What You Can Do Today

Since the CLI is ephemeral, here's how to save audit history manually:

```bash
# Audit and save with timestamp
DATE=$(date +%Y%m%d_%H%M%S)
ekom-cli audit https://example.com/product --brand "Acme"
mv audit.json "audits/acme_product_${DATE}.json"

# Or save all outputs
mkdir -p audits/$DATE
ekom-cli audit https://example.com/product --brand "Acme"
cp audit.json audits/$DATE/
cp fix.json audits/$DATE/
cp sim.json audits/$DATE/
```

This gives you basic version control until we build the API service.

---

## 🔑 Summary

**Current State**: 100% ephemeral (local JSON files only)

**Why it's OK for MVP**:
- Proves the concept
- Zero infrastructure cost
- Maximum privacy

**When to add persistence**:
- Phase 1 (API): PostgreSQL + Redis
- Phase 2 (Platform): Add S3 snapshots
- Phase 3 (Enterprise): Add analytics DB

**Storage cost at scale**: ~$0.72/customer/month (negligible compared to AI API costs)

The ephemeral approach is perfect for the MVP. We add persistence when we need features like:
- Historical comparison
- Team collaboration
- Analytics/benchmarking
- Compliance audit trails
