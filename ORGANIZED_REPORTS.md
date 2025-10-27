# Organized Report Storage

## Overview

As of the latest update, ekom-cli now automatically organizes all reports into timestamped folders based on **brand** and **category**. This makes it easy to track audits over time and compare results.

## Folder Structure

```
reports/
├── {brand-name}/
│   ├── {category}/
│   │   ├── audit_2025-10-27T18-19-54.json
│   │   ├── fix_2025-10-27T18-21-27.json
│   │   ├── diff_2025-10-27T18-21-27.md
│   │   └── simulation_2025-10-27T18-21-54.json
│   └── {another-category}/
│       └── ...
└── {another-brand}/
    └── ...
```

## Example

```bash
# Audit an Amazon watch
ekom-cli audit "https://amazon.com/watch" \
  --brand "Amazon" \
  --category "watches"

# Creates:
# reports/amazon/watches/audit_2025-10-27T18-19-54.json
```

```bash
# Fix a Bass Pro Shops fishing rod
ekom-cli fix "https://basspro.com/fishing-rod" \
  --brand "Bass Pro Shops" \
  --category "fishing-gear"

# Creates:
# reports/bass-pro-shops/fishing-gear/fix_2025-10-27T19-00-00.json
# reports/bass-pro-shops/fishing-gear/diff_2025-10-27T19-00-00.md
```

## File Naming

All files include ISO 8601 timestamps (sanitized for filesystems):

- **Format**: `{type}_{timestamp}.{extension}`
- **Example**: `audit_2025-10-27T18-19-54.json`
- **Timestamp**: YYYY-MM-DDTHH-MM-SS (UTC)

This ensures:
- ✅ Chronological sorting
- ✅ No overwrites
- ✅ Historical tracking

## Usage

### Basic (No Category)

If you don't specify a category, files go into a `general` folder:

```bash
ekom-cli audit "https://example.com/product" --brand "Acme"

# Creates: reports/acme/general/audit_2025-10-27T18-19-54.json
```

### With Category

```bash
ekom-cli audit "https://example.com/tshirt" \
  --brand "Acme" \
  --category "apparel"

# Creates: reports/acme/apparel/audit_2025-10-27T18-19-54.json
```

### All Three Commands

```bash
# Audit
ekom-cli audit "https://example.com/product" \
  --brand "Acme" \
  --category "watches"

# Fix
ekom-cli fix "https://example.com/product" \
  --brand "Acme" \
  --category "watches"

# Simulate
ekom-cli simulate "https://example.com/product" \
  --brand "Acme" \
  --category "watches" \
  --queries "best tactical watch"

# Creates:
# reports/acme/watches/audit_2025-10-27T18-19-54.json
# reports/acme/watches/fix_2025-10-27T18-21-27.json
# reports/acme/watches/diff_2025-10-27T18-21-27.md
# reports/acme/watches/simulation_2025-10-27T18-21-54.json
```

## Brand Name Sanitization

Brand names are automatically sanitized for filesystem compatibility:

| Input Brand | Output Folder |
|-------------|---------------|
| `"Amazon"` | `amazon` |
| `"Bass Pro Shops"` | `bass-pro-shops` |
| `"Patagonia"` | `patagonia` |
| `"L.L.Bean"` | `l-l-bean` |
| `"REI Co-op"` | `rei-co-op` |

## Category Examples

Common category values:

- `watches`
- `apparel`
- `footwear`
- `electronics`
- `outdoor-gear`
- `beauty`
- `home-goods`
- `sporting-goods`
- `automotive`

**Tip**: Use lowercase with hyphens for consistency.

## Comparing Results Over Time

Since files are timestamped, you can easily compare audits:

```bash
# Run initial audit
ekom-cli audit "https://example.com/product" \
  --brand "Acme" \
  --category "watches"

# Make changes to the product page...

# Run follow-up audit (creates new file)
ekom-cli audit "https://example.com/product" \
  --brand "Acme" \
  --category "watches"

# Compare
cd reports/acme/watches
ls -lt  # Shows files sorted by time

# View differences
diff audit_2025-10-27T10-00-00.json audit_2025-10-27T14-00-00.json
```

## Bulk Audits

When auditing multiple URLs from a file, all use the same brand/category:

```bash
# urls.txt
# https://acme.com/watch-1
# https://acme.com/watch-2
# https://acme.com/watch-3

ekom-cli audit --file urls.txt \
  --brand "Acme" \
  --category "watches"

# Creates:
# reports/acme/watches/audit_2025-10-27T18-19-54.json
# (contains array of all 3 results)
```

## Custom Output Filenames

You can still specify custom filenames for fix/simulate:

```bash
# Custom diff filename
ekom-cli fix "https://example.com/product" \
  --brand "Acme" \
  --category "watches" \
  --export "my-custom-diff.md"

# Creates:
# reports/acme/watches/my-custom-diff.md

# Custom simulation report
ekom-cli simulate "https://example.com/product" \
  --brand "Acme" \
  --category "watches" \
  --queries "best watch" \
  --report "my-simulation.json"

# Creates:
# reports/acme/watches/my-simulation.json
```

## Git Integration

The `reports/` folder is git-ignored by default. To track reports in version control:

```bash
# Remove from .gitignore
sed -i '' '/reports\//d' .gitignore

# Commit specific brand
git add reports/acme/
git commit -m "Add Acme watch audits"

# Or commit all
git add reports/
git commit -m "Add all audit reports"
```

## Migration from Old Format

If you have old reports (before this update):

```bash
# Old files (in root):
audit.json
fix.json
sim.json
diff.md

# Move to organized structure:
mkdir -p reports/legacy/general
mv audit.json reports/legacy/general/audit_$(date -u +%Y-%m-%dT%H-%M-%S).json
mv fix.json reports/legacy/general/fix_$(date -u +%Y-%m-%dT%H-%M-%S).json
mv sim.json reports/legacy/general/simulation_$(date -u +%Y-%m-%dT%H-%M-%S).json
mv diff.md reports/legacy/general/diff_$(date -u +%Y-%m-%dT%H-%M-%S).md
```

## Benefits

✅ **Organized**: All reports grouped by brand and category
✅ **Historical**: Timestamped files prevent overwrites
✅ **Searchable**: Easy to find specific audits
✅ **Scalable**: Works with hundreds/thousands of audits
✅ **Git-friendly**: Structured for version control

## Example Workflow

```bash
# Day 1: Initial audit
ekom-cli audit "https://acme.com/watch" \
  --brand "Acme" \
  --category "watches"
# Score: 70/100

# Day 2: Fix and re-audit
ekom-cli fix "https://acme.com/watch" \
  --brand "Acme" \
  --category "watches"

# Implement fixes on the website...

ekom-cli audit "https://acme.com/watch" \
  --brand "Acme" \
  --category "watches"
# Score: 90/100 (improvement!)

# Compare
cd reports/acme/watches
jq '.scores.aiCiteLikelihood' audit_*.json
# 70
# 90
```

## Cleanup

To clean up old reports:

```bash
# Remove reports older than 30 days
find reports -name "*.json" -mtime +30 -delete
find reports -name "*.md" -mtime +30 -delete

# Remove specific brand
rm -rf reports/acme

# Remove specific category
rm -rf reports/*/watches

# Start fresh
rm -rf reports/
```

## Summary

**Old way** (overwrites each time):
```
audit.json
fix.json
sim.json
diff.md
```

**New way** (organized and timestamped):
```
reports/
  └── amazon/
      └── watches/
          ├── audit_2025-10-27T18-19-54.json
          ├── fix_2025-10-27T18-21-27.json
          ├── diff_2025-10-27T18-21-27.md
          └── simulation_2025-10-27T18-21-54.json
```

This makes ekom-cli production-ready for teams managing multiple brands and product categories! 🎉
