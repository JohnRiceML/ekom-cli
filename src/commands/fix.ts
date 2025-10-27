import { promises as fs } from 'fs';
import ora from 'ora';
import { fetchHTML } from '../http.js';
import { extractPDPData } from '../extract.js';
import { callClaude } from '../anthro.js';
import { buildFixPrompt } from '../prompts.js';
import { FixResultSchema, type FixResult } from '../schemas.js';
import { createOutputFile, generateFilename } from '../utils/output.js';

export interface FixOptions {
  brand: string;
  voice: string;
  category?: string;
  export?: string;
}

export async function fixCommand(url: string, options: FixOptions): Promise<void> {
  const { brand, voice, category } = options;

  const spinner = ora(`Fixing ${url}...`).start();

  try {
    // Fetch and extract
    spinner.text = 'Fetching page...';
    const html = await fetchHTML(url);
    const data = extractPDPData(url, html);

    // Build prompt and call Claude
    spinner.text = 'Generating fixes...';
    const prompt = buildFixPrompt(data, { brand, voice });
    const response = await callClaude(prompt);

    // Parse and validate
    const parsed = JSON.parse(response);
    const validated = FixResultSchema.parse(parsed);

    spinner.succeed('Fixes generated');

    // Create organized output paths
    const jsonFilename = generateFilename('fix', 'json');
    const jsonPath = await createOutputFile(brand, category, jsonFilename);

    const diffFilename = options.export || generateFilename('diff', 'md');
    const diffPath = await createOutputFile(brand, category, diffFilename);

    // Write JSON output
    await fs.writeFile(jsonPath, JSON.stringify(validated, null, 2));
    console.log(`Results written to ${jsonPath}`);

    // Write human-readable diff
    const diff = buildDiffMarkdown(data, validated);
    await fs.writeFile(diffPath, diff);
    console.log(`Diff written to ${diffPath}`);

    // Print summary
    console.log('\n--- Fix Summary ---');
    console.log(`Title: ${validated.rewrite.title}`);
    console.log(`Bullets: ${validated.rewrite.bullets.length}`);
    console.log(`Meta Description: ${validated.rewrite.metaDescription}`);
    console.log(`Attributes: ${Object.keys(validated.rewrite.attributes).length}`);
    console.log(`\nBrand Voice Notes: ${validated.guardrails.brandVoiceNotes}`);
  } catch (error: any) {
    spinner.fail(`Fix failed: ${error.message}`);
    throw error;
  }
}

function buildDiffMarkdown(data: any, fix: FixResult): string {
  const lines: string[] = [];

  lines.push('# PDP Fix Diff\n');
  lines.push(`**URL:** ${data.url}\n`);
  lines.push('## Title\n');
  lines.push('**Before:**');
  lines.push('```');
  lines.push(data.title);
  lines.push('```\n');
  lines.push('**After:**');
  lines.push('```');
  lines.push(fix.rewrite.title);
  lines.push('```\n');

  lines.push('## Meta Description\n');
  lines.push('**Before:**');
  lines.push('```');
  lines.push(data.metas['description'] || '(none)');
  lines.push('```\n');
  lines.push('**After:**');
  lines.push('```');
  lines.push(fix.rewrite.metaDescription);
  lines.push('```\n');

  lines.push('## Bullets\n');
  fix.rewrite.bullets.forEach((bullet, i) => {
    lines.push(`${i + 1}. ${bullet}`);
  });
  lines.push('');

  lines.push('## Attributes\n');
  lines.push('```json');
  lines.push(JSON.stringify(fix.rewrite.attributes, null, 2));
  lines.push('```\n');

  lines.push('## JSON-LD Patch\n');
  lines.push('```json');
  lines.push(JSON.stringify(fix.rewrite.jsonldPatch, null, 2));
  lines.push('```\n');

  lines.push('## Guardrails\n');
  lines.push(`**Prohibited Claims:** ${fix.guardrails.prohibitedClaims.join(', ')}`);
  lines.push(`**Brand Voice Notes:** ${fix.guardrails.brandVoiceNotes}`);

  return lines.join('\n');
}
