#!/usr/bin/env node

import { Command } from 'commander';
import { auditCommand } from './commands/audit.js';
import { fixCommand } from './commands/fix.js';
import { simulateCommand } from './commands/simulate.js';

const program = new Command();

program
  .name('ekom-cli')
  .description('AI-powered PDP audit, fix, and simulation CLI for e-commerce')
  .version('0.1.0');

// Audit command
program
  .command('audit')
  .description('Audit a PDP for AI/SEO discoverability and structured-data health')
  .argument('[url]', 'URL of the product detail page')
  .option('--file <path>', 'Path to file with newline-delimited URLs')
  .option('--brand <name>', 'Brand name', 'Unknown Brand')
  .option('--voice <tone>', 'Brand voice/tone', 'professional and helpful')
  .option('--category <category>', 'Product category (e.g., "watches", "apparel")')
  .action(async (url, options) => {
    try {
      if (!url && !options.file) {
        console.error('Error: Either provide a URL or use --file');
        process.exit(1);
      }
      await auditCommand(url || options.file, {
        brand: options.brand,
        voice: options.voice,
        file: options.file,
        category: options.category,
      });
    } catch (error: any) {
      console.error(`Error: ${error.message}`);
      process.exit(1);
    }
  });

// Fix command
program
  .command('fix')
  .description('Fix PDP copy and JSON-LD via brand-safe rewrites')
  .argument('<url>', 'URL of the product detail page')
  .option('--brand <name>', 'Brand name', 'Unknown Brand')
  .option('--voice <tone>', 'Brand voice/tone', 'professional and helpful')
  .option('--category <category>', 'Product category (e.g., "watches", "apparel")')
  .option('--export <path>', 'Output filename for human diff')
  .action(async (url, options) => {
    try {
      await fixCommand(url, {
        brand: options.brand,
        voice: options.voice,
        category: options.category,
        export: options.export,
      });
    } catch (error: any) {
      console.error(`Error: ${error.message}`);
      process.exit(1);
    }
  });

// Simulate command
program
  .command('simulate')
  .description('Simulate AI-answer visibility on buying-intent queries')
  .argument('<url>', 'URL of the product detail page')
  .requiredOption('--queries <queries...>', 'Buying-intent queries to simulate')
  .option('--brand <name>', 'Brand name', 'Unknown Brand')
  .option('--category <category>', 'Product category (e.g., "watches", "apparel")')
  .option('--report <path>', 'Output filename for simulation report')
  .action(async (url, options) => {
    try {
      await simulateCommand(url, {
        brand: options.brand,
        queries: options.queries,
        category: options.category,
        report: options.report,
      });
    } catch (error: any) {
      console.error(`Error: ${error.message}`);
      process.exit(1);
    }
  });

program.parse();
