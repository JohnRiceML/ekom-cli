# Simple Test Steps

Follow these steps to test ekom-cli:

## Step 1: Set up your API key

```bash
export ANTHROPIC_API_KEY="your-api-key-here"
```

> Replace `your-api-key-here` with your actual Anthropic API key from https://console.anthropic.com/

## Step 2: Verify the CLI works

```bash
node dist/index.js --help
```

You should see the help menu with three commands: audit, fix, and simulate.

## Step 3: Test the audit command

Try auditing a real product page (using Patagonia as an example):

```bash
node dist/index.js audit "https://www.patagonia.com/product/mens-capilene-cool-daily-shirt/45235.html" --brand "Patagonia"
```

This will:
- Fetch the product page
- Extract title, meta tags, and JSON-LD
- Send to Claude for analysis
- Create `audit.json`

**Expected output:** You'll see a spinner, then a summary showing scores and issue counts.

## Step 4: Check the audit results

```bash
cat audit.json
```

You should see a JSON object with:
- `scores` (5 metrics, each 0-100)
- `issues` (array with at least 5 issues)
- `extracted` (current title and missing attributes)
- `nextBestActions` (at least 3 recommended actions)

## Step 5: Test the fix command

```bash
node dist/index.js fix "https://www.patagonia.com/product/mens-capilene-cool-daily-shirt/45235.html" --brand "Patagonia" --voice "sustainable, authentic"
```

This will:
- Generate AI-powered fixes
- Create `fix.json` and `diff.md`

**Expected output:** Success message with file locations.

## Step 6: View the diff

```bash
cat diff.md
```

You should see a formatted markdown document showing:
- Before/after title
- Before/after meta description
- New bullets
- Attribute suggestions
- JSON-LD patch

## Step 7: Test the simulate command

```bash
node dist/index.js simulate "https://www.patagonia.com/product/mens-capilene-cool-daily-shirt/45235.html" --brand "Patagonia" --queries "best hiking shirt 2025" --queries "sustainable technical tee"
```

This will:
- Simulate whether the product would appear in AI answers
- Create `sim.json`

**Expected output:** Per-query results showing if the product would be cited and why.

## Step 8: View simulation results

```bash
cat sim.json
```

You should see:
- `results` array with one entry per query
- Each with `likelyCited`, `why`, and `confidence`
- `summary` with overall likelihood and top gaps

---

## Quick Alternative Test (if you don't have an API key)

Just verify the CLI is properly built:

```bash
# Should show version
node dist/index.js --version

# Should show audit help
node dist/index.js audit --help

# Should show fix help
node dist/index.js fix --help

# Should show simulate help
node dist/index.js simulate --help
```

---

## Troubleshooting

**Error: "ANTHROPIC_API_KEY environment variable is required"**
- Make sure you ran `export ANTHROPIC_API_KEY="..."` in your terminal
- Or add it to your shell profile (~/.zshrc or ~/.bashrc)

**Error: "Failed to fetch"**
- Some sites block automated requests
- Try a different product URL
- Check that the URL is publicly accessible

**JSON parsing errors**
- The AI occasionally returns malformed JSON
- This is expected and the tool will show an error
- Simply retry the command

---

## Success Criteria

✅ All commands show help without errors
✅ Audit completes and creates audit.json
✅ Fix completes and creates fix.json + diff.md
✅ Simulate completes and creates sim.json
✅ All JSON files are valid and parseable

If all steps pass, the CLI is working correctly! 🎉
