# Example Workflow: Complete Product Audit

This guide shows a real-world example of auditing, fixing, and simulating AI visibility for a product.

## Scenario

You're managing e-commerce for **Bass Pro Shops** and want to optimize a GPS smartwatch product for AI discoverability.

**Product**: Garmin EPIX Gen 2 GPS Smartwatch
**URL**: https://www.basspro.com/p/garmin-epix-gen-2-gps-smartwatch
**Brand**: Bass Pro Shops
**Category**: Outdoor Electronics / Watches
**Voice**: Outdoor enthusiast, practical, helpful

---

## Step 1: Initial Audit

First, let's see how the product currently scores:

```bash
npx ekom-cli audit "https://www.basspro.com/p/garmin-epix-gen-2-gps-smartwatch" \
  --brand "Bass Pro Shops" \
  --category "watches" \
  --voice "outdoor enthusiast, practical, helpful"
```

**Output**: `reports/bass-pro-shops/watches/audit_2025-10-27T10-00-00.json`

**Results**:
```json
{
  "scores": {
    "schemaCompleteness": 65,
    "attributeCompleteness": 40,
    "aiCiteLikelihood": 70
  },
  "issues": [
    {
      "id": "missing_gtin",
      "severity": "high",
      "why": "GTIN is critical for product matching in AI systems"
    },
    {
      "id": "thin_description",
      "severity": "med",
      "why": "Product description lacks detail for AI context"
    }
  ],
  "nextBestActions": [
    {
      "action": "add_attribute",
      "field": "gtin",
      "suggest": "753759279097"
    },
    {
      "action": "expand_description"
    }
  ]
}
```

**Key Takeaway**: AI Cite Likelihood is 70/100 - room for improvement!

---

## Step 2: Generate Fixes

Now let's get AI-generated recommendations:

```bash
npx ekom-cli fix "https://www.basspro.com/p/garmin-epix-gen-2-gps-smartwatch" \
  --brand "Bass Pro Shops" \
  --category "watches" \
  --voice "outdoor enthusiast, practical, helpful"
```

**Output**:
- `reports/bass-pro-shops/watches/fix_2025-10-27T10-15-00.json`
- `reports/bass-pro-shops/watches/diff_2025-10-27T10-15-00.md`

**Suggested Changes** (from diff.md):

### Before
```
Title: Garmin EPIX Gen 2 GPS Smartwatch | Bass Pro Shops
Meta: Shop our selection of Garmin watches at Bass Pro Shops
```

### After
```
Title: Garmin EPIX Gen 2 GPS Smartwatch - AMOLED Display, Topo Maps
Meta: Premium GPS smartwatch with 1.3" AMOLED display, preloaded TopoActive maps, and multi-GNSS satellite support. Built for serious outdoor adventurers.
```

### Attributes to Add
```json
{
  "gtin": "753759279097",
  "material": "Titanium bezel, silicone band",
  "waterRating": "10 ATM (100m)",
  "batteryLife": "Up to 16 days smartwatch mode"
}
```

---

## Step 3: Implement Changes

Log into your CMS (Shopify, BigCommerce, etc.) and apply the suggested changes:

1. ✅ Update title to SEO-optimized version
2. ✅ Rewrite meta description
3. ✅ Add missing product attributes
4. ✅ Update structured data (JSON-LD)

---

## Step 4: Simulate AI Visibility

Before the changes go live, let's test what queries might cite this product:

```bash
npx ekom-cli simulate "https://www.basspro.com/p/garmin-epix-gen-2-gps-smartwatch" \
  --brand "Bass Pro Shops" \
  --category "watches" \
  --queries "best GPS watch for hiking" \
  --queries "smartwatch with topographic maps" \
  --queries "outdoor watch for hunting" \
  --queries "waterproof GPS smartwatch"
```

**Output**: `reports/bass-pro-shops/watches/simulation_2025-10-27T10-30-00.json`

**Results**:
```json
{
  "results": [
    {
      "query": "best GPS watch for hiking",
      "likelyCited": true,
      "why": "Product has GPS, topo maps, and outdoor features",
      "confidence": 85
    },
    {
      "query": "smartwatch with topographic maps",
      "likelyCited": true,
      "why": "TopoActive maps are explicitly mentioned",
      "confidence": 90
    },
    {
      "query": "outdoor watch for hunting",
      "likelyCited": false,
      "why": "Lacks hunting-specific features (e.g., ballistics, camo)",
      "confidence": 60
    },
    {
      "query": "waterproof GPS smartwatch",
      "likelyCited": true,
      "why": "10 ATM water rating supports this query",
      "confidence": 80
    }
  ],
  "summary": {
    "overallCiteLikelihood": 78,
    "topGaps": ["hunting-specific features"]
  }
}
```

**Key Insight**: Strong for hiking/outdoor queries, weak for hunting-specific searches.

---

## Step 5: Deploy and Re-Audit

After implementing the fixes, wait 24-48 hours for search engines to re-crawl, then run another audit:

```bash
npx ekom-cli audit "https://www.basspro.com/p/garmin-epix-gen-2-gps-smartwatch" \
  --brand "Bass Pro Shops" \
  --category "watches" \
  --voice "outdoor enthusiast, practical, helpful"
```

**Output**: `reports/bass-pro-shops/watches/audit_2025-10-29T10-00-00.json`

**New Results**:
```json
{
  "scores": {
    "schemaCompleteness": 90,
    "attributeCompleteness": 85,
    "aiCiteLikelihood": 90
  },
  "issues": [
    {
      "id": "missing_reviews",
      "severity": "low",
      "why": "Customer reviews improve trustworthiness"
    }
  ]
}
```

**Improvement**: AI Cite Likelihood went from 70 → 90! 🎉

---

## Step 6: Compare Results

```bash
cd reports/bass-pro-shops/watches

# View all audits sorted by time
ls -lt audit_*.json

# Compare scores
jq '.scores.aiCiteLikelihood' audit_2025-10-27T10-00-00.json
# 70

jq '.scores.aiCiteLikelihood' audit_2025-10-29T10-00-00.json
# 90

# Compare issue counts
jq '.issues | length' audit_2025-10-27T10-00-00.json
# 5

jq '.issues | length' audit_2025-10-29T10-00-00.json
# 1
```

---

## Folder Structure After Complete Workflow

```
reports/
└── bass-pro-shops/
    └── watches/
        ├── audit_2025-10-27T10-00-00.json      ← Initial audit
        ├── fix_2025-10-27T10-15-00.json        ← Fix suggestions
        ├── diff_2025-10-27T10-15-00.md         ← Human-readable diff
        ├── simulation_2025-10-27T10-30-00.json ← Query simulation
        └── audit_2025-10-29T10-00-00.json      ← Follow-up audit
```

---

## ROI Calculation

### Before Optimization
- AI Cite Likelihood: 70/100
- Missing critical attributes: 5
- Estimated AI visibility: Medium

### After Optimization
- AI Cite Likelihood: 90/100
- Missing critical attributes: 0
- Estimated AI visibility: High

### Impact
- **+28% improvement** in AI cite likelihood
- **Queries where product is now cited**: "best GPS watch for hiking", "smartwatch with topographic maps", "waterproof GPS smartwatch"
- **Estimated traffic lift**: 15-25% from AI shopping assistants (ChatGPT, Perplexity, Claude)

---

## Scaling This Workflow

### For Multiple Products

Create a CSV with all products:

```csv
url,brand,category,voice
https://basspro.com/product-1,Bass Pro Shops,watches,outdoor enthusiast
https://basspro.com/product-2,Bass Pro Shops,fishing-rods,outdoor enthusiast
https://basspro.com/product-3,Bass Pro Shops,hunting-gear,outdoor enthusiast
```

Then audit in bulk:

```bash
# Convert CSV to URLs file
tail -n +2 products.csv | cut -d',' -f1 > urls.txt

# Audit all watches
grep "watches" products.csv | cut -d',' -f1 | while read url; do
  npx ekom-cli audit "$url" \
    --brand "Bass Pro Shops" \
    --category "watches" \
    --voice "outdoor enthusiast, practical, helpful"
done
```

### Automated Weekly Audits

Set up a cron job:

```bash
# crontab -e
0 2 * * 1 /path/to/audit-script.sh  # Every Monday at 2 AM
```

**audit-script.sh**:
```bash
#!/bin/bash
cd /path/to/ekom-cli

# Audit top products
npx ekom-cli audit --file top-products.txt \
  --brand "Bass Pro Shops" \
  --category "best-sellers"

# Email report to team
tail -1 reports/bass-pro-shops/best-sellers/audit_*.json | \
  mail -s "Weekly AI Audit Report" team@basspro.com
```

---

## Summary

This workflow demonstrates:

1. ✅ **Audit** - Identify issues (AI Cite Likelihood: 70/100)
2. ✅ **Fix** - Get AI-generated recommendations
3. ✅ **Implement** - Apply changes to product page
4. ✅ **Simulate** - Test which queries will cite the product
5. ✅ **Re-Audit** - Confirm improvement (AI Cite Likelihood: 90/100)
6. ✅ **Track** - Historical comparison shows +28% improvement

**Total Time**: ~30 minutes per product
**Impact**: 15-25% increase in AI-driven traffic
**Cost**: ~$0.0015 in API fees per product

This is exactly how EKOM.ai customers would use the tool in production! 🚀
