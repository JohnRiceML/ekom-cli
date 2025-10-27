import { promises as fs } from 'fs';
import ora from 'ora';
import pLimit from 'p-limit';
import { fetchHTML } from '../http.js';
import { extractPDPData } from '../extract.js';
import { callClaude } from '../anthro.js';
import { buildAuditPrompt } from '../prompts.js';
import { AuditResultSchema, type AuditResult } from '../schemas.js';
import { createOutputFile, generateFilename } from '../utils/output.js';
import { calculateDemandPrediction, getRiskEmoji } from '../scoring/demand.js';

export interface AuditOptions {
  brand: string;
  voice: string;
  file?: string;
  category?: string;
}

export async function auditCommand(urlOrFile: string, options: AuditOptions): Promise<void> {
  const { brand, voice, file, category } = options;

  let urls: string[];

  if (file) {
    // Bulk mode: read URLs from file
    const content = await fs.readFile(file, 'utf-8');
    urls = content.split('\n').map(u => u.trim()).filter(Boolean);
  } else {
    // Single URL mode
    urls = [urlOrFile];
  }

  const spinner = ora(`Auditing ${urls.length} URL(s)...`).start();
  const limit = pLimit(5); // Concurrent limit
  const results: Array<AuditResult & { url: string }> = [];

  try {
    const promises = urls.map(url =>
      limit(async () => {
        try {
          spinner.text = `Auditing ${url}...`;

          // Fetch and extract
          const html = await fetchHTML(url);
          const data = extractPDPData(url, html);

          // Build prompt and call Claude
          const prompt = buildAuditPrompt(data, { brand, voice });
          const response = await callClaude(prompt);

          // Parse and validate
          const parsed = JSON.parse(response);
          const validated = AuditResultSchema.parse(parsed);

          // Calculate demand prediction
          const demandPrediction = calculateDemandPrediction({
            aiCiteLikelihood: validated.scores.aiCiteLikelihood,
            category: category || 'general',
          });

          // Enhance result with demand insights
          const enhancedResult = {
            ...validated,
            scores: {
              ...validated.scores,
              demandPrediction: demandPrediction.demandPrediction,
              stockoutRisk: demandPrediction.stockoutRisk,
            },
            demandInsights: {
              predictedVelocity: demandPrediction.predictedVelocity,
              riskLevel: demandPrediction.riskLevel,
              reasoning: demandPrediction.reasoning,
              recommendation: demandPrediction.recommendation,
            },
          };

          results.push({ ...enhancedResult, url });
        } catch (error: any) {
          spinner.warn(`Failed to audit ${url}: ${error.message}`);
        }
      })
    );

    await Promise.all(promises);

    spinner.succeed(`Audited ${results.length}/${urls.length} URL(s)`);

    // Write output only if we have results
    if (results.length > 0) {
      const output = urls.length === 1 ? results[0] : results;

      // Create organized output path
      const filename = generateFilename('audit', 'json');
      const outputPath = await createOutputFile(brand, category, filename);

      await fs.writeFile(outputPath, JSON.stringify(output, null, 2));
      console.log(`\nResults written to ${outputPath}`);
    } else {
      console.log('\nNo results to write - all audits failed');
    }

    // Print summary
    if (results.length > 0) {
      console.log('\n--- Summary ---');
      for (const result of results) {
        console.log(`\nURL: ${result.url}`);
        console.log(`AI Cite Likelihood: ${result.scores.aiCiteLikelihood}/100`);

        // Display demand prediction
        if (result.scores.demandPrediction !== undefined) {
          const riskEmoji = getRiskEmoji(result.scores.stockoutRisk || 'low');
          console.log(`Demand Prediction: ${result.scores.demandPrediction}/100 ${riskEmoji} ${result.scores.stockoutRisk?.toUpperCase()} RISK`);
          if (result.demandInsights) {
            console.log(`  └─ ${result.demandInsights.reasoning}`);
            console.log(`  └─ Velocity: ${result.demandInsights.predictedVelocity}`);
          }
        }

        console.log(`Issues: ${result.issues.length} (${result.issues.filter(i => i.severity === 'high').length} high)`);
        console.log(`Next Actions: ${result.nextBestActions.length}`);
      }
    }
  } catch (error: any) {
    spinner.fail(`Audit failed: ${error.message}`);
    throw error;
  }
}
