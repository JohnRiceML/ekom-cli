import { promises as fs } from 'fs';
import path from 'path';

/**
 * Creates a sanitized folder path based on brand and category
 * Example: "Bass Pro Shops" + "Watches" -> "reports/bass-pro-shops/watches"
 */
export function createOutputPath(brand: string, category?: string): string {
  const sanitize = (str: string) =>
    str
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const brandSlug = sanitize(brand);
  const categorySlug = category ? sanitize(category) : 'general';

  return path.join('reports', brandSlug, categorySlug);
}

/**
 * Ensures the output directory exists
 */
export async function ensureOutputDir(outputPath: string): Promise<void> {
  await fs.mkdir(outputPath, { recursive: true });
}

/**
 * Generates a timestamped filename
 */
export function generateFilename(prefix: string, extension: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  return `${prefix}_${timestamp}.${extension}`;
}

/**
 * Creates the full file path with timestamp
 */
export async function createOutputFile(
  brand: string,
  category: string | undefined,
  filename: string
): Promise<string> {
  const outputPath = createOutputPath(brand, category);
  await ensureOutputDir(outputPath);
  return path.join(outputPath, filename);
}
