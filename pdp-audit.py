#!/usr/bin/env python3
"""
PDP Atlas-Readiness Audit CLI
Crawls product pages and scores them for LLM/agent visibility
"""

import argparse
import json
import sys
from urllib.parse import urljoin, urlparse
from datetime import datetime
from collections import defaultdict
import re

try:
    import requests
    from bs4 import BeautifulSoup
    import extruct
except ImportError:
    print("Missing dependencies. Install with:")
    print("  pip install requests beautifulsoup4 extruct")
    sys.exit(1)


class PDPScorer:
    """Score product pages for Atlas/LLM readiness"""

    WEIGHTS = {
        'identity': 20,      # GTIN, brand, SKU
        'commercials': 25,   # price, availability, shipping
        'comparison': 20,    # specs, dimensions, materials
        'social_proof': 15,  # ratings, reviews
        'trust': 10,         # policies, certs
        'freshness': 10      # timestamps, updated dates
    }

    def __init__(self):
        self.scores = {}

    def score_page(self, url, html):
        """Score a single PDP"""
        soup = BeautifulSoup(html, 'html.parser')
        structured = extruct.extract(html, base_url=url, syntaxes=['json-ld', 'microdata', 'opengraph'])

        score = {
            'url': url,
            'timestamp': datetime.utcnow().isoformat(),
            'categories': {},
            'total': 0,
            'grade': '',
            'issues': []
        }

        # Extract all Product schemas
        products = self._extract_products(structured)

        # Score each category
        score['categories']['identity'] = self._score_identity(products, soup, score['issues'])
        score['categories']['commercials'] = self._score_commercials(products, soup, score['issues'])
        score['categories']['comparison'] = self._score_comparison(products, soup, score['issues'])
        score['categories']['social_proof'] = self._score_social_proof(products, soup, score['issues'])
        score['categories']['trust'] = self._score_trust(products, soup, score['issues'])
        score['categories']['freshness'] = self._score_freshness(products, soup, score['issues'])

        # Calculate weighted total
        score['total'] = sum(
            score['categories'][cat] * (self.WEIGHTS[cat] / 100)
            for cat in self.WEIGHTS
        )

        # Assign grade
        if score['total'] >= 90:
            score['grade'] = 'A'
        elif score['total'] >= 80:
            score['grade'] = 'B'
        elif score['total'] >= 70:
            score['grade'] = 'C'
        elif score['total'] >= 60:
            score['grade'] = 'D'
        else:
            score['grade'] = 'F'

        return score

    def _extract_products(self, structured):
        """Extract Product schema from structured data"""
        products = []
        for item in structured.get('json-ld', []):
            if isinstance(item, dict):
                if item.get('@type') == 'Product':
                    products.append(item)
                elif item.get('@graph'):
                    products.extend([p for p in item['@graph'] if p.get('@type') == 'Product'])
        return products

    def _score_identity(self, products, soup, issues):
        """Score: name, brand, GTIN/MPN/SKU"""
        score = 0
        if not products:
            issues.append("No Product schema found")
            return 0

        p = products[0]
        if p.get('name'):
            score += 30
        else:
            issues.append("Missing product name in schema")

        if p.get('brand'):
            score += 30
        else:
            issues.append("Missing brand in schema")

        if p.get('gtin') or p.get('gtin13') or p.get('gtin14') or p.get('mpn') or p.get('sku'):
            score += 40
        else:
            issues.append("Missing GTIN/MPN/SKU identifiers")

        return score

    def _score_commercials(self, products, soup, issues):
        """Score: price, availability, shipping, returns"""
        score = 0
        if not products:
            return 0

        p = products[0]
        offers = p.get('offers', {})
        if isinstance(offers, list):
            offers = offers[0] if offers else {}

        # Price
        if offers.get('price') or offers.get('lowPrice'):
            score += 25
        else:
            issues.append("Missing price in schema")

        # Currency
        if offers.get('priceCurrency'):
            score += 10
        else:
            issues.append("Missing priceCurrency")

        # Availability
        if offers.get('availability'):
            score += 25
        else:
            issues.append("Missing availability status")

        # Shipping details
        if offers.get('shippingDetails') or p.get('shippingDetails'):
            score += 20
        else:
            issues.append("Missing shippingDetails schema")

        # Return policy
        if p.get('returnPolicy') or offers.get('returnPolicy'):
            score += 20
        else:
            issues.append("Missing returnPolicy schema")

        return score

    def _score_comparison(self, products, soup, issues):
        """Score: dimensions, materials, specs, compatibility"""
        score = 0
        if not products:
            return 0

        p = products[0]

        # Physical properties
        props = ['width', 'height', 'depth', 'weight', 'material', 'color']
        found = sum(1 for prop in props if p.get(prop))
        score += min(found * 15, 60)

        if found == 0:
            issues.append("Missing physical attributes (dimensions, material, color)")

        # Additional properties
        if p.get('additionalProperty') or p.get('category'):
            score += 20

        # Variant info
        if p.get('variesBy') or p.get('hasVariant'):
            score += 20
        else:
            issues.append("No variant information found")

        return score

    def _score_social_proof(self, products, soup, issues):
        """Score: ratings, reviews"""
        score = 0
        if not products:
            return 0

        p = products[0]

        # AggregateRating
        rating = p.get('aggregateRating', {})
        if rating.get('ratingValue') and rating.get('reviewCount'):
            score += 60
        elif rating.get('ratingValue'):
            score += 30
            issues.append("AggregateRating missing reviewCount")
        else:
            issues.append("Missing aggregateRating schema")

        # Reviews
        reviews = p.get('review', [])
        if isinstance(reviews, list) and len(reviews) > 0:
            score += 40
        elif reviews:
            score += 40
        else:
            issues.append("No review schema found")

        return score

    def _score_trust(self, products, soup, issues):
        """Score: certifications, warranty, safety"""
        score = 0
        if not products:
            return 0

        p = products[0]

        # Warranty
        if p.get('warranty') or p.get('warrantyPromise'):
            score += 40

        # Certifications / compliance
        if p.get('certification') or p.get('hasCertification'):
            score += 30

        # Policy links in page
        policy_keywords = ['return', 'shipping', 'warranty', 'guarantee']
        links = soup.find_all('a', href=True)
        policy_links = [l for l in links if any(kw in l.get_text().lower() for kw in policy_keywords)]
        if len(policy_links) >= 2:
            score += 30
        elif len(policy_links) == 1:
            score += 15
        else:
            issues.append("No visible policy links found")

        return score

    def _score_freshness(self, products, soup, issues):
        """Score: lastUpdated, dateModified timestamps"""
        score = 0
        if not products:
            return 0

        p = products[0]

        # Schema timestamps
        if p.get('dateModified') or p.get('releaseDate'):
            score += 50
        else:
            issues.append("Missing dateModified in schema")

        # Meta tags
        meta_modified = soup.find('meta', {'property': 'article:modified_time'}) or \
                       soup.find('meta', {'name': 'last-modified'})
        if meta_modified:
            score += 30

        # Offers valid through
        offers = p.get('offers', {})
        if isinstance(offers, list):
            offers = offers[0] if offers else {}
        if offers.get('priceValidUntil'):
            score += 20

        return score


class PDPCrawler:
    """Crawl product pages from sitemap or URL list"""

    def __init__(self, base_url, max_pages=50):
        self.base_url = base_url
        self.max_pages = max_pages
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'EKOM-PDP-Audit/1.0 (Atlas Readiness Scanner)'
        })

    def find_products(self, sitemap_url=None, url_list=None):
        """Find product URLs from sitemap or list"""
        urls = []

        if url_list:
            with open(url_list, 'r') as f:
                urls = [line.strip() for line in f if line.strip()]
        elif sitemap_url:
            urls = self._parse_sitemap(sitemap_url)
        else:
            # Try default sitemap locations
            for path in ['/sitemap.xml', '/sitemap_products.xml', '/product-sitemap.xml']:
                try:
                    test_url = urljoin(self.base_url, path)
                    urls = self._parse_sitemap(test_url)
                    if urls:
                        print(f"Found sitemap at {test_url}")
                        break
                except:
                    continue

        return urls[:self.max_pages]

    def _parse_sitemap(self, url):
        """Parse XML sitemap for product URLs"""
        try:
            resp = self.session.get(url, timeout=10)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.content, 'xml')

            # Handle sitemap index
            sitemaps = soup.find_all('sitemap')
            if sitemaps:
                urls = []
                for sm in sitemaps[:5]:  # Limit sitemap index depth
                    loc = sm.find('loc')
                    if loc:
                        urls.extend(self._parse_sitemap(loc.text))
                return urls

            # Extract URLs
            locs = soup.find_all('loc')
            return [loc.text for loc in locs]
        except Exception as e:
            print(f"Error parsing sitemap {url}: {e}")
            return []

    def fetch_page(self, url):
        """Fetch HTML for a single page"""
        try:
            resp = self.session.get(url, timeout=15)
            resp.raise_for_status()
            return resp.text
        except Exception as e:
            print(f"Error fetching {url}: {e}")
            return None


def generate_report(scores, format='console'):
    """Generate audit report"""
    if format == 'console':
        print("\n" + "="*80)
        print("PDP ATLAS-READINESS AUDIT REPORT")
        print("="*80)
        print(f"Scanned: {len(scores)} pages")
        print(f"Timestamp: {datetime.utcnow().isoformat()}")
        print()

        # Summary stats
        avg_score = sum(s['total'] for s in scores) / len(scores) if scores else 0
        grades = defaultdict(int)
        for s in scores:
            grades[s['grade']] += 1

        print(f"Average Score: {avg_score:.1f}/100")
        print(f"Grade Distribution: {dict(grades)}")
        print()

        # Category breakdown
        print("Category Averages:")
        categories = PDPScorer.WEIGHTS.keys()
        for cat in categories:
            avg = sum(s['categories'][cat] for s in scores) / len(scores) if scores else 0
            weight = PDPScorer.WEIGHTS[cat]
            print(f"  {cat:15} {avg:5.1f}/100 (weight: {weight}%)")
        print()

        # Top issues
        all_issues = defaultdict(int)
        for s in scores:
            for issue in s['issues']:
                all_issues[issue] += 1

        print("Top Issues:")
        for issue, count in sorted(all_issues.items(), key=lambda x: x[1], reverse=True)[:10]:
            pct = (count / len(scores)) * 100
            print(f"  [{count:3}] {pct:5.1f}% - {issue}")
        print()

        # Detailed scores
        print("Individual Pages:")
        for s in sorted(scores, key=lambda x: x['total'], reverse=True):
            print(f"  [{s['grade']}] {s['total']:5.1f} - {s['url']}")
        print()

    elif format == 'json':
        return json.dumps(scores, indent=2)

    elif format == 'csv':
        import csv
        import io
        output = io.StringIO()

        if not scores:
            return ""

        fieldnames = ['url', 'grade', 'total'] + \
                    [f'cat_{cat}' for cat in PDPScorer.WEIGHTS.keys()] + \
                    ['issues']

        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()

        for s in scores:
            row = {
                'url': s['url'],
                'grade': s['grade'],
                'total': f"{s['total']:.1f}"
            }
            for cat in PDPScorer.WEIGHTS.keys():
                row[f'cat_{cat}'] = f"{s['categories'][cat]:.1f}"
            row['issues'] = '; '.join(s['issues'])
            writer.writerow(row)

        return output.getvalue()


def main():
    parser = argparse.ArgumentParser(
        description='Audit product pages for Atlas/LLM readiness',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Scan from sitemap (auto-detect)
  python pdp-audit.py https://example.com

  # Scan specific sitemap
  python pdp-audit.py https://example.com --sitemap https://example.com/products.xml

  # Scan from URL list
  python pdp-audit.py https://example.com --urls product-urls.txt

  # Export as JSON
  python pdp-audit.py https://example.com --format json > report.json

  # Export as CSV
  python pdp-audit.py https://example.com --format csv > report.csv

  # Limit pages scanned
  python pdp-audit.py https://example.com --max-pages 20
        """
    )

    parser.add_argument('base_url', help='Base URL of the site to audit')
    parser.add_argument('--sitemap', help='Sitemap URL (optional, will auto-detect)')
    parser.add_argument('--urls', help='Text file with one URL per line')
    parser.add_argument('--max-pages', type=int, default=50, help='Max pages to scan (default: 50)')
    parser.add_argument('--format', choices=['console', 'json', 'csv'], default='console',
                       help='Output format (default: console)')
    parser.add_argument('--output', help='Output file (default: stdout)')

    args = parser.parse_args()

    # Crawl
    print(f"Scanning {args.base_url}...")
    crawler = PDPCrawler(args.base_url, max_pages=args.max_pages)
    product_urls = crawler.find_products(sitemap_url=args.sitemap, url_list=args.urls)

    if not product_urls:
        print("No product URLs found. Try specifying --sitemap or --urls")
        sys.exit(1)

    print(f"Found {len(product_urls)} product URLs, scanning...")

    # Score
    scorer = PDPScorer()
    scores = []

    for i, url in enumerate(product_urls, 1):
        print(f"  [{i}/{len(product_urls)}] {url}", end='\r')
        html = crawler.fetch_page(url)
        if html:
            score = scorer.score_page(url, html)
            scores.append(score)

    print()  # Clear progress line

    # Report
    if args.format == 'console':
        generate_report(scores, format='console')
    else:
        output = generate_report(scores, format=args.format)
        if args.output:
            with open(args.output, 'w') as f:
                f.write(output)
            print(f"Report saved to {args.output}")
        else:
            print(output)


if __name__ == '__main__':
    main()
