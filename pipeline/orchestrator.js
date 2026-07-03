#!/usr/bin/env node
/**
 * Apex Market Pulse — Pipeline Orchestrator
 * 
 * Runs the 5-station pipeline end-to-end for a given client.
 * 
 * Usage:
 *   node orchestrator.js --niche dental --region uk --client-id CLIENT_01
 *   node orchestrator.js --niche real-estate --region uk --client-id CLIENT_02 --station gap-report
 * 
 * Stations:
 *   1. market-scan   — discover competitors, scan ads, map funnels, audit content  
 *   2. gap-report    — calculate revenue gap, rank strategies, score opportunity
 *   3. offer-build   — construct value prop, build LP brief, draft ad creative  
 *   4. campaign-launch — deploy pages, launch ads, activate email/SMS sequences  
 *   5. revenue-track  — monitor metrics, calculate ROI, flag optimisations
 * 
 * @package   ApexAutomationLab
 * @module    Pipeline Orchestrator
 * @version   1.0.0-beta
 */

import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// ──────────────────────────────────────────────
// CLI argument parser
// ──────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const args = Object.fromEntries(
  process.argv.slice(2)
    .map(a => a.replace(/^--?/, '').split('='))
    .map(([k, v]) => [k, v || true])
);

const { niche, region, 'client-id': clientId, station, stations, 'dry-run': dryRun } = args;

if (!niche || !region || !clientId) {
  console.error('Usage: orchestrator.js --niche <niche> --region <region> --client-id <id> [--station <id>] [--dry-run]');
  console.error('Example: orchestrator.js --niche dental --region uk --client-id CLIENT_DENTAL_01');
  process.exit(1);
}

// ──────────────────────────────────────────────
// Config loader
// ──────────────────────────────────────────────
const CONFIG_DIR = resolve(__dirname, 'config');

function loadJSON(filename) {
  try {
    return JSON.parse(readFileSync(resolve(CONFIG_DIR, filename), 'utf-8'));
  } catch (err) {
    throw new Error(`Failed to load config ${filename}: ${err.message}`);
  }
}

// ──────────────────────────────────────────────
// Station loader — dynamically requires station modules
// ──────────────────────────────────────────────
async function loadStation(stationId) {
  const modulePath = resolve(__dirname, 'stations', `${stationId}.js`);
  try {
    const mod = await import(modulePath);
    return mod;
  } catch {
    throw new Error(`Station module not found: ${stationId}.js. Expected at: ${modulePath}`);
  }
}

// ──────────────────────────────────────────────
// Pipeline runner
// ──────────────────────────────────────────────
async function buildPipeline() {
  const nicheConfig = loadJSON('niches.json');
  const regionConfig = loadJSON(`regions/${region}.json`);
  const pipelineConfig = loadJSON('pipeline-config.json');

  // Validate inputs
  if (!nicheConfig.niches[niche]) {
    throw new Error(`Unknown niche "${niche}". Available: ${Object.keys(nicheConfig.niches).join(', ')}`);
  }
  if (nicheConfig.niches[niche].regions && !nicheConfig.niches[niche].regions.includes(region)) {
    throw new Error(`Region "${region}" not supported for niche "${niche}". Available: ${nicheConfig.niches[niche].regions.join(', ')}`);
  }

  const nicheData = nicheConfig.niches[niche];
  const { stations: stationDefs } = pipelineConfig;

  // Determine which stations to run
  const stationsToRun = station
    ? stationDefs.filter(s => s.id === station)
    : stationDefs.sort((a, b) => a.order - b.order);

  if (stationsToRun.length === 0) {
    throw new Error(`Unknown station "${station}". Available: ${stationDefs.map(s => s.id).join(', ')}`);
  }

  console.log(`\n🔮 Apex Market Pulse — Pipeline Orchestrator`);
  console.log(`   Client: ${clientId}  |  Niche: ${niche}  |  Region: ${region}`);
  console.log(`   Mode: ${dryRun ? 'DRY RUN' : 'LIVE'}\n`);

  // Build shared context
  const ctx = {
    clientId,
    niche,
    nicheData,
    region,
    regionConfig,
    pipelineConfig,
    startedAt: new Date().toISOString(),
    stationOutputs: {},
    errors: [],
    dryRun: !!dryRun
  };

  // Run stations sequentially
  for (const stationDef of stationsToRun) {
    const startTime = Date.now();
    console.log(`\n▶ Station ${stationDef.order}/5: ${stationDef.id} — ${stationDef.name}`);
    console.log(`  ${stationDef.description}`);

    if (dryRun) {
      console.log(`  ⏭ Dry run — skipping execution.`);
      ctx.stationOutputs[stationDef.id] = { dryRun: true, skippedAt: new Date().toISOString() };
      continue;
    }

    try {
      const stationModule = await loadStation(stationDef.id);
      const result = await Promise.race([
        stationModule.run(ctx),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Station timed out after ${stationDef.timeoutMs}ms`)), stationDef.timeoutMs)
        )
      ]);

      ctx.stationOutputs[stationDef.id] = {
        ...result,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startTime
      };

      console.log(`  ✅ Completed in ${ctx.stationOutputs[stationDef.id].durationMs}ms`);
    } catch (err) {
      const { maxRetries = 0, backoffMs = 0 } = stationDef.retryPolicy || {};
      console.error(`  ❌ Failed: ${err.message}`);

      // Retry logic
      let retried = false;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        console.log(`  🔄 Retry ${attempt}/${maxRetries} in ${backoffMs}ms...`);
        await new Promise(r => setTimeout(r, backoffMs * attempt));

        try {
          const stationModule = await loadStation(stationDef.id);
          const retryResult = await stationModule.run(ctx);
          ctx.stationOutputs[stationDef.id] = {
            ...retryResult,
            completedAt: new Date().toISOString(),
            durationMs: Date.now() - startTime,
            retried: true
          };
          retried = true;
          console.log(`  ✅ Succeeded on retry ${attempt}`);
          break;
        } catch (retryErr) {
          console.error(`  ❌ Retry ${attempt} also failed: ${retryErr.message}`);
        }
      }

      if (!retried) {
        ctx.errors.push({
          station: stationDef.id,
          error: err.message,
          timestamp: new Date().toISOString()
        });
        console.log(`  ⚠ Continuing despite error in ${stationDef.id}`);
      }
    }
  }

  // ──────────────────────────────────────────────
  // Final report
  // ──────────────────────────────────────────────
  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`📊 Pipeline Complete — ${clientId}`);
  console.log(`   Niche: ${niche}  |  Region: ${region}`);
  console.log(`   Stations run: ${stationsToRun.length}  |  Errors: ${ctx.errors.length}`);
  console.log(`   Duration: ${Date.now() - new Date(ctx.startedAt).getTime()}ms`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

  if (ctx.errors.length > 0) {
    console.error('Errors encountered:');
    ctx.errors.forEach(e => console.error(`  ✗ ${e.station}: ${e.error}`));
  }

  return ctx;
}

// ──────────────────────────────────────────────
// Main
// ──────────────────────────────────────────────
buildPipeline()
  .then(ctx => {
    if (ctx.errors.length > 0) process.exit(1);
    process.exit(0);
  })
  .catch(err => {
    console.error(`\n💥 Pipeline fatal error: ${err.message}`);
    process.exit(1);
  });
