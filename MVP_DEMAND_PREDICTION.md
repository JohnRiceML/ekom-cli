# MVP: AI Demand Prediction Score

## 🎯 Goal

Add a **Demand Prediction Score** to the existing audit output that predicts inventory needs based on AI visibility patterns.

**Target**: Ship in **2 weeks** with minimal complexity.

---

## 📊 What Success Looks Like

### Before (Current)
```json
{
  "scores": {
    "aiCiteLikelihood": 85
  }
}
```

### After (MVP)
```json
{
  "scores": {
    "aiCiteLikelihood": 85,
    "demandPrediction": 72,        // NEW
    "stockoutRisk": "high"          // NEW
  },
  "demandInsights": {               // NEW SECTION
    "predictedVelocity": "+45%",
    "riskLevel": "high",
    "reasoning": "High AI visibility + trending category",
    "recommendation": "Monitor inventory closely"
  }
}
```

---

## 🔍 MVP Scope (Minimum Viable)

### What We're Building

**1. Simple Demand Score Algorithm** (No ML, pure heuristics)
- Input: AI Cite Likelihood Score (we already have this)
- Input: Product category (we already have this)
- Input: Basic trend detection (new: simple pattern matching)
- Output: Demand Prediction Score (0-100)

**2. Risk Assessment**
- Convert score to risk level (low/medium/high)
- Simple threshold-based logic

**3. Actionable Recommendation**
- Text explanation of the score
- One-line action recommendation

### What We're NOT Building (Save for v2)
- ❌ ML model training
- ❌ Historical sales data integration
- ❌ Real-time inventory tracking
- ❌ Automated alerts/webhooks
- ❌ Category-specific models
- ❌ Competitor demand analysis

---

## 🛠️ Technical Implementation

### Algorithm (Heuristic-Based)

```typescript
// src/scoring/demand.ts

export interface DemandPredictionInput {
  aiCiteLikelihood: number;        // 0-100 (from existing audit)
  category: string;                // e.g., "watches", "apparel"
  productAge?: number;             // days since product launched (optional)
  seasonalFactor?: number;         // 0-100 (optional)
}

export interface DemandPredictionResult {
  demandPrediction: number;        // 0-100
  stockoutRisk: 'low' | 'medium' | 'high';
  predictedVelocity: string;       // e.g., "+45%"
  riskLevel: 'low' | 'medium' | 'high';
  reasoning: string;
  recommendation: string;
}

export function calculateDemandPrediction(
  input: DemandPredictionInput
): DemandPredictionResult {
  const {
    aiCiteLikelihood,
    category,
    productAge = 365,
    seasonalFactor = 50
  } = input;

  // Base score = AI visibility (most important factor)
  let score = aiCiteLikelihood * 0.6;

  // Category multiplier (some categories are more volatile)
  const categoryMultipliers: Record<string, number> = {
    'electronics': 1.3,      // High demand spikes
    'watches': 1.2,
    'apparel': 1.1,
    'beauty': 1.2,
    'toys': 1.4,             // Extreme spikes (viral products)
    'home-goods': 0.9,       // More stable
    'furniture': 0.8,        // Very stable
    'default': 1.0
  };

  const multiplier = categoryMultipliers[category] || categoryMultipliers['default'];
  score *= multiplier;

  // Newness factor (new products can spike faster)
  if (productAge < 30) {
    score *= 1.2;  // New product = higher volatility
  } else if (productAge > 365) {
    score *= 0.9;  // Mature product = more stable
  }

  // Seasonal adjustment
  score += (seasonalFactor - 50) * 0.3;  // Max ±15 points

  // Cap at 100
  score = Math.min(100, Math.max(0, score));

  // Determine risk level
  let stockoutRisk: 'low' | 'medium' | 'high';
  if (score >= 75) {
    stockoutRisk = 'high';
  } else if (score >= 50) {
    stockoutRisk = 'medium';
  } else {
    stockoutRisk = 'low';
  }

  // Calculate predicted velocity increase
  const velocityIncrease = Math.round((score / 100) * 80); // 0-80% range
  const predictedVelocity = velocityIncrease > 0
    ? `+${velocityIncrease}%`
    : 'stable';

  // Generate reasoning
  const reasoning = generateReasoning({
    aiCiteLikelihood,
    category,
    score,
    productAge
  });

  // Generate recommendation
  const recommendation = generateRecommendation(stockoutRisk, score);

  return {
    demandPrediction: Math.round(score),
    stockoutRisk,
    predictedVelocity,
    riskLevel: stockoutRisk,
    reasoning,
    recommendation
  };
}

function generateReasoning(params: {
  aiCiteLikelihood: number;
  category: string;
  score: number;
  productAge: number;
}): string {
  const { aiCiteLikelihood, category, score, productAge } = params;

  const factors: string[] = [];

  if (aiCiteLikelihood >= 80) {
    factors.push('High AI visibility');
  } else if (aiCiteLikelihood >= 60) {
    factors.push('Good AI visibility');
  }

  if (category === 'electronics' || category === 'toys') {
    factors.push('volatile category');
  }

  if (productAge < 30) {
    factors.push('new product launch');
  }

  if (score >= 75) {
    factors.push('potential viral effect');
  }

  return factors.length > 0
    ? factors.join(' + ')
    : 'Standard demand pattern';
}

function generateRecommendation(
  risk: 'low' | 'medium' | 'high',
  score: number
): string {
  if (risk === 'high') {
    return 'Monitor inventory closely. Consider increasing stock levels by 30-50%.';
  } else if (risk === 'medium') {
    return 'Watch for demand changes. Keep safety stock available.';
  } else {
    return 'Standard inventory management recommended.';
  }
}
```

### Integration into Audit Command

```typescript
// src/commands/audit.ts

import { calculateDemandPrediction } from '../scoring/demand.js';

// Inside auditCommand function, after getting AI audit results:

const auditResult = AuditResultSchema.parse(parsed);

// NEW: Calculate demand prediction
const demandPrediction = calculateDemandPrediction({
  aiCiteLikelihood: auditResult.scores.aiCiteLikelihood,
  category: options.category || 'general',
  // productAge: Could extract from metadata if available
});

// NEW: Extend audit result
const enhancedResult = {
  ...auditResult,
  scores: {
    ...auditResult.scores,
    demandPrediction: demandPrediction.demandPrediction,
    stockoutRisk: demandPrediction.stockoutRisk
  },
  demandInsights: {
    predictedVelocity: demandPrediction.predictedVelocity,
    riskLevel: demandPrediction.riskLevel,
    reasoning: demandPrediction.reasoning,
    recommendation: demandPrediction.recommendation
  }
};

results.push({ ...enhancedResult, url });
```

### Update Schemas

```typescript
// src/schemas.ts

export const DemandInsightsSchema = z.object({
  predictedVelocity: z.string(),
  riskLevel: z.enum(['low', 'medium', 'high']),
  reasoning: z.string(),
  recommendation: z.string(),
});

export const AuditScoresSchema = z.object({
  schemaCompleteness: z.number().min(0).max(100),
  attributeCompleteness: z.number().min(0).max(100),
  duplicateRisk: z.number().min(0).max(100),
  thinContentRisk: z.number().min(0).max(100),
  aiCiteLikelihood: z.number().min(0).max(100),
  demandPrediction: z.number().min(0).max(100).optional(),  // NEW
  stockoutRisk: z.enum(['low', 'medium', 'high']).optional(), // NEW
});

export const AuditResultSchema = z.object({
  scores: AuditScoresSchema,
  issues: z.array(IssueSchema),
  extracted: AuditExtractedSchema,
  nextBestActions: z.array(NextBestActionSchema),
  demandInsights: DemandInsightsSchema.optional(),  // NEW
});
```

---

## 📁 File Structure

### New Files
```
src/
├── scoring/
│   └── demand.ts          # NEW: Demand prediction logic
└── scoring/
    └── demand.test.ts     # NEW: Unit tests (optional for MVP)
```

### Modified Files
```
src/
├── commands/
│   └── audit.ts           # MODIFIED: Add demand calculation
└── schemas.ts             # MODIFIED: Add demand schemas
```

---

## 🧪 Testing Strategy

### Manual Testing

```bash
# Test 1: High AI visibility product (should predict high demand)
npm run build
node dist/index.js audit "https://amazon.com/watch" \
  --brand "Amazon" \
  --category "electronics"

# Expected output:
# demandPrediction: 85+
# stockoutRisk: "high"
# reasoning: "High AI visibility + electronics category + potential viral effect"

# Test 2: Low AI visibility product (should predict low demand)
node dist/index.js audit "https://example.com/furniture" \
  --brand "Example" \
  --category "furniture"

# Expected output:
# demandPrediction: 40-
# stockoutRisk: "low"
# reasoning: "Standard demand pattern"
```

### Validation Criteria

✅ **Demand score increases with AI cite likelihood**
✅ **Electronics/toys score higher than furniture**
✅ **Risk level correctly maps to score (75+ = high, 50-75 = medium, <50 = low)**
✅ **Reasoning makes sense to humans**
✅ **Recommendation is actionable**

---

## 📊 Example Outputs

### Example 1: High-Risk Product

```json
{
  "url": "https://amazon.com/viral-watch",
  "scores": {
    "aiCiteLikelihood": 90,
    "demandPrediction": 88,
    "stockoutRisk": "high"
  },
  "demandInsights": {
    "predictedVelocity": "+70%",
    "riskLevel": "high",
    "reasoning": "High AI visibility + watches category + potential viral effect",
    "recommendation": "Monitor inventory closely. Consider increasing stock levels by 30-50%."
  }
}
```

### Example 2: Medium-Risk Product

```json
{
  "url": "https://example.com/apparel",
  "scores": {
    "aiCiteLikelihood": 65,
    "demandPrediction": 58,
    "stockoutRisk": "medium"
  },
  "demandInsights": {
    "predictedVelocity": "+46%",
    "riskLevel": "medium",
    "reasoning": "Good AI visibility + apparel category",
    "recommendation": "Watch for demand changes. Keep safety stock available."
  }
}
```

### Example 3: Low-Risk Product

```json
{
  "url": "https://example.com/couch",
  "scores": {
    "aiCiteLikelihood": 45,
    "demandPrediction": 36,
    "stockoutRisk": "low"
  },
  "demandInsights": {
    "predictedVelocity": "+29%",
    "riskLevel": "low",
    "reasoning": "Standard demand pattern",
    "recommendation": "Standard inventory management recommended."
  }
}
```

---

## 📅 2-Week Implementation Plan

### Week 1: Build Core Logic

**Day 1-2**: Setup
- Create `src/scoring/demand.ts`
- Implement `calculateDemandPrediction()` function
- Add category multipliers

**Day 3-4**: Integration
- Modify `src/commands/audit.ts`
- Update `src/schemas.ts`
- Wire up demand calculation

**Day 5**: Testing
- Manual testing with 10+ products
- Validate outputs make sense
- Adjust thresholds if needed

### Week 2: Polish & Ship

**Day 6-7**: Refinement
- Improve reasoning text
- Add more category multipliers
- Edge case handling

**Day 8-9**: Documentation
- Update README with demand prediction
- Add examples to EXAMPLE_WORKFLOW.md
- Update CLI help text

**Day 10**: Ship MVP
- Build and test
- Deploy to production
- Announce to pilot customers

---

## 💰 Pricing (MVP)

### Option A: Include Free (Build Trust)
- Add demand prediction to Basic tier ($0.05)
- Use as differentiator to acquire customers
- Upsell to Pro later with advanced features

### Option B: New Pro Tier ($0.07)
- Basic: Audit + Fix + Simulate ($0.05)
- Pro: Basic + Demand Prediction ($0.07)
- Charge $0.02 more per audit

**Recommendation for MVP**: **Option A (free)**
- Proves value before charging
- Gets customers hooked on feature
- Collect feedback/data for v2
- Easier to upsell later ("Want more accurate predictions? Upgrade to Pro with ML models")

---

## 🎯 Success Metrics

### Week 1 (Internal)
- ✅ Demand score correlates with AI cite likelihood
- ✅ Risk levels make intuitive sense
- ✅ Zero crashes/errors in testing

### Week 2 (Pilot Customers)
- ✅ 10 customers test the feature
- ✅ Qualitative feedback: "This is useful"
- ✅ No major bugs reported

### Month 1 (Validation)
- ✅ Merchants act on high-risk alerts
- ✅ At least 1 merchant avoids stockout (testimonial)
- ✅ Feature used in 80%+ of audits

---

## 🚀 V2 Features (Post-MVP)

Once MVP is validated, add:

1. **Historical Data Integration** (Week 3-4)
   - Ingest actual sales data from EKOM
   - Compare predictions vs. actual sales
   - Improve accuracy to 80%+

2. **ML Model** (Month 2)
   - Train on historical patterns
   - Category-specific models
   - Accuracy improves to 85%+

3. **Real-Time Alerts** (Month 3)
   - Webhook/email when risk changes
   - Daily monitoring jobs
   - "Your product just went viral on ChatGPT"

4. **Inventory Recommendations** (Month 4)
   - "Order 350 units by Friday"
   - Integrate with inventory systems
   - Auto-purchase orders (enterprise feature)

---

## 🎁 Quick Wins (Bonus Features)

### 1. Visual Risk Indicator (1 hour)
Add emoji/color coding in CLI output:
```
Demand Prediction: 88/100 🔴 HIGH RISK
Demand Prediction: 58/100 🟡 MEDIUM RISK
Demand Prediction: 36/100 🟢 LOW RISK
```

### 2. Comparison to Previous Audit (2 hours)
```json
{
  "demandInsights": {
    "current": 88,
    "previous": 72,
    "trend": "increasing ⬆️",
    "alert": "Demand risk increased +16 points since last audit"
  }
}
```

### 3. Category Insights (1 hour)
```json
{
  "demandInsights": {
    "categoryAverage": 65,
    "yourScore": 88,
    "percentile": "Top 10% in electronics"
  }
}
```

---

## 🔑 Key Decisions

### Decision 1: Scoring Transparency
**Question**: Should we show the math behind the score?

**Option A**: Black box (just show final score)
**Option B**: Show breakdown (AI 60% + Category 20% + Age 10% + Seasonal 10%)

**Recommendation**: **Option A for MVP** (simpler UX, avoid confusion)

### Decision 2: Category Taxonomy
**Question**: How many categories should we support?

**Option A**: 5-10 broad categories
**Option B**: 50+ specific categories

**Recommendation**: **Option A for MVP** (start with: electronics, apparel, beauty, home-goods, toys, furniture, watches, jewelry, sporting-goods, automotive)

### Decision 3: Pricing Strategy
**Question**: Free or paid?

**Recommendation**: **Free for MVP** (see "Pricing" section above)

---

## 📝 Documentation Updates

### README.md
Add section:
```markdown
### Demand Prediction (NEW)

The audit now includes a Demand Prediction Score that estimates inventory needs:

\`\`\`bash
ekom-cli audit "https://example.com/product" \
  --brand "Acme" \
  --category "electronics"

# Output includes:
# - demandPrediction: 88/100
# - stockoutRisk: "high"
# - recommendation: "Monitor inventory closely..."
\`\`\`
```

### QUICKSTART.md
Add example:
```markdown
### Understanding Demand Predictions

- **High Risk (75+)**: Product likely to see demand spike
- **Medium Risk (50-75)**: Watch for changes
- **Low Risk (<50)**: Standard inventory management
```

---

## 🚦 Go/No-Go Checklist

Before shipping MVP:

- [ ] Demand score calculated correctly
- [ ] Risk levels map properly (low/medium/high)
- [ ] Reasoning text is clear and actionable
- [ ] Recommendation is specific and helpful
- [ ] Category multipliers are reasonable
- [ ] Edge cases handled (missing category, etc.)
- [ ] Schema validation passes
- [ ] Manual testing on 10+ products
- [ ] Documentation updated
- [ ] No breaking changes to existing API

---

## 💡 MVP Philosophy

### What Makes This an MVP?

1. **No External Data**: Uses only what we already have (AI cite score + category)
2. **Simple Heuristics**: No ML, no training, no historical data
3. **Fast to Ship**: 2 weeks max
4. **Low Risk**: Doesn't break existing functionality
5. **Immediately Useful**: Merchants get value day 1
6. **Room to Grow**: Clear path to v2 with ML/data

### Why This Works

- ✅ **80% of value with 20% of effort** (Pareto principle)
- ✅ **Validates market need** before investing in ML
- ✅ **Collects data** for future improvements
- ✅ **Differentiates immediately** vs. competitors
- ✅ **Low cost** to implement and maintain

---

## 🎯 Summary

**What**: Add Demand Prediction Score to audit output
**How**: Simple heuristic algorithm (no ML)
**When**: Ship in 2 weeks
**Why**: #1 merchant pain point (inventory management)
**Value**: Prevent stockouts, prove ROI, differentiate vs. competitors
**Cost**: ~20 hours of dev time
**Risk**: Low (non-breaking change)
**Upside**: Foundation for $400K+ ARR feature

**Let's build it.** 🚀
