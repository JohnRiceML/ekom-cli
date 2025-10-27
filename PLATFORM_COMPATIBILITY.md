# Platform Compatibility

This document outlines which e-commerce platforms work with ekom-cli and what data can be extracted.

## Extraction Strategy

ekom-cli uses a **two-layer extraction approach**:

1. **JSON-LD Structured Data** (Primary, most reliable)
   - Parses schema.org Product, Offer, AggregateRating schemas
   - Standardized format across platforms
   - Best practice for modern e-commerce

2. **DOM Scraping** (Fallback when JSON-LD unavailable)
   - Platform-specific CSS selectors
   - Less reliable, but covers more stores
   - Graceful degradation

## Platform Support

### ✅ Fully Supported (JSON-LD Available)

| Platform | JSON-LD Support | Price | Reviews | Rating | Stock | Notes |
|----------|----------------|-------|---------|--------|-------|-------|
| **Shopify** | ✅ Yes | ✅ | ✅ | ✅ | ✅ | Best compatibility, standard JSON-LD |
| **BigCommerce** | ✅ Yes | ✅ | ✅ | ✅ | ✅ | Standard schema.org implementation |
| **WooCommerce** (with SEO plugins) | ✅ Yes | ✅ | ✅ | ✅ | ✅ | Requires Yoast SEO or similar |
| **Magento 2** | ✅ Yes | ✅ | ✅ | ✅ | ✅ | Built-in JSON-LD support |
| **PrestaShop** | ✅ Yes | ✅ | ✅ | ✅ | ✅ | With Rich Snippets module |

### ⚠️ Partially Supported (DOM Scraping Required)

| Platform | Extraction Method | Price | Reviews | Rating | Stock | Notes |
|----------|------------------|-------|---------|--------|-------|-------|
| **WooCommerce** (vanilla) | DOM scraping | ✅ | ✅ | ✅ | ✅ | Works, but JSON-LD preferred |
| **Custom Sites** | DOM scraping | ⚠️ | ⚠️ | ⚠️ | ⚠️ | Depends on HTML structure |
| **Etsy** | DOM scraping | ⚠️ | ⚠️ | ⚠️ | ❌ | May require API access |
| **eBay** | DOM scraping | ⚠️ | ⚠️ | ⚠️ | ❌ | May require API access |

### ❌ Limited Support (Anti-Scraping Measures)

| Platform | Issue | Recommendation |
|----------|-------|----------------|
| **Amazon** | Bot detection, dynamic content | Use Amazon Product Advertising API |
| **Walmart** | Anti-scraping, rate limiting | Use Walmart Open API |
| **Target** | Bot detection | Use Target API or Redsky API |

## Supported Selectors by Platform

### Shopify
```
Price:
- .price__current
- .product-price
- [data-product-price]
- .money

Reviews:
- .spr-badge-caption (Shopify Product Reviews)
- .yotpo-bottomline (Yotpo)
- .stamped-product-reviews-badge (Stamped.io)
- [data-number-of-reviews]

Rating:
- .spr-badge-starrating
- [data-rating]
- .yotpo-bottomline .text-m

Stock:
- .product-form__inventory
- [data-availability]
- .product-availability
```

### WooCommerce
```
Price:
- .woocommerce-Price-amount
- .price ins .amount
- p.price

Reviews:
- .woocommerce-review-link
- .count

Rating:
- .star-rating
- [itemprop="ratingValue"]

Stock:
- .stock
- p.stock
```

### BigCommerce
```
Price:
- .price-section .price
- [data-product-price-without-tax]

Reviews:
- Standard schema.org (JSON-LD)

Rating:
- Standard schema.org (JSON-LD)

Stock:
- [itemprop="availability"]
```

### Amazon
```
Price:
- .a-price .a-offscreen
- #priceblock_ourprice
- #priceblock_dealprice

Reviews:
- #acrCustomerReviewText
- [data-hook="total-review-count"]

Rating:
- [data-hook="rating-out-of-text"]
- .a-icon-star .a-icon-alt

Stock:
- #availability
- #availability span

⚠️ Note: Amazon actively blocks scrapers. Use their API instead.
```

## Recommendations by Use Case

### For EKOM Platform Integration
**Best approach:** Use platform APIs where available
- Shopify: Storefront API or Admin API
- BigCommerce: Storefront API
- WooCommerce: REST API
- Amazon: Product Advertising API
- Walmart: Open API

**Why:** APIs provide:
- ✅ Reliable, structured data
- ✅ No bot detection issues
- ✅ Real-time inventory data
- ✅ Rate limiting transparency
- ✅ Legal compliance

### For One-Off Audits
**Current approach works well:**
- JSON-LD extraction for most modern stores
- DOM scraping fallback for others
- Acceptable for audit/analysis use cases

### For High-Volume Operations
**Use a combination:**
1. **JSON-LD + DOM scraping** for stores without APIs
2. **Platform APIs** for major marketplaces
3. **Rate limiting + proxy rotation** for scale
4. **Respect robots.txt** and Terms of Service

## Adding New Platform Support

To add support for a new platform:

1. **Check for JSON-LD first:**
   ```bash
   curl -s "https://example.com/product" | grep -A 50 'application/ld+json'
   ```

2. **If no JSON-LD, identify selectors:**
   - Price: Inspect element, look for `.price`, `[data-price]`
   - Reviews: Look for review count text or data attributes
   - Rating: Check for star rating elements
   - Stock: Find availability/inventory indicators

3. **Add selectors to `src/extract.ts`:**
   ```typescript
   const priceSelectors = [
     // ... existing selectors ...
     // Your Platform
     '.your-platform-price',
     '[data-your-platform-price]',
   ];
   ```

4. **Test extraction:**
   ```bash
   npm run build
   node -e "..." # Test script to verify extraction
   ```

## Known Limitations

1. **Dynamic Content:** Sites that load prices/reviews via JavaScript after page load may not be fully captured
2. **Bot Detection:** Large marketplaces (Amazon, Walmart) actively block scrapers
3. **Regional Variations:** Prices and availability may vary by geographic location
4. **Currency Conversion:** Multi-currency stores may require additional parsing
5. **Rate Limiting:** Aggressive scraping may trigger IP blocks

## Future Enhancements

- [ ] Add headless browser support for JavaScript-heavy sites
- [ ] Implement proxy rotation for scale
- [ ] Add platform-specific API integrations
- [ ] Support for multi-currency normalization
- [ ] Automatic platform detection and selector selection
- [ ] Real-time inventory tracking via webhooks
