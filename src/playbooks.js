// Ready-made workflows over the tools. One source for three things an AI picks up:
// - GROUPS: which tool answers which kind of question (sent as server instructions at connect time),
// - PLAYBOOKS: step-by-step jobs that chain tools (each one is an MCP prompt),
// - SKILLS: playbooks bundled by domain into SKILL.md files (scripts/build-skills.mjs writes skills/).
// Every tool must sit in a group (test/tools.test.js checks), so a new tool is never left unrouted.
// Plain typing only: no em dashes, curly quotes or arrows.

import { z } from 'zod';

export const GROUPS = [
  { key: 'jobs', title: 'Jobs and hiring', when: 'job search, salaries, who is hiring, company job lists', tools: ['get_company_jobs', 'find_remote_jobs', 'search_startup_jobs', 'search_tech_jobs', 'search_indeed_jobs', 'search_naukri_jobs', 'search_europe_jobs', 'search_asia_pacific_jobs', 'find_hiring_companies'] },
  { key: 'leads', title: 'Leads and companies', when: 'lead lists, contacts, company facts, buying signals, trade shows', tools: ['find_website_contacts', 'find_local_businesses', 'search_bbb_businesses', 'find_companies', 'search_startup_funding', 'get_trade_show_exhibitors', 'find_events', 'get_facebook_pages', 'analyze_shopify_stores', 'find_code_violations', 'search_import_records'] },
  { key: 'competitors', title: 'Competitors and market', when: 'competitor ads, pricing pages, changelogs, vendor security, sponsors', tools: ['get_competitor_ads', 'search_meta_ads', 'track_saas_pricing', 'check_trust_centers', 'find_podcast_sponsors'] },
  { key: 'reviews', title: 'Reviews, news and social', when: 'what people say: reviews, news, mentions, social posts, forums', tools: ['monitor_brand', 'get_trustpilot_reviews', 'get_app_reviews', 'search_app_stores', 'search_google_news', 'get_x_profiles', 'get_x_trends', 'get_threads_posts', 'get_instagram_posts', 'get_pinterest_pins', 'get_youtube_transcripts', 'search_hacker_news', 'get_quora_answers', 'get_substack_posts', 'get_github_repos'] },
  { key: 'creators', title: 'Creators, streamers and podcasts', when: 'influencers, streamers, podcasts, music artists, creator outreach', tools: ['find_creators', 'find_music_artists', 'search_podcasts', 'get_twitch_streams', 'get_kick_channels', 'search_patreon_creators', 'get_bilibili_videos'] },
  { key: 'gov', title: 'Government, tenders and compliance', when: 'tenders, grants, new laws, regulator updates, sanctions, recalls, alerts', tools: ['search_tenders', 'get_supplier_contracts', 'search_grants', 'search_legislation', 'search_gov_updates', 'get_india_district_notices', 'screen_sanctions', 'search_recalls', 'get_alerts'] },
  { key: 'research', title: 'Research, patents and technology', when: 'papers, patents, field trends, idea checks, vulnerabilities', tools: ['search_research', 'analyze_field', 'validate_idea', 'search_vulnerabilities'] },
  { key: 'health', title: 'Health', when: 'medicine prices, surgery costs abroad, clinical trials, medical devices, doctors', tools: ['compare_drug_prices', 'estimate_medical_trip', 'search_clinical_trials', 'search_fda_device_clearances', 'search_healthcare_providers'] },
  { key: 'commerce', title: 'Shopping, products and sourcing', when: 'product prices, stock, MAP checks, marketplaces, wholesale suppliers, resale', tools: ['get_amazon_products', 'get_walmart_products', 'get_home_depot_products', 'get_coles_products', 'get_mercadolibre_products', 'get_shopify_products', 'check_map_and_stock', 'search_china_wholesale', 'search_indiamart_suppliers', 'search_vinted'] },
  { key: 'property', title: 'Property', when: 'homes to rent or buy, property auctions', tools: ['search_us_property_listings', 'search_german_property_listings', 'find_property_auctions'] },
  { key: 'finance', title: 'Markets and finance', when: 'stocks, ETFs, crypto, fund holdings, insider and congress trades, prediction odds', tools: ['analyze_stocks', 'get_stock_market_data', 'get_market_pulse', 'track_smart_money', 'get_prediction_markets'] },
  { key: 'utilities', title: 'Home bills and utilities', when: 'electricity and gas plans, internet providers, phone plans, tap water, grid capacity', tools: ['compare_energy_plans', 'compare_broadband_providers', 'get_india_telecom_tariffs', 'check_lead_pipes', 'find_grid_capacity'] },
  { key: 'travel', title: 'Travel, food and leisure', when: 'hotels, restaurants, sports scores and odds, lottery numbers', tools: ['search_google_hotels', 'search_tabelog_restaurants', 'get_sports_data', 'get_lottery_results'] },
  { key: 'web', title: 'Read the web', when: 'read any page as Markdown, web search for an answer with sources', tools: ['get_website_markdown', 'search_web_for_rag'] },
];

// Rules every playbook follows.
export const RULES = `Rules:
- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.`;

const opt = (v, text) => (v && String(v).trim() ? text(String(v).trim()) : '');
const s = (desc) => z.string().describe(desc);
const o = (desc) => z.string().optional().describe(desc);

/**
 * A playbook: name (the MCP prompt name), skill (the SKILL.md it belongs to), title, description
 * (when to use it), args (zod strings), steps(args) (the numbered steps), answer (the shape of the
 * answer) and optional rules (extra lines).
 */
export const PLAYBOOKS = [
  // ---- household savings (people)
  {
    name: 'cheapest-medicine', skill: 'household-savings', title: 'Find the cheapest price for a medicine',
    description: 'Compare one or more medicines across online pharmacies and official price lists (US, India, UK), with generics that have the same ingredient, and say where to buy.',
    args: { drugs: s('Medicines with strength, e.g. "atorvastatin 20mg; metformin 500mg".'), countries: o('Countries to compare: US, IN, GB. Default all three.'), city: o('Indian city for local pharmacy prices, e.g. "Bangalore".') },
    steps: (a) => [
      `Call compare_drug_prices with drugs: ${a.drugs}${opt(a.countries, (v) => `, countries: ${v}`)}${opt(a.city, (v) => `, india_cities: ${v}`)}, same_ingredient: true, only_in_stock: true, include_summaries: true.`,
      'Group the offers per medicine and strength; compare price per unit (per tablet), not per pack.',
      'Pick the cheapest in-stock offer per country, the cheapest generic with the same ingredient, and the gap between countries.',
    ],
    answer: 'A short answer first (where it is cheapest and the price per unit), then a table per medicine: pharmacy, pack, price, price per unit, in stock, link. End with what to check (prescription rules, shipping, same strength and form).',
    rules: ['Never advise changing a medicine or dose; say to ask a pharmacist or doctor before switching to a generic.'],
  },
  {
    name: 'energy-plan-switch', skill: 'household-savings', title: 'Find a cheaper electricity or gas plan',
    description: 'Compare retail electricity and gas plans for a US ZIP code against the default utility price and name the plans worth switching to.',
    args: { zip: s('US ZIP code, e.g. "75201".'), usage_kwh: o('Monthly use in kWh. Default 1000.'), prefs: o('Preferences, e.g. "fixed rate, no cancellation fee, 100% renewable".') },
    steps: (a) => [
      `Call compare_energy_plans with zip_codes: ${a.zip}, monthly_usage_kwh: ${a.usage_kwh || 1000}, energy_types: electricity${opt(a.prefs, (v) => ` and set the filters that match "${v}" (rate_types, no_cancellation_fee, min_renewable_pct, min_term_months)`)}.`,
      'Rank by the monthly cost at the user\'s usage, including all charges. Compare with the utility default price when the rows carry one.',
      'Name picks: cheapest overall, cheapest fixed with no cancellation fee, cheapest 12+ months, cheapest 100% renewable.',
    ],
    answer: 'The yearly saving against the default first, then a picks table (plan, provider, rate, term, cancellation fee, renewable share, monthly cost, link) and what to check before signing (introductory rates, minimum usage charges, contract end).',
  },
  {
    name: 'internet-and-phone-plans', skill: 'household-savings', title: 'Compare internet and phone plans',
    description: 'Internet providers serving a postal code (US, India, UK, Canada, Australia, Germany and more) and, in India, every mobile and broadband tariff by circle.',
    args: { country: s('Country code, e.g. "US", "IN", "GB".'), postal_code: o('Postal or ZIP code for home internet.'), circle: o('Indian telecom circle for mobile plans, e.g. "Delhi".'), needs: o('What matters, e.g. "fibre, 300 Mbps, under $60", "unlimited calls, 2GB a day".') },
    steps: (a) => [
      opt(a.postal_code, (v) => `Call compare_broadband_providers with country: ${a.country}, postal_codes: ${v}${opt(a.needs, (n) => ` and set min_download_mbps, max_monthly_price and connection_types from "${n}"`)}.`) || 'Skip home internet if no postal code is given.',
      opt(a.circle, (v) => `Call get_india_telecom_tariffs with circles: ${v}, billing_types: prepaid, and filter from "${a.needs || 'the user\'s needs'}" (min_validity_days, only_with_ott).`) || 'Skip Indian mobile tariffs unless the user is in India.',
      'Compare price per month (and for mobile, price per day and per GB).',
    ],
    answer: 'Best value pick first with the reason, then a table: provider or operator, plan, speed or data, validity, price, price per month or per day, link.',
  },
  {
    name: 'home-water-check', skill: 'household-savings', title: 'Check lead pipes and tap water at a US address',
    description: 'For a US address or ZIP code: the water system that serves it, the service line material on record, lead at the tap over time, PFAS tests and violations.',
    args: { address: o('US street address with city and state.'), zip: o('US ZIP code (when no address).') },
    steps: (a) => [
      `Call check_lead_pipes with ${a.address ? `addresses: ${a.address}` : `zip_codes: ${a.zip || 'the user\'s ZIP code'}`}, mode: check, include_lead_results: true, include_pfas: true, include_violations: true.`,
      'Read the service line status (lead, galvanized, not lead, not known), the latest lead 90th percentile against the 15 ppb action level, PFAS against EPA limits, and health-based violations.',
    ],
    answer: 'A one-line answer (is there lead on record, is the water system over any limit), then the facts with dates, then next steps: ask the utility for a free tap test if the line is lead, galvanized or not known; use a certified filter meanwhile.',
    rules: ['Service-line records are what the utility published; a line marked not known may still be lead. Lead results are a system-wide percentile, not a test of this tap. Never say the water is safe for a specific home.'],
  },
  // ---- health (people and pros)
  {
    name: 'surgery-abroad-plan', skill: 'health-research', title: 'Price a surgery abroad, whole trip included',
    description: 'Cost of a procedure in several countries next to the price at home, with flights, hotel, recovery days and waiting times.',
    args: { procedure: s('Procedure, e.g. "knee-replacement", "hip-replacement", "dental-implants", "ivf".'), home: s('Home country and city, e.g. "US, New York".'), countries: o('Countries to compare, e.g. "IN, TR, TH, MX". Default: the usual destinations.') },
    steps: (a) => [
      `Call estimate_medical_trip with procedure: ${a.procedure}, home_country and home_city from "${a.home}"${opt(a.countries, (v) => `, countries: ${v}`)}, include_trip: true, companions: 1.`,
      'Compare the total trip cost per country with the home price; keep each row\'s calculation line so the user can check it.',
    ],
    answer: 'The saving per country first, then a table: country, procedure price, flights, hotel and stay, total, against home, waiting time. Then what the estimate leaves out (complications, follow-up care, insurance, accreditation) and questions to ask a clinic.',
    rules: ['This is a cost estimate, not medical advice; the user should decide with their doctor.'],
  },
  {
    name: 'clinical-trial-finder', skill: 'health-research', title: 'Find clinical trials',
    description: 'Recruiting clinical trials for a condition or drug, by place, phase and sponsor, with sites and contacts.',
    args: { condition: s('Condition or disease, e.g. "type 2 diabetes".'), location: o('City, state or country, e.g. "Texas".'), intervention: o('Drug or device, if any.') },
    steps: (a) => [
      `Call search_clinical_trials with condition: ${a.condition}${opt(a.location, (v) => `, location: ${v}`)}${opt(a.intervention, (v) => `, intervention: ${v}`)}, statuses: RECRUITING.`,
      'Group by phase and sponsor; for each trial keep the sites near the user, the main eligibility points and the contact.',
    ],
    answer: 'A table: trial (NCT link), phase, sponsor, what is tested, nearest site, contact. Then a note to discuss eligibility with a doctor.',
  },
  {
    name: 'medtech-market-scan', skill: 'health-research', title: 'Scan a medical device market',
    description: 'Recent FDA clearances and approvals for a device type, who got them, related trials and recalls: a quick competitive picture for medtech.',
    args: { device: s('Device or product code, e.g. "continuous glucose monitor".') },
    steps: (a) => [
      `Call search_fda_device_clearances with device_name: ${a.device}, decided_within_days: 730.`,
      `Call search_clinical_trials with intervention: ${a.device}.`,
      `Call search_recalls with keywords: ${a.device}, categories: device.`,
    ],
    answer: 'Who cleared what and when (table), active trials by sponsor, recalls with their reasons, and what this says about the market (crowded, early, safety issues).',
  },
  {
    name: 'find-a-provider', skill: 'health-research', title: 'Find doctors or clinics in the US',
    description: 'US doctors, dentists, therapists and clinics by specialty and place from the official NPI Registry, with phone and address.',
    args: { specialty: s('Specialty, e.g. "pediatric dentistry".'), place: s('City and state, or ZIP code.') },
    steps: (a) => [`Call search_healthcare_providers with specialties: ${a.specialty}, and cities, states or postal_codes from "${a.place}", with_phone_only: true.`],
    answer: 'A table: name, specialty, practice address, phone, NPI. Note that the registry does not say whether a provider takes new patients or an insurance plan.',
  },
  // ---- jobs (people)
  {
    name: 'job-search-shortlist', skill: 'job-search', title: 'Build a job shortlist for a person',
    description: 'Search the right job boards for a role and place, remove duplicates, and rank the jobs against the person\'s profile.',
    args: { role: s('Role, e.g. "data engineer".'), place: s('City and country, or "remote".'), profile: o('A few lines about the person: skills, years, salary floor, must-haves.') },
    steps: (a) => [
      `Pick the boards by place for "${a.place}": remote: find_remote_jobs; US: search_indeed_jobs (country us) and search_tech_jobs for tech roles; UK, Ireland, Canada, Australia, Germany, France, Netherlands, Singapore: search_indeed_jobs with that country; other Europe: search_europe_jobs; Asia-Pacific: search_asia_pacific_jobs; India: search_naukri_jobs; startups: search_startup_jobs.`,
      `Search "${a.role}" on two or three of them, posted in the last 14 days, max_items 30 each.${opt(a.profile, (v) => ` Where the tool has a profile field, pass "${v}" to score the match.`)}`,
      'Merge and drop duplicates (same company and title). Rank by fit with the profile, salary and freshness.',
    ],
    answer: 'The top 10: title, company, place or remote, salary, posted date, why it fits, link. Then gaps (skills many of these jobs ask for that the profile lacks).',
  },
  {
    name: 'salary-benchmark', skill: 'job-search', title: 'Benchmark the pay for a role',
    description: 'Pay ranges for a role and place from job postings that show salary.',
    args: { role: s('Role, e.g. "product designer".'), place: s('City and country, or "remote".') },
    steps: (a) => [
      `Search "${a.role}" in "${a.place}" on the board that fits the place (search_indeed_jobs, search_europe_jobs, search_naukri_jobs or find_remote_jobs), max_items 50, keeping only rows with a salary.`,
      'Convert to yearly pay in one currency; drop hourly or daily rates you cannot convert reliably and say so.',
    ],
    answer: 'Median, middle half and range, by seniority where the rows show it, with the number of postings behind each figure and links to examples.',
  },
  // ---- finance (people)
  {
    name: 'stock-check', skill: 'investing-research', title: 'Check stocks before you act',
    description: 'A plain read on one or more tickers: verdict with reasons, what moved today and why, and what funds, insiders and Congress did.',
    args: { tickers: s('Tickers, e.g. "AAPL, NVDA, SPY".') },
    steps: (a) => [
      `Call analyze_stocks with tickers: ${a.tickers}.`,
      `Call get_market_pulse with tickers: ${a.tickers}.`,
      `Call track_smart_money with tickers: ${a.tickers}, congress_trades: true.`,
    ],
    answer: 'Per ticker: the verdict and confidence, the two or three reasons, what disagrees, today\'s alerts, and smart-money moves with dates. End with the risks.',
    rules: ['Not investment advice: describe the data, never tell the user to buy or sell.'],
  },
  {
    name: 'smart-money-watch', skill: 'investing-research', title: 'See what the big players did',
    description: 'Hedge fund 13F changes, large stakes, insider and Congress trades, and unusual options activity for tickers or funds.',
    args: { tickers: o('Tickers, e.g. "TSLA, MSFT".'), funds: o('Funds or filers, e.g. "Berkshire Hathaway".') },
    steps: (a) => [`Call track_smart_money with${opt(a.tickers, (v) => ` tickers: ${v},`)}${opt(a.funds, (v) => ` funds: ${v},`)} changes_only: true, congress_trades: true, options_activity: true.`],
    answer: 'What changed, biggest first: who, what, how much, when, with the filing link. Then what it can and cannot tell (13F data is up to 45 days old).',
    rules: ['Not investment advice.'],
  },
  {
    name: 'prediction-odds', skill: 'investing-research', title: 'Read the prediction markets on a question',
    description: 'Market-implied odds for an event across Kalshi, Polymarket, Manifold and PredictIt, with recent moves.',
    args: { question: s('The event, e.g. "Fed rate cut in March".') },
    steps: (a) => [`Call get_prediction_markets with search: ${a.question}, status: open, history_days: 30.`],
    answer: 'The probability per platform and outcome, the 24 hour and 30 day move, volume, and where platforms disagree.',
  },
  // ---- business: due diligence and compliance
  {
    name: 'company-due-diligence', skill: 'company-due-diligence', title: 'Check a company before doing business',
    description: 'One brief on a company: official register record, sanctions screening, public contracts, recalls, reviews, news, security posture and hiring.',
    args: { company: s('Company name, with its country, e.g. "Acme Ltd, GB".'), website: o('Its website, if known.') },
    steps: (a) => [
      `Call find_companies with mode: search, names: ${a.company} (status, registration date, address, officers where the register has them).`,
      `Call screen_sanctions with names: ${a.company}, entity_type: entity.`,
      `Call search_google_news with query: ${a.company}, timeframe: 1y.`,
      `Call get_trustpilot_reviews for the company${opt(a.website, (v) => ` (${v})`)} with max_reviews 50.`,
      'If it sells products, call search_recalls with keywords: the company name. If it may sell to governments, call get_supplier_contracts with suppliers: the company name.',
      opt(a.website, (v) => `Call check_trust_centers with vendors: ${v}, and find_website_contacts with websites: ${v}.`) || 'If a website turns up, check its trust center and contacts the same way.',
    ],
    answer: 'A one-paragraph verdict (green, amber or red flags), then sections: Identity, Sanctions, Legal and regulatory, Reputation, Security, Activity (contracts, hiring), each with links and dates. List what could not be checked.',
    rules: ['A sanctions hit is a possible match until the date of birth, country or registration number confirms it; say so.'],
  },
  {
    name: 'sanctions-screening', skill: 'company-due-diligence', title: 'Screen names against sanctions lists',
    description: 'Screen people and organisations against OFAC, UN, EU, UK and other official sanctions lists, with match scores.',
    args: { names: s('Names, one per line or separated by semicolons.'), country: o('Country to narrow matches.') },
    steps: (a) => [`Call screen_sanctions with names: ${a.names}${opt(a.country, (v) => `, country: ${v}`)}, min_score: 80.`],
    answer: 'Per name: clear, possible match or strong match, with the list, the listed name, score, program and the identifiers that confirm or rule it out.',
    rules: ['Never call a person sanctioned on a name match alone.'],
  },
  {
    name: 'vendor-security-review', skill: 'company-due-diligence', title: 'Review a vendor\'s security posture',
    description: 'SOC 2, ISO 27001 and other frameworks from vendors\' trust centers, subprocessors, plus recent known-exploited vulnerabilities in their products.',
    args: { vendors: s('Vendor websites or trust-center links, e.g. "notion.so; slack.com".'), frameworks: o('Frameworks you require, e.g. "SOC 2, ISO 27001".') },
    steps: (a) => [
      `Call check_trust_centers with vendors: ${a.vendors}${opt(a.frameworks, (v) => `, required_frameworks: ${v}`)}, include_subprocessors: true.`,
      'Call search_vulnerabilities with vendors set to the vendors\' company names, within_days: 180, known_exploited_only: true.',
    ],
    answer: 'A table: vendor, frameworks shown, missing required ones, subprocessors count, security contact, recent exploited CVEs. Then the questions to send each vendor.',
  },
  // ---- business: competitors and reputation
  {
    name: 'competitor-teardown', skill: 'competitor-intelligence', title: 'Tear down a competitor',
    description: 'What a competitor is doing now: ads it runs, pricing and changelog, hiring, reviews and news.',
    args: { competitor: s('Competitor name.'), website: o('Its website, e.g. "acme.com".') },
    steps: (a) => [
      `Call get_competitor_ads with advertisers: ${a.competitor}, active_status: active.`,
      opt(a.website, (v) => `Call track_saas_pricing with pages: ${v}/pricing (and its changelog page if it has one).`) || 'If it is a software company, call track_saas_pricing on its pricing page.',
      `Call get_company_jobs with company_names: ${a.competitor}, then call get_trustpilot_reviews (or get_app_reviews for an app) and search_google_news with query: ${a.competitor}.`,
    ],
    answer: 'Sections: Positioning (from ads), Pricing and recent changes, Where they invest (hiring by team and place), What customers complain about, News. End with three openings for the user.',
  },
  {
    name: 'ad-creative-research', skill: 'competitor-intelligence', title: 'Research ad creatives in a market',
    description: 'Ads competitors run across Google, Meta, LinkedIn, TikTok and Pinterest: messages, offers, formats and how long they run.',
    args: { advertisers: o('Brands, e.g. "Allbirds; On Running".'), keywords: o('Words in the ads, e.g. "running shoes".'), country: o('Country code, e.g. "US".') },
    steps: (a) => [`Call get_competitor_ads with${opt(a.advertisers, (v) => ` advertisers: ${v},`)}${opt(a.keywords, (v) => ` keywords: ${v},`)}${opt(a.country, (v) => ` country: ${v},`)} max_ads_per_advertiser: 30.`],
    answer: 'Patterns: main messages and offers, formats, platforms, longest-running ads (a sign they work), with example links. Then three ad angles the user could test.',
  },
  {
    name: 'saas-pricing-watch', skill: 'competitor-intelligence', title: 'Compare SaaS pricing and recent changes',
    description: 'Plans, prices and limits from several SaaS pricing pages, and dated changelog entries.',
    args: { pages: s('Pricing or changelog page links, e.g. "linear.app/pricing; notion.so/pricing".') },
    steps: (a) => [`Call track_saas_pricing with pages: ${a.pages}.`],
    answer: 'A comparison table per tier (price per seat per month, billing, key limits), recent changes with dates, and where the user\'s pricing sits.',
  },
  {
    name: 'brand-mentions-digest', skill: 'brand-reputation', title: 'Digest of what people say about a brand',
    description: 'Mentions across news, X, Threads, Bluesky, YouTube, Instagram, TikTok, Trustpilot and app reviews, with sentiment and the posts that matter.',
    args: { brand: s('Brand name.'), days: o('Look-back in days. Default 7.') },
    steps: (a) => [
      `Call monitor_brand with brand: ${a.brand}, lookback_days: ${a.days || 7}.`,
      `For tech brands also call search_hacker_news with mode: search, query: ${a.brand}.`,
    ],
    answer: 'Sentiment split, top themes, the five mentions with most reach (with links), complaints that repeat, and what to reply to first.',
  },
  {
    name: 'review-insights', skill: 'brand-reputation', title: 'Turn reviews into product insights',
    description: 'Reviews from Trustpilot or the app stores grouped into themes: what people love, what breaks, what they ask for.',
    args: { company: o('Company or website for Trustpilot, e.g. "acme.com".'), app: o('App name or store link for app reviews.') },
    steps: (a) => [
      opt(a.company, (v) => `Call get_trustpilot_reviews with companies: ${v}, max_reviews: 200, sort: recency.`) || '',
      opt(a.app, (v) => `Call get_app_reviews with apps: ${v}, max_items: 200.`) || '',
      'Group into themes with counts and the star split per theme; quote short lines as evidence.',
    ].filter(Boolean),
    answer: 'Themes ranked by count: praise, problems, requests, each with a share and two short quotes with links. Then the three fixes that would lift the rating most.',
  },
  // ---- business: leads
  {
    name: 'local-lead-list', skill: 'local-lead-generation', title: 'Build a local business lead list',
    description: 'Every business of given kinds in a city with website, email and phone, plus BBB profiles for US trades.',
    args: { categories: s('Kinds of business, e.g. "dentist; plumber; gym".'), city: s('City, e.g. "Austin".'), country: s('Country code, e.g. "US".') },
    steps: (a) => [
      `Call find_local_businesses with categories: ${a.categories}, city: ${a.city}, country_code: ${a.country}, exclude_chains: true, require_website: true.`,
      `If the country is the US, also call search_bbb_businesses with search_terms: ${a.categories}, location: ${a.city}.`,
      'Merge on name and phone; keep one row per business.',
    ],
    answer: 'A table: business, category, address, phone, email, website, rating or BBB rating, source. Then counts (how many with email, phone, website).',
    rules: ['Public business contacts only; follow the outreach law where the user is (CAN-SPAM, GDPR, CASL).'],
  },
  {
    name: 'contractor-leads-from-violations', skill: 'local-lead-generation', title: 'Leads for contractors from code violations',
    description: 'Open building and housing code cases in US cities (roofing, plumbing, electrical and more): property owners who must fix something.',
    args: { cities: s('US cities, e.g. "Chicago; Austin".'), trades: o('Trades, e.g. "roofing, plumbing".') },
    steps: (a) => [`Call find_code_violations with cities: ${a.cities}${opt(a.trades, (v) => `, trades: ${v}`)}, only_open: true.`],
    answer: 'Cases by trade and area with counts, then the newest 20: address, violation, date opened, status, link.',
  },
  {
    name: 'trade-show-prospects', skill: 'local-lead-generation', title: 'Prospects from a trade show',
    description: 'Exhibitors of a trade show with booth, website, email and phone, ready for pre-show outreach.',
    args: { show: s('Show name or exhibitor-list link, e.g. "MEDICA 2026".'), filter: o('Who to keep, e.g. "German manufacturers of sensors".') },
    steps: (a) => [
      `Call get_trade_show_exhibitors with shows: ${a.show}, include_contacts: true.`,
      opt(a.filter, (v) => `Keep exhibitors that match "${v}" by category and country.`) || 'Keep all exhibitors.',
    ],
    answer: 'A table: company, country, hall and booth, categories, website, email, phone. Then a two-line opener that mentions the show.',
  },
  // ---- business: public sector
  {
    name: 'tender-finder', skill: 'public-sector-sales', title: 'Find public tenders to bid on',
    description: 'Open public tenders matching what the user sells, across US, EU, UK and other official portals, with deadlines and values.',
    args: { offer: s('What the user sells, e.g. "cybersecurity services".'), countries: s('Countries, e.g. "DE, FR, GB".') },
    steps: (a) => [
      `Call search_tenders with keywords from "${a.offer}", countries: ${a.countries}, notice_types: tender, posted_within_days: 30.`,
      `Call get_supplier_contracts for two or three competitors the user names, or search_tenders with notice_types: award, to see who wins and at what price.`,
    ],
    answer: 'Open tenders by deadline: title, buyer, country, value, deadline, link. Then who usually wins this kind of contract and at what value.',
  },
  {
    name: 'grant-finder', skill: 'public-sector-sales', title: 'Find grants and funding calls',
    description: 'Open and upcoming public funding calls (US Grants.gov, EU Funding and Tenders and others) by topic and country.',
    args: { topic: s('Topic, e.g. "battery recycling".'), countries: o('Countries or "EU".') },
    steps: (a) => [`Call search_grants with keywords: ${a.topic}${opt(a.countries, (v) => `, countries: ${v}`)}, min_days_to_deadline: 14, include_forecasts: true.`],
    answer: 'Calls by deadline: programme, funder, amount, deadline, who can apply, link. Mark forecasts as not yet open.',
  },
  // ---- business: regulation
  {
    name: 'regulatory-watch', skill: 'regulatory-watch', title: 'What changed in the rules for an industry',
    description: 'New laws, regulator updates, proposed rules with comment deadlines and recalls for an industry and countries.',
    args: { industry: s('Industry or topic, e.g. "medical devices", "crypto", "food labelling".'), countries: s('Countries or jurisdictions, e.g. "US, EU, GB".'), days: o('Look-back in days. Default 30.') },
    steps: (a) => [
      `Call search_legislation with keywords: ${a.industry}, countries: ${a.countries}, posted_within_days: ${a.days || 30}.`,
      `Call search_gov_updates with keywords: ${a.industry}, jurisdictions: ${a.countries}, posted_within_days: ${a.days || 30}.`,
      `If the industry sells products, call search_recalls with keywords: ${a.industry}, countries: ${a.countries}.`,
    ],
    answer: 'What changed, most important first: title, jurisdiction, kind (law, rule, proposed rule, guidance, recall), date, what it means in one line, link. List open comment deadlines separately.',
    rules: ['Not legal advice.'],
  },
  {
    name: 'safety-alerts', skill: 'regulatory-watch', title: 'Official warnings and recalls for a place',
    description: 'Weather and disaster warnings in force from national services, plus product recalls, for a country or region.',
    args: { place: s('Country, state or area, e.g. "US, TX", "DE".') },
    steps: (a) => [`Call get_alerts with countries and states from "${a.place}", min_severity: moderate.`],
    answer: 'Warnings in force by severity: hazard, area, from and until, what to do, link.',
  },
  // ---- business: sourcing and commerce
  {
    name: 'supplier-sourcing', skill: 'supplier-sourcing', title: 'Find and compare suppliers for a product',
    description: 'Suppliers for a product from Alibaba, 1688, AliExpress and IndiaMART with price, MOQ and ratings, plus who imports it into the US.',
    args: { product: s('Product, e.g. "silicone baking mats".'), target_price: o('Target unit price and quantity, e.g. "under $2 at 1,000 units".') },
    steps: (a) => [
      `Call search_china_wholesale with queries: ${a.product}, max_items 30.`,
      `Call search_indiamart_suppliers with queries: ${a.product}, market: export, max_items 30.`,
      'Optionally call search_import_records with the top importers\' names to see who buys from which factories.',
    ],
    answer: `A shortlist: supplier, country, price range, MOQ, rating and years, verification, link, and whether it meets the target price when one is given. Then questions to send in the first message (samples, lead time, certifications).`,
  },
  {
    name: 'price-and-stock-watch', skill: 'ecommerce-pricing', title: 'Check resellers for MAP breaches and stock-outs',
    description: 'Read online stores\' catalogues, flag products under the brand\'s minimum advertised price and list stock-outs and deep discounts.',
    args: { stores: s('Store links, e.g. "shop.example.com; brandx.com".'), map_list: o('MAP list, one "SKU or product name, price" per line.') },
    steps: (a) => [`Call check_map_and_stock with stores: ${a.stores}${opt(a.map_list, (v) => `, map_prices: ${v}`)}.`],
    answer: 'Per store: products below MAP (price, MAP, gap), out of stock, deepest discounts, each with links. Then which store to contact first.',
  },
  {
    name: 'marketplace-price-compare', skill: 'ecommerce-pricing', title: 'Compare a product\'s price across marketplaces',
    description: 'The same product on Amazon, Walmart, Home Depot, Shopify stores, MercadoLibre or Coles: price, was-price, rating and stock.',
    args: { product: s('Product, e.g. "Dyson V15".'), country: o('Country code, e.g. "US". Default US.') },
    steps: (a) => [
      `For US: call get_amazon_products, get_walmart_products (and get_home_depot_products for home and tools) with queries: ${a.product}, max_items 10 each. For Latin America use get_mercadolibre_products; for Australia get_coles_products for groceries.${opt(a.country, (v) => ` Country: ${v}.`)}`,
      'Match the same model across sources; leave out accessories and bundles.',
    ],
    answer: 'Cheapest offer first, then a table: store, price, was-price, rating and reviews, in stock, link.',
  },
  // ---- property
  {
    name: 'home-search', skill: 'real-estate-research', title: 'Find homes to rent or buy',
    description: 'Listings in the US (city or ZIP), Germany and Austria, with price per square metre or foot and what is new.',
    args: { place: s('City or ZIP code with country.'), offer: s('"rent" or "buy".'), needs: o('Budget, rooms, size, e.g. "under 2,000 a month, 2 bedrooms".') },
    steps: (a) => [
      `US: call search_us_property_listings with locations: ${a.place}, offer_type: ${a.offer}. Germany or Austria: call search_german_property_listings with locations: ${a.place}, offer_type: ${a.offer}.${opt(a.needs, (v) => ` Set min/max price, rooms and area from "${v}".`)}`,
      'For US homes the user is serious about, call check_lead_pipes with the address.',
    ],
    answer: 'The best 10 by value: address, price, size, price per unit area, rooms, days listed, link. Then the price range in the area.',
  },
  {
    name: 'property-auction-deals', skill: 'real-estate-research', title: 'Find property auction deals',
    description: 'Court, tax and bank property auctions in Germany, Spain, Italy and India scored against similar lots.',
    args: { countries: s('Countries, e.g. "DE, ES".'), budget: o('Budget with currency, e.g. "under 200,000 EUR".'), place: o('Region or city.') },
    steps: (a) => [`Call find_property_auctions with countries: ${a.countries}${opt(a.place, (v) => `, location: ${v}`)}${opt(a.budget, (v) => `, budget_max from "${v}"`)}, sort_by: score.`],
    answer: 'Top lots: deal score, asset type, place, starting bid, estimated value, auction date, link. Then how auctions work in that country and the risks (occupancy, debts on the property).',
  },
  // ---- energy projects
  {
    name: 'grid-siting', skill: 'energy-project-siting', title: 'Find where the grid has room for a project',
    description: 'US interconnection queues by operator, state and county: proven, less crowded connection points, how long projects wait and what gets withdrawn.',
    args: { states: s('US states, e.g. "TX, OK".'), type: s('Project type: solar, wind, storage, gas, load.'), size_mw: o('Project size in MW.') },
    steps: (a) => [`Call find_grid_capacity with states: ${a.states}, resource_types: ${a.type}${opt(a.size_mw, (v) => `, min_capacity_mw and max_capacity_mw around ${v}`)}, include_substations: true, include_counties: true.`],
    answer: 'Where to look first: connection points with projects that reached service and few active requests, then the most crowded ones, waiting times by type, and counties ranked. Note that queue data is not a capacity study.',
  },
  // ---- tech and research
  {
    name: 'developer-trend-scan', skill: 'tech-trend-research', title: 'Scan what developers are adopting',
    description: 'Trending GitHub repositories, Hacker News discussion and recent papers for a technology.',
    args: { topic: s('Technology, e.g. "vector databases".') },
    steps: (a) => [
      `Call get_github_repos with mode: search, query: ${a.topic}, sort_by: stars, max_items 20.`,
      `Call search_hacker_news with mode: search, query: ${a.topic}, max_items 30.`,
      `Call search_research with queries: ${a.topic}, posted_within_days: 365, max_items 20.`,
    ],
    answer: 'Leaders and risers (stars, growth, last release), what developers praise and complain about on Hacker News, and where research is heading.',
  },
  {
    name: 'vulnerability-brief', skill: 'tech-trend-research', title: 'Brief on new vulnerabilities in your stack',
    description: 'New and known-exploited CVEs for given vendors and products, with CVSS, EPSS and what to patch first.',
    args: { products: s('Vendors or products, e.g. "fortinet; citrix; apache tomcat".'), days: o('Look-back in days. Default 14.') },
    steps: (a) => [`Call search_vulnerabilities with keywords: ${a.products}, within_days: ${a.days || 14}, min_cvss: 7.`],
    answer: 'Patch first: known-exploited and high-EPSS CVEs (id, product, CVSS, EPSS, fix link), then the rest by severity.',
  },
  // ---- creators
  {
    name: 'creator-sponsorship-scout', skill: 'creator-marketing', title: 'Find creators and podcasts to sponsor',
    description: 'Creators on YouTube, Instagram, TikTok, Twitch and Patreon, and podcasts with owner contacts, plus what brands already sponsor them.',
    args: { niche: s('Niche, e.g. "home espresso".'), audience_size: o('Follower range, e.g. "10k to 200k".') },
    steps: (a) => [
      `Call find_creators with queries: ${a.niche}${opt(a.audience_size, (v) => `, min_followers and max_followers from "${v}"`)}.`,
      `Call search_podcasts with search_terms: ${a.niche}, with_email_only: true, active_within_days: 60.`,
      `Call find_podcast_sponsors with podcast_search: ${a.niche} to see which brands buy reads in this niche.`,
    ],
    answer: 'A shortlist: creator or show, platform, audience, engagement, contact, current sponsors. Then a fair price range and an outreach note.',
  },
  {
    name: 'podcast-guest-pitch', skill: 'creator-marketing', title: 'Find podcasts to pitch as a guest',
    description: 'Active podcasts in a niche with the host\'s email, recent episodes and a pitch angle per show.',
    args: { topic: s('Topic the guest can speak on.'), country: o('Country code for charts, e.g. "US".') },
    steps: (a) => [`Call search_podcasts with search_terms: ${a.topic}${opt(a.country, (v) => `, country: ${v}`)}, include_episodes: true, active_within_days: 45, with_email_only: true.`],
    answer: 'A table: show, host, email, episodes per month, a recent episode, and a one-line pitch angle tied to it.',
  },
  // ---- web
  {
    name: 'research-with-sources', skill: 'web-research', title: 'Answer a question from the live web with sources',
    description: 'Search the web, read the top pages as clean text and answer with citations.',
    args: { question: s('The question.') },
    steps: (a) => [
      `Call search_web_for_rag with queries: ${a.question} (and one or two rephrasings), results_per_query: 5.`,
      'If a key page is missing, call get_website_markdown with its link.',
    ],
    answer: 'A direct answer, then the evidence with a citation per claim (title and link). Say where sources disagree.',
  },
  {
    name: 'news-briefing', skill: 'web-research', title: 'News briefing on a topic',
    description: 'The latest articles on a topic from Google News in any country and language, clustered into stories.',
    args: { topic: s('Topic or company.'), country: o('Country code, e.g. "US".') },
    steps: (a) => [`Call search_google_news with query: ${a.topic}${opt(a.country, (v) => `, country: ${v}`)}, timeframe: 7d, max_items 40.`],
    answer: 'Stories, biggest first: a one-line summary, why it matters, the best two sources with dates.',
  },
];

/** The MCP prompt text for a playbook. */
export function playbookText(p, args) {
  const steps = p.steps(args).filter(Boolean);
  return `${p.description}

Steps:
${steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}

${RULES}${(p.rules || []).map((r) => `\n- ${r}`).join('')}

Answer: ${p.answer}`;
}

/** Skills: playbooks bundled by domain (scripts/build-skills.mjs writes skills/<name>/SKILL.md). */
export const SKILLS = [
  { name: 'household-savings', title: 'Household savings', when: 'someone wants a cheaper medicine, electricity or gas plan, internet or phone plan, or asks whether their tap water has lead', intro: 'Answers everyday money and safety questions from official price lists and public records: medicine prices, energy plans, internet and phone plans, lead pipes and tap water.' },
  { name: 'health-research', title: 'Health research', when: 'someone asks about surgery costs abroad, clinical trials, FDA device clearances or finding a US doctor or clinic', intro: 'Prices medical trips, finds clinical trials and US providers, and scans medical device markets from official registries.' },
  { name: 'job-search', title: 'Job search', when: 'someone is looking for a job, wants a shortlist of openings, or asks what a role pays', intro: 'Searches the right job boards for the place, removes duplicates and ranks jobs against a person\'s profile; benchmarks pay from postings.' },
  { name: 'investing-research', title: 'Investing research', when: 'someone asks about a stock, ETF, crypto, what funds, insiders or Congress bought, or the odds of an event', intro: 'Reads market data, smart-money filings and prediction markets. Describes the data; never gives investment advice.' },
  { name: 'company-due-diligence', title: 'Company due diligence', when: 'someone wants to check a company, customer, supplier or vendor, screen names for sanctions, or review a vendor\'s security', intro: 'One brief from official registers, sanctions lists, regulators, contracts, reviews, news and trust centers.' },
  { name: 'competitor-intelligence', title: 'Competitor intelligence', when: 'someone asks what a competitor is doing, wants ad examples, or compares SaaS pricing', intro: 'What competitors say in ads, charge on pricing pages, ship in changelogs, hire for and hear from customers.' },
  { name: 'brand-reputation', title: 'Brand reputation', when: 'someone asks what people say about a brand or product, or wants insights from reviews', intro: 'Mentions across news and social platforms and reviews from Trustpilot and the app stores, grouped into themes.' },
  { name: 'local-lead-generation', title: 'Local and event lead generation', when: 'someone needs a list of local businesses, contractor leads or trade-show prospects with contacts', intro: 'Lead lists from maps data, BBB, city code-violation cases and trade-show exhibitor lists, with public contacts.' },
  { name: 'public-sector-sales', title: 'Public sector sales', when: 'someone wants public tenders to bid on, who wins government contracts, or grants and funding calls', intro: 'Tenders, contract awards and grants from official procurement and funding portals.' },
  { name: 'regulatory-watch', title: 'Regulatory watch', when: 'someone asks what changed in laws or rules for an industry, about recalls, or about official warnings for a place', intro: 'New laws, regulator updates, recalls and official warnings from the publishers themselves.' },
  { name: 'supplier-sourcing', title: 'Supplier sourcing', when: 'someone wants suppliers or manufacturers for a product, wholesale prices or MOQs', intro: 'Suppliers from Alibaba, 1688, AliExpress and IndiaMART, and who imports what into the US.' },
  { name: 'ecommerce-pricing', title: 'E-commerce pricing', when: 'someone checks resellers for MAP breaches or stock-outs, or compares a product\'s price across stores', intro: 'Prices, discounts and stock across marketplaces and online stores.' },
  { name: 'real-estate-research', title: 'Real estate research', when: 'someone looks for a home to rent or buy, or for property auction deals', intro: 'Listings in the US, Germany and Austria and property auctions in Germany, Spain, Italy and India.' },
  { name: 'energy-project-siting', title: 'Energy project siting', when: 'someone develops solar, wind, storage or large loads and asks where the grid has room', intro: 'US interconnection queues by operator, state, county and connection point.' },
  { name: 'tech-trend-research', title: 'Tech trends and security', when: 'someone asks what developers are adopting, about a technology\'s momentum, or about new vulnerabilities in their stack', intro: 'GitHub, Hacker News, research papers and the CVE feed.' },
  { name: 'creator-marketing', title: 'Creator marketing', when: 'someone wants influencers, streamers or podcasts to sponsor, or podcasts to pitch as a guest', intro: 'Creators, streamers and podcasts with audience, engagement, contacts and current sponsors.' },
  { name: 'web-research', title: 'Web research', when: 'someone needs an answer from the live web with sources, or a news briefing', intro: 'Web search that reads the pages, and Google News in any country and language.' },
];

/** Text sent to the model at connect time: what the server can do and which tool or prompt to use. */
export function instructionsText(tools) {
  const known = new Set(tools.map((t) => t.name));
  return `Web data tools: ${tools.length} tools that run ready-made data collectors on the user's Apify account and return clean JSON rows. Each call costs a little (the price is in its description) and has a spend cap.

Which tools answer what:
${GROUPS.map((g) => `- ${g.title} (${g.when}): ${g.tools.filter((t) => known.has(t)).join(', ')}`).join('\n')}

Ready-made workflows (prompts) chain several tools for common jobs: ${PLAYBOOKS.map((p) => p.name).join(', ')}, plus field-opportunity-analysis and idea-validation.

Start with small max_items (10 to 50), tell the user the expected cost before a large pull, cite source links and dates, and never invent missing data.`;
}
