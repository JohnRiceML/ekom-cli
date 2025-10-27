# ekom-cli: Product Roadmap & Feature Expansion

## 📊 Market Validation

**Timing Confirmed**:
- ✅ AI-driven retail traffic up **1,300% in late 2024**
- ✅ AI-driven retail traffic up **1,200% by Feb 2025**
- ✅ 97% of e-commerce businesses implementing AI in 2024
- ✅ Inventory management = top AI priority for merchants

**Core Problem Validated**: Merchants asking *"Will my product show up in ChatGPT answers?"* with no diagnostic tools available.

---

## 🎯 Current Product (v0.1.0)

### What We Have
- **Audit**: AI Discoverability Score (0-100)
- **Fix**: Brand-safe rewrites + structured data
- **Simulate**: Query cite likelihood testing

### Market Position
- ✅ First-to-market with AI cite likelihood scoring
- ✅ Production-ready MVP tested on real products
- ✅ $1M+ ARR potential with current feature set

### Gap Analysis
**Current**: Diagnostic tool for AI visibility
**Missing**: Actionable business intelligence beyond SEO

---

## 🚀 Feature Expansion: "AI Commerce Intelligence Suite"

### Vision
Transform from **audit tool** → **AI commerce intelligence platform**

**New Positioning**:
> "The only platform that predicts AI visibility, demand spikes, support needs, and pricing competitiveness—all in one audit."

---

## 📈 Phase 2 Features (Priority Ranked)

### 1. AI Demand Prediction Score 🥇 **HIGHEST PRIORITY**

#### The Problem
- Merchants struggle with demand forecasting (stockouts = lost revenue)
- AI mentions can trigger **sudden demand spikes** (viral effect)
- 70% of merchants report inventory challenges as top issue

#### The Solution
Add **"AI Demand Prediction Score"** to audit output:

```json
{
  "scores": {
    "aiCiteLikelihood": 85,
    "demandPrediction": 72,  // ← NEW
    "stockoutRisk": "high"    // ← NEW
  },
  "demandInsights": {
    "predictedVelocityIncrease": "+45%",
    "aiMentionTrend": "rising",
    "recommendedStockLevel": 350,
    "alertThreshold": 50
  }
}
```

#### How It Works

**Data Inputs**:
1. **AI Cite Likelihood** (from current audit)
2. **Historical sales patterns** (if EKOM provides)
3. **AI mention volume** (scrape Perplexity/ChatGPT results)
4. **Seasonal trends** (category-specific)
5. **Competitor visibility** (optional)

**Algorithm**:
```typescript
demandPrediction = (
  aiCiteLikelihood * 0.4 +         // AI visibility weight
  historicalTrend * 0.3 +           // Past performance
  aiMentionVolume * 0.2 +           // Current buzz
  seasonalFactor * 0.1              // Time of year
)

if (demandPrediction > 80 && currentStock < threshold) {
  alert = "STOCKOUT RISK: High AI visibility + low inventory"
}
```

**Output**:
- Demand prediction score (0-100)
- Recommended stock level
- Stockout risk alert (low/med/high)
- Velocity increase estimate (+X%)

#### Integration Path

**Week 1-2**: Add demand scoring logic
- Extend `AuditResult` schema with demand fields
- Build prediction algorithm (initial version)
- Test with historical data (if available)

**Week 3-4**: Add inventory alerts
- Webhook alerts for stockout risk
- Email/SMS notifications
- EKOM dashboard integration

**Week 5-6**: Refine with ML
- Train model on customer data
- A/B test prediction accuracy
- Iterate based on merchant feedback

#### Revenue Model
- **Pricing**: $0.02 per SKU per forecast
- **Customer base**: 500 merchants × 10K SKUs × 4 forecasts/year
- **New ARR**: 500 × 10,000 × 4 × $0.02 = **$400K**

#### Why This Wins
✅ **Solves critical merchant pain** (inventory = #1 issue)
✅ **Defensible moat** (combines AI visibility + demand prediction)
✅ **Easy integration** (builds on existing audit data)
✅ **High perceived value** (prevents stockouts = immediate ROI)

---

### 2. Support Readiness Score 🥈 **HIGH PRIORITY**

#### The Problem
- Cart abandonment = 70% (often due to unanswered questions)
- Support tickets are expensive ($15-50 per ticket)
- Poor product descriptions → more support burden
- 28% of consumers refuse chatbots (bad experiences)

#### The Solution
Add **"Support Readiness Score"** to audit output:

```json
{
  "scores": {
    "aiCiteLikelihood": 85,
    "supportReadiness": 60,     // ← NEW
    "faqCompleteness": 40        // ← NEW
  },
  "supportInsights": {
    "commonQuestions": [
      "Is this waterproof?",
      "What's the battery life?",
      "Does it work with iPhone?"
    ],
    "missingInfo": ["warranty", "return policy"],
    "generatedFAQ": [
      { "q": "Is this waterproof?", "a": "Yes, rated to 100m" }
    ],
    "estimatedTicketReduction": "35%"
  }
}
```

#### How It Works

**Data Inputs**:
1. **Product description** (from current extraction)
2. **Missing attributes** (from current audit)
3. **Category-specific questions** (database of common FAQs)
4. **AI query analysis** (what people ask AI about this category)

**Algorithm**:
```typescript
supportReadiness = (
  attributeCompleteness * 0.3 +    // More data = fewer questions
  faqCoverage * 0.3 +               // Explicit Q&A provided
  descriptionClarity * 0.2 +        // Clear writing = less confusion
  aiQueryCoverage * 0.2             // Answers AI-common questions
)

// Generate FAQ by analyzing:
commonQuestions = extractFromAI([
  "What do people ask about [category]?",
  "What are top 5 questions about [product]?"
])

autoGeneratedFAQ = buildFromAttributes(product)
```

**Output**:
- Support readiness score (0-100)
- List of common unanswered questions
- Auto-generated FAQ content
- Estimated ticket reduction

#### Integration Path

**Week 1-2**: Build question database
- Scrape common questions by category
- Create question templates
- Build FAQ generator

**Week 3-4**: Add to audit pipeline
- Extend `AuditResult` schema
- Generate FAQs during audit
- Test output quality

**Week 5-6**: EKOM integration
- Display "Support Readiness" in dashboard
- "Copy FAQ to product page" button
- Track ticket reduction (ROI)

#### Revenue Model
- **Pricing**: $0.01 per SKU (bundled with audit)
- **Customer base**: Same 500 merchants
- **New ARR**: 500 × 10,000 × 4 × $0.01 = **$200K**

#### Why This Wins
✅ **Immediate ROI** (reduced support costs = hard savings)
✅ **Easy to measure** (tickets before vs after)
✅ **Low integration cost** (2-week add-on)
✅ **Viral effect** (merchants share "this cut our tickets 35%")

---

### 3. Price Competitiveness Score 🥉 **MEDIUM PRIORITY**

#### The Problem
- Merchants struggle with competitive pricing
- AI platforms prioritize "best value" products
- Price is often the #1 ranking factor in AI answers
- Manual price monitoring is time-consuming

#### The Solution
Add **"Price Competitiveness Score"** to audit output:

```json
{
  "scores": {
    "aiCiteLikelihood": 85,
    "priceCompetitiveness": 55,  // ← NEW
    "valuePerception": 70         // ← NEW
  },
  "pricingInsights": {
    "yourPrice": 49.99,
    "aiAveragePrice": 44.99,
    "competitorRange": [39.99, 59.99],
    "recommendedPrice": 47.99,
    "aiValueRanking": "3 of 5",
    "priceAlerts": [
      "Competitor XYZ lowered price to $42.99 (cited more often)"
    ]
  }
}
```

#### How It Works

**Data Inputs**:
1. **Your price** (from product page extraction)
2. **AI-cited competitor prices** (scrape AI results for query)
3. **Category average** (database of prices by category)
4. **Value perception** (price relative to features/quality)

**Algorithm**:
```typescript
priceCompetitiveness = (
  priceRelativeToAverage * 0.4 +   // Are you cheap or expensive?
  aiCiteFrequency * 0.3 +           // Do AI platforms cite you?
  valuePerception * 0.2 +           // Price vs features
  competitorMovement * 0.1          // Recent competitor changes
)

// Alert if competitor gets more AI cites due to pricing
if (competitor.price < yourPrice && competitor.aiCites > yourCites) {
  alert = "Competitor cited more often (lower price)"
}
```

**Output**:
- Price competitiveness score (0-100)
- Competitor price range
- Recommended price (for max AI visibility)
- Price movement alerts

#### Integration Path

**Week 1-2**: Build price scraper
- Extract competitor prices from AI results
- Build category price database
- Create price tracking system

**Week 3-4**: Add to audit pipeline
- Extend `AuditResult` schema
- Compare prices during audit
- Generate recommendations

**Week 5-6**: Add monitoring
- Daily price checks (background jobs)
- Alert on competitor changes
- Historical price tracking

#### Revenue Model
- **Pricing**: $0.01 per SKU (bundled)
- **Customer base**: Same 500 merchants
- **New ARR**: 500 × 10,000 × 4 × $0.01 = **$200K**

#### Why This Wins
✅ **Competitive intelligence** (know what competitors are doing)
✅ **Actionable insights** (specific price recommendations)
✅ **Real-time alerts** (react to market changes)
✅ **Sticky feature** (merchants check daily)

---

## 📦 Bundled Product: "AI Commerce Intelligence Suite"

### Package Tiers

#### **Basic** ($0.05 per audit)
- AI Discoverability Score
- Fix suggestions
- Query simulation
- *(Current MVP)*

#### **Pro** ($0.07 per audit) 🔥 **RECOMMENDED**
- Everything in Basic
- **+ Demand Prediction Score**
- **+ Stockout risk alerts**
- *(Highest ROI tier)*

#### **Premium** ($0.09 per audit)
- Everything in Pro
- **+ Support Readiness Score**
- **+ Auto-generated FAQs**
- **+ Price Competitiveness Score**
- **+ Daily price monitoring**
- *(Full intelligence suite)*

### New ARR Calculation

| Tier | Price/Audit | % Customers | SKUs | Audits/Yr | Revenue |
|------|-------------|-------------|------|-----------|---------|
| Basic | $0.05 | 30% (150) | 10,000 | 4 | $300K |
| Pro | $0.07 | 50% (250) | 10,000 | 4 | $700K |
| Premium | $0.09 | 20% (100) | 10,000 | 4 | $360K |
| **Total** | - | **500** | - | - | **$1.36M** |

**Upsell Potential**:
- Basic → Pro: +40% revenue
- Pro → Premium: +28% revenue
- Average: **$1.36M ARR** vs. $1M with Basic only

---

## 🗓️ Implementation Timeline

### Quarter 1 (Months 1-3): MVP + Demand Prediction

**Month 1**:
- ✅ Launch current MVP (Basic tier)
- ✅ Onboard first 10 pilot customers
- ✅ Gather feedback + validate pricing

**Month 2**:
- 🚧 Build Demand Prediction Score
- 🚧 Add inventory alert system
- 🚧 Test with pilot customers

**Month 3**:
- 🚧 Launch Pro tier (Basic + Demand)
- 🚧 Migrate 50% of customers to Pro
- 🚧 Measure stockout reduction

**Milestone**: **$500K ARR** by end of Q1

---

### Quarter 2 (Months 4-6): Support Readiness

**Month 4**:
- 🚧 Build Support Readiness Score
- 🚧 Create FAQ generator
- 🚧 Build question database (1,000+ common questions)

**Month 5**:
- 🚧 Beta test with Pro customers
- 🚧 Measure ticket reduction
- 🚧 Refine FAQ quality

**Month 6**:
- 🚧 Add to Pro tier (included)
- 🚧 Upsell existing customers
- 🚧 Case studies: "35% fewer support tickets"

**Milestone**: **$850K ARR** by end of Q2

---

### Quarter 3 (Months 7-9): Price Competitiveness

**Month 7**:
- 🚧 Build price scraper
- 🚧 Create price database
- 🚧 Add daily monitoring

**Month 8**:
- 🚧 Beta test Premium tier
- 🚧 Build alert system
- 🚧 Historical price tracking

**Month 9**:
- 🚧 Launch Premium tier
- 🚧 Migrate 20% to Premium
- 🚧 Full suite marketing push

**Milestone**: **$1.36M ARR** by end of Q3

---

### Quarter 4 (Months 10-12): Scale & Refine

**Month 10**:
- 🚧 ML model training (demand prediction)
- 🚧 A/B testing (price recommendations)
- 🚧 Performance optimization

**Month 11**:
- 🚧 Enterprise features (white-label, API)
- 🚧 Multi-user accounts
- 🚧 Advanced reporting

**Month 12**:
- 🚧 Launch v2.0
- 🚧 Expand to 1,000 customers
- 🚧 Prep for Series A

**Milestone**: **$2M+ ARR** by end of Q4

---

## 🎯 Go-to-Market Strategy

### Phase 1: MVP Validation (Current)
**Message**: "First AI Discoverability Score for E-commerce"
**Target**: EKOM customers (warm leads)
**Goal**: Prove core value ($1M ARR)

### Phase 2: Demand Prediction (Q1-Q2)
**Message**: "Prevent stockouts before they happen"
**Target**: Operations teams, inventory managers
**Goal**: Expand use case beyond SEO ($850K ARR)

### Phase 3: Full Suite (Q3-Q4)
**Message**: "AI Commerce Intelligence Platform"
**Target**: VP of E-commerce, CMOs
**Goal**: Platform play, lock-in customers ($1.36M+ ARR)

---

## 💡 Competitive Differentiation

### vs. Feedonomics
**Them**: Data feed optimization
**Us**: Data feed optimization **+ AI intelligence** (demand, support, pricing)

### vs. GoDataFeed
**Them**: Channel syndication
**Us**: Channel syndication **+ AI commerce insights**

### vs. Plytix (PIM)
**Them**: Product information management
**Us**: PIM **+ AI-powered business intelligence**

**Key Insight**: We're not just moving data, we're **predicting business outcomes**.

---

## 📊 Success Metrics by Feature

### 1. Demand Prediction Score
- **Accuracy**: 80%+ prediction accuracy (vs. actual sales)
- **ROI**: 25% reduction in stockouts
- **NPS**: +40 (merchants love avoiding stockouts)

### 2. Support Readiness Score
- **Ticket Reduction**: 30-40% fewer tickets
- **Cost Savings**: $5-15 per product (hard savings)
- **Adoption**: 70% of Pro customers use FAQs

### 3. Price Competitiveness Score
- **Alert Quality**: <5% false positives
- **Response Time**: Merchants adjust prices within 24 hours
- **Revenue Impact**: 5-10% GMV increase (better pricing)

---

## 🚧 Technical Implementation

### Architecture Changes

**Current** (Phase 1):
```
CLI → Anthropic API → JSON Output
```

**Phase 2** (Demand Prediction):
```
CLI → [Anthropic API + Demand ML Model] → Enhanced JSON
```

**Phase 3** (Full Suite):
```
CLI → [
  Anthropic API (audit/fix)
  + Demand ML Model
  + FAQ Generator
  + Price Scraper
  + Alert System
] → Comprehensive Report
```

### New Data Requirements

**Demand Prediction**:
- Historical sales data (from EKOM or merchant)
- Category benchmarks (industry averages)
- AI mention tracking (scrape Perplexity/ChatGPT)

**Support Readiness**:
- Common question database (1,000+ by category)
- FAQ templates
- Support ticket data (optional, for validation)

**Price Competitiveness**:
- Competitor price data (scrape AI results)
- Price history database
- Category price ranges

### Infrastructure Scaling

**Current**: CLI only (ephemeral)
**Phase 2**: API + PostgreSQL + Redis
**Phase 3**: API + PostgreSQL + Redis + ML models + scrapers

**Cost Impact**:
- Month 1-3: $0/mo (CLI only)
- Month 4-6: $90/mo (basic API)
- Month 7-9: $400/mo (full suite)
- Month 10-12: $1,000/mo (scale to 1,000 customers)

---

## 🎁 Quick Wins (Low-Hanging Fruit)

### 1. Add "Category Benchmarks" (Week 1)
Show merchants how they compare to category averages:
```json
{
  "categoryBenchmarks": {
    "yourScore": 70,
    "categoryAverage": 55,
    "topPerformer": 92
  }
}
```
**Value**: Social proof, competitive context
**Effort**: 1 week (build benchmark database)

### 2. Add "Improvement Tracking" (Week 2)
Compare current audit to previous audits:
```json
{
  "improvement": {
    "lastAudit": "2025-10-01",
    "scoreDelta": +15,
    "issuesFixed": 3
  }
}
```
**Value**: Show progress, prove ROI
**Effort**: 1 week (historical comparison logic)

### 3. Add "Competitor Analysis" (Week 3)
Show how competitors score:
```json
{
  "competitorAnalysis": {
    "competitors": [
      { "name": "Competitor A", "score": 85 },
      { "name": "Competitor B", "score": 62 }
    ],
    "yourRank": 2
  }
}
```
**Value**: Competitive intelligence
**Effort**: 2 weeks (scrape + audit competitors)

---

## 🏆 Final Recommendation

### Immediate Priorities (Next 90 Days)

1. **Week 1-2**: Add Category Benchmarks + Improvement Tracking
   - Quick wins to increase stickiness
   - No infrastructure changes needed

2. **Week 3-4**: Start Demand Prediction MVP
   - Highest ROI feature
   - Easiest to validate value

3. **Month 2**: Beta test with 10 pilot customers
   - Measure stockout reduction
   - Get testimonials

4. **Month 3**: Launch Pro tier ($0.07/audit)
   - Migrate 50% of customers
   - Hit $500K ARR milestone

### Strategic Vision (12 Months)

**Position ekom-cli as the "AI Commerce Intelligence Platform"**—the only tool that:
1. Predicts AI visibility
2. Forecasts demand spikes
3. Reduces support burden
4. Optimizes pricing

**Target**: $1.36M ARR by end of Year 1, $5M+ by Year 2

---

## 📞 Next Actions

1. **Validate with EKOM**: Do they have access to sales data for demand prediction?
2. **Build Demand Prediction MVP**: 2-week sprint
3. **Pilot with 10 customers**: Prove stockout reduction
4. **Launch Pro tier**: Upsell existing customers
5. **Iterate based on data**: Refine predictions with real results

**The opportunity is massive. Let's execute.** 🚀
