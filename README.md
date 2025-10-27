# ekom-cli

AI-powered PDP (Product Detail Page) audit, fix, and simulation CLI for e-commerce.

## Features

- **Audit**: Analyze PDPs for AI/SEO discoverability and structured-data health
- **Fix**: Generate brand-safe rewrites for copy and JSON-LD
- **Simulate**: Test AI-answer visibility on buying-intent queries
- **Multi-Platform**: Works with Shopify, WooCommerce, BigCommerce, Magento, and more (see [Platform Compatibility](PLATFORM_COMPATIBILITY.md))

## Installation

```bash
npm install -g ekom-cli
```

Or run directly with npx:

```bash
npx ekom-cli audit <url>
```

## Prerequisites

Set your Anthropic API key:

```bash
export ANTHROPIC_API_KEY="your-key-here"
```

## Usage

### Audit Command

Audit a single PDP:

```bash
npx ekom-cli audit https://example.com/product \
  --brand "Acme" \
  --category "watches" \
  --voice "confident, helpful"
```

Audit multiple URLs from a file:

```bash
npx ekom-cli audit --file urls.txt \
  --brand "Acme" \
  --category "outdoor-gear"
```

**Output:** `reports/acme/watches/audit_2025-10-27T18-19-54.json` with:
- AI Discoverability Score (0-100)
- **Demand Prediction Score (0-100)** - NEW!
- Stockout risk level (low/medium/high)
- Predicted velocity increase
- Issues and recommended actions

### Fix Command

Generate fixes for a PDP:

```bash
npx ekom-cli fix https://example.com/product \
  --brand "Acme" \
  --category "watches" \
  --voice "confident, helpful"
```

**Output:**
- `reports/acme/watches/fix_2025-10-27T18-21-27.json` with rewrites and JSON-LD patches
- `reports/acme/watches/diff_2025-10-27T18-21-27.md` human-readable diff

### Simulate Command

Simulate AI visibility on queries:

```bash
npx ekom-cli simulate https://example.com/product \
  --brand "Acme" \
  --category "watches" \
  --queries "best merino tshirt 2025" \
  --queries "odor resistant hiking tee"
```

**Output:** `reports/acme/watches/simulation_2025-10-27T18-21-54.json` with per-query results and summary.

### Organized Report Storage

All reports are automatically organized by brand and category with timestamps:

```
reports/
├── acme/
│   ├── watches/
│   │   ├── audit_2025-10-27T18-19-54.json
│   │   ├── fix_2025-10-27T18-21-27.json
│   │   └── diff_2025-10-27T18-21-27.md
│   └── apparel/
│       └── ...
└── bass-pro-shops/
    └── outdoor-gear/
        └── ...
```

See [ORGANIZED_REPORTS.md](ORGANIZED_REPORTS.md) for full details.

## Options

| Flag | Description | Default |
|------|-------------|---------|
| `--brand <name>` | Brand name for prompts | `"Unknown Brand"` |
| `--category <name>` | Product category (e.g., "watches", "apparel") | `"general"` |
| `--voice <tone>` | Brand voice/tone | `"professional and helpful"` |
| `--file <path>` | File with URLs (audit only) | - |
| `--export <path>` | Diff output filename (fix) | Auto-generated |
| `--report <path>` | Report output filename (simulate) | Auto-generated |
| `--queries <queries...>` | Queries to simulate | - |

## Example Output

### Audit

```json
{
  "scores": {
    "schemaCompleteness": 65,
    "attributeCompleteness": 40,
    "duplicateRisk": 20,
    "thinContentRisk": 55,
    "aiCiteLikelihood": 70,
    "demandPrediction": 68,
    "stockoutRisk": "medium"
  },
  "issues": [
    {
      "id": "missing_gtin",
      "severity": "high",
      "why": "Product lacks GTIN which is critical for product matching"
    }
  ],
  "extracted": {
    "currentTitle": "Men's T-Shirt",
    "keyAttributesMissing": ["gtin", "material", "mpn"],
    "currentJSONLDTypes": ["Product"]
  },
  "demandInsights": {
    "predictedVelocity": "+54%",
    "riskLevel": "medium",
    "reasoning": "Good AI visibility + trending category",
    "recommendation": "Watch for demand changes. Keep safety stock available and monitor AI mentions.",
    "inventoryRecommendation": {
      "currentStock": 45,
      "recommendedSafetyStock": 89,
      "unitsNeeded": 44,
      "reorderPoint": 36,
      "leadTimeBuffer": 14
    },
    "demandDrivers": [
      {
        "factor": "High AI mention frequency",
        "impact": "+14%",
        "detected": true
      },
      {
        "factor": "Trending category: Watches",
        "impact": "+20%",
        "detected": true
      }
    ],
    "timeline": {
      "next7Days": "+12%",
      "next30Days": "+40%"
    }
  },
  "nextBestActions": [
    {
      "action": "add_attribute",
      "field": "material",
      "suggest": "100% merino wool"
    }
  ]
}
```

#### Understanding Demand Prediction

- **🔴 High Risk (75+)**: Product likely to see demand spike. Monitor inventory closely.
- **🟡 Medium Risk (50-75)**: Watch for changes. Keep safety stock available.
- **🟢 Low Risk (<50)**: Standard inventory management.

#### Enhanced Demand Features

**Inventory Recommendations:**
- Calculates optimal safety stock based on predicted velocity
- Provides reorder point to prevent stockouts
- Adjusts lead time buffer based on risk level (7-21 days)

**Demand Drivers:**
- Identifies specific factors contributing to demand
- Quantifies impact of each driver (e.g., "+14% from AI mentions")
- Flags potential competitor stockout spillover (⚠️)

**Timeline Predictions:**
- Short-term forecast (next 7 days)
- Medium-term forecast (next 30 days)
- Peak risk window identification during seasonal periods

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run locally
node dist/index.js audit <url>
```

## License

MIT
