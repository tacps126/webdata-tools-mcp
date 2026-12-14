import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { z } from 'zod';
import { runActorSync } from '../src/apify.js';
import { GROUPS, PLAYBOOKS, SKILLS } from '../src/playbooks.js';
import { buildServer, formatResult, shrink } from '../src/server.js';
import { TOOLS } from '../src/tools.js';

const published = JSON.parse(readFileSync(new URL('./fixtures/actor-inputs.json', import.meta.url)));

// Valid sample arguments per tool, built from each tool's own zod shape + required values.
const SAMPLE = {
  analyze_stocks: { tickers: ['AAPL', 'SAP.DE'], rule_presets: ['golden-cross'] },
  get_stock_market_data: { tickers: ['NVDA'], include: ['analysis', 'factors'], rules: ['rsi_14 crosses above 30'] },
  get_market_pulse: { tickers: ['AAPL', 'TSLA'], min_alert_level: 'medium' },
  track_smart_money: { funds: ['Warren Buffett'], tickers: ['AAPL'], cot_markets: ['gold'] },
  monitor_brand: { brand: 'Notion', trustpilot_domains: ['notion.so'] },
  get_amazon_products: { queries: ['wireless earbuds'], marketplace: 'uk', min_rating: 4, max_items: 5 },
  get_facebook_pages: { pages: ['katzsdeli'] },
  search_google_hotels: { locations: ['Lisbon'], check_in: '2027-03-10', check_out: '2027-03-12', min_stars: 4 },
  get_threads_posts: { profiles: ['nasa'], replies_per_post: 2 },
  find_music_artists: { queries: ['lofi hip hop'], artist_type: 'independent' },
  find_creators: { queries: ['home barista'], min_engagement_rate: 2 },
  get_pinterest_pins: { queries: ['modern kitchen'], pins_per_source: 10 },
  get_instagram_posts: { profiles: ['nasa'], comments_per_post: 5 },
  search_app_stores: { queries: ['budget tracker'], free_only: true },
  get_website_markdown: { urls: ['https://docs.apify.com/academy'], max_depth: 1 },
  search_web_for_rag: { queries: ['what is rag'] },
  search_us_property_listings: { locations: ['Austin, TX'], min_rooms: 2, newest_first: true },
  search_google_news: { query: 'ai' },
  find_hiring_companies: { companies: ['https://jobs.lever.co/spotify'], role_keywords: ['data'] },
  get_company_jobs: { career_page_urls: ['https://jobs.lever.co/spotify'] },
  search_indeed_jobs: { query: 'react', location: 'Austin, TX', date_posted_days: '7' },
  get_trustpilot_reviews: { companies: ['apify.com'], star_ratings: ['1', '2'] },
  get_app_reviews: { apps: ['com.spotify.music'] },
  find_website_contacts: { websites: ['apify.com'] },
  find_local_businesses: { city: 'Pune', country_code: 'IN', categories: ['dentist'], max_items: 5 },
  search_german_property_listings: { locations: ['Berlin'], min_rooms: 2 },
  get_shopify_products: { stores: ['allbirds.com'], only_on_sale: true },
  get_walmart_products: { queries: ['air fryer'], max_items: 10 },
  get_coles_products: { queries: ['tim tam'], max_items: 10 },
  get_mercadolibre_products: { queries: ['iphone 15'], country: 'BR', max_items: 10 },
  get_home_depot_products: { queries: ['cordless drill'], zip_code: '30339', max_items: 10 },
  search_china_wholesale: { queries: ['led strip light'], sites: ['alibaba', 'aliexpress'], max_items: 10 },
  search_bbb_businesses: { search_terms: ['plumber'], location: 'Austin, TX', max_items: 10 },
  get_github_repos: { mode: 'trending', language: 'python', max_items: 10 },
  search_hacker_news: { mode: 'search', query: 'postgres', hours: 48, max_items: 10 },
  get_quora_answers: { links: ['https://www.quora.com/How-do-black-holes-form'], max_items: 5 },
  get_substack_posts: { publications: ['https://garymarcus.substack.com'], max_items: 5 },
  search_patreon_creators: { search_terms: ['podcast'], max_items: 5 },
  get_twitch_streams: { mode: 'streams', search: 'valorant', max_items: 10 },
  get_kick_channels: { channels: ['xqc'], max_items: 5 },
  get_bilibili_videos: { mode: 'search', search_terms: ['AI'], max_items: 10 },
  search_tabelog_restaurants: { keyword: 'sushi', area: 'osaka', max_items: 5 },
  search_vinted: { keywords: ['nike air max'], country: 'fr', max_items: 10 },
  search_indiamart_suppliers: { queries: ['led lights'], max_items: 10 },
  check_map_and_stock: { stores: ['https://www.allbirds.com/'], min_allowed_price: 90, max_items: 20 },
  find_code_violations: { cities: ['chicago'], keywords: ['roof'], max_items: 20 },
  check_trust_centers: { vendors: ['https://trust.drata.com/', 'notion.so'], required_frameworks: ['SOC 2'] },
  track_saas_pricing: { pages: ['https://linear.app/pricing'] },
  find_podcast_sponsors: { podcast_search: ['startup'], max_items: 20 },
  get_competitor_ads: { advertisers: ['nike.com'], sources: ['google', 'meta'], max_items: 20 },
  compare_broadband_providers: { country: 'US', postal_codes: ['94107'], max_items: 20 },
  get_india_telecom_tariffs: { circles: ['Delhi'], operators: ['Jio'], max_items: 20 },
  compare_drug_prices: { drugs: ['atorvastatin 20mg'], countries: ['US', 'IN'] },
  estimate_medical_trip: { procedure: 'knee-replacement', countries: ['IN', 'TR'], home_country: 'US', home_city: 'Chicago' },
  compare_energy_plans: { zip_codes: ['75201'], monthly_usage_kwh: 1200, max_items: 50 },
  check_lead_pipes: { addresses: ['5757 Trumbull St, Detroit, MI 48208'] },
  find_grid_capacity: { operators: ['ERCOT'], states: ['TX'], resource_types: ['solar', 'storage'], max_items: 100 },
  search_meta_ads: { advertisers: ['Allbirds'], max_items: 10 },
  get_x_profiles: { accounts: ['NASA'], posts_per_profile: 5 },
  get_x_trends: { places: ['worldwide'], max_per_place: 10 },
  get_trade_show_exhibitors: { shows: ['medica'], urls: ['https://ish.messefrankfurt.com/frankfurt/en/exhibitor-search.html'], max_items: 20 },
  find_events: { searches: ['AI'], location: 'London', urls: ['https://luma.com/ai'], max_items: 10 },
  search_naukri_jobs: { query: 'python developer', location: 'Bangalore', max_items: 5 },
  search_europe_jobs: { query: 'nurse', countries: ['de', 'se'], max_items: 5 },
  search_asia_pacific_jobs: { query: 'nurse', countries: ['sg', 'my'], max_items: 5 },
  find_remote_jobs: { title_includes: ['engineer'], countries: ['US'] },
  search_startup_jobs: { role: 'software engineer', city: 'San Francisco' },
  search_tech_jobs: { query: 'data engineer', location: 'New York' },
  search_research: { queries: ['solid state battery'], posted_within_days: 30 },
  search_gov_updates: { keywords: ['AI'], jurisdictions: ['uk'] },
  search_tenders: { sectors: ['tech'], countries: ['GB'] },
  get_alerts: { countries: ['IN'], hazards: ['flood'] },
  search_grants: { keywords: ['battery'], countries: ['EU'] },
  get_india_district_notices: { states: ['Bihar'], categories: ['tenders'] },
  search_legislation: { keywords: ['sanctions'], countries: ['EU'] },
  find_companies: { countries: ['FR'], industry_codes: ['56.10'] },
  get_youtube_transcripts: { videos: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ'], max_items: 1 },
  get_supplier_contracts: { suppliers: ['Accenture'], countries: ['GB'] },
  screen_sanctions: { names: ['Rosneft'], date_of_birth: '1952' },
  search_recalls: { keywords: ['peanut'], categories: ['food'] },
  analyze_field: { fields: ['solid state battery'] },
  validate_idea: { ideas: ['a drone that plants trees'] },
  analyze_shopify_stores: { stores: ['allbirds.com'] },
  get_prediction_markets: { search: 'fed rate', platforms: ['kalshi'], history_days: 30 },
  get_sports_data: { leagues: ['nfl'], data_type: 'odds', days_back: 7, game_status: 'final', match_type: 'singles' },
  get_lottery_results: { games: ['powerball'], data_type: 'stats' },
  search_podcasts: { chart_genres: ['Technology'], include_episodes: true, with_email_only: true },
  search_startup_funding: { states: ['CA'], industries: ['Biotechnology'], min_amount_raised: 1000000 },
  find_property_auctions: { countries: ['IT'], location: 'Milano', radius_km: 25, budget_max: 250000, profile: 'bargainHunter' },
  search_clinical_trials: { condition: 'obesity', phases: ['PHASE3'], statuses: ['RECRUITING'] },
  search_vulnerabilities: { vendors: ['microsoft'], severities: ['CRITICAL'], known_exploited_only: true },
  search_fda_device_clearances: { applicant: 'Medtronic', specialties: ['Cardiovascular'] },
  search_healthcare_providers: { specialties: ['Dentist'], cities: ['Austin'], states: ['TX'], with_phone_only: true },
  search_import_records: { companies: ['Allbirds'], find_lookalikes: true, include_shipments: true },
};

test('every tool has a sample and a published Actor to map onto', () => {
  for (const t of TOOLS) {
    assert.ok(SAMPLE[t.name], `no sample for ${t.name}`);
    assert.ok(published[t.actor], `${t.actor} missing from fixtures/actor-inputs.json`);
  }
});

test('mapped input only uses fields the published Actor accepts', () => {
  for (const t of TOOLS) {
    const args = z.object(t.shape).parse(SAMPLE[t.name]);
    const input = t.map(args);
    const unknown = Object.keys(input).filter((k) => !published[t.actor].includes(k));
    assert.deepEqual(unknown, [], `${t.name} sends unknown fields to ${t.actor}`);
    assert.ok(Number.isInteger(t.limit(args)) && t.limit(args) > 0, `${t.name} limit`);
  }
});

test('empty optional values are not sent', () => {
  const t = TOOLS.find((x) => x.name === 'search_indeed_jobs');
  const input = t.map(z.object(t.shape).parse({ query: 'react' }));
  assert.equal('locations' in input, false);
  assert.equal('jobType' in input, false);
});

test('tools that need a source reject calls without one', () => {
  const hiring = TOOLS.find((x) => x.name === 'find_hiring_companies');
  assert.match(hiring.check({ role_keywords: ['data'] }), /companies|searches/);
  const jobs = TOOLS.find((x) => x.name === 'get_company_jobs');
  assert.match(jobs.check({}), /career_page_urls or company_names/);
  const yt = TOOLS.find((x) => x.name === 'get_youtube_transcripts');
  assert.match(yt.check({}), /videos .* or searches/);
});

test('runActorSync sends token, limit and spend cap; parses items', async () => {
  let seen;
  const fetchImpl = async (url, init) => {
    seen = { url: String(url), init };
    return new Response(JSON.stringify([{ a: 1 }]), { status: 201, headers: { 'x-apify-run-id': 'r1' } });
  };
  const out = await runActorSync({
    actor: 'tacps126/google-news',
    input: { queries: ['x'] },
    limit: 5,
    token: 'tok',
    maxChargeUsd: 0.25,
    fetchImpl,
  });
  assert.deepEqual(out, { items: [{ a: 1 }], runId: 'r1' });
  const url = new URL(seen.url);
  assert.equal(url.pathname, '/v2/acts/tacps126~google-news/run-sync-get-dataset-items');
  assert.equal(url.searchParams.get('limit'), '5');
  assert.equal(url.searchParams.get('maxTotalChargeUsd'), '0.25');
  assert.equal(seen.init.headers.authorization, 'Bearer tok');
  assert.equal(url.search.includes('tok'), false, 'token must not be in the URL');
});

test('runActorSync turns API failures into readable errors', async () => {
  const make = (status, body) => async () => new Response(body, { status });
  const base = { actor: 'a/b', input: {}, limit: 1, token: 't', maxChargeUsd: 1 };
  await assert.rejects(runActorSync({ ...base, token: '' }), /APIFY_TOKEN is not set/);
  await assert.rejects(runActorSync({ ...base, fetchImpl: make(401, '{}') }), /rejected the API token/);
  await assert.rejects(
    runActorSync({ ...base, fetchImpl: make(402, '{"error":{"message":"limit"}}') }),
    /Not enough Apify credit.*limit/,
  );
  await assert.rejects(runActorSync({ ...base, fetchImpl: make(408, '{}') }), /did not finish in time/);
});

test('shrink and formatResult bound the output size', () => {
  assert.equal(shrink('x'.repeat(2000)).length, 603);
  const items = Array.from({ length: 400 }, (_, i) => ({ i, text: 'y'.repeat(500) }));
  const out = formatResult({ title: 'T' }, items);
  assert.ok(out.length < 61_000);
  assert.match(out, /Showing the first \d+ of 400/);
});

test('server registers every tool and surfaces missing-token errors', async () => {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const server = buildServer({ env: {}, fetchImpl: async () => assert.fail('must not call network') });
  const client = new Client({ name: 'test', version: '0' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);

  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), TOOLS.map((t) => t.name).sort());
  for (const t of tools) assert.ok(t.description.length > 40, t.name);

  const res = await client.callTool({ name: 'search_google_news', arguments: { query: 'ai' } });
  assert.equal(res.isError, true);
  assert.match(res.content[0].text, /APIFY_TOKEN/);
  await client.close();
});

test('a successful call returns text plus validated structured content', async () => {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const items = [{ title: 'A', text: 'x'.repeat(2000) }, { title: 'B' }];
  const fetchImpl = async () => new Response(JSON.stringify(items), { status: 201 });
  const server = buildServer({ env: { APIFY_TOKEN: 't' }, fetchImpl });
  const client = new Client({ name: 'test', version: '0' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);

  const { tools } = await client.listTools();
  for (const t of tools) {
    assert.equal(t.outputSchema.type, 'object', `${t.name} outputSchema`);
    assert.equal(t.annotations.readOnlyHint, true, `${t.name} annotations`);
    assert.equal(t.annotations.destructiveHint, false);
  }

  const res = await client.callTool({ name: 'search_google_news', arguments: { query: 'ai' } });
  assert.notEqual(res.isError, true);
  assert.equal(res.structuredContent.tool, 'search_google_news');
  assert.equal(res.structuredContent.count, 2);
  assert.equal(res.structuredContent.truncated, false);
  assert.equal(res.structuredContent.items[0].text.length, 603, 'long text is shortened');
  assert.match(res.content[0].text, /2 result/);
  await client.close();
});

test('exhibitor links go as {url} objects and the limit counts every show', () => {
  const t = TOOLS.find((x) => x.name === 'get_trade_show_exhibitors');
  const args = z.object(t.shape).parse(SAMPLE[t.name]);
  const input = t.map(args);
  assert.deepEqual(input.startUrls, [{ url: 'https://ish.messefrankfurt.com/frankfurt/en/exhibitor-search.html' }]);
  assert.deepEqual(input.exhibitionList, ['medica']);
  assert.equal(t.limit(args), 40);
  assert.equal('startUrls' in t.map(z.object(t.shape).parse({ shows: ['medica'] })), false);
});

test('find_events sends links as {url} objects and counts each search per site', () => {
  const t = TOOLS.find((x) => x.name === 'find_events');
  const args = z.object(t.shape).parse(SAMPLE[t.name]);
  const input = t.map(args);
  assert.deepEqual(input.startUrls, [{ url: 'https://luma.com/ai' }]);
  assert.equal(input.location, 'London');
  assert.equal(t.limit(args), 40);
});

test('analyst prompts carry the rubric and name the tool to call', async () => {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const server = buildServer({ env: {} });
  const client = new Client({ name: 'test', version: '0' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  const { prompts } = await client.listPrompts();
  assert.ok(prompts.some((p) => p.name === 'field-opportunity-analysis') && prompts.some((p) => p.name === 'idea-validation'));
  const field = await client.getPrompt({ name: 'field-opportunity-analysis', arguments: { fields: 'sodium-ion battery; solid state battery' } });
  const text = field.messages[0].content.text;
  assert.match(text, /analyze_field tool with fields \["sodium-ion battery","solid state battery"\]/);
  assert.match(text, /labToMarketGap/);
  assert.match(text, /Evidence quality/);
  const idea = await client.getPrompt({ name: 'idea-validation', arguments: { idea: 'a drone that plants trees' } });
  assert.match(idea.messages[0].content.text, /validate_idea tool with ideas \["a drone that plants trees"\]/);
});

test('link-list inputs get a scheme (Apify rejects bare domains)', () => {
  const t = TOOLS.find((x) => x.name === 'check_trust_centers');
  const input = t.map(z.object(t.shape).parse({ vendors: ['notion.so', 'https://trust.drata.com/'] }));
  assert.deepEqual(input.startUrls, [{ url: 'https://notion.so' }, { url: 'https://trust.drata.com/' }]);
});

test('every tool is routed in exactly one group, and groups name only real tools', () => {
  const seen = GROUPS.flatMap((g) => g.tools);
  for (const t of TOOLS) assert.equal(seen.filter((n) => n === t.name).length, 1, `${t.name} must sit in one group`);
  for (const n of seen) assert.ok(TOOLS.some((t) => t.name === n), `unknown tool ${n} in GROUPS`);
});

test('workflow prompts name real tools, belong to a skill, and use plain typing', async () => {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const server = buildServer({ env: {} });
  const client = new Client({ name: 'test', version: '0' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  const { prompts } = await client.listPrompts();
  assert.equal(prompts.length, PLAYBOOKS.length + 2);
  const names = new Set(TOOLS.map((t) => t.name));
  const skills = new Set(SKILLS.map((s) => s.name));
  const fields = new Set(TOOLS.flatMap((t) => Object.keys(t.shape)));
  const verb = /\b(?:get|search|find|check|compare|analyze|track|estimate|validate|screen|monitor)_[a-z0-9_]+\b/g;
  for (const p of PLAYBOOKS) {
    assert.ok(skills.has(p.skill), `${p.name}: unknown skill ${p.skill}`);
    const args = Object.fromEntries(Object.keys(p.args).map((k) => [k, 'x']));
    const { messages } = await client.getPrompt({ name: p.name, arguments: args });
    const text = messages[0].content.text;
    for (const n of text.match(verb) || []) if (!fields.has(n)) assert.ok(names.has(n), `${p.name}: unknown tool ${n}`);
    assert.doesNotMatch(text, /[\u2014\u2013\u2018\u2019\u201c\u201d\u2026\u2192]/, `${p.name}: plain typing`);
  }
  for (const s of SKILLS) assert.ok(PLAYBOOKS.some((p) => p.skill === s.name), `skill ${s.name} has no playbook`);
  const instructions = client.getInstructions();
  assert.match(instructions, /Which tools answer what/);
  for (const t of TOOLS) assert.ok(instructions.includes(t.name), `${t.name} missing from instructions`);
});

test('generated skills are up to date', () => {
  execFileSync(process.execPath, [new URL('../scripts/build-skills.mjs', import.meta.url).pathname, '--check']);
});
