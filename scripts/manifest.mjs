// Builds the MCP Bundle manifest from the tool catalogue.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { annotationsOf, outputShape } from '../src/server.js';
import { PROMPTS } from '../src/prompts.js';
import { extraInput, TOOLS } from '../src/tools.js';

const root = new URL('..', import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

/** JSON Schema of a tool's arguments, as the server advertises them (defaults stay optional). */
export function inputSchemaOf(tool) {
  const schema = z.toJSONSchema(z.object({ ...tool.shape, extra_input: extraInput }), { io: 'input' });
  delete schema.$schema;
  return schema;
}

/** JSON Schema of the structured result every tool returns. */
export function outputSchemaJson() {
  const schema = z.toJSONSchema(z.object(outputShape));
  delete schema.$schema;
  return schema;
}

export function buildManifest({ withInputSchemas = false } = {}) {
  const m = {
  manifest_version: '0.3',
  name: pkg.name,
  display_name: 'Web Data Tools',
  icon: 'icon.png',
  version: pkg.version,
  description: 'Ninety-four web-data tools for agents: stock analysis and smart money, brand mentions, jobs, hiring signals, news, public tenders, new laws and bills, Indian district notices, grants and funding calls, government updates, weather and disaster alerts, research papers and patents, field trends and idea validation, prediction markets, sports, lottery, podcasts, startup funding, property auctions, local business leads, clinical trials, CVEs, FDA device clearances, US healthcare providers, US import records, reviews, contacts, real estate, Shopify, Home Depot, wholesale sourcing (Alibaba, 1688, AliExpress, IndiaMART), exhibitors, events, BBB, GitHub, Hacker News, Quora, Substack, Twitch, Kick, Bilibili, Vinted, Tabelog, competitor ads, podcast sponsors, trust centers, SaaS pricing, code violations, broadband and Indian telecom plans, US energy plans, grid queues, lead pipes, drug prices and surgery costs abroad.',
  long_description:
    'Runs ready-made Apify Actors (published by tacps126) on your own Apify account and returns clean JSON. ' +
    'Covers job postings from career pages, remote-job feeds, Wellfound, Dice, Indeed and Naukri, hiring signals, Google News, official government updates (US Federal Register, GOV.UK, European Commission, SEC, RBI, SEBI), public tenders and contract awards (US SAM.gov, EU TED, UK, France, Spain, Germany, Netherlands, Canada, Colombia, Australia, South Africa), research papers, preprints and patents, technology-field landscapes and idea validation, Trustpilot and app-store reviews, ' +
    'YouTube transcripts, new laws and bills, sanctions screening, product recalls, company registers, website contact details, German property listings, Shopify products and store analysis, trade-show exhibitor lists and upcoming events, prediction-market odds (Kalshi, Polymarket, Manifold, PredictIt), sports scores, box scores and betting lines, lottery results, podcasts, startup funding rounds, court and bank property auctions, local businesses by category and city, clinical trials (ClinicalTrials.gov), CVE vulnerabilities (NVD, CISA KEV, EPSS), FDA 510(k) and PMA device clearances, US healthcare providers (NPI Registry) and US import records (importers, suppliers, bills of lading). ' +
    `${PROMPTS.length} workflow prompts chain the tools for common jobs (cheapest medicine, energy plan switch, company due diligence, sanctions screening, competitor teardown, tender and grant finder, job shortlist, local lead list, supplier sourcing, field opportunity analysis and more). ` +
    'You pay Apify per result (about $1-3 per 1,000); every call has a spend cap.',
  author: { name: 'tacps126', email: 'tacps126@gmail.com', url: 'https://github.com/tacps126' },
  repository: { type: 'git', url: 'https://github.com/tacps126/webdata-tools-mcp' },
  homepage: 'https://github.com/tacps126/webdata-tools-mcp',
  support: 'https://github.com/tacps126/webdata-tools-mcp/issues',
  license: 'MIT',
  keywords: ['jobs', 'hiring-signals', 'news', 'research', 'patents', 'reviews', 'lead-generation', 'apify', 'web-scraping'],
  server: {
    type: 'node',
    entry_point: 'src/index.js',
    mcp_config: {
      command: 'node',
      args: ['${__dirname}/src/index.js'],
      env: {
        APIFY_TOKEN: '${user_config.apify_token}',
        WEBDATA_MAX_CHARGE_USD: '${user_config.max_charge_usd}',
        WEBDATA_TIMEOUT_SECS: '${user_config.timeout_secs}',
      },
    },
  },
  tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
  prompts: PROMPTS.map((p) => ({
    name: p.name,
    description: p.description,
    arguments: Object.keys(p.args),
    text: p.text(Object.fromEntries(Object.keys(p.args).map((k) => [k, `\${arguments.${k}}`]))),
  })),
  user_config: {
    apify_token: {
      type: 'string',
      title: 'Apify API token',
      description: 'From Apify Console > Settings > API & Integrations. Actors run on your account.',
      sensitive: true,
      required: true,
    },
    max_charge_usd: {
      type: 'number',
      title: 'Maximum spend per tool call (USD)',
      description: 'Apify stops a run when this is reached.',
      default: 0.5,
      min: 0.05,
      max: 20,
      required: false,
    },
    timeout_secs: {
      type: 'number',
      title: 'Maximum wait per tool call (seconds)',
      description: 'How long one call may run before it is stopped (30 to 300).',
      default: 150,
      min: 30,
      max: 300,
      required: false,
    },
  },
  compatibility: { platforms: ['darwin', 'win32', 'linux'], runtimes: { node: '>=18.0.0' } },
};
  // Smithery's registry requires an inputSchema on every tool of the server card, which the
  // MCPB manifest schema itself rejects; so only the Smithery copy of the bundle carries it.
  if (withInputSchemas) {
    m.tools = TOOLS.map((t) => ({
      name: t.name,
      title: t.title,
      description: t.description,
      inputSchema: inputSchemaOf(t),
      outputSchema: outputSchemaJson(),
      annotations: annotationsOf(t),
    }));
    // Smithery's registry wants MCP-style prompt arguments ({name, description, required});
    // the MCPB manifest schema wants plain names, so only this copy carries objects.
    m.prompts = PROMPTS.map((p) => ({
      ...m.prompts.find((x) => x.name === p.name),
      arguments: Object.entries(p.args).map(([name, schema]) => ({
        name,
        description: schema.description ?? name,
        required: !schema.safeParse(undefined).success,
      })),
    }));
  }
  return m;
}

