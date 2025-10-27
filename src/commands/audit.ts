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

          // Calculate demand prediction with PDP signals and sample inventory data
          // TODO: In production, fetch real inventory data from EKOM platform
          // NOTE: Using simulated PDP signals for MVP demo (Amazon blocks scrapers)
          const demandPrediction = calculateDemandPrediction({
            aiCiteLikelihood: validated.scores.aiCiteLikelihood,
            category: category || 'general',
            currentStock: 45,           // Sample data
            averageDailySales: 3,       // Sample data
            seasonalFactor: 50,         // Default neutral
            // PDP signals from extracted data (with fallback to simulated data for demo)
            price: data.signals?.price || 24.99,        // Simulated: low price point
            reviewCount: data.signals?.reviewCount || 1247,  // Simulated: moderate social proof
            rating: data.signals?.rating || 4.3,        // Simulated: good rating
            inStock: data.signals?.inStock ?? true,     // Simulated: in stock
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
              inventoryRecommendation: demandPrediction.inventoryRecommendation,
              demandDrivers: demandPrediction.demandDrivers,
              timeline: demandPrediction.timeline,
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

            // Display inventory recommendations
            if (result.demandInsights.inventoryRecommendation) {
              const inv = result.demandInsights.inventoryRecommendation;
              console.log(`\n  Inventory Recommendations:`);
              console.log(`  ├─ Current Stock: ${inv.currentStock} units`);
              console.log(`  ├─ Recommended Safety Stock: ${inv.recommendedSafetyStock} units (+${inv.unitsNeeded} needed)`);
              console.log(`  ├─ Reorder Point: When stock hits ${inv.reorderPoint} units`);
              console.log(`  └─ Lead Time Buffer: ${inv.leadTimeBuffer} days`);
            }

            // Display demand drivers
            if (result.demandInsights.demandDrivers && result.demandInsights.demandDrivers.length > 0) {
              console.log(`\n  Demand Drivers Detected:`);
              result.demandInsights.demandDrivers.forEach(driver => {
                const icon = driver.detected ? '✅' : '⚠️';
                console.log(`  ${icon} ${driver.factor} (${driver.impact})`);
              });
            }

            // Display timeline
            if (result.demandInsights.timeline) {
              const t = result.demandInsights.timeline;
              console.log(`\n  Demand Timeline:`);
              console.log(`  ├─ Next 7 days: ${t.next7Days} expected`);
              console.log(`  ├─ Next 30 days: ${t.next30Days} expected`);
              if (t.peakWindow) {
                console.log(`  └─ Peak risk window: ${t.peakWindow}`);
              }
            }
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
