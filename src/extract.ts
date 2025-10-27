import * as cheerio from 'cheerio';
import type { ExtractedData } from './schemas.js';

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

  return {
    url,
    title,
    metas,
    jsonld,
  };
}
