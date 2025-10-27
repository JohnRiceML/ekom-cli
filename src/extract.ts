import * as cheerio from 'cheerio';
import type { ExtractedData } from './schemas.js';

export interface PDPSignals {
  price?: number;
  currency?: string;
  availability?: string;
  reviewCount?: number;
  rating?: number;
  brand?: string;
  inStock?: boolean;
}

export function extractPDPData(url: string, html: string): ExtractedData {
  const $ = cheerio.load(html);

  // Extract title
  const title = ($('title').text() || '').trim().slice(0, 300);

  // Extract meta tags
  const metas: Record<string, string> = {};
  $('meta').each((_, el) => {
    const name = $(el).attr('name') || $(el).attr('property') || '';
    const content = $(el).attr('content') || '';
    if (name && content) {
      metas[name] = content;
    }
  });

  // Extract JSON-LD
  const jsonld: any[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const text = $(el).html() || '';
      const parsed = JSON.parse(text);
      jsonld.push(parsed);
    } catch {
      // Skip invalid JSON-LD
    }
  });

  // Extract demand signals from PDP
  const signals = extractDemandSignals($, jsonld);

  return {
    url,
    title,
    metas,
    jsonld,
    signals,
  };
}

/**
 * Extract demand-relevant signals from PDP
 */
function extractDemandSignals($: cheerio.CheerioAPI, jsonld: any[]): PDPSignals {
  const signals: PDPSignals = {};

  // Extract from JSON-LD
  for (const data of jsonld) {
    // Handle Product schema
    if (data['@type'] === 'Product' || (Array.isArray(data['@graph']) && data['@graph'].find((item: any) => item['@type'] === 'Product'))) {
      const product = data['@type'] === 'Product' ? data : data['@graph'].find((item: any) => item['@type'] === 'Product');

      if (product) {
        // Extract brand
        if (product.brand) {
          signals.brand = typeof product.brand === 'string' ? product.brand : product.brand.name;
        }

        // Extract rating and review count
        if (product.aggregateRating) {
          signals.rating = parseFloat(product.aggregateRating.ratingValue);
          signals.reviewCount = parseInt(product.aggregateRating.reviewCount || product.aggregateRating.ratingCount);
        }

        // Extract offers/price
        const offer = product.offers || (product.offers && product.offers[0]);
        if (offer) {
          signals.price = parseFloat(offer.price || offer.lowPrice);
          signals.currency = offer.priceCurrency;
          signals.availability = offer.availability;

          // Determine stock status
          if (offer.availability) {
            signals.inStock = offer.availability.includes('InStock');
          }
        }
      }
    }
  }

  // Fallback: try to extract from page structure (Amazon, etc.)
  if (!signals.price) {
    // Try common price selectors
    const priceSelectors = [
      '.a-price .a-offscreen',
      '[data-price]',
      '.price',
      '[itemprop="price"]'
    ];

    for (const selector of priceSelectors) {
      const priceText = $(selector).first().text().trim();
      const priceMatch = priceText.match(/[\d,]+\.?\d*/);
      if (priceMatch) {
        signals.price = parseFloat(priceMatch[0].replace(/,/g, ''));
        break;
      }
    }
  }

  if (signals.reviewCount === undefined) {
    // Try common review count selectors
    const reviewSelectors = [
      '#acrCustomerReviewText',
      '[data-hook="total-review-count"]',
      '.reviewCount'
    ];

    for (const selector of reviewSelectors) {
      const reviewText = $(selector).first().text().trim();
      const reviewMatch = reviewText.match(/[\d,]+/);
      if (reviewMatch) {
        signals.reviewCount = parseInt(reviewMatch[0].replace(/,/g, ''));
        break;
      }
    }
  }

  if (signals.rating === undefined) {
    // Try common rating selectors
    const ratingSelectors = [
      '[data-hook="rating-out-of-text"]',
      '.a-icon-star .a-icon-alt',
      '[itemprop="ratingValue"]'
    ];

    for (const selector of ratingSelectors) {
      const ratingText = $(selector).first().text().trim();
      const ratingMatch = ratingText.match(/[\d.]+/);
      if (ratingMatch) {
        signals.rating = parseFloat(ratingMatch[0]);
        break;
      }
    }
  }

  return signals;
}
