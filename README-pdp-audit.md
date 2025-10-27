# PDP Atlas-Readiness Audit CLI

Simple command-line tool to audit product detail pages (PDPs) for LLM/agent readiness in the age of ChatGPT Atlas and AI-native browsers.

## What it does

Crawls your product catalog and scores each PDP across 6 critical categories:

- **Identity** (20%): GTIN, brand, SKU identifiers
- **Commercials** (25%): Price, availability, shipping, returns
- **Comparison** (20%): Dimensions, materials, specs, variants
- **Social Proof** (15%): Ratings, reviews
- **Trust** (10%): Warranties, certifications, policy links
- **Freshness** (10%): Update timestamps, price validity

Each page gets a 0-100 score and letter grade (A-F), plus a detailed issue list.

## Installation

```bash
# Install dependencies
pip install requests beautifulsoup4 extruct lxml

# Make executable (optional)
chmod +x pdp-audit.py
```

## Quick Start

```bash
# Scan site (auto-detects sitemap)
python pdp-audit.py https://yourstore.com

# Scan first 20 products
python pdp-audit.py https://yourstore.com --max-pages 20

# Use specific sitemap
python pdp-audit.py https://yourstore.com --sitemap https://yourstore.com/sitemap_products.xml

# Scan from URL list
python pdp-audit.py https://yourstore.com --urls my-products.txt

# Export to JSON
python pdp-audit.py https://yourstore.com --format json --output report.json

# Export to CSV for spreadsheet analysis
python pdp-audit.py https://yourstore.com --format csv --output report.csv
```

## Sample Output

```
================================================================================
PDP ATLAS-READINESS AUDIT REPORT
================================================================================
Scanned: 25 pages
Timestamp: 2025-10-21T14:23:11.234567

Average Score: 67.3/100
Grade Distribution: {'A': 3, 'B': 8, 'C': 10, 'D': 3, 'F': 1}

Category Averages:
  identity         82.0/100 (weight: 20%)
  commercials      61.2/100 (weight: 25%)
  comparison       58.4/100 (weight: 20%)
  social_proof     73.6/100 (weight: 15%)
  trust            45.0/100 (weight: 10%)
  freshness        38.8/100 (weight: 10%)

Top Issues:
  [ 22]  88.0% - Missing shippingDetails schema
  [ 21]  84.0% - Missing returnPolicy schema
  [ 18]  72.0% - Missing dateModified in schema
  [ 15]  60.0% - Missing physical attributes (dimensions, material, color)
  [ 12]  48.0% - No variant information found
  [  8]  32.0% - Missing GTIN/MPN/SKU identifiers
  [  7]  28.0% - No visible policy links found

Individual Pages:
  [A]  94.5 - https://yourstore.com/products/premium-running-shoe
  [A]  92.3 - https://yourstore.com/products/trail-hiking-boot
  [B]  87.1 - https://yourstore.com/products/casual-sneaker
  ...
```

## What the Scores Mean

- **90-100 (A)**: Atlas-ready. Rich structured data, agent will cite confidently.
- **80-89 (B)**: Solid. Minor gaps in comparison or trust signals.
- **70-79 (C)**: Functional but weak. Missing key attributes or policies.
- **60-69 (D)**: Risky. Agents may skip or cite competitors instead.
- **0-59 (F)**: Invisible. Lacks basics; will not surface in agentic flows.

## Integration Ideas

### 1. CI/CD Pipeline Check
```bash
# Fail build if average score drops below 75
python pdp-audit.py https://staging.yourstore.com --format json > audit.json
SCORE=$(jq '[.[] | .total] | add / length' audit.json)
if (( $(echo "$SCORE < 75" | bc -l) )); then
  echo "PDP quality regression detected!"
  exit 1
fi
```

### 2. Weekly Monitoring
```bash
# Cron job to track score trends
0 2 * * 1 python pdp-audit.py https://yourstore.com --format csv >> weekly-audit.csv
```

### 3. Pre-Launch Checklist
```bash
# Audit new category before publishing
python pdp-audit.py https://yourstore.com --urls new-outdoor-gear.txt --format console
```

## Output Formats

### Console (default)
Human-readable summary with grades, top issues, and individual scores.

### JSON
```json
[
  {
    "url": "https://yourstore.com/products/shoe",
    "timestamp": "2025-10-21T14:23:11.234567",
    "total": 87.5,
    "grade": "B",
    "categories": {
      "identity": 100,
      "commercials": 75,
      "comparison": 80,
      "social_proof": 90,
      "trust": 50,
      "freshness": 60
    },
    "issues": [
      "Missing shippingDetails schema",
      "No visible policy links found"
    ]
  }
]
```

### CSV
Spreadsheet-ready with columns: `url`, `grade`, `total`, `cat_identity`, `cat_commercials`, `cat_comparison`, `cat_social_proof`, `cat_trust`, `cat_freshness`, `issues`.

## Scoring Logic Details

### Identity (20%)
- Product name in schema (30 pts)
- Brand in schema (30 pts)
- GTIN/MPN/SKU present (40 pts)

### Commercials (25%)
- Price/lowPrice in offers (25 pts)
- priceCurrency (10 pts)
- Availability status (25 pts)
- shippingDetails schema (20 pts)
- returnPolicy schema (20 pts)

### Comparison (20%)
- Physical properties: width, height, depth, weight, material, color (60 pts, 15 pts each up to 4)
- additionalProperty or category (20 pts)
- Variant info (variesBy/hasVariant) (20 pts)

### Social Proof (15%)
- aggregateRating with ratingValue + reviewCount (60 pts)
- Review schema present (40 pts)

### Trust (10%)
- Warranty schema (40 pts)
- Certification schema (30 pts)
- Visible policy links (return/shipping/warranty) (30 pts)

### Freshness (10%)
- dateModified or releaseDate in schema (50 pts)
- Meta modified_time tags (30 pts)
- priceValidUntil in offers (20 pts)

## Roadmap / Next Steps

- [ ] Add feed-vs-PDP drift detection (compare Merchant Center feed to live PDP)
- [ ] Track changes over time (diff mode: `--compare-to previous-audit.json`)
- [ ] Plugin system for platform-specific rules (Shopify, WooCommerce, BigCommerce)
- [ ] Atlas-specific citation tracking (once OpenAI exposes referrer/UA patterns)
- [ ] Synthetic "agent query" testing (send product Q&A to GPT, measure citation rate)

## Contributing

Built for EKOM's Atlas-readiness initiative. Contributions welcome:

- Add platform-specific validators
- Improve schema detection (Microdata, RDFa)
- Add visual regression checks (screenshots)
- Build dashboard UI

## License

MIT
