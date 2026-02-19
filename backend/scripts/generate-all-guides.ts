#!/usr/bin/env node

import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { parse as parseYaml } from 'yaml';
import { generateGuide } from './generate-guide.js';
import type { GuideConfig } from './generate-guide.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CONFIG_PATH = join(__dirname, 'guide-config.yaml');

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const rawConfig = fs.readFileSync(CONFIG_PATH, 'utf-8');
  const guideConfig = parseYaml(rawConfig) as GuideConfig;

  const occasions = guideConfig.occasions;
  console.log(`generating ${occasions.length} guides...\n`);

  let completed = 0;
  let failed = 0;

  for (const occasion of occasions) {
    try {
      console.log(
        `[${completed + failed + 1}/${occasions.length}] generating: ${occasion.slug}`
      );
      await generateGuide(occasion, guideConfig.defaults);
      completed++;
    } catch (error) {
      console.error(`  ✗ failed to generate ${occasion.slug}:`, error);
      failed++;
    }

    // delay between generations to respect rate limits
    if (occasion !== occasions[occasions.length - 1]) {
      console.log('  waiting 5s before next generation...\n');
      await delay(5000);
    }
  }

  console.log(`\n✓ complete: ${completed} generated, ${failed} failed`);

  if (failed > 0) {
    process.exit(1);
  }
}

main();
