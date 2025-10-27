# ekom-cli Quick Start Guide

## Setup

1. **Set your API key:**

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

Or create a `.env` file:

```bash
cp .env.example .env
# Edit .env and add your key
```

2. **Install dependencies:**

```bash
npm install
```

3. **Build the project:**

```bash
npm run build
```

## Try it out

### Test the CLI help

```bash
node dist/index.js --help
```

### Audit a product page

```bash
node dist/index.js audit https://www.patagonia.com/product/mens-capilene-cool-daily-shirt/45235.html \
  --brand "Patagonia" \
  --voice "sustainable, adventurous, authentic"
```

This will create `audit.json` with detailed analysis.

### Fix a product page

```bash
node dist/index.js fix https://www.patagonia.com/product/mens-capilene-cool-daily-shirt/45235.html \
  --brand "Patagonia" \
  --voice "sustainable, adventurous, authentic" \
  --export patagonia-diff.md
```

This will create:
- `fix.json` with AI-generated fixes
- `patagonia-diff.md` with human-readable diff

### Simulate AI visibility

```bash
node dist/index.js simulate https://www.patagonia.com/product/mens-capilene-cool-daily-shirt/45235.html \
  --brand "Patagonia" \
  --queries "best sustainable hiking shirt" \
  --queries "merino wool alternative shirt" \
  --queries "odor resistant technical tee" \
  --report patagonia-sim.json
```

This will create `patagonia-sim.json` with simulation results.

### Bulk audit

Create a file `urls.txt` with one URL per line, then:

```bash
node dist/index.js audit --file urls.txt --brand "Your Brand"
```

## Publishing to npm

1. Update `package.json` with your npm username
2. Login to npm: `npm login`
3. Publish: `npm publish`

Then anyone can use it via:

```bash
npx ekom-cli audit <url>
```

## Project Structure

```
ekom-cli/
├── src/
│   ├── index.ts              # CLI entry point
│   ├── http.ts               # HTTP fetching
│   ├── extract.ts            # HTML/JSON-LD extraction
│   ├── anthro.ts             # Anthropic API client
│   ├── prompts.ts            # Prompt builders
│   ├── schemas.ts            # Zod validation schemas
│   └── commands/
│       ├── audit.ts          # Audit command
│       ├── fix.ts            # Fix command
│       └── simulate.ts       # Simulate command
├── dist/                     # Compiled JavaScript
├── bin/ekom-cli              # Executable shim
└── package.json
```

## Example Workflows

### E-commerce Site Audit

```bash
# Create a list of your top product URLs
cat > top-products.txt <<EOF
https://yoursite.com/products/bestseller-1
https://yoursite.com/products/bestseller-2
https://yoursite.com/products/bestseller-3
EOF

# Run bulk audit
node dist/index.js audit --file top-products.txt --brand "Your Brand"

# Review audit.json for issues
cat audit.json | jq '.[] | {url: .url, score: .scores.aiCiteLikelihood, issues: .issues | length}'
```

### Optimize a Single Product

```bash
# 1. Audit
node dist/index.js audit https://yoursite.com/product --brand "Your Brand"

# 2. Fix
node dist/index.js fix https://yoursite.com/product --brand "Your Brand"

# 3. Review diff.md and implement changes

# 4. Simulate with target queries
node dist/index.js simulate https://yoursite.com/product \
  --brand "Your Brand" \
  --queries "target query 1" \
  --queries "target query 2"
```

## Troubleshooting

### "ANTHROPIC_API_KEY environment variable is required"

Make sure you've exported the API key:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

### "Failed to fetch [URL]"

- Check that the URL is accessible
- Some sites may block automated requests
- Try adding the URL to your browser first to verify it loads

### Invalid JSON errors

The AI sometimes returns text outside the JSON. This is a known issue and we use strict schema validation to fail fast. Retry the command or adjust the prompt in `src/prompts.ts`.

## Next Steps

- Add `--shopify` flag to emit GraphQL mutations
- Implement vertical-specific attribute packs (apparel, beauty, electronics)
- Add cost tracking
- Support Playwright for JS-rendered sites
