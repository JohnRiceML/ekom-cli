import { promises as fs } from 'fs';
import ora from 'ora';
import { fetchHTML } from '../http.js';
import { extractPDPData } from '../extract.js';
import { callClaude } from '../anthro.js';
import { buildSimulatePrompt } from '../prompts.js';
import { SimulateResultSchema, type SimulateResult } from '../schemas.js';
import { createOutputFile, generateFilename } from '../utils/output.js';

export interface SimulateOptions {
  brand: string;
  queries: string[];
  category?: string;
  report?: string;
}

export async function simulateCommand(url: string, options: SimulateOptions): Promise<void> {
  const { brand, queries, category } = options;

  if (!queries || queries.length === 0) {
    throw new Error('At least one query is required (use --queries)');
  }

  const spinner = ora(`Simulating AI visibility for ${url}...`).start();

  try {
    // Fetch and extract
    spinner.text = 'Fetching page...';
    const html = await fetchHTML(url);
    const data = extractPDPData(url, html);

    // Build prompt and call Claude
    spinner.text = `Simulating ${queries.length} queries...`;
    const prompt = buildSimulatePrompt(data, { brand, voice: '' }, queries);
    const response = await callClaude(prompt);

    // Parse and validate
    const parsed = JSON.parse(response);
    const validated = SimulateResultSchema.parse(parsed);

    spinner.succeed('Simulation complete');

    // Create organized output path
    const filename = options.report || generateFilename('simulation', 'json');
    const outputPath = await createOutputFile(brand, category, filename);

    // Write output
    await fs.writeFile(outputPath, JSON.stringify(validated, null, 2));
    console.log(`Results written to ${outputPath}`);

    // Print summary
    console.log('\n--- Simulation Results ---');
    console.log(`Overall Cite Likelihood: ${validated.summary.overallCiteLikelihood}/100\n`);

    console.log('Per-Query Results:');
    validated.results.forEach((result, i) => {
      console.log(`\n${i + 1}. Query: "${result.query}"`);
      console.log(`   Likely Cited: ${result.likelyCited ? 'YES' : 'NO'} (${result.confidence}% confidence)`);
      console.log(`   Why: ${result.why}`);
    });

    if (validated.summary.topGaps.length > 0) {
      console.log('\nTop Gaps:');
      validated.summary.topGaps.forEach((gap, i) => {
        console.log(`${i + 1}. ${gap}`);
      });
    }
  } catch (error: any) {
    spinner.fail(`Simulation failed: ${error.message}`);
    throw error;
  }
}
