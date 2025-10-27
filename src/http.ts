import { request } from 'undici';

export interface FetchOptions {
  timeout?: number;
  maxRedirects?: number;
}

export async function fetchHTML(url: string, options: FetchOptions = {}): Promise<string> {
  const { timeout = 20000 } = options;

  try {
    const { statusCode, headers, body } = await request(url, {
      method: 'GET',
      headersTimeout: timeout,
      bodyTimeout: timeout,
      headers: {
        'User-Agent': 'ekom-cli/0.1.0 (PDP Audit Bot)',
      },
    });

    if (statusCode < 200 || statusCode >= 300) {
      throw new Error(`HTTP ${statusCode}`);
    }

    const contentType = headers['content-type'] as string || '';
    if (!contentType.includes('text/html')) {
      throw new Error(`Expected HTML, got ${contentType}`);
    }

    return await body.text();
  } catch (error: any) {
    throw new Error(`Failed to fetch ${url}: ${error.message}`);
  }
}
