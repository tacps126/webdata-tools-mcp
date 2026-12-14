// Tool catalogue. Each tool maps a small, agent-friendly argument set onto one Actor's input.
// `extra_input` lets an agent pass any other documented Actor input field through unchanged.

import { z } from 'zod';

const RULES_DOC = 'Own rules, one per item, checked now and backtested on the ticker\'s history. Shape: [Name =] [bearish:] condition. Bullish by default (tested for a rise afterwards); start with bearish: to test for a fall. Columns: open, high, low, close, volume, or any indicator written name_settings (no need to request it first): rsi_14, sma_50, sma_200, ema_20, macd_12_26_9, macd_signal_12_26_9, macd_hist_12_26_9, bb_upper_20_2, bb_lower_20_2, atr_14, atrp_14, adx_14, stoch_k_14_3_3, cci_20, mfi_14, willr_14, roc_10, mom_10, supertrend_dir_10_3, highest_20, lowest_20, stdev_20, zscore_20, relvol_20, vwma_20, hma_20, wma_20, obv. Operators: < > <= >= == !=, and, or, not, crosses above, crosses below, is rising, is falling, + - * /, abs(x), min(a, b), max(a, b), brackets, x[n] = value n bars ago. Examples: "rsi_14 crosses above 30"; "bearish: close < sma_200 and rsi_14 > 60"; "Breakout = close > highest_20[1] and relvol_20 > 1.5". Prefer rule_presets when one fits.';

const maxItems = (def, max = 500) =>
  z
    .number()
    .int()
    .min(1)
    .max(max)
    .default(def)
    .describe(`Maximum results to return (default ${def}, max ${max}). Cost scales with this.`);

export const extraInput = z
  .record(z.string(), z.unknown())
  .optional()
  .describe('Advanced: extra Actor input fields, merged over the defaults.');

/** Link-list inputs are checked by Apify before the run: give every entry a scheme. */
const asUrl = (u) => ({ url: /^https?:\/\//i.test(u) ? u : `https://${u}` });

const strings = (desc) => z.array(z.string().min(1)).min(1).describe(desc);

const clean = (obj) =>
  Object.fromEntries(
    Object.entries(obj).filter(
      ([, v]) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0),
    ),
  );

/** Each tool: name, actor, title, description, price note, input shape, map(args) -> Actor input. */
export const TOOLS = [
  {
    name: 'search_google_news',
    actor: 'tacps126/google-news',
    title: 'Search Google News',
    price: 'about $0.001 per article',
    description:
      'Search Google News (any language and country) and return articles with the publisher\'s real article URL, publisher, date and related coverage. Supports Google operators ("exact phrase", -exclude, OR, intitle:) and site filters.',
    shape: {
      query: z.string().min(1).describe('Search query, e.g. "generative AI" or "tesla -musk".'),
      country: z.string().length(2).default('US').describe('Two-letter edition country, e.g. US, GB, DE.'),
      language: z.string().min(2).default('en').describe('Language code, e.g. en, de, fr.'),
      timeframe: z.enum(['1h', '1d', '7d', '30d', '1y']).optional().describe('Only articles newer than this.'),
      sites: z.array(z.string()).optional().describe('Limit to these publisher domains, e.g. ["reuters.com"].'),
      max_items: maxItems(20, 200),
    },
    map: (a) =>
      clean({
        queries: [a.query],
        country: a.country,
        language: a.language,
        timeframe: a.timeframe,
        sites: a.sites,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'find_hiring_companies',
    actor: 'tacps126/hiring-signals',
    title: 'Find companies hiring for given roles',
    price: 'about $0.01 per company with a matching signal; companies without one are free',
    description:
      'Buying-intent signal: which companies are hiring for the roles you care about, how many roles, how fresh, and seniority/locations. Give target accounts (their jobs-page URLs on Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Recruitee, Personio, Teamtailor) and/or job-search phrases to discover companies.',
    shape: {
      role_keywords: z
        .array(z.string())
        .optional()
        .describe('A role counts when its title contains any of these words, e.g. ["data engineer","security"]. Empty = every role.'),
      companies: z
        .array(z.string())
        .optional()
        .describe('Target accounts\' jobs-page URLs, e.g. "https://boards.greenhouse.io/stripe".'),
      searches: z
        .array(z.string())
        .optional()
        .describe('Job-search phrases to discover companies you do not know yet, e.g. "head of security".'),
      locations: z.array(z.string()).optional().describe('Keep roles in these locations.'),
      posted_within_days: z.number().int().min(1).max(365).default(30).describe('Only roles posted in the last N days.'),
      max_items: maxItems(50, 500),
    },
    check: (a) =>
      (a.companies?.length || a.searches?.length)
        ? null
        : 'Provide at least one of: companies (jobs-page URLs) or searches (job-search phrases).',
    map: (a) =>
      clean({
        companies: a.companies,
        searches: a.searches,
        roleKeywords: a.role_keywords,
        locations: a.locations,
        postedWithinDays: a.posted_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_company_jobs',
    actor: 'tacps126/jobs-harvester',
    title: 'Get all open jobs from company career pages',
    price: 'about $0.0015 per job',
    description:
      'All open jobs from companies in one normalized format (title, company, location with country code, remote/hybrid, seniority, salary, skills, apply URL, posted date). Give career-page URLs (the company\'s own careers page or its job board) or just company names; 13 job-board systems are supported (Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Workable, Rippling, BambooHR, Pinpoint, Breezy, Recruitee, Personio, Teamtailor) and found automatically.',
    shape: {
      career_page_urls: z.array(z.string()).optional().describe('Career page URLs, e.g. "https://www.figma.com/careers" or "https://jobs.lever.co/spotify".'),
      company_names: z.array(z.string()).optional().describe('Company names, e.g. ["Datadog", "Ramp"]; each is looked up on every supported job-board system.'),
      title_includes: z.array(z.string()).optional().describe('Keep jobs whose title contains any of these.'),
      location_includes: z.array(z.string()).optional().describe('Keep jobs in these locations.'),
      countries: z.array(z.string()).optional().describe('Keep jobs in these countries: ISO codes ("US", "DE") or names.'),
      remote_only: z.boolean().optional().describe('Only remote jobs.'),
      posted_within_days: z.number().int().min(1).max(365).optional().describe('Only jobs posted in the last N days.'),
      max_items: maxItems(50),
    },
    check: (a) =>
      (a.career_page_urls?.length || a.company_names?.length)
        ? null
        : 'Provide at least one of: career_page_urls or company_names.',
    map: (a) =>
      clean({
        careerPageUrls: a.career_page_urls,
        companyNames: a.company_names,
        titleIncludes: a.title_includes,
        locationIncludes: a.location_includes,
        countries: a.countries,
        remoteOnly: a.remote_only,
        postedWithinDays: a.posted_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'find_remote_jobs',
    actor: 'tacps126/remote-jobs-scraper',
    title: 'Find remote jobs from company career sites and remote-job feeds',
    price: 'about $0.002 per job',
    description:
      'Remote jobs straight from employers: hundreds of company job boards plus the Remote OK, Jobicy, Working Nomads and Himalayas feeds, keeping only roles the posting marks as remote. Normalized title, company, country, seniority, salary and skills; each job links to its source.',
    shape: {
      title_includes: z.array(z.string()).optional().describe('Keep jobs whose title contains any of these, e.g. ["engineer"].'),
      countries: z.array(z.string()).optional().describe('Keep jobs open to these countries: ISO codes ("US", "CA") or names.'),
      posted_within_days: z.number().int().min(1).max(365).optional().describe('Only jobs posted in the last N days.'),
      min_annual_salary: z.number().int().min(0).optional().describe('Minimum yearly pay in the posting\'s currency (jobs without pay are kept).'),
      max_items: maxItems(50),
    },
    map: (a) =>
      clean({
        titleIncludes: a.title_includes,
        countries: a.countries,
        postedWithinDays: a.posted_within_days,
        minAnnualSalary: a.min_annual_salary,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_startup_jobs',
    actor: 'tacps126/wellfound-jobs-scraper',
    title: 'Search startup jobs on Wellfound (AngelList Talent)',
    price: 'about $0.002 per job',
    description:
      'Startup jobs from Wellfound by role and city, or remote: title, startup name, size and pitch, salary and equity range, years of experience, remote or on-site, apply link.',
    shape: {
      role: z.string().min(1).describe('The role, e.g. "software engineer", "product manager", "designer".'),
      city: z.string().optional().describe('Optional city, e.g. "San Francisco", "New York", "London".'),
      remote: z.boolean().default(false).describe('Only remote jobs (ignores city).'),
      max_items: maxItems(50),
    },
    map: (a) =>
      clean({
        query: a.role,
        location: a.remote ? undefined : a.city,
        remote: a.remote || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_tech_jobs',
    actor: 'tacps126/dice-jobs-scraper',
    title: 'Search US tech jobs on Dice',
    price: 'about $0.00055 per job',
    description:
      'US tech jobs from Dice by keyword and city: title, company, location, salary text, employer type (direct hire or recruiter), Easy Apply, remote / on-site / hybrid, posted and updated dates.',
    shape: {
      query: z.string().min(1).describe('What to search for, e.g. "data engineer", "java developer".'),
      location: z.string().optional().describe('Optional US city or state, e.g. "Austin, TX".'),
      remote: z.boolean().default(false).describe('Only remote jobs.'),
      max_items: maxItems(50, 300),
    },
    map: (a) =>
      clean({
        query: a.query,
        location: a.location,
        remote: a.remote || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_indeed_jobs',
    actor: 'tacps126/indeed-jobs',
    title: 'Search Indeed jobs',
    price: 'about $0.003 per job',
    description:
      'Search Indeed job listings by keyword and location in 9 countries (us, uk, ca, au, ie, de, fr, nl, sg): title, company, location, salary, job type, benefits, skills, apply link and (with details) the full job description.',
    shape: {
      query: z.string().min(1).describe('Job title, skill or company, e.g. "react developer".'),
      location: z.string().optional().describe('City, state, postcode or "Remote". Empty = whole country.'),
      country: z.enum(['us', 'uk', 'ca', 'au', 'ie', 'de', 'fr', 'nl', 'sg']).default('us').describe('Indeed country site.'),
      date_posted_days: z.enum(['1', '3', '7', '14']).optional().describe('Only jobs posted in the last N days.'),
      job_type: z.enum(['fulltime', 'parttime', 'contract', 'temporary', 'internship']).optional().describe('Only this employment type.'),
      include_details: z.boolean().default(true).describe("Add each job's full description. Off = search-card summary only."),
      max_items: maxItems(30),
    },
    map: (a) =>
      clean({
        queries: [a.query],
        locations: a.location ? [a.location] : undefined,
        country: a.country,
        datePosted: a.date_posted_days,
        jobType: a.job_type,
        includeDetails: a.include_details,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_naukri_jobs',
    actor: 'tacps126/naukri-jobs-scraper',
    title: 'Search Naukri.com jobs (India)',
    price: 'about $0.0015 per job',
    description:
      "Jobs from Naukri.com, India's largest job board, by keyword and city: title, company, AmbitionBox rating, experience range in years, skills, and (with details) the full description, salary in rupees, industry, department and qualifications.",
    shape: {
      query: z.string().min(1).describe('Job title, skill or company, e.g. "python developer".'),
      location: z.string().optional().describe('City in India, e.g. "Bangalore", "Pune", "Delhi NCR". Empty = all of India.'),
      date_posted_days: z.enum(['1', '3', '7', '15', '30']).optional().describe('Only jobs posted in the last N days.'),
      include_details: z.boolean().default(true).describe('Open each job for the full description, salary, industry and qualifications. Off = faster, search-card fields only.'),
      max_items: maxItems(30, 500),
    },
    map: (a) =>
      clean({
        queries: [a.query],
        locations: a.location ? [a.location] : undefined,
        datePosted: a.date_posted_days,
        includeDetails: a.include_details,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_europe_jobs',
    actor: 'tacps126/europe-jobs-scraper',
    title: 'Search European job boards',
    price: 'about $0.001 per job; AI job match $0.01 per job',
    description:
      "Jobs from Europe's main job boards in one search (EURES across the EU/EEA and Switzerland, Arbeitsagentur, StepStone, Reed, jobs.ch, InfoJobs, Pracuj, HelloWork and more), one format: title, company, location, salary, work mode, contract, posted date and link. Optional AI job match scores each job against a candidate profile.",
    shape: {
      query: z.string().min(1).describe('Job title or skill, e.g. "nurse", "software engineer".'),
      countries: z
        .array(z.string().length(2))
        .optional()
        .describe('2-letter country codes to search, e.g. ["de","pl","es"]. Empty = every board.'),
      location: z.string().optional().describe('Optional city or region, e.g. "Berlin". Best with one country.'),
      profile: z
        .string()
        .optional()
        .describe('Optional candidate profile or hiring brief; turns on AI job match (fitScore 0-100, reason, missing skills) for the first jobs.'),
      max_items: maxItems(30, 500),
    },
    map: (a) =>
      clean({
        query: a.query,
        countries: a.countries?.map((c) => c.toLowerCase()),
        location: a.location,
        aiInsights: a.profile ? true : undefined,
        aiProfile: a.profile,
        maxInsights: a.profile ? Math.min(a.max_items ?? 30, 25) : undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_asia_pacific_jobs',
    actor: 'tacps126/asia-pacific-jobs-scraper',
    title: 'Search Asia-Pacific job boards',
    price: 'about $0.0008 per job; AI job match $0.01 per job',
    description:
      'Jobs in Australia, New Zealand, Singapore, Malaysia, the Philippines, Indonesia and Japan in one search (Seek, JobStreet, MyCareersFuture, Workforce Australia, Japan Dev), one format: title, company, location, salary when published, work mode, posted date and link. Optional AI job match scores each job against a candidate profile.',
    shape: {
      query: z.string().min(1).describe('Job title or skill, e.g. "nurse", "software engineer".'),
      countries: z
        .array(z.enum(['au', 'nz', 'sg', 'my', 'ph', 'id', 'jp']))
        .optional()
        .describe('Countries to search, e.g. ["sg","my"]. Empty = every board.'),
      location: z.string().optional().describe('Optional city or region, e.g. "Penang". Best with one country.'),
      profile: z
        .string()
        .optional()
        .describe('Optional candidate profile or hiring brief; turns on AI job match (fitScore 0-100, reason, missing skills) for the first jobs.'),
      max_items: maxItems(30, 500),
    },
    map: (a) =>
      clean({
        query: a.query,
        countries: a.countries,
        location: a.location,
        aiInsights: a.profile ? true : undefined,
        aiProfile: a.profile,
        maxInsights: a.profile ? Math.min(a.max_items ?? 30, 25) : undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_trustpilot_reviews',
    actor: 'tacps126/trustpilot-reviews',
    title: 'Get Trustpilot reviews and company rating',
    price: 'about $0.00028 per review; company profile free',
    description:
      'Trustpilot reviews for one or more companies (rating, title, text, reviewer, country, date, company reply) plus the company\'s TrustScore and review counts. Filter by stars, language, verified and date period.',
    shape: {
      companies: strings('Company domains or Trustpilot URLs, e.g. "apify.com".'),
      star_ratings: z.array(z.enum(['1', '2', '3', '4', '5'])).optional().describe('Only these ratings, e.g. ["1","2"] for complaints.'),
      sort: z.enum(['recency', 'relevance']).default('recency').describe('Newest reviews first (recency) or most relevant first.'),
      search: z.string().optional().describe('Only reviews containing this text.'),
      date_period: z.enum(['last30days', 'last3months', 'last6months']).optional().describe('Only reviews from this period.'),
      max_reviews: maxItems(50),
    },
    map: (a) =>
      clean({
        companies: a.companies,
        starRatings: a.star_ratings,
        sort: a.sort,
        search: a.search,
        datePeriod: a.date_period,
        maxReviews: a.max_reviews,
      }),
    limit: (a) => a.max_reviews + a.companies.length,
  },
  {
    name: 'get_app_reviews',
    actor: 'tacps126/app-reviews',
    title: 'Get App Store and Google Play reviews',
    price: 'about $0.00015 per review',
    description:
      'Reviews from the Apple App Store and Google Play in one dataset: rating, text, author, date, app version, developer reply, sentiment. Mix both stores and several countries.',
    shape: {
      apps: strings('App Store / Google Play links, App Store ids ("id324684580") or Android package names ("com.spotify.music").'),
      countries: z.array(z.string().length(2)).default(['us']).describe('Two-letter store countries, e.g. ["us","gb"].'),
      star_ratings: z.array(z.enum(['1', '2', '3', '4', '5'])).optional().describe('Only these ratings, e.g. ["1","2"].'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        apps: a.apps,
        countries: a.countries,
        starRatings: a.star_ratings,
        maxItems: a.max_items,
        maxReviewsPerApp: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_youtube_transcripts',
    actor: 'tacps126/youtube-transcripts',
    title: 'Get YouTube video transcripts',
    price: 'about $0.0025 per transcript (videos without captions are free)',
    description:
      'Full transcripts of YouTube videos, and of every video in a playlist, a channel (newest first) or a YouTube search, as clean text plus timed caption lines, with title, channel, publish date, length, views, description and keywords. Picks the caption language you prefer (a written transcript over an auto-generated one) and can translate (best effort). Use for summaries, RAG, research and content repurposing.',
    shape: {
      videos: z.array(z.string().min(1)).optional().describe('Video links or ids, playlist links, channel @handles or channel links.'),
      searches: z.array(z.string().min(1)).optional().describe('YouTube searches whose top videos to read, e.g. ["python async tutorial"].'),
      max_videos_per_source: z.number().int().min(1).max(500).default(20).describe('Videos taken from each playlist, channel or search.'),
      languages: z.array(z.string().min(2)).optional().describe('Caption languages in order of preference, e.g. ["en", "de"] (default en).'),
      translate_to: z.string().optional().describe('Language code to translate the captions into (best effort).'),
      include_segments: z.boolean().default(true).describe('Add every caption line with its start time. Off = plain text only.'),
      max_items: maxItems(20, 500),
    },
    check: (a) => (!a.videos?.length && !a.searches?.length ? 'Give videos (links, ids, playlists, channels) or searches.' : undefined),
    map: (a) =>
      clean({
        videos: a.videos,
        searchQueries: a.searches,
        maxVideosPerSource: a.max_videos_per_source,
        languages: a.languages,
        translateTo: a.translate_to,
        includeSegments: a.include_segments,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_research',
    actor: 'tacps126/research-radar',
    title: 'Search papers, preprints and patents',
    price: 'about $0.003 per result',
    description:
      'Papers, preprints and patents from OpenAlex, arXiv, PubMed, Europe PMC and the European Patent Office (worldwide patents: EP, WO, US, CN, JP, KR...) in one deduplicated list, newest first or most influential first: title, abstract, authors and affiliations, venue, DOI, PDF link, citations, citations per year, field-normalized impact (top 1% / 10%), open-access status, and for patents the number, applicants, inventors, IPC classes and family id. Retracted papers are left out.',
    shape: {
      queries: strings('Topics, keywords or phrases, e.g. "solid state battery".'),
      sources: z.array(z.enum(['openalex', 'arxiv', 'pubmed', 'europepmc', 'patents', 'crossref'])).optional().describe('Which sources to search. Default: openalex, arxiv, pubmed, europepmc, patents.'),
      posted_within_days: z.number().int().min(1).max(3650).optional().describe('Only results published in the last N days.'),
      open_access_only: z.boolean().default(false).describe('Only papers that are free to read.'),
      sort_by: z.enum(['newest', 'citations', 'impact']).default('newest').describe('newest first, most cited, or highest field-normalized impact (influential work).'),
      max_items: maxItems(30, 500),
    },
    map: (a) =>
      clean({
        queries: a.queries,
        sources: a.sources,
        postedWithinDays: a.posted_within_days,
        openAccessOnly: a.open_access_only,
        sortBy: a.sort_by,
        maxItemsPerSource: Math.min(Math.max(a.max_items, 10), 100),
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_gov_updates',
    actor: 'tacps126/gov-radar',
    title: 'Search official government updates',
    price: 'about $0.003 per update',
    description:
      'Official government updates in one list: US Federal Register rules, proposed rules (with comment deadlines) and notices, SEC press releases, GOV.UK news, guidance and consultations, European Commission press releases, Indian regulators (RBI, SEBI, TRAI, CERC, CDSCO, DGFT) circulars, orders and notifications, plus any RSS feed or official "What\'s new" list page you name. Filter by sector, keyword, authority and type; every update is tagged with its sectors.',
    shape: {
      keywords: strings('Words or phrases matched on title and summary, e.g. "AI", "stablecoin", "battery".').optional(),
      sectors: z.array(z.enum(['banking', 'securities', 'insurance', 'tax', 'trade', 'health', 'food', 'energy', 'environment', 'tech', 'transport', 'employment', 'housing', 'procurement', 'defense', 'education'])).optional().describe('Only updates about these sectors.'),
      jurisdictions: z.array(z.enum(['us', 'uk', 'eu', 'in'])).optional().describe('Countries / regions (default: all).'),
      types: z.array(z.string()).optional().describe('Update types, e.g. rule, proposed-rule, notice, guidance, consultation, circular, press-release.'),
      feed_urls: z.array(z.string().url()).optional().describe('Extra RSS/Atom feeds to read with the same filters.'),
      page_urls: z.array(z.string().url()).optional().describe('Official list pages (circulars, notifications, "What\'s new") to read like a feed; robots.txt is respected.'),
      posted_within_days: z.number().int().min(1).max(365).default(7).describe('Only updates from the last N days.'),
      max_items: maxItems(30, 500),
    },
    check: (a) =>
      !(a.keywords?.length || a.sectors?.length || a.jurisdictions?.length || a.feed_urls?.length || a.page_urls?.length)
        ? 'Give keywords, sectors, jurisdictions, feed_urls or page_urls so the search stays focused.'
        : undefined,
    map: (a) =>
      clean({
        keywords: a.keywords,
        sectors: a.sectors,
        jurisdictions: a.jurisdictions,
        types: a.types,
        feedUrls: a.feed_urls,
        pageUrls: a.page_urls,
        postedWithinDays: a.posted_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_alerts',
    actor: 'tacps126/alerts-radar',
    title: 'Get official weather and disaster warnings',
    price: 'about $0.002 per alert',
    description:
      'Official warnings in force from national services in one schema: US National Weather Service, MeteoAlarm (38 European countries), India NDMA (IMD, CWC, state disaster authorities), Brazil INMET, plus worldwide GDACS disasters and USGS earthquakes. Event, hazard type, severity, areas, start and expiry, instructions, issuing service. Most severe first.',
    shape: {
      countries: z.array(z.string()).optional().describe('ISO codes or names, e.g. ["IN"], ["US", "DE"], or "EU" for every MeteoAlarm country.'),
      states: strings('States or provinces by name or ISO 3166-2 code, e.g. ["Kerala", "US-TX"].').optional(),
      hazards: z.array(z.enum(['weather', 'rain', 'flood', 'storm', 'heat', 'cold', 'fire', 'drought', 'earthquake', 'tsunami', 'volcano', 'landslide', 'health', 'environment', 'transport', 'infrastructure', 'security', 'other'])).optional().describe('Only these hazard types.'),
      min_severity: z.enum(['minor', 'moderate', 'severe', 'extreme']).default('moderate').describe('Lowest CAP severity kept.'),
      areas: strings('Area names to match: a state, district, county or city, e.g. ["Kerala", "Texas"].').optional(),
      sent_within_hours: z.number().int().min(1).max(720).default(24).describe('Only alerts issued in the last N hours.'),
      max_items: maxItems(30, 500),
    },
    map: (a) =>
      clean({
        countries: a.countries,
        states: a.states,
        hazards: a.hazards,
        minSeverity: a.min_severity,
        areas: a.areas,
        sentWithinHours: a.sent_within_hours,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_grants',
    actor: 'tacps126/grants-radar',
    title: 'Search open public funding calls',
    price: 'about $0.003 per call',
    description:
      'Open and forecast public funding calls in one schema: US Grants.gov (every federal agency), EU Funding & Tenders (Horizon Europe, Digital Europe, LIFE, EU4Health, Erasmus+, cascade calls) and UKRI. Title, funder, programme, grant size (min/max), total budget, expected awards, deadline, eligibility, contacts, link. Soonest deadline first.',
    shape: {
      keywords: strings('Words matched on title, programme and description, e.g. ["battery", "energy storage"].').optional(),
      sectors: z.array(z.enum(['banking', 'securities', 'insurance', 'tax', 'trade', 'health', 'food', 'energy', 'environment', 'tech', 'transport', 'employment', 'housing', 'defense', 'education'])).optional().describe('Only calls about these sectors.'),
      countries: z.array(z.enum(['US', 'EU', 'GB'])).optional().describe('Funders: US (Grants.gov), EU (Funding & Tenders), GB (UKRI).'),
      min_award: z.number().optional().describe('Smallest grant size wanted (maximum award, in the call currency).'),
      min_days_to_deadline: z.number().int().min(0).default(0).describe('Leave out calls closing sooner than this.'),
      include_forecasts: z.boolean().default(true).describe('Include calls announced but not open yet.'),
      max_items: maxItems(30, 500),
    },
    check: (a) =>
      !(a.keywords?.length || a.sectors?.length || a.countries?.length)
        ? 'Give keywords, sectors or countries so the search stays focused.'
        : undefined,
    map: (a) =>
      clean({
        keywords: a.keywords,
        sectors: a.sectors,
        countries: a.countries,
        minAward: a.min_award,
        minDaysToDeadline: a.min_days_to_deadline,
        includeForecasts: a.include_forecasts,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_india_district_notices',
    actor: 'tacps126/india-district-notices',
    title: "Get notices from India's district websites",
    price: 'about $0.003 per notice',
    description:
      "Tenders, recruitment and announcements from the official websites of India's 748 districts (collector offices), by state and district: title (often Hindi or the state language), date, district, state, official PDF link. Newest first.",
    shape: {
      states: strings('States or union territories by name or ISO code, e.g. ["Bihar"], ["IN-UP"]. Up to 120 districts per call.').optional(),
      districts: strings('District names, e.g. ["Patna", "Lucknow"].').optional(),
      categories: z.array(z.enum(['tenders', 'recruitment', 'announcements'])).default(['tenders']).describe('Notice lists to read.'),
      keywords: strings('Whole words matched on titles.').optional(),
      posted_within_days: z.number().int().min(0).max(3650).default(30).describe('Only notices dated in the last N days (0 = any).'),
      max_items: maxItems(30, 500),
    },
    check: (a) => (!(a.states?.length || a.districts?.length) ? 'Give states or districts.' : undefined),
    map: (a) =>
      clean({
        states: a.states,
        districts: a.districts,
        categories: a.categories,
        keywords: a.keywords,
        postedWithinDays: a.posted_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_legislation',
    actor: 'tacps126/legislation-radar',
    title: 'Search new laws, regulations and bills',
    price: 'about $0.003 per law',
    description:
      'New legislation from official publishers in one schema: EU regulations, directives and decisions (EUR-Lex), UK Acts and statutory instruments of all four nations (legislation.gov.uk), US public laws and bill texts with their stage (GovInfo), Australian Acts and legislative instruments (Federal Register of Legislation), Canadian regulations (Canada Gazette Part II). Number, title, date, sectors, official text and PDF links. Newest first.',
    shape: {
      keywords: strings('Whole words matched on titles, e.g. ["sanctions", "artificial intelligence"].').optional(),
      countries: z.array(z.enum(['AU', 'CA', 'EU', 'GB', 'US'])).optional().describe('Jurisdictions (default: all).'),
      kinds: z.array(z.enum(['regulation', 'directive', 'decision', 'act', 'statutory-instrument', 'public-law', 'bill'])).optional().describe('Kinds of legislation.'),
      posted_within_days: z.number().int().min(1).max(365).default(7).describe('Only laws dated in the last N days.'),
      max_items: maxItems(30, 500),
    },
    map: (a) =>
      clean({
        keywords: a.keywords,
        countries: a.countries,
        kinds: a.kinds,
        postedWithinDays: a.posted_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'screen_sanctions',
    actor: 'tacps126/sanctions-screener',
    title: 'Screen names against official sanctions lists',
    price: 'about $0.003 per name',
    description:
      'Screens people and organisations against the official sanctions lists read from each publisher: US OFAC SDN and consolidated (non-SDN), UN Security Council, EU consolidated financial sanctions, UK Sanctions List, Canada and Switzerland (SECO). Matching handles transliteration (Cyrillic, Arabic), word order, patronymics, initials and company forms. Returns a verdict per name (match, possible-match, no-match) with the matching entries: list, programmes, countries, birth dates, identifiers, listing date and link. A screening aid, not legal advice.',
    shape: {
      names: strings('People or organisations to screen, e.g. ["Rosneft", "Vladimir Putin"].'),
      date_of_birth: z.string().optional().describe('For a single person: a date or year of birth, which lowers matches with a different birth year.'),
      country: z.string().optional().describe('For a single subject: a nationality or country (name or ISO code).'),
      entity_type: z.enum(['any', 'individual', 'entity']).default('any').describe('People only, organisations (with vessels and aircraft) only, or both.'),
      lists: z.array(z.enum(['us-ofac-sdn', 'us-ofac-cons', 'un', 'eu', 'gb', 'ca', 'ch'])).optional().describe('Lists to check (default: all).'),
      min_score: z.number().int().min(50).max(100).default(85).describe('Name similarity from which an entry is reported.'),
    },
    map: (a) =>
      clean({
        mode: 'screen',
        subjects:
          a.date_of_birth || a.country
            ? a.names.map((name) => clean({ name, dateOfBirth: a.date_of_birth, country: a.country }))
            : undefined,
        names: a.date_of_birth || a.country ? undefined : a.names,
        entityType: a.entity_type,
        lists: a.lists,
        minScore: a.min_score,
        maxItems: a.names.length,
      }),
    limit: (a) => a.names.length,
  },
  {
    name: 'search_recalls',
    actor: 'tacps126/recalls-radar',
    title: 'Search product recalls and safety alerts',
    price: 'about $0.002 per recall',
    description:
      'Product recalls and safety alerts from regulators in one schema: US FDA enforcement reports (food, drugs, medical devices), US CPSC consumer products, Health Canada / CFIA / Transport Canada, UK Food Standards Agency and OPSS, and the EU Safety Gate. Product, brands, company, hazard, class, date, distribution, remedy and official link. Newest first.',
    shape: {
      keywords: strings('Matched on title, product, brand, company and hazard, e.g. ["peanut", "lithium battery", "Acme"].').optional(),
      categories: z.array(z.enum(['food', 'drug', 'device', 'vehicle', 'consumer-product', 'cosmetic'])).optional().describe('Recall categories (default: all).'),
      countries: z.array(z.enum(['US', 'CA', 'GB', 'EU'])).optional().describe('Publishers by country (default: all).'),
      posted_within_days: z.number().int().min(1).max(365).default(30).describe('Only recalls published in the last N days.'),
      max_items: maxItems(30, 500),
    },
    map: (a) =>
      clean({
        keywords: a.keywords,
        categories: a.categories,
        countries: a.countries,
        postedWithinDays: a.posted_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'find_companies',
    actor: 'tacps126/company-registry',
    title: 'Find companies and new registrations in official registers',
    price: 'about $0.0025 per company',
    description:
      'Official company registers in one schema. mode "new": companies newly registered in France (BODACC), Norway (Brønnøysund), Finland (PRH), Estonia and the US states New York, Colorado, Connecticut and Oregon, and in France also insolvency judgments, deregistrations and business sales; filter by NACE/NAF industry code, city/region/postcode and keywords. mode "search": companies by name in France (with officers), Norway, Finland, Estonia, Czechia, the four US states and, for other countries, the worldwide LEI index. Registry id, legal form, status, dates, industry, address, employees, capital, officers or registered agents, business email where published (Connecticut), register link.',
    shape: {
      mode: z.enum(['new', 'search']).default('new').describe('new = registrations and register events; search = look up by name.'),
      names: strings('Company names to search (mode "search"), e.g. ["Nokia"].').optional(),
      countries: z.array(z.string()).optional().describe('ISO codes: FR, NO, FI, EE, CZ; US (all four states) or one state: US-NY, US-CO, US-CT, US-OR; others are searched in the LEI index.'),
      events: z.array(z.enum(['registration', 'insolvency', 'deregistration', 'sale'])).optional().describe('France, mode "new" (default: registration).'),
      industry_codes: strings('NACE/NAF code prefixes, e.g. ["56.10"] restaurants, ["62"] IT; NAICS for Connecticut.').optional(),
      locations: strings('Cities, regions or postcode prefixes, e.g. ["Oslo", "75"].').optional(),
      registered_within_days: z.number().int().min(1).max(365).default(7).describe('mode "new": the last N days.'),
      max_items: maxItems(50, 1000),
    },
    check: (a) => (a.mode === 'search' && !a.names?.length ? 'Give names to search.' : undefined),
    map: (a) =>
      clean({
        mode: a.mode,
        names: a.names,
        countries: a.countries,
        events: a.events,
        industryCodes: a.industry_codes,
        locations: a.locations,
        registeredWithinDays: a.registered_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_supplier_contracts',
    actor: 'tacps126/tenders-radar',
    title: 'List the public contracts a company won',
    price: 'about $0.004 per award (summaries free)',
    description:
      'Public contracts each company won: US federal (USAspending), every EU/EEA country (TED award notices) and the UK (Contracts Finder). First a summary per company (awards, total value per currency, top buyers, first and last award, legal names the portals used), then every award with buyer, value, date, codes and link. For competitor tracking, sales prospecting and supplier due diligence.',
    shape: {
      suppliers: strings('Company names, e.g. ["Accenture", "Palantir"].'),
      countries: z.array(z.string()).optional().describe('Limit to "US", "GB", "EU" or EU/EEA ISO codes (default: all three portals).'),
      awarded_within_days: z.number().int().min(1).max(3650).default(730).describe('Awards from the last N days.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        suppliers: a.suppliers,
        countries: a.countries,
        awardedWithinDays: a.awarded_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items + a.suppliers.length,
  },
  {
    name: 'search_tenders',
    actor: 'tacps126/tenders-radar',
    title: 'Search public tenders and contract awards',
    price: 'about $0.004 per notice',
    description:
      'Public procurement notices from official portals in one schema: US SAM.gov (federal), EU TED (every EU/EEA country), UK Find a Tender and Contracts Finder, France BOAMP, Spain PLACSP, Germany, Netherlands TenderNed, Canada CanadaBuys, Colombia SECOP II, Brazil PNCP, India GeM, Ukraine Prozorro, EU institutions (Funding & Tenders portal), US contract awards (USAspending), Australia AusTender (awards) and South Africa eTenders. Title, buyer, deadline, value and currency, CPV/UNSPSC/NAICS codes, sectors, buyer contacts, suppliers for awards, notice link. Open tenders by default.',
    shape: {
      keywords: strings('Words matched literally on title and description; add translations for non-English portals, e.g. ["software", "logiciel"].').optional(),
      sectors: z.array(z.enum(['banking', 'securities', 'insurance', 'tax', 'trade', 'health', 'food', 'energy', 'environment', 'tech', 'transport', 'employment', 'housing', 'defense', 'education'])).optional().describe('Sectors from CPV/UNSPSC/NAICS/PSC codes and multilingual terms (housing = construction and real estate).'),
      countries: z.array(z.string()).optional().describe('ISO codes, e.g. ["US", "GB", "FR", "CA"], or "EU" for every EU/EEA country.'),
      states: strings('States or regions by name or ISO 3166-2 code, e.g. ["Texas", "IN-MH"]; where the work is or the buyer sits.').optional(),
      notice_types: z.array(z.enum(['tender', 'award', 'planning', 'amendment', 'cancellation'])).default(['tender']).describe('tender = open opportunities; award = who won and for how much.'),
      codes: z.array(z.string()).optional().describe('CPV, UNSPSC, NAICS or PSC code prefixes, e.g. ["72"] for IT services (CPV) or ["5415"] (US NAICS).'),
      min_value: z.number().optional().describe('Minimum estimated value in the notice currency.'),
      posted_within_days: z.number().int().min(1).max(90).default(3).describe('Only notices from the last N days.'),
      max_items: maxItems(30, 500),
    },
    check: (a) =>
      !(a.keywords?.length || a.sectors?.length || a.countries?.length || a.codes?.length)
        ? 'Give keywords, sectors, countries or codes so the search stays focused.'
        : undefined,
    map: (a) =>
      clean({
        keywords: a.keywords,
        sectors: a.sectors,
        countries: a.countries,
        states: a.states,
        noticeTypes: a.notice_types,
        codes: a.codes,
        minValue: a.min_value,
        postedWithinDays: a.posted_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'analyze_field',
    actor: 'tacps126/innovation-radar',
    title: 'Analyse a technology or research field',
    price: 'about $0.03 per field',
    description:
      'A landscape of a technology or research field from open research data: an opportunity score (0-100) with its reasons, momentum, lab-to-market gap and geographic concentration; works per year and growth stage; industry participation and the top companies; key researchers, institutions, countries and funders; rising sub-topics, standout recent work, related patents, the worldwide patent filing trend and older European patents that look free to use (expired or lapsed, with legal status). Several fields come back ranked. For written opportunities, use the field-opportunity-analysis prompt.',
    shape: {
      fields: strings('Fields or technologies, e.g. "solid state battery", "CRISPR base editing".'),
      years: z.number().int().min(2).max(40).default(10).describe('Years of history for the trend.'),
    },
    map: (a) => clean({ mode: 'landscape', fields: a.fields, years: a.years, topWorks: 10 }),
    limit: (a) => a.fields.length,
  },
  {
    name: 'validate_idea',
    actor: 'tacps126/innovation-radar',
    title: 'Check how new or crowded an idea is',
    price: 'about $0.03 per idea',
    description:
      'How much research already covers a product or research idea: matching works, works in the last two years, crowdedness (open, early, active, crowded), growth, who is working on it (researchers, institutions, companies), the closest prior work, related patents, the patent trend and possibly free-to-use patents. For a written assessment, use the idea-validation prompt.',
    shape: {
      ideas: strings('Ideas in plain words, e.g. "a window that generates solar power with perovskite tandem cells".'),
    },
    map: (a) => clean({ mode: 'validate', ideas: a.ideas, topWorks: 10 }),
    limit: (a) => a.ideas.length,
  },
  {
    name: 'find_website_contacts',
    actor: 'tacps126/contact-details',
    title: 'Find emails, phones and social profiles on websites',
    price: 'about $0.00175 per website with contacts found; nothing found, no charge',
    description:
      'Finds business emails, phone numbers, addresses and social profiles (LinkedIn, X, Facebook, Instagram, YouTube) on any list of websites; it visits the contact and about pages itself. Use only for lawful business outreach (GDPR / CAN-SPAM).',
    shape: {
      websites: strings('Website addresses or domains, e.g. "apify.com".'),
      max_pages_per_site: z.number().int().min(1).max(20).default(5).describe('Pages read per website; contact, imprint and about pages are picked first.'),
      require_email: z.boolean().default(false).describe('Drop sites where no email was found.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        startUrls: a.websites,
        maxPagesPerSite: a.max_pages_per_site,
        requireEmail: a.require_email,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'find_local_businesses',
    actor: 'tacps126/contact-details',
    title: 'Find local businesses by category and city, with their contacts',
    price: 'about $0.00125 per business, plus $0.00175 when contacts are found on its website',
    description:
      'Lead lists without a list of websites: every business of the given kinds in a city or area (open map data: name, category, address, phone, listed email, website, coordinates), each website then checked for emails, phones and social profiles. Says whether the email was found on the business site and whether the site still works. Use only for lawful business outreach (GDPR / CAN-SPAM).',
    shape: {
      city: z.string().min(2).describe('Town or city, e.g. "Pune", "Austin", "Manchester".'),
      country_code: z.string().length(2).describe('Two-letter country code of the city, e.g. "IN", "US", "GB".'),
      categories: z.array(z.string().min(2)).optional().describe('Kinds of business in everyday words, e.g. ["dentist"], ["plumber","electrician"], ["indian restaurant"]. Empty = all businesses.'),
      radius_km: z.number().min(0.5).max(50).default(10).describe('Distance from the city centre.'),
      require_email: z.boolean().default(false).describe('Only businesses with an email.'),
      require_website: z.boolean().default(false).describe('Only businesses that list their own website.'),
      exclude_chains: z.boolean().default(false).describe('Leave out branches of chains and brands.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        city: a.city,
        countryCode: a.country_code,
        categories: a.categories,
        radiusKm: a.radius_km,
        requireEmail: a.require_email,
        requireWebsite: a.require_website,
        excludeChains: a.exclude_chains,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_german_property_listings',
    actor: 'tacps126/immobilienscout24-scraper',
    title: 'Search German and Austrian property listings (ImmoScout24)',
    price: 'about $0.00095 per listing',
    description:
      'Apartments and houses for rent or sale in Germany or Austria: price, rent, area, rooms, address with coordinates, energy class, features, agent, photos and dates. Not Switzerland.',
    shape: {
      country: z.enum(['de', 'at']).default('de').describe('de = Germany (immobilienscout24.de), at = Austria (immobilienscout24.at).'),
      locations: strings('Cities, districts or regions in plain words, e.g. ["Berlin","München Schwabing"]; in Austria a city or federal state, e.g. ["Wien","Tirol"].'),
      offer_type: z.enum(['rent', 'buy']).default('rent').describe('Rent or buy listings.'),
      property_type: z.enum(['apartment', 'house']).default('apartment').describe('Apartments or houses.'),
      min_price: z.number().optional().describe('Minimum price in EUR (monthly rent or purchase price).'),
      max_price: z.number().optional().describe('Maximum price in EUR (monthly rent or purchase price).'),
      min_area: z.number().optional().describe('Minimum area in m2.'),
      min_rooms: z.number().optional().describe('Minimum number of rooms.'),
      changes_only: z
        .boolean()
        .default(false)
        .describe('Only listings that are new, changed (old and new price, rent, size, rooms) or removed since the last call with the same search. For price tracking on a schedule.'),
      max_items: maxItems(50),
    },
    map: (a) =>
      clean({
        country: a.country,
        locations: a.locations,
        offerType: a.offer_type,
        propertyType: a.property_type,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        minArea: a.min_area,
        minRooms: a.min_rooms,
        changesOnly: a.changes_only || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_shopify_products',
    actor: 'tacps126/shopify-products',
    title: 'Get products from Shopify stores',
    price: 'about $0.0004 per product',
    description:
      'Products from any Shopify store: prices, sale prices, discounts, stock, variants, SKUs, images and descriptions. Whole stores, collections or single products. Filter by sale, discount and price and sort across stores (best deals first). Useful for price and stock monitoring.',
    shape: {
      stores: strings('Store domains, collection links or product links, e.g. "allbirds.com".'),
      keywords: z.array(z.string()).optional().describe('Only products matching any of these words.'),
      only_on_sale: z.boolean().default(false).describe('Only products with a sale price.'),
      only_available: z.boolean().default(false).describe('Only products that are in stock.'),
      min_discount_percent: z.number().min(0).max(100).optional().describe('Only products discounted at least this much (%).'),
      min_price: z.number().min(0).optional().describe('Lowest price to keep, in the store currency.'),
      max_price: z.number().min(0).optional().describe('Highest price to keep, in the store currency.'),
      sort_by: z
        .enum(['default', 'cheapest', 'priciest', 'biggest_discount', 'newest', 'recently_updated', 'title'])
        .default('default')
        .describe('Order across all stores before the limit applies, e.g. "biggest_discount" for the best deals.'),
      max_items: maxItems(100, 1000),
    },
    map: (a) =>
      clean({
        startUrls: a.stores,
        keywords: a.keywords,
        onlyOnSale: a.only_on_sale || undefined,
        onlyAvailable: a.only_available || undefined,
        minDiscountPercent: a.min_discount_percent,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        sortBy:
          {
            cheapest: 'priceLow',
            priciest: 'priceHigh',
            biggest_discount: 'discountHigh',
            newest: 'newest',
            recently_updated: 'recentlyUpdated',
            title: 'title',
          }[a.sort_by] || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_walmart_products',
    actor: 'tacps126/walmart-products',
    title: 'Get products from Walmart',
    price: 'about $0.003 per product, plus about $0.0022 per product with full details',
    description:
      'Walmart.com products from searches, category links or product links: price, was-price, rating, review count, seller, stock and sponsored flag. With details on: brand, model, UPC, specifications, description and seller rating. Filter by price, rating and stock; sort like the site. Useful for price checks, assortment research and price/stock monitoring.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words as typed on Walmart.com, e.g. ["air fryer"].'),
      links: z.array(z.string()).optional().describe('Walmart search, category or product links, or product item ids.'),
      sort_by: z
        .enum(['best_match', 'price_low', 'price_high', 'best_seller', 'rating_high', 'new'])
        .default('best_match')
        .describe('Order of search results.'),
      min_price: z.number().min(0).optional().describe('Lowest price to keep, in USD.'),
      max_price: z.number().min(0).optional().describe('Highest price to keep, in USD.'),
      min_rating: z.number().min(0).max(5).optional().describe('Lowest star rating to keep, e.g. 4.'),
      in_stock_only: z.boolean().default(false).describe('Drop products shown as out of stock.'),
      exclude_sponsored: z.boolean().default(false).describe('Drop sponsored (ad) placements.'),
      include_details: z.boolean().default(false).describe('Open each product page for brand, UPC, specs and description (extra cost per product).'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        searchQueries: a.queries,
        startUrls: a.links,
        sortBy: a.sort_by,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        minRating: a.min_rating,
        inStockOnly: a.in_stock_only || undefined,
        excludeSponsored: a.exclude_sponsored || undefined,
        includeDetails: a.include_details || undefined,
        maxItemsPerSearch: a.max_items,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.queries && a.queries.length) || (a.links && a.links.length) ? null : 'Give at least one search (queries) or one link (links).'),
  },
  {
    name: 'get_coles_products',
    actor: 'tacps126/coles-products',
    title: 'Get products and specials from Coles',
    price: 'about $0.0015 per product, plus $0.0005 per product with full details',
    description:
      'Coles (Australia) groceries from searches, category, specials or product links: price, was-price, special type and offer text, unit price, stock, aisle and category. With details on: barcode (GTIN), ingredients, allergens, country of origin and the nutrition panel. Useful for grocery price checks, specials tracking and FMCG research.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words as typed on coles.com.au, e.g. ["tim tam"].'),
      links: z.array(z.string()).optional().describe('Coles search, category (browse), specials or product links.'),
      all_specials: z.boolean().default(false).describe('Every product on special across the store.'),
      only_specials: z.boolean().default(false).describe('Keep only products with a special price or offer.'),
      include_details: z.boolean().default(false).describe('Open each product page for barcode, ingredients, allergens and nutrition (extra cost per product).'),
      max_items: maxItems(50, 2000),
    },
    map: (a) =>
      clean({
        searchTerms: a.queries,
        startUrls: a.links,
        allSpecials: a.all_specials || undefined,
        onlySpecials: a.only_specials || undefined,
        includeDetails: a.include_details || undefined,
        maxItemsPerSource: a.max_items,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) =>
      (a.queries && a.queries.length) || (a.links && a.links.length) || a.all_specials
        ? null
        : 'Give a search (queries), a link (links) or all_specials: true.',
  },
  {
    name: 'get_mercadolibre_products',
    actor: 'tacps126/mercadolibre-scraper',
    title: 'Get products from MercadoLibre (Latin America)',
    price: 'about $0.0025 per product, plus $0.006 per product with full details',
    description:
      'MercadoLibre and Mercado Livre products in 18 Latin American countries (Argentina, Brazil, Mexico, Chile, Colombia and more) from searches or links: price, original price, discount, installments, free shipping, seller, rating, reviews and units sold. With details on: brand, model, condition, stock, seller reputation, specifications and description. Useful for LATAM price checks, competitor and seller research and price monitoring.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words as typed on the site, e.g. ["iphone 15"].'),
      country: z
        .enum(['AR', 'BR', 'MX', 'CO', 'CL', 'PE', 'UY', 'EC', 'VE', 'BO', 'PY', 'CR', 'DO', 'GT', 'HN', 'NI', 'PA', 'SV'])
        .default('AR')
        .describe('Country site for the search words (ISO code). Links can be from any country.'),
      links: z.array(z.string()).optional().describe('MercadoLibre search, category, store or product links from any country site.'),
      sort_by: z.enum(['relevance', 'price_low', 'price_high']).default('relevance').describe('Order of search results.'),
      min_price: z.number().min(0).optional().describe('Lowest price to keep, in the local currency.'),
      max_price: z.number().min(0).optional().describe('Highest price to keep, in the local currency.'),
      free_shipping_only: z.boolean().default(false).describe('Keep only products with free shipping.'),
      discounted_only: z.boolean().default(false).describe('Keep only products with a discount.'),
      include_details: z.boolean().default(false).describe('Open each product page for brand, model, condition, stock and specifications (extra cost per product).'),
      max_items: maxItems(50, 2000),
    },
    map: (a) =>
      clean({
        searchTerms: a.queries,
        country: a.country,
        startUrls: a.links,
        sortBy: a.sort_by,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        freeShippingOnly: a.free_shipping_only || undefined,
        discountedOnly: a.discounted_only || undefined,
        includeDetails: a.include_details || undefined,
        maxItemsPerSource: a.max_items,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.queries && a.queries.length) || (a.links && a.links.length) ? null : 'Give at least one search (queries) or one link (links).'),
  },
  {
    name: 'get_home_depot_products',
    actor: 'tacps126/home-depot-products',
    title: 'Get products, store stock and reviews from Home Depot',
    price: 'about $0.001 per product, plus $0.002 per product with full details',
    description:
      'Home Depot (US) products with price, was-price, discount and pickup/delivery stock at any store or ZIP code, plus specifications, warranty, manuals, customer reviews, Q&A, nearby stores and installation cost guides. Useful for US retail price checks, local store stock tracking and contractor sourcing.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words or model numbers as typed on homedepot.com, e.g. ["cordless drill"].'),
      links: z.array(z.string()).optional().describe('Home Depot product, category, search or installation service links, or Internet # product IDs.'),
      departments: z.array(z.string()).optional().describe('Department slugs (e.g. ["power_tools", "paint", "appliances"]).'),
      zip_code: z.string().optional().describe('5-digit US ZIP code for local store prices and stock.'),
      store_ids: z.array(z.string()).optional().describe('Specific Home Depot store numbers (e.g. ["121"]).'),
      stores_near_zip: z.number().int().min(1).max(10).default(1).describe('How many nearest stores to check stock at.'),
      brands: z.array(z.string()).optional().describe('Filter by brand names (e.g. ["DEWALT"]).'),
      sort_by: z.enum(['best_match', 'top_sellers', 'price_low', 'price_high', 'top_rated']).default('best_match').describe('Order of search results.'),
      min_price: z.number().min(0).optional().describe('Lowest price to keep, in USD.'),
      max_price: z.number().min(0).optional().describe('Highest price to keep, in USD.'),
      min_rating: z.number().min(0).max(5).optional().describe('Lowest star rating to keep, e.g. 4.'),
      on_sale_only: z.boolean().default(false).describe('Keep only products with a was-price.'),
      in_stock_only: z.boolean().default(false).describe('Keep only products in stock for pickup or delivery.'),
      include_details: z.boolean().default(false).describe('Add full product details: specs, highlights, warranty, manuals and all media (extra cost per product).'),
      max_reviews: z.number().int().min(0).max(3000).default(0).describe('Customer reviews to include per product (extra cost per review).'),
      max_questions: z.number().int().min(0).max(200).default(0).describe('Customer Q&A to include per product (extra cost per question).'),
      services: z.array(z.string()).optional().describe('Installation services and cost guides to search (e.g. ["water heater"] or ["all"]).'),
      list_stores: z.boolean().default(false).describe('Also output Home Depot store locations near zip_code.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        searchQueries: a.queries,
        startUrls: a.links,
        departments: a.departments,
        zipCode: a.zip_code,
        storeIds: a.store_ids,
        storesNearZip: a.stores_near_zip,
        brands: a.brands,
        sortBy: a.sort_by,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        minRating: a.min_rating,
        onSaleOnly: a.on_sale_only || undefined,
        inStockOnly: a.in_stock_only || undefined,
        includeDetails: a.include_details || undefined,
        maxReviewsPerProduct: a.max_reviews || undefined,
        maxQuestionsPerProduct: a.max_questions || undefined,
        services: a.services,
        listStores: a.list_stores || undefined,
        maxItemsPerSearch: a.max_items,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) =>
      (a.queries && a.queries.length) ||
      (a.links && a.links.length) ||
      (a.departments && a.departments.length) ||
      (a.services && a.services.length) ||
      (a.list_stores && a.zip_code)
        ? null
        : 'Give queries, links, departments, services, or list_stores with zip_code.',
  },
  {
    name: 'search_china_wholesale',
    actor: 'tacps126/china-sourcing',
    title: 'Search Alibaba, AliExpress and 1688 wholesale products',
    price: 'about $0.0025 per search result, or $0.004 per full product',
    description:
      'Search Alibaba.com and AliExpress by keyword and read Alibaba and 1688 product pages in one schema: price range, quantity-break price tiers, MOQ, unit, sold count, rating, supplier name, country, years on platform, on-time delivery, response time, attributes and variants. Useful for product sourcing, supplier comparison and landed-cost research.',
    shape: {
      queries: z.array(z.string()).optional().describe('Product keywords in English to search on Alibaba and AliExpress, e.g. ["led strip light"].'),
      sites: z.array(z.enum(['alibaba', 'aliexpress'])).default(['alibaba', 'aliexpress']).describe('Marketplaces to search for queries.'),
      product_urls: z.array(z.string()).optional().describe('Alibaba product URLs, 1688 offer URLs (detail.1688.com/offer/<id>.html), or bare 1688 offer IDs.'),
      include_details: z.boolean().default(false).describe('Also read each Alibaba result product page for price tiers, attributes, variants and supplier signals (billed as full product).'),
      currency: z.enum(['USD', 'EUR', 'GBP']).default('USD').describe('Currency for Alibaba and AliExpress prices (1688 prices are always in CNY).'),
      min_price: z.number().min(0).optional().describe('Lowest price to keep.'),
      max_price: z.number().min(0).optional().describe('Highest price to keep.'),
      min_moq: z.number().int().min(1).optional().describe('Minimum order quantity from.'),
      max_moq: z.number().int().min(1).optional().describe('Minimum order quantity up to (e.g. 10 for small test orders).'),
      min_rating: z.number().min(0).max(5).optional().describe('Lowest rating to keep.'),
      min_orders: z.number().int().min(0).optional().describe('Minimum orders sold (AliExpress).'),
      supplier_countries: z.array(z.string()).optional().describe('Two-letter supplier country codes (e.g. ["CN", "IN", "VN"]).'),
      max_items: maxItems(50, 2000),
    },
    map: (a) =>
      clean({
        searchTerms: a.queries,
        sites: a.sites,
        productUrls: a.product_urls,
        includeDetails: a.include_details || undefined,
        currency: a.currency,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        minMoq: a.min_moq,
        maxMoq: a.max_moq,
        minRating: a.min_rating,
        minOrders: a.min_orders,
        supplierCountries: a.supplier_countries,
        maxItemsPerSearch: a.max_items,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) =>
      (a.queries && a.queries.length) || (a.product_urls && a.product_urls.length)
        ? null
        : 'Give at least one search term (queries) or one product link / 1688 offer ID (product_urls).',
  },
  {
    name: 'analyze_shopify_stores',
    actor: 'tacps126/shopify-store-analyzer',
    title: 'Analyze Shopify stores (location, catalog, contacts)',
    price: 'about $0.004 per store',
    description:
      'For each Shopify store: name, city and country, currency, product and collection counts, a catalog snapshot (price range and median, share on sale and in stock, top brands and product types, newest product) and its e-mails, phones and social profiles. Filter by size, price, activity and e-mail; sort by size or newest product. Non-Shopify sites are skipped for free.',
    shape: {
      stores: strings('Store websites or domains, e.g. ["allbirds.com", "gymshark.com"].'),
      include_contacts: z.boolean().default(true).describe('Also read the store\'s contact pages for e-mails, phones and socials.'),
      countries: z.array(z.string()).optional().describe('Keep only stores based in these countries (ISO codes or names).'),
      min_products: z.number().int().min(0).optional().describe('Only stores with at least this many products.'),
      max_products: z.number().int().min(0).optional().describe('Only stores with at most this many products (small stores).'),
      active_within_days: z.number().int().min(1).optional().describe('Only stores that published a product in the last N days.'),
      require_email: z.boolean().default(false).describe('Only stores where an e-mail address was found.'),
      sort_by: z
        .enum(['default', 'most_products', 'fewest_products', 'highest_price', 'lowest_price', 'newest_product', 'name'])
        .default('default')
        .describe('Order the stores before the limit applies.'),
      max_items: maxItems(20, 1000),
    },
    map: (a) =>
      clean({
        startUrls: a.stores,
        includeContacts: a.include_contacts,
        countries: a.countries,
        minProducts: a.min_products,
        maxProducts: a.max_products,
        activeWithinDays: a.active_within_days,
        requireEmail: a.require_email || undefined,
        sortBy:
          {
            most_products: 'productsHigh',
            fewest_products: 'productsLow',
            highest_price: 'medianPriceHigh',
            lowest_price: 'medianPriceLow',
            newest_product: 'newestProduct',
            name: 'storeName',
          }[a.sort_by] || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_trade_show_exhibitors',
    actor: 'tacps126/exhibition-scraper',
    title: 'Get trade show exhibitor lists (booths and contacts)',
    price: 'about $0.001 per exhibitor',
    description:
      "Exhibitor lists of trade shows as B2B leads: company, booth and hall, email, phone, website, address, socials and categories. 91 built-in shows (e.g. medica, sema-show, nab-show, fabtech, ish, automechanika, wtm-london, orgatec, eurotier, wine-paris, biofach) or any exhibitor-list link or show homepage on Messe Frankfurt, Messe Düsseldorf, Koelnmesse, NürnbergMesse, Newfront/ExpoPlatform, RX, Map Your Show, a2z / A2Z Connect, Swapcard or Corussoft; the link's own show and year are used. Contact coverage depends on what the organiser publishes.",
    shape: {
      shows: z.array(z.string().min(1)).optional().describe('Built-in show ids, e.g. ["medica","sema-show"]. The Actor README lists all ids.'),
      urls: z.array(z.string().url()).optional().describe("Links to any show's exhibitor list or exhibitor search page (or its homepage)."),
      include_contacts: z.boolean().default(true).describe('Open each exhibitor profile for email, phone, website, address and socials. Off = names and booths only (faster).'),
      changes_only: z
        .boolean()
        .default(false)
        .describe('Only exhibitors that are new, changed (old and new booth, email, phone, website, address) or removed since the last call with the same shows. Removed ones need the whole list, so it ignores max_items for that.'),
      max_items: maxItems(50, 2000),
    },
    map: (a) =>
      clean({
        exhibitionList: a.shows,
        startUrls: (a.urls ?? []).map((url) => ({ url })),
        includeDetails: a.include_contacts,
        changesOnly: a.changes_only || undefined,
        maxResults: a.max_items,
      }),
    // max_items applies per show.
    limit: (a) => a.max_items * Math.max(1, (a.shows?.length ?? 0) + (a.urls?.length ?? 0)),
  },
  {
    name: 'find_events',
    actor: 'tacps126/events-scraper',
    title: 'Find upcoming events (Luma, Eventbrite, Meetup)',
    price: 'about $0.001 per event',
    description:
      'Upcoming events by topic and city, or from Luma / Eventbrite / Meetup links (or any page with schema.org events): name, dates, venue with address and coordinates, organiser, hosts, ticket prices, free/sold-out and attendee count, in one format. Use for event prospecting, sponsorships and community research.',
    shape: {
      searches: z.array(z.string().min(1)).optional().describe('Topics or keywords, e.g. ["AI","startup"].'),
      location: z.string().optional().describe('City in plain words (e.g. "London", "Bengaluru") or "online". Luma searches within a city.'),
      urls: z.array(z.string().url()).optional().describe('Luma city/category/calendar/event links, Eventbrite searches or events, Meetup search or group links, or any events page.'),
      sources: z.array(z.enum(['luma', 'eventbrite', 'meetup'])).optional().describe('Sites searched for `searches` (default all three). Meetup knows about 70 big cities by name; others as "City, CC" (e.g. "Lyon, FR").'),
      include_details: z.boolean().default(true).describe('Open each event for organiser, tickets and full description. Off = faster.'),
      max_items: maxItems(30, 500),
    },
    map: (a) =>
      clean({
        searches: a.searches,
        location: a.location,
        startUrls: (a.urls ?? []).map((url) => ({ url })),
        sources: a.sources,
        includeDetails: a.include_details,
        maxItems: a.max_items,
      }),
    // max_items applies per link and per search on each site.
    limit: (a) =>
      a.max_items *
      Math.max(1, (a.searches?.length ?? 0) * (a.sources?.length ?? 3) + (a.urls?.length ?? 0)),
  },
  {
    name: 'get_prediction_markets',
    actor: 'tacps126/prediction-markets',
    title: 'Get prediction market odds (Kalshi, Polymarket, Manifold, PredictIt)',
    price: 'about $0.003 per market',
    description:
      'Prediction markets from Kalshi, Polymarket, Manifold and PredictIt in one table: the market-implied probability, every outcome price, bid and ask, 24-hour and 7-day change, volume, liquidity, open interest, close date, status and, once settled, the result. Search by keyword or category, or pass market links or tickers; optional daily price history. Use for event forecasting, news context and research.',
    shape: {
      search: z.string().optional().describe('Keywords, e.g. "fed rate", "bitcoin", "election". Empty = the busiest markets.'),
      platforms: z.array(z.enum(['kalshi', 'polymarket', 'manifold', 'predictit'])).optional().describe('Which platforms (default kalshi and polymarket).'),
      categories: z.array(z.enum(["politics", "elections", "economics", "finance", "crypto", "sports", "tech-science", "ai", "climate-weather", "culture", "world", "companies", "health", "mentions"])).optional().describe('Only markets in these categories.'),
      markets: z.array(z.string().min(1)).optional().describe('Market or event links, Kalshi tickers or Polymarket slugs.'),
      status: z.enum(['open', 'closed', 'all']).default('open').describe('open, closed (settled, with result) or all.'),
      sort_by: z.enum(['volume24h', 'volume', 'liquidity', 'closingSoon', 'newest', 'move24h']).default('volume24h').describe('Order of results.'),
      min_volume_24h: z.number().min(0).optional().describe('Minimum 24-hour volume (dollars on Polymarket, contracts on Kalshi).'),
      closes_within_days: z.number().int().min(1).optional().describe('Only markets that close within this many days.'),
      history_days: z.number().int().min(0).max(365).default(0).describe('Add a daily price history of this many days (Kalshi and Polymarket). 0 = none.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        search: a.search,
        platforms: a.platforms,
        categories: a.categories,
        markets: a.markets,
        status: a.status,
        sortBy: a.sort_by,
        minVolume24h: a.min_volume_24h,
        closesWithinDays: a.closes_within_days,
        historyDays: a.history_days || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_sports_data',
    actor: 'tacps126/sports-data',
    title: 'Get sports scores, box scores, odds and standings',
    price: 'about $0.0008 per game, odds row, standings row or player; $0.001 per box-score player line',
    description:
      'Scores and schedules, player box scores, betting odds (opening vs current or closing moneyline, spread and total, line movement, no-vig probability, and how each line settled), standings and rosters for 24 leagues: NFL, NBA, WNBA, MLB, NHL, college football and basketball, Premier League, LaLiga, Bundesliga, Serie A, Ligue 1, Champions League and more, MLS, Liga MX, Formula 1, ATP and WTA tennis (with rankings), PGA golf and UFC. Filter by date, status and team or player.',
    shape: {
      leagues: z.array(z.enum(["nfl", "ncaaf", "nba", "wnba", "ncaab", "mlb", "nhl", "premier-league", "championship", "la-liga", "bundesliga", "serie-a", "ligue-1", "eredivisie", "primeira-liga", "champions-league", "europa-league", "mls", "liga-mx", "f1", "atp", "wta", "pga", "ufc"])).min(1).describe('One or more leagues.'),
      data_type: z.enum(['games', 'boxScores', 'odds', 'standings', 'teams', 'rosters']).default('games').describe('games, boxScores (one row per player per game), odds (one row per game per sportsbook), standings (tennis: rankings), teams or rosters. Box scores, teams and rosters cover team sports.'),
      days_back: z.number().int().min(0).max(400).default(1).describe('Days back from today; 1 = yesterday and today.'),
      days_ahead: z.number().int().min(0).max(60).default(0).describe('Days ahead for schedules and upcoming lines.'),
      date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('YYYY-MM-DD; replaces days_back.'),
      date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('YYYY-MM-DD; replaces days_ahead.'),
      game_status: z.enum(['any', 'final', 'live', 'scheduled']).default('any').describe('final for results and closing lines, scheduled for fixtures.'),
      teams: z.array(z.string().min(1)).optional().describe('Team or player names or abbreviations, e.g. ["Lakers", "KC", "Sinner"].'),
      match_type: z.enum(['any', 'singles', 'doubles']).default('any').describe('Tennis only.'),
      season: z.number().int().min(1990).optional().describe('Season year for standings, e.g. 2026; empty = current.'),
      max_items: maxItems(100, 5000),
    },
    map: (a) =>
      clean({
        leagues: a.leagues,
        dataType: a.data_type,
        daysBack: a.days_back,
        daysAhead: a.days_ahead,
        dateFrom: a.date_from,
        dateTo: a.date_to,
        gameStatus: a.game_status,
        teams: a.teams,
        matchType: a.match_type === 'any' ? undefined : a.match_type,
        season: a.season,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_lottery_results',
    actor: 'tacps126/lottery-results',
    title: 'Get lottery results and number frequency',
    price: 'about $0.003 per draw or number row',
    description:
      'Winning numbers for Powerball (with Double Play), Mega Millions, Millionaire for Life, Cash4Life, NY Lotto, Take 5, Pick 10, Numbers, Win 4, Quick Draw, Lotto Texas, Texas Two Step and Cash Five, with the estimated jackpot and jackpot winners where published; history back to 1980. Or number frequency (hot and cold numbers) for any date range, with what pure chance would give.',
    shape: {
      games: z.array(z.enum(["powerball", "mega-millions", "millionaire-for-life", "cash4life", "ny-lotto", "take-5", "pick-10", "ny-numbers", "ny-win-4", "quick-draw", "lotto-texas", "texas-two-step", "cash-five"])).min(1).describe('Which games.'),
      data_type: z.enum(['draws', 'stats']).default('draws').describe('draws (one row per draw) or stats (how often and how recently each number was drawn).'),
      days_back: z.number().int().min(1).max(20000).optional().describe('Default 30 for draws, 365 for stats.'),
      date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('YYYY-MM-DD; replaces days_back.'),
      date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('YYYY-MM-DD (default today).'),
      max_items: maxItems(100, 5000),
    },
    map: (a) =>
      clean({
        games: a.games,
        dataType: a.data_type,
        daysBack: a.days_back,
        dateFrom: a.date_from,
        dateTo: a.date_to,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_podcasts',
    actor: 'tacps126/podcasts',
    title: 'Search podcasts and charts (Apple Podcasts)',
    price: 'about $0.004 per podcast; $0.001 per episode',
    description:
      "Podcasts from Apple Podcasts search, top charts (any country and genre) or links, enriched from each show's RSS feed: owner name and contact email, website, language, categories, episode count, how often it posts and the last episode date; optionally the latest episodes with audio and transcript links. Use for guest booking, sponsorship outreach and podcast research.",
    shape: {
      search_terms: z.array(z.string().min(1)).optional().describe('Words to search, e.g. ["startup marketing"].'),
      chart_genres: z.array(z.enum(["All", "Arts", "Business", "Comedy", "Education", "Fiction", "Government", "Health & Fitness", "History", "Kids & Family", "Leisure", "Music", "News", "Religion & Spirituality", "Science", "Society & Culture", "Sports", "Technology", "True Crime", "TV & Film"])).optional().describe('Top-chart genres (All = the overall chart).'),
      podcasts: z.array(z.string().min(1)).optional().describe('Apple Podcasts links or ids, or RSS feed links.'),
      country: z.string().length(2).default('us').describe('Store country for search and charts, e.g. us, gb, in.'),
      include_episodes: z.boolean().default(false).describe('Add the latest episodes of each podcast.'),
      active_within_days: z.number().int().min(1).optional().describe('Only shows with an episode in the last N days.'),
      with_email_only: z.boolean().default(false).describe('Only shows whose feed lists an owner email.'),
      languages: z.array(z.string().min(2)).optional().describe('Feed language codes, e.g. ["en"].'),
      max_items: maxItems(50, 1000),
    },
    check: (a) => (!a.search_terms?.length && !a.chart_genres?.length && !a.podcasts?.length ? 'Give search_terms, chart_genres or podcasts.' : undefined),
    map: (a) =>
      clean({
        searchTerms: a.search_terms,
        chartGenres: a.chart_genres,
        podcasts: a.podcasts,
        country: a.country,
        includeEpisodes: a.include_episodes || undefined,
        activeWithinDays: a.active_within_days,
        withEmailOnly: a.with_email_only || undefined,
        languages: a.languages,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_startup_funding',
    actor: 'tacps126/startup-funding',
    title: 'Search new startup funding rounds (SEC Form D)',
    price: 'about $0.005 per filing',
    description:
      'New private fundraises from SEC Form D filings: company, address, phone, industry, amount raised and offered, number of investors, securities, first sale date and the founders, executives and directors named in each filing. Filter by state, industry, amount and company age; pooled investment funds and amendments left out by default. Use for sales prospecting, investor research and deal flow.',
    shape: {
      posted_within_days: z.number().int().min(1).max(365).default(7).describe('Filings in the last N days (about 300-500 per weekday).'),
      states: z.array(z.string().length(2)).optional().describe("Company's state, e.g. [\"CA\", \"NY\"]."),
      query: z.string().optional().describe('Words in the filing, e.g. a company name.'),
      industries: z.array(z.enum(["Agriculture", "Airlines and Airports", "Biotechnology", "Business Services", "Coal Mining", "Commercial", "Commercial Banking", "Computers", "Construction", "Electric Utilities", "Energy Conservation", "Environmental Services", "Health Insurance", "Hospitals and Physicians", "Insurance", "Investing", "Investment Banking", "Lodging and Conventions", "Manufacturing", "Oil and Gas", "Other", "Other Banking and Financial Services", "Other Energy", "Other Health Care", "Other Real Estate", "Other Technology", "Other Travel", "Pharmaceuticals", "Pooled Investment Fund", "REITS and Finance", "Residential", "Restaurants", "Retailing", "Telecommunications", "Tourism and Travel Services"])).optional().describe('Form D industry groups.'),
      min_amount_raised: z.number().min(0).optional().describe('Only raises that sold at least this many dollars.'),
      incorporated_within_five_years: z.boolean().default(false).describe('Only young companies.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        postedWithinDays: a.posted_within_days,
        states: a.states,
        query: a.query,
        industries: a.industries,
        minAmountRaised: a.min_amount_raised,
        incorporatedWithinFiveYears: a.incorporated_within_five_years || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'find_property_auctions',
    actor: 'tacps126/auctions-radar',
    title: 'Find court, bank and government auctions, scored',
    price: 'about $0.015 per lot',
    description:
      'Foreclosure, court, tax and bank auctions from Germany, Spain, Italy and India in one format: price, valuation, debts that stay with the property, total cost, area, price per m2, possession (vacant or occupied), auction dates, deposit, seller, case number, documents and photos. Every lot is scored 0 to 100 against similar lots nearby and against the budget, place and dates given, with strengths, watch-outs and its rank among peers. Use for finding below-market property, screening distressed assets and auction alerts.',
    shape: {
      countries: z.array(z.enum(['DE', 'ES', 'IT', 'IN'])).optional().describe('Countries to read (default all four).'),
      asset_types: z.array(z.enum(['apartment', 'house', 'commercial', 'industrial', 'land', 'agricultural', 'parking', 'vehicle', 'other'])).optional().describe('Kinds of asset (default property and vehicles).'),
      regions: z.array(z.string().min(2)).optional().describe('States, provinces or regions, e.g. ["Bayern"], ["Madrid"], ["Kerala"], ["Lombardia"].'),
      location: z.string().min(2).optional().describe('A town, postcode or address to measure distance from.'),
      radius_km: z.number().min(0.5).max(1000).optional().describe('Only lots within this distance of location.'),
      budget_min: z.number().min(0).optional().describe('Lowest price wanted, in budget_currency.'),
      budget_max: z.number().min(0).optional().describe('Highest price wanted, in budget_currency.'),
      budget_currency: z.string().length(3).default('EUR').describe('EUR or INR, or any currency with a daily reference rate.'),
      min_area_sqm: z.number().min(0).optional().describe('Smallest area in m2.'),
      auction_within_days: z.number().int().min(1).optional().describe('Only auctions in the next N days.'),
      vacant_only: z.boolean().default(false).describe('Only lots stated as vacant.'),
      profile: z.enum(['balanced', 'bargainHunter', 'lowRisk', 'quickDeal']).default('balanced').describe('What the score favours.'),
      sort_by: z.enum(['score', 'auctionDate', 'price', 'pricePerSqm', 'discount']).default('score').describe('Order of results.'),
      max_items: maxItems(50, 1000),
    },
    check: (a) => (a.radius_km && !a.location ? 'radius_km needs a location.' : undefined),
    map: (a) =>
      clean({
        countries: a.countries,
        assetTypes: a.asset_types,
        regions: a.regions,
        location: a.location,
        radiusKm: a.radius_km,
        budgetMin: a.budget_min,
        budgetMax: a.budget_max,
        budgetCurrency: a.budget_currency,
        minAreaSqm: a.min_area_sqm,
        auctionWithinDays: a.auction_within_days,
        vacantOnly: a.vacant_only || undefined,
        profile: a.profile,
        sortBy: a.sort_by,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_clinical_trials',
    actor: 'tacps126/clinical-trials',
    title: 'Search clinical trials (ClinicalTrials.gov)',
    price: 'about $0.003 per study',
    description:
      'Clinical trials from ClinicalTrials.gov by condition, drug or device, sponsor, site location, status, phase and sponsor type: dates, enrollment, design, interventions, eligibility, outcomes, central contacts (name, phone, email) and study sites. Use for trial landscapes, site and patient recruitment, competitive intelligence and new-study alerts.',
    shape: {
      condition: z.string().optional().describe('Disease or condition, e.g. "obesity", "breast cancer".'),
      intervention: z.string().optional().describe('Drug, device or procedure, e.g. "semaglutide".'),
      sponsor: z.string().optional().describe('Sponsor, e.g. "Pfizer".'),
      keywords: z.string().optional().describe('Words anywhere in the study record.'),
      location: z.string().optional().describe('Country, state or city of a site, e.g. "India", "Boston".'),
      statuses: z.array(z.enum(['RECRUITING', 'NOT_YET_RECRUITING', 'ENROLLING_BY_INVITATION', 'ACTIVE_NOT_RECRUITING', 'COMPLETED', 'SUSPENDED', 'TERMINATED', 'WITHDRAWN', 'UNKNOWN'])).optional().describe('Empty = any status.'),
      phases: z.array(z.enum(['EARLY_PHASE1', 'PHASE1', 'PHASE2', 'PHASE3', 'PHASE4', 'NA'])).optional().describe('Empty = any phase.'),
      sponsor_types: z.array(z.enum(['INDUSTRY', 'NIH', 'FED', 'OTHER_GOV', 'NETWORK', 'OTHER'])).optional().describe('Empty = any sponsor.'),
      first_posted_within_days: z.number().int().min(1).optional().describe('Only studies first posted in the last N days.'),
      max_items: maxItems(50, 1000),
    },
    check: (a) =>
      [a.condition, a.intervention, a.sponsor, a.keywords, a.location].some(Boolean) || a.first_posted_within_days
        ? undefined
        : 'Give a condition, intervention, sponsor, keywords, location or first_posted_within_days.',
    map: (a) =>
      clean({
        condition: a.condition,
        intervention: a.intervention,
        sponsor: a.sponsor,
        keywords: a.keywords,
        location: a.location,
        statuses: a.statuses,
        phases: a.phases,
        sponsorTypes: a.sponsor_types,
        firstPostedWithinDays: a.first_posted_within_days,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_vulnerabilities',
    actor: 'tacps126/cve-feed',
    title: 'Search CVE vulnerabilities (NVD, CISA KEV, EPSS)',
    price: 'about $0.003 per CVE',
    description:
      'New and updated vulnerabilities from the NVD with CVSS score and severity, CWE, affected vendors and products, references, CISA known-exploited status (date added, due date, ransomware use) and the EPSS exploit likelihood. Filter by vendor, product, keyword, severity, CVSS or EPSS, or look up CVE ids. Use for patch triage and security alerts.',
    shape: {
      source: z.enum(['nvd', 'kev']).default('nvd').describe('nvd: CVEs published or modified in the window; kev: CVEs CISA added to its known-exploited catalog.'),
      within_days: z.number().int().min(1).max(120).default(2).describe('Look-back window in days (about 600-900 CVEs a day on NVD).'),
      keywords: z.string().optional().describe('Words in the description, e.g. "remote code execution".'),
      vendors: z.array(z.string().min(1)).optional().describe('Affected vendors, e.g. ["microsoft", "cisco"].'),
      products: z.array(z.string().min(1)).optional().describe('Affected products, e.g. ["exchange server"].'),
      severities: z.array(z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'])).optional().describe('Empty = all.'),
      min_cvss: z.number().min(0).max(10).optional().describe('Minimum CVSS base score.'),
      known_exploited_only: z.boolean().default(false).describe('Only CVEs in the CISA known-exploited catalog.'),
      min_epss: z.number().min(0).max(1).optional().describe('Minimum probability of exploitation in the next 30 days (0-1).'),
      cve_ids: z.array(z.string().regex(/^CVE-\d{4}-\d+$/i)).optional().describe('Look up these CVEs instead, e.g. ["CVE-2024-3400"].'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        source: a.source,
        withinDays: a.within_days,
        keywords: a.keywords,
        vendors: a.vendors,
        products: a.products,
        severities: a.severities,
        minCvss: a.min_cvss,
        knownExploitedOnly: a.known_exploited_only || undefined,
        minEpss: a.min_epss,
        cveIds: a.cve_ids,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_fda_device_clearances',
    actor: 'tacps126/fda-device-clearances',
    title: 'Search FDA medical device clearances (510(k), PMA)',
    price: 'about $0.004 per decision',
    description:
      'FDA medical device 510(k) clearances and PMA approvals: applicant, contact person, address, device and generic name, product code, specialty panel, device class, dates received and decided, review days, decision and links. Filter by date, company, device words, product code, specialty and class. Use for medtech competitive intelligence and sales prospecting.',
    shape: {
      types: z.array(z.enum(['510k', 'pma'])).optional().describe('Default both.'),
      decided_within_days: z.number().int().min(1).max(3650).default(30).describe('Decisions in the last N days.'),
      applicant: z.string().optional().describe('Applicant name, e.g. "Medtronic".'),
      device_name: z.string().optional().describe('Words in the device or trade name, e.g. "catheter".'),
      product_codes: z.array(z.string().length(3)).optional().describe('FDA three-letter product codes, e.g. ["QAS"].'),
      specialties: z.array(z.enum(["Anesthesiology", "Cardiovascular", "Clinical Chemistry", "Dental", "Ear, Nose, & Throat", "Gastroenterology, Urology", "General Hospital", "Hematology", "Immunology", "Microbiology", "Neurology", "Obstetrics/Gynecology", "Ophthalmic", "Orthopedic", "Pathology", "Physical Medicine", "Radiology", "General, Plastic Surgery", "Toxicology", "Clinical Toxicology"])).optional().describe('FDA review panels.'),
      device_classes: z.array(z.enum(['1', '2', '3'])).optional().describe('Empty = all.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        types: a.types,
        decidedWithinDays: a.decided_within_days,
        applicant: a.applicant,
        deviceName: a.device_name,
        productCodes: a.product_codes,
        specialties: a.specialties,
        deviceClasses: a.device_classes,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_healthcare_providers',
    actor: 'tacps126/npi-providers',
    title: 'Search US healthcare providers (NPI Registry)',
    price: 'about $0.003 per provider',
    description:
      'US doctors, dentists, therapists, clinics and hospitals from the official NPI Registry: name, specialty (taxonomy), license, practice address, phone, fax, enumeration date and, for organizations, the authorized official. Search by specialty, state, city, ZIP, name or NPI; can keep only new practices (recently issued NPIs) or providers with a phone.',
    shape: {
      specialties: z.array(z.string().min(1)).optional().describe('Registry specialty names, e.g. ["Dentist", "Chiropractor"].'),
      states: z.array(z.string().length(2)).optional().describe('Two-letter state codes, e.g. ["TX"].'),
      cities: z.array(z.string().min(1)).optional().describe('Practice cities.'),
      postal_codes: z.array(z.string().regex(/^\d{5}$/)).optional().describe('Five-digit ZIP codes.'),
      provider_type: z.enum(['any', 'individual', 'organization']).default('any').describe('Individuals, organizations or both.'),
      last_name: z.string().optional().describe('Individual last name.'),
      organization_name: z.string().optional().describe('Organization name; * for a prefix, e.g. "smile*".'),
      npi_numbers: z.array(z.string().regex(/^\d{10}$/)).optional().describe('Look up these NPIs.'),
      enumerated_within_days: z.number().int().min(1).optional().describe('Only NPIs issued in the last N days (new practices).'),
      with_phone_only: z.boolean().default(false).describe('Only providers with a practice phone.'),
      max_items: maxItems(100, 5000),
    },
    check: (a) =>
      [a.specialties, a.states, a.cities, a.postal_codes, a.npi_numbers].some((x) => x?.length) || a.last_name || a.organization_name
        ? undefined
        : 'Give specialties, states, cities, postal_codes, a name or npi_numbers.',
    map: (a) =>
      clean({
        specialties: a.specialties,
        states: a.states,
        cities: a.cities,
        postalCodes: a.postal_codes,
        providerType: a.provider_type,
        lastName: a.last_name,
        organizationName: a.organization_name,
        npiNumbers: a.npi_numbers,
        enumeratedWithinDays: a.enumerated_within_days,
        withPhoneOnly: a.with_phone_only || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_import_records',
    actor: 'tacps126/us-import-records',
    title: 'Look up US import records (importers, suppliers, bills of lading)',
    price: 'about $0.004 per company profile, $0.001 per supplier or customer',
    description:
      'US customs sea import records for a US importer or an overseas supplier: total and last-12-month shipments with the trend, its suppliers (or a supplier\'s US customers) with shipments, weight and HS codes, products, source countries, ports and carriers, recent bills of lading, and lookalike importers that buy from the same factories. Use for sourcing, supplier discovery, importer prospecting and supply-chain research.',
    shape: {
      companies: z.array(z.string().min(2)).optional().describe('US importers by name or importyeti.com link, e.g. ["Allbirds"].'),
      suppliers: z.array(z.string().min(2)).optional().describe('Overseas suppliers (factories) by name or link, to see their US customers.'),
      include_partners: z.boolean().default(true).describe('Add one row per supplier (or customer).'),
      max_partners_per_company: z.number().int().min(1).max(500).default(25).describe('Most suppliers or customers per company.'),
      include_shipments: z.boolean().default(false).describe('Add the most recent bills of lading.'),
      shipped_within_days: z.number().int().min(1).optional().describe('Only shipments in the last N days.'),
      find_lookalikes: z.boolean().default(false).describe('Add other US importers that use the same suppliers.'),
      max_lookalikes_per_company: z.number().int().min(1).max(200).default(25).describe('Most lookalike importers per company.'),
      max_items: maxItems(100, 5000),
    },
    check: (a) => (a.companies?.length || a.suppliers?.length ? undefined : 'Give companies or suppliers.'),
    map: (a) =>
      clean({
        companies: a.companies,
        suppliers: a.suppliers,
        includePartners: a.include_partners,
        maxPartnersPerCompany: a.max_partners_per_company,
        includeShipments: a.include_shipments || undefined,
        shippedWithinDays: a.shipped_within_days,
        findLookalikes: a.find_lookalikes || undefined,
        maxLookalikesPerCompany: a.max_lookalikes_per_company,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_amazon_products',
    actor: 'tacps126/amazon-products',
    title: 'Get products from Amazon (14 marketplaces)',
    price: 'about $0.001 per search result, or $0.0025 per product with full details',
    description:
      'Amazon products from search words or links on 14 marketplaces (US, UK, DE, FR, IT, ES, CA, IN, JP, AU, MX, BR, NL, AE): title, ASIN, price, list price, rating, ratings count, bought last month and sponsored flag. With details on: brand, features, specs, images, best sellers rank and seller. Filter by rating and price. Useful for price checks, product research and competitor tracking.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words as typed on Amazon, e.g. ["wireless earbuds"].'),
      links: z.array(z.string()).optional().describe('Amazon product or search links, or ASINs.'),
      marketplace: z
        .enum(['us', 'uk', 'de', 'fr', 'it', 'es', 'ca', 'in', 'jp', 'au', 'mx', 'br', 'nl', 'ae'])
        .default('us')
        .describe('Amazon country site for searches.'),
      pages_per_search: z.number().int().min(1).max(20).default(3).describe('Result pages to read per search.'),
      include_details: z.boolean().default(false).describe('Open each product page for brand, features, specs and seller (extra cost per product).'),
      skip_sponsored: z.boolean().default(false).describe('Drop sponsored (ad) placements.'),
      min_rating: z.number().min(0).max(5).optional().describe('Lowest star rating to keep, e.g. 4.'),
      max_price: z.number().min(0).optional().describe('Highest price to keep, in the marketplace currency.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        searchTerms: a.queries,
        products: a.links,
        marketplace: a.marketplace,
        maxPagesPerSearch: a.pages_per_search,
        includeDetails: a.include_details || undefined,
        skipSponsored: a.skip_sponsored || undefined,
        minRating: a.min_rating,
        maxPrice: a.max_price,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.queries && a.queries.length) || (a.links && a.links.length) ? null : 'Give at least one search (queries) or one link (links).'),
  },
  {
    name: 'get_facebook_pages',
    actor: 'tacps126/facebook-pages',
    title: 'Get Facebook Page details (contacts, category, rating)',
    price: 'about $0.003 per page',
    description:
      "Public details of Facebook Pages by name or link: name, categories, e-mail, phone, address, websites, other social accounts, followers, likes, rating and review count, price range, services and verified badge. No login. Useful for lead lists, local business research and enriching company records. Posts are not included.",
    shape: {
      pages: z.array(z.string().min(2)).min(1).describe('Page names or links, e.g. ["katzsdeli", "https://www.facebook.com/nasa"].'),
      max_items: maxItems(50, 1000),
    },
    map: (a) => clean({ pages: a.pages, maxItems: a.max_items }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_google_hotels',
    actor: 'tacps126/google-hotels',
    title: 'Search hotels and prices on Google Hotels',
    price: 'about $0.002 per hotel',
    description:
      'Hotels for a city or place from Google Hotels for your dates: name, hotel class, rating and review count, nightly and total price with and without taxes, the deal versus the usual price, check-in and check-out times and coordinates. Filter by stars and nightly price. Useful for travel price research and rate comparison.',
    shape: {
      locations: z.array(z.string().min(2)).min(1).describe('Cities or places, e.g. ["Lisbon", "Shibuya, Tokyo"].'),
      check_in: z.string().optional().describe('Check-in date, YYYY-MM-DD. Leave out for Google\'s default dates.'),
      check_out: z.string().optional().describe('Check-out date, YYYY-MM-DD.'),
      min_stars: z.number().int().min(1).max(5).optional().describe('Lowest hotel class to keep, e.g. 4.'),
      max_nightly_price: z.number().int().min(1).optional().describe('Highest nightly price to keep, in USD.'),
      more_results: z.boolean().default(true).describe('Page through more hotels per place.'),
      language: z.string().default('en').describe('Language code for names and texts, e.g. "en".'),
      country: z.string().default('us').describe('Country code that sets the currency and region, e.g. "us".'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        locations: a.locations,
        checkIn: a.check_in,
        checkOut: a.check_out,
        minStars: a.min_stars,
        maxNightlyPrice: a.max_nightly_price,
        moreResults: a.more_results,
        language: a.language,
        countryCode: a.country,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_threads_posts',
    actor: 'tacps126/threads-scraper',
    title: 'Get Threads profiles, posts and replies',
    price: 'about $0.0015 per profile or post, $0.001 per reply',
    description:
      'Public Threads (by Meta) data from profiles, post links or search words: profile details with followers, bio and links, latest posts with text, images and video, likes, replies, reposts, quotes and shares, and optionally the replies under each post. No login. Useful for social listening, creator research and brand monitoring.',
    shape: {
      profiles: z.array(z.string()).optional().describe('Usernames, profile links or post links, e.g. ["nasa"].'),
      queries: z.array(z.string()).optional().describe('Search words, e.g. ["electric cars"].'),
      posts_per_profile: z.number().int().min(0).max(500).default(20).describe('Latest posts to read per profile.'),
      replies_per_post: z.number().int().min(0).max(500).default(0).describe('Replies to read under each post (0 = none).'),
      newest_first: z.boolean().default(true).describe('For searches: newest posts instead of top posts.'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        startUrls: a.profiles,
        searchTerms: a.queries,
        postsPerProfile: a.posts_per_profile,
        repliesPerPost: a.replies_per_post,
        searchRecent: a.newest_first,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.profiles && a.profiles.length) || (a.queries && a.queries.length) ? null : 'Give at least one profile or post (profiles) or one search (queries).'),
  },
  {
    name: 'get_pinterest_pins',
    actor: 'tacps126/pinterest-scraper',
    title: 'Get Pinterest pins, profiles and boards',
    price: 'about $0.0015 per pin, profile or board, $0.001 per search preview',
    description:
      'Public Pinterest data from search words, profiles, boards or pin links: pins with image or video, title, description, outbound link, saves, comments, product name and price, pinner and board; profile details with followers and pin counts; boards. No login. Useful for trend and product research, creator discovery and visual content sourcing.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words, e.g. ["modern kitchen"].'),
      links: z.array(z.string()).optional().describe('Profile, board or pin links, e.g. ["https://www.pinterest.com/nasa/"].'),
      pins_per_source: z.number().int().min(1).max(1000).default(50).describe('Pins to read per search, profile or board.'),
      include_boards: z.boolean().default(false).describe('Also list each profile\'s boards.'),
      profiles_only: z.boolean().default(false).describe('Only profile and board details, no pins.'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        searchTerms: a.queries,
        startUrls: a.links,
        maxPinsPerSource: a.pins_per_source,
        includeBoards: a.include_boards || undefined,
        profilesOnly: a.profiles_only || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.queries && a.queries.length) || (a.links && a.links.length) ? null : 'Give at least one search (queries) or one link (links).'),
  },
  {
    name: 'find_music_artists',
    actor: 'tacps126/media-profiles',
    title: 'Find music artists on SoundCloud and Spotify',
    price: 'about $0.0025 per artist, $0.001 per track',
    description:
      'Music artists from SoundCloud and Spotify by search words, artist links or playlist links: verified, independent or signed (from release label lines), followers, monthly listeners, top cities, latest releases, upcoming concerts, bio, website, Instagram, TikTok and YouTube links, public emails, and a lead score; optionally similar artists and their latest tracks with plays and likes. No login. Useful for A&R scouting, booking, music marketing and creator outreach.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words, e.g. ["lofi hip hop", "indie folk berlin"].'),
      links: z.array(z.string()).optional().describe('Artist, track or playlist links on SoundCloud or Spotify.'),
      platforms: z.array(z.enum(['soundcloud', 'spotify'])).optional().describe('Where to search (default both).'),
      artist_type: z.enum(['all', 'verified', 'unverified', 'independent', 'signed']).default('all').describe('Keep only these artists.'),
      min_followers: z.number().int().min(0).optional().describe('Fewest followers.'),
      max_followers: z.number().int().min(0).optional().describe('Most followers.'),
      tracks_per_artist: z.number().int().min(0).max(50).default(0).describe('Latest tracks to add per artist (0 = profiles only).'),
      similar_artists: z.number().int().min(0).max(20).default(0).describe('Similar artists to add per artist found.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        searchTerms: a.queries,
        startUrls: a.links,
        platforms: a.platforms,
        artistType: a.artist_type,
        minFollowers: a.min_followers,
        maxFollowers: a.max_followers,
        itemsPerProfile: a.tracks_per_artist,
        similarArtists: a.similar_artists,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.queries && a.queries.length) || (a.links && a.links.length) ? null : 'Give at least one search (queries) or one link (links).'),
  },
  {
    name: 'find_creators',
    actor: 'tacps126/creator-finder',
    title: 'Find creators on YouTube, Instagram, TikTok and Vimeo',
    price: 'about $0.002 per creator, $0.001 per video or post',
    description:
      'Creators from YouTube and Vimeo search words, or YouTube, Instagram, TikTok and Vimeo profile links: followers, video count, average views, likes and comments over the latest posts, engagement rate, last post date, country, bio, website, other social accounts, public emails and a lead score. No login. Useful for influencer marketing, sponsorship outreach and creator research.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words for YouTube and Vimeo, e.g. ["home barista"].'),
      links: z.array(z.string()).optional().describe('YouTube, Instagram, TikTok or Vimeo profile or video links.'),
      platforms: z.array(z.enum(['youtube', 'vimeo'])).optional().describe('Where to search (default both).'),
      min_followers: z.number().int().min(0).optional().describe('Fewest followers or subscribers.'),
      max_followers: z.number().int().min(0).optional().describe('Most followers or subscribers.'),
      min_engagement_rate: z.number().min(0).max(100).optional().describe('Lowest engagement rate in percent, e.g. 2.'),
      posts_per_creator: z.number().int().min(0).max(50).default(3).describe('Latest videos or posts to add per creator (also used for averages).'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        searchTerms: a.queries,
        startUrls: a.links,
        platforms: a.platforms,
        minFollowers: a.min_followers,
        maxFollowers: a.max_followers,
        minEngagementRate: a.min_engagement_rate,
        itemsPerProfile: a.posts_per_creator,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.queries && a.queries.length) || (a.links && a.links.length) ? null : 'Give at least one search (queries) or one link (links).'),
  },
  {
    name: 'get_instagram_posts',
    actor: 'tacps126/instagram-scraper',
    title: 'Get Instagram profiles, posts and comments',
    price: 'about $0.0015 per profile or post, $0.0008 per comment',
    description:
      'Public Instagram data from usernames or post links: profile details with followers, following, bio and links, latest posts and reels with caption, hashtags, mentions, likes, comment count, post time, images, video, carousel items, tagged users, location, audio and a pinned flag, and optionally the comments under each post. No login. Useful for creator research, brand monitoring and social listening.',
    shape: {
      profiles: z.array(z.string()).optional().describe('Usernames or profile links, e.g. ["nasa"].'),
      post_urls: z.array(z.string()).optional().describe('Post or reel links, e.g. ["https://www.instagram.com/p/Dfc1mYxFevS/"].'),
      posts_per_profile: z.number().int().min(0).max(1000).default(12).describe('Latest posts to read per profile (0 = profile only).'),
      comments_per_post: z.number().int().min(0).max(1000).default(0).describe('Comments to read under each post (0 = none).'),
      posted_after: z.string().optional().describe('Only posts on or after this date (2026-11-01) or within a period ("7 days", "2 weeks", "1 month").'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        profiles: a.profiles,
        postUrls: a.post_urls,
        postsPerProfile: a.posts_per_profile,
        commentsPerPost: a.comments_per_post,
        postedAfter: a.posted_after,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.profiles && a.profiles.length) || (a.post_urls && a.post_urls.length) ? null : 'Give at least one profile (profiles) or post link (post_urls).'),
  },
  {
    name: 'search_meta_ads',
    actor: 'tacps126/meta-ad-library-scraper',
    title: 'Search the Meta Ad Library',
    price: 'about $0.0005 per ad',
    description:
      'Ads from the Meta Ad Library (Facebook, Instagram, Messenger, Threads) by advertiser or by words in the ad text: ad text, images and video, call to action, landing page, start and end dates, platforms and partnership creator. Filter by country, active status, date range and media type. Useful for competitor ad research and creative monitoring.',
    shape: {
      advertisers: z.array(z.string()).optional().describe('Facebook Page links, Page IDs or brand names, e.g. ["Allbirds"].'),
      keywords: z.array(z.string()).optional().describe('Words to find in ad text, from any advertiser, e.g. ["running shoes"].'),
      country: z.string().default('US').describe('Two-letter country code where the ads ran (US, GB, DE, IN...) or ALL.'),
      active_status: z.enum(['active', 'all']).default('active').describe('Ads running now, or every ad in the library.'),
      date_from: z.string().optional().describe('Only ads shown on or after this date (2026-10-01) or within a period ("30 days").'),
      date_to: z.string().optional().describe('Only ads shown on or before this date.'),
      media_type: z.enum(['all', 'image', 'video', 'text']).default('all').describe('Only ads of this kind.'),
      platforms: z
        .array(z.enum(['facebook', 'instagram', 'messenger', 'audience_network', 'threads']))
        .optional()
        .describe('Only ads shown on these Meta surfaces. Empty = all.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        advertisers: a.advertisers,
        keywords: a.keywords,
        country: a.country,
        activeStatus: a.active_status,
        dateFrom: a.date_from,
        dateTo: a.date_to,
        mediaType: a.media_type,
        metaPlatforms: a.platforms,
        maxAdsPerAdvertiser: a.max_items,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.advertisers && a.advertisers.length) || (a.keywords && a.keywords.length) ? null : 'Give at least one advertiser or keyword.'),
  },
  {
    name: 'get_x_profiles',
    actor: 'tacps126/twitter-profile-scraper',
    title: 'Get X (Twitter) profiles and latest posts',
    price: 'about $0.0004 per profile, $0.0002 per post',
    description:
      'Public X (Twitter) accounts from usernames, profile links or numeric user ids: bio, followers, following, post count, verified flag, join date, links, and the newest posts with text, likes, reposts, replies, views and media. No login. Useful for creator and brand research and social listening.',
    shape: {
      accounts: strings('Usernames (NASA or @NASA), profile links or numeric user ids.'),
      posts_per_profile: z.number().int().min(0).max(1000).default(20).describe('Newest posts per account (0 = profile only).'),
      include_replies: z.boolean().default(false).describe("Also return the account's replies to other people."),
      posts_newer_than: z.string().optional().describe('Only posts from this date on, e.g. 2026-11-01.'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        startUrls: a.accounts,
        postsPerProfile: a.posts_per_profile,
        includeReplies: a.include_replies || undefined,
        postsNewerThan: a.posts_newer_than,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_x_trends',
    actor: 'tacps126/x-trends-scraper',
    title: 'Get X (Twitter) trending topics by country',
    price: 'about $0.0002 per trend',
    description:
      'What is trending on X (Twitter) right now, worldwide or for a country or city: trend name, rank, post count where X shows it, and the place. Useful for news, marketing and social listening.',
    shape: {
      places: strings('worldwide, a country code or name (US, India) or a city, e.g. ["worldwide", "US"].'),
      max_per_place: z.number().int().min(1).max(50).default(20).describe('Trends per place, in X order (X lists up to 50).'),
      max_items: maxItems(100, 1000),
    },
    map: (a) =>
      clean({
        xTrendsPlaces: a.places,
        maxTrendsPerGeo: a.max_per_place,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_app_stores',
    actor: 'tacps126/app-stores',
    title: 'Search the App Store and Google Play',
    price: 'about $0.0006 per app',
    description:
      'Apps from the Apple App Store and Google Play by search words, app links or top charts: name, developer, rating, rating count, price, category, release and update dates, size, version, description and store link. Useful for app market research, ASO and competitor tracking.',
    shape: {
      queries: z.array(z.string()).optional().describe('Search words, e.g. ["budget tracker"].'),
      apps: z.array(z.string()).optional().describe('App Store or Google Play links, or Play package names, e.g. ["com.spotify.music"].'),
      charts: z.array(z.enum(['top-free', 'top-paid'])).optional().describe('App Store top charts in the country, with position.'),
      stores: z.array(z.enum(['appStore', 'googlePlay'])).optional().describe('Stores for search words (default both).'),
      country: z.string().default('us').describe('Two-letter store country, e.g. "us", "gb", "in".'),
      free_only: z.boolean().default(false).describe('Only free apps.'),
      min_rating: z.number().min(0).max(5).optional().describe('Only apps rated at least this.'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        searchTerms: a.queries,
        apps: a.apps,
        charts: a.charts,
        stores: a.stores,
        country: a.country,
        freeOnly: a.free_only,
        minRating: a.min_rating,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.queries && a.queries.length) || (a.apps && a.apps.length) || (a.charts && a.charts.length) ? null : 'Give search words (queries), app links (apps) or a chart (charts).'),
  },
  {
    name: 'get_website_markdown',
    actor: 'tacps126/website-markdown',
    title: 'Get a website as clean Markdown',
    price: 'about $0.001 per page',
    description:
      'Reads web pages and returns their main content as clean Markdown (navigation, ads and footers removed), with title, URL, word count and headings: start from site links and follow links on the same site, or start from web search words. Useful for RAG, AI agents, documentation import and content audits.',
    shape: {
      urls: z.array(z.string()).optional().describe('Start pages, e.g. ["https://docs.apify.com/academy"].'),
      queries: z.array(z.string()).optional().describe('Web search words; the top results are read.'),
      max_pages_per_site: z.number().int().min(1).max(1000).default(20).describe('Pages to read per site.'),
      max_depth: z.number().int().min(0).max(20).default(2).describe('How many links deep to follow from a start page (0 = start pages only).'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        startUrls: a.urls,
        queries: a.queries,
        maxPagesPerSite: a.max_pages_per_site,
        maxDepth: a.max_depth,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.urls && a.urls.length) || (a.queries && a.queries.length) ? null : 'Give at least one start page (urls) or search (queries).'),
  },
  {
    name: 'search_web_for_rag',
    actor: 'tacps126/rag-web-search',
    title: 'Search the web and read the top results as Markdown',
    price: 'about $0.001 per page',
    description:
      'Web search for AI agents and RAG: runs each query, opens the top results and returns their main content as clean Markdown with title, URL and word count, ready to put in a prompt.',
    shape: {
      queries: z.array(z.string()).min(1).describe('Search words or questions, e.g. ["how does retrieval augmented generation work"].'),
      results_per_query: z.number().int().min(1).max(20).default(5).describe('Top results to read per query.'),
      country: z.string().default('us').describe('Two-letter search country.'),
      language: z.string().default('en').describe('Search language code.'),
    },
    map: (a) =>
      clean({
        queries: a.queries,
        maxResultsPerQuery: a.results_per_query,
        searchCountry: a.country,
        searchLanguage: a.language,
      }),
    limit: (a) => a.queries.length * a.results_per_query,
  },
  {
    name: 'search_us_property_listings',
    actor: 'tacps126/realtor-scraper',
    title: 'Search US homes for rent or sale',
    price: 'about $0.001 per listing',
    description:
      'US property listings for a city, ZIP code or search link, to rent or buy: address, price, beds, baths, size, property type, listing status, days on market, agent or broker, photos and link. Filters for price and rooms; newest first if asked.',
    shape: {
      locations: z.array(z.string()).optional().describe('Cities or ZIP codes, e.g. ["Austin, TX"].'),
      urls: z.array(z.string()).optional().describe('Search result links copied from the site.'),
      offer_type: z.enum(['rent', 'buy']).default('rent').describe('Rent or buy.'),
      property_type: z.enum(['apartment', 'house']).default('apartment').describe('Apartment or house.'),
      min_price: z.number().min(0).optional().describe('Lowest price (monthly rent or sale price, USD).'),
      max_price: z.number().min(0).optional().describe('Highest price.'),
      min_rooms: z.number().min(0).optional().describe('Fewest bedrooms.'),
      newest_first: z.boolean().default(false).describe('Newest listings first.'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        locations: a.locations,
        startUrls: a.urls,
        offerType: a.offer_type,
        propertyType: a.property_type,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        minRooms: a.min_rooms,
        sort: a.newest_first ? 'newest' : undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) => ((a.locations && a.locations.length) || (a.urls && a.urls.length) ? null : 'Give at least one city or ZIP (locations) or a search link (urls).'),
  },
  {
    name: 'analyze_stocks',
    actor: 'tacps126/stock-analyzer',
    title: 'Analyze stocks: bullish or bearish, with levels',
    price: 'about $0.002 per ticker',
    description:
      'A plain answer per ticker (stocks, ETFs, indices, crypto, FX; any exchange): bullish to bearish verdict with confidence, the reasons and what disagrees, support and resistance, volatility stops, the likely 5-day range, today\'s session (pre-market, gap and how similar gaps went on this ticker), analysts\' view and next earnings. Optional rules are checked now and backtested on the ticker\'s history.',
    shape: {
      tickers: strings('Tickers as on Yahoo Finance or TradingView, e.g. ["AAPL", "SAP.DE", "BTC-USD", "NASDAQ:NVDA"].'),
      rule_presets: z.array(z.enum(['oversold-bounce', 'overbought-fade', 'golden-cross', 'death-cross', 'macd-bullish-cross', 'macd-bearish-cross', 'breakout-on-volume', 'breakdown-on-volume', 'pullback-in-uptrend', 'short-term-dip', 'bollinger-reentry', 'supertrend-turns-up', 'supertrend-turns-down', 'strong-uptrend', 'stretched-below-mean', 'stretched-above-mean'])).optional().describe('Ready-made rules to check and backtest.'),
      rules: z.array(z.string()).optional().describe(RULES_DOC),
      only_matching: z.boolean().default(false).describe('Only return tickers where a rule is true now (screener).'),
    },
    map: (a) =>
      clean({
        tickers: a.tickers,
        rulePresets: a.rule_presets,
        rules: a.rules,
        onlyMatching: a.only_matching || undefined,
      }),
    limit: (a) => a.tickers.length,
  },
  {
    name: 'get_stock_market_data',
    actor: 'tacps126/market-data',
    title: 'Get stock data and technical analysis',
    price: 'about $0.003 per ticker',
    description:
      'Full data per ticker in one row: price and returns, 25+ indicators, technical rating, trend, support and resistance, pivots, risk, expected ranges, backtested signals, today\'s session by part of the day, factor scores (momentum, value, quality, low volatility) and optionally fundamentals, news and sentiment. Test your own indicator rules on the history.',
    shape: {
      tickers: strings('Tickers as on Yahoo Finance or TradingView, e.g. ["AAPL", "7203.T", "SPY"].'),
      include: z.array(z.enum(['analysis', 'session', 'factors', 'fundamentals', 'news', 'sentiment'])).optional().describe('Sections to include (default analysis, session, fundamentals, news, sentiment).'),
      range: z.enum(['6mo', '1y', '2y', '5y', '10y', 'max']).default('2y').describe('History used for the analysis and backtests.'),
      rule_presets: z.array(z.enum(['oversold-bounce', 'overbought-fade', 'golden-cross', 'death-cross', 'macd-bullish-cross', 'macd-bearish-cross', 'breakout-on-volume', 'breakdown-on-volume', 'pullback-in-uptrend', 'short-term-dip', 'bollinger-reentry', 'supertrend-turns-up', 'supertrend-turns-down', 'strong-uptrend', 'stretched-below-mean', 'stretched-above-mean'])).optional().describe('Ready-made rules to backtest.'),
      rules: z.array(z.string()).optional().describe(RULES_DOC),
      flat: z.boolean().default(false).describe('One level of columns instead of nested sections.'),
    },
    map: (a) =>
      clean({
        tickers: a.tickers,
        include: a.include,
        range: a.range,
        rulePresets: a.rule_presets,
        rules: a.rules,
        output: a.flat ? 'flat' : undefined,
      }),
    limit: (a) => a.tickers.length,
  },
  {
    name: 'get_market_pulse',
    actor: 'tacps126/market-pulse',
    title: 'Watchlist pulse: what moved and why',
    price: 'about $0.008 per ticker',
    description:
      'One row per ticker with a one-line summary and alerts: unusual moves and gaps sized against the usual move, signals that fired today with their past hit rate, news and crowd sentiment, insider buying and selling, new SEC filings and short interest (US), and an overall score from -100 to 100.',
    shape: {
      tickers: strings('Tickers, e.g. ["AAPL", "TSLA", "SAP.DE"].'),
      min_alert_level: z.enum(['none', 'low', 'medium', 'high']).default('none').describe('Only tickers with at least this alert level.'),
    },
    map: (a) => clean({ tickers: a.tickers, minAlertLevel: a.min_alert_level }),
    limit: (a) => a.tickers.length,
  },
  {
    name: 'track_smart_money',
    actor: 'tacps126/smart-money',
    title: 'Track smart money: funds, insiders, Congress, options, futures',
    price: 'from about $0.001 per row',
    description:
      'What the big players do: hedge fund 13F holdings with quarter changes and estimated flows (20 built-in funds or any filer), 13D/13G stakes above 5%, insider buying clusters from Form 4, US House members\' trades (public news), unusual options activity, CFTC futures positioning with the COT index, and India FII/DII flows.',
    shape: {
      funds: z.array(z.string()).optional().describe('Funds or managers by name or CIK, e.g. ["Warren Buffett", "Bridgewater"].'),
      tickers: z.array(z.string()).optional().describe('US tickers for stakes and insider activity, e.g. ["AAPL"].'),
      changes_only: z.boolean().default(false).describe('Only positions that changed this quarter.'),
      congress_trades: z.boolean().default(false).describe('Add US House members\' trades (for the tickers given, or all).'),
      options_activity: z.boolean().default(false).describe('Add unusual options activity for the tickers.'),
      cot_markets: z.array(z.string()).optional().describe('Futures markets for CFTC positioning, e.g. ["gold", "sp500", "crude-oil", "bitcoin"].'),
      india_flows: z.boolean().default(false).describe('Add India FII/DII daily flows.'),
      max_items: maxItems(200, 5000),
    },
    map: (a) =>
      clean({
        funds: a.funds ?? [],
        holdings: a.changes_only ? 'changes' : undefined,
        tickers: a.tickers ?? [],
        congressTrades: a.congress_trades || undefined,
        optionsActivity: a.options_activity || undefined,
        cotMarkets: a.cot_markets ?? [],
        indiaFlows: a.india_flows || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'monitor_brand',
    actor: 'tacps126/brand-monitor',
    title: 'Monitor brand mentions across news, social and reviews',
    price: 'about $0.0008 per mention',
    description:
      'Mentions of a brand from news, X, Threads, Bluesky, YouTube, Instagram, TikTok, Trustpilot and app reviews in one shape, with sentiment and engagement, plus a digest (counts per source, sentiment split, top and negative mentions). Only new mentions on repeat runs.',
    shape: {
      brand: z.string().min(1).describe('Brand or product name, e.g. "Notion".'),
      keywords: z.array(z.string()).optional().describe('Extra search phrases, e.g. ["Notion app"].'),
      sources: z.array(z.enum(['news', 'x', 'instagram', 'tiktok', 'threads', 'bluesky', 'youtube', 'trustpilot', 'appReviews'])).optional().describe('Sources to read (default all that apply).'),
      trustpilot_domains: z.array(z.string()).optional().describe('Domains for Trustpilot reviews, e.g. ["notion.so"].'),
      lookback_days: z.number().int().min(1).max(90).default(7).describe('Only mentions from the last N days.'),
      max_items: maxItems(200, 2000),
    },
    map: (a) =>
      clean({
        brandName: a.brand,
        keywords: a.keywords,
        sources: a.sources,
        trustpilotDomains: a.trustpilot_domains,
        lookbackDays: a.lookback_days,
        onlyNew: false,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_bbb_businesses',
    actor: 'tacps126/bbb-scraper',
    title: 'Search BBB business profiles in the US and Canada',
    price: 'about $0.001 per business',
    description:
      'Better Business Bureau profiles by category and city: name, phone, address, BBB rating, accreditation, categories, service areas and profile link. Useful for local lead lists, vendor vetting and reputation checks.',
    shape: {
      search_terms: strings('Business categories or names to search, e.g. ["plumber", "roofing contractor"].'),
      location: z.string().default('Los Angeles, CA').describe('City and state or province, e.g. "Austin, TX" or "Toronto, ON".'),
      country: z.enum(['USA', 'CAN']).default('USA').describe('Country to search.'),
      accredited_only: z.boolean().default(false).describe('Keep only BBB accredited businesses.'),
      bbb_ratings: z.array(z.string()).optional().describe('Keep only these BBB letter ratings, e.g. ["A+", "A"].'),
      only_with_phone: z.boolean().default(false).describe('Keep only businesses with a phone number.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        searchTerms: a.search_terms,
        location: a.location,
        country: a.country,
        accreditedOnly: a.accredited_only || undefined,
        bbbRatings: a.bbb_ratings,
        onlyWithPhone: a.only_with_phone || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_github_repos',
    actor: 'tacps126/github-scraper',
    title: 'Get GitHub trending, search, topic and user repositories',
    price: 'about $0.001 per repository',
    description:
      'GitHub repositories from trending, search, a topic, a user or organisation, or a list of repo links: stars, forks, language, topics, licence, last push and optionally the latest release. Useful for developer-tool market research, tech scouting and open-source lead lists.',
    shape: {
      mode: z.enum(['trending', 'search', 'topic', 'repos', 'user']).default('trending').describe('trending, search (needs query), topic (needs topic), repos (needs repo_urls) or user (needs username).'),
      query: z.string().optional().describe('Search words for search mode, e.g. "vector database".'),
      topic: z.string().optional().describe('GitHub topic for topic mode, e.g. "llm".'),
      language: z.string().optional().describe('Programming language filter, e.g. "python".'),
      trending_since: z.enum(['daily', 'weekly', 'monthly']).default('daily').describe('Trending window.'),
      repo_urls: z.array(z.string()).optional().describe('Repository links or owner/name pairs for repos mode.'),
      username: z.string().optional().describe('User or organisation login for user mode.'),
      sort_by: z.enum(['stars', 'forks', 'updated', 'best-match']).default('stars').describe('Order for search, topic and user modes.'),
      min_stars: z.number().int().min(0).optional().describe('Lowest star count to keep.'),
      include_latest_release: z.boolean().default(false).describe('Add the latest release of each repository.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        mode: a.mode,
        query: a.query,
        topic: a.topic,
        language: a.language,
        trendingSince: a.trending_since,
        repoUrls: a.repo_urls,
        username: a.username,
        sortBy: a.sort_by,
        minStars: a.min_stars,
        includeLatestRelease: a.include_latest_release || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_hacker_news',
    actor: 'tacps126/hacker-news-scraper',
    title: 'Get Hacker News stories, searches and comments',
    price: 'about $0.0002 per item',
    description:
      'Hacker News front page, new, best, Ask HN, Show HN and job lists, keyword search over stories or comments, single stories with their comment tree, or a user\'s submissions: title, link, points, comments, author and time. Useful for launch tracking, brand mentions among developers and tech trend research.',
    shape: {
      mode: z.enum(['top', 'new', 'best', 'ask', 'show', 'jobs', 'search', 'story', 'user']).default('top').describe('List to read; search needs query, story needs story_ids, user needs username.'),
      query: z.string().optional().describe('Search words for search mode, e.g. "postgres".'),
      search_tag: z.enum(['story', 'comment', 'ask_hn', 'show_hn', 'job', 'all']).default('story').describe('What to search in search mode.'),
      search_sort: z.enum(['relevance', 'date']).default('relevance').describe('Order of search results.'),
      hours: z.number().int().min(1).optional().describe('Only search results from the last N hours.'),
      story_ids: z.array(z.string()).optional().describe('Item IDs or news.ycombinator.com/item?id=... links for story mode.'),
      username: z.string().optional().describe('Hacker News username for user mode.'),
      min_points: z.number().int().min(0).optional().describe('Lowest points to keep.'),
      include_comments: z.boolean().default(false).describe('Add top comments to each story.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        mode: a.mode,
        query: a.query,
        searchTag: a.search_tag,
        searchSort: a.search_sort,
        hours: a.hours,
        storyIds: a.story_ids,
        username: a.username,
        minPoints: a.min_points,
        includeComments: a.include_comments || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_quora_answers',
    actor: 'tacps126/quora-scraper',
    title: 'Get Quora questions, answers, profiles, spaces and topics',
    price: 'about $0.002 per item',
    description:
      'Quora questions with their answers (author, upvotes, views, date), profiles, spaces and topics from Quora links. Useful for audience research, content ideas and finding the questions buyers ask.',
    shape: {
      links: strings('Quora question, profile, space or topic links.'),
      include_answers: z.boolean().default(true).describe('Add answers to each question.'),
      max_answers_per_question: z.number().int().min(0).max(200).default(15).describe('Answers to read per question.'),
      min_upvotes: z.number().int().min(0).optional().describe('Lowest upvotes for an answer to keep.'),
      posted_after: z.string().optional().describe('Keep only answers posted on or after this date (YYYY-MM-DD).'),
      sort_by: z.enum(['relevance', 'upvotes', 'views', 'recent']).default('relevance').describe('Order of answers.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        startUrls: a.links,
        includeAnswers: a.include_answers,
        maxAnswersPerQuestion: a.max_answers_per_question,
        minUpvotes: a.min_upvotes,
        postedAfter: a.posted_after,
        sortBy: a.sort_by,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_substack_posts',
    actor: 'tacps126/substack-scraper',
    title: 'Get Substack newsletter posts, podcasts and comments',
    price: 'about $0.0005 per post',
    description:
      'Posts from Substack publications: title, subtitle, date, author, free or paid, reactions, comment count and the full text of free posts, optionally with comments. Useful for newsletter research, media monitoring and content analysis.',
    shape: {
      publications: strings('Substack publication links, e.g. ["https://garymarcus.substack.com"].'),
      keywords: z.array(z.string()).optional().describe('Keep only posts that mention these words.'),
      content_type: z.enum(['all', 'newsletter', 'podcast', 'thread']).default('all').describe('Kind of post.'),
      only_free: z.boolean().default(false).describe('Keep only free posts.'),
      include_content: z.boolean().default(true).describe('Add the post text.'),
      include_comments: z.boolean().default(false).describe('Add comments to each post.'),
      start_date: z.string().optional().describe('Oldest post date to keep (YYYY-MM-DD).'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        urls: a.publications,
        keywords: a.keywords,
        contentType: a.content_type,
        onlyFree: a.only_free || undefined,
        includeContent: a.include_content,
        includeComments: a.include_comments || undefined,
        startDate: a.start_date,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_patreon_creators',
    actor: 'tacps126/patreon-scraper',
    title: 'Find Patreon creators and their public posts',
    price: 'about $0.001 per item',
    description:
      'Patreon creators by search term or link with patron count, tiers, earnings when shown, socials and category, or their posts. Useful for creator outreach, sponsorship research and creator-economy analysis.',
    shape: {
      mode: z.enum(['creators', 'posts']).default('creators').describe('creators (profiles) or posts (needs creator_urls).'),
      search_terms: z.array(z.string()).optional().describe('Words to find creators, e.g. ["podcast", "indie game"].'),
      creator_urls: z.array(z.string()).optional().describe('Patreon creator links.'),
      min_patrons: z.number().int().min(0).optional().describe('Lowest patron count to keep.'),
      only_public_posts: z.boolean().default(false).describe('Posts mode: keep only posts open to everyone.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        mode: a.mode,
        searchTerms: a.search_terms,
        creatorUrls: a.creator_urls,
        minPatrons: a.min_patrons,
        onlyPublicPosts: a.only_public_posts || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) =>
      (a.search_terms && a.search_terms.length) || (a.creator_urls && a.creator_urls.length)
        ? null
        : 'Give search_terms or creator_urls.',
  },
  {
    name: 'get_twitch_streams',
    actor: 'tacps126/twitch-scraper',
    title: 'Get Twitch live streams, channels and games',
    price: 'about $0.0015 per item',
    description:
      'Twitch live streams with viewers and game, channel profiles with followers, socials and recent videos, or the top games. Useful for influencer discovery, sponsorship targeting and gaming market research.',
    shape: {
      mode: z.enum(['streams', 'channels', 'games']).default('streams').describe('streams (live now), channels or games.'),
      channels: z.array(z.string()).optional().describe('Channel usernames for channels mode, e.g. ["shroud"].'),
      search: z.string().optional().describe('Search words or a game name, e.g. "valorant".'),
      min_followers: z.number().int().min(0).optional().describe('Lowest follower count to keep.'),
      max_followers: z.number().int().min(0).optional().describe('Highest follower count to keep (for smaller creators).'),
      include_videos: z.boolean().default(true).describe('Add recent videos per channel.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        mode: a.mode,
        channelUsernames: a.channels,
        searchQuery: a.search,
        minFollowers: a.min_followers,
        maxFollowers: a.max_followers,
        includeVideos: a.include_videos,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_kick_channels',
    actor: 'tacps126/kick-scraper',
    title: 'Get Kick channels, live streams, videos, clips and categories',
    price: 'about $0.0015 per item',
    description:
      'Kick channel details (followers, verified, socials, live status), live streams with viewers, past videos, clips and categories. Useful for streamer discovery and sponsorship research beyond Twitch.',
    shape: {
      mode: z.enum(['channel_details', 'live_streams', 'videos', 'clips', 'categories']).default('channel_details').describe('What to read.'),
      channels: z.array(z.string()).optional().describe('Kick channel names, e.g. ["xqc"].'),
      category: z.string().optional().describe('Category slug for live streams, e.g. "just-chatting".'),
      min_viewers: z.number().int().min(0).default(0).describe('Lowest viewer count for live streams.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        mode: a.mode,
        channelNames: a.channels,
        category: a.category,
        minViewers: a.min_viewers || undefined,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_bilibili_videos',
    actor: 'tacps126/bilibili-scraper',
    title: 'Get Bilibili popular, ranking, search, video and user data',
    price: 'about $0.001 per item',
    description:
      'Bilibili (China) popular and ranked videos, keyword search, single videos and user pages: views, likes, coins, favourites, danmaku, comments and uploader. Useful for China social listening and creator research.',
    shape: {
      mode: z.enum(['popular', 'ranking', 'search', 'videos', 'users']).default('popular').describe('What to read; search needs search_terms, videos and users need links.'),
      search_terms: z.array(z.string()).optional().describe('Search words (Chinese or English).'),
      links: z.array(z.string()).optional().describe('Bilibili video or user links.'),
      sort_by: z.enum(['totalrank', 'click', 'pubdate', 'dm', 'stow']).default('totalrank').describe('Search order: relevance, views, newest, danmaku or favourites.'),
      get_comments: z.boolean().default(false).describe('Add top comments per video.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        mode: a.mode,
        searchTerms: a.search_terms,
        startUrls: a.links,
        sortBy: a.sort_by,
        getComments: a.get_comments || undefined,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_tabelog_restaurants',
    actor: 'tacps126/tabelog-scraper',
    title: 'Search Tabelog restaurants in Japan',
    price: 'about $0.0015 per restaurant',
    description:
      'Tabelog restaurants by keyword and area with rating, review count, genre, price band, address, station, hours and optionally reviews. Useful for Japan food and travel research and restaurant market analysis.',
    shape: {
      keyword: z.string().default('ramen').describe('Food or restaurant keyword, e.g. "sushi".'),
      area: z.string().default('tokyo').describe('Prefecture or area slug, e.g. tokyo, osaka, kyoto, or all.'),
      links: z.array(z.string()).optional().describe('Tabelog restaurant or search links instead of keyword search.'),
      sort_by: z.enum(['trend', 'rt', 'rv']).default('trend').describe('trend (popular), rt (rating) or rv (review count).'),
      min_rating: z.number().min(0).max(5).optional().describe('Lowest Tabelog rating to keep, e.g. 3.5.'),
      include_reviews: z.boolean().default(false).describe('Add recent reviews per restaurant.'),
      max_items: maxItems(10, 500),
    },
    map: (a) =>
      clean({
        searchKeyword: a.keyword,
        searchArea: a.area,
        startUrls: a.links?.map(asUrl),
        sortBy: a.sort_by,
        minRating: a.min_rating,
        includeReviews: a.include_reviews || undefined,
        maxRestaurants: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'search_vinted',
    actor: 'tacps126/vinted-scraper',
    title: 'Search Vinted second-hand listings',
    price: 'about $0.0015 per listing',
    description:
      'Vinted listings by keyword or search link in the UK, US, France, Germany, Italy, Spain, Netherlands or Poland: price, brand, size, condition, photos, seller and likes. Useful for resale pricing and second-hand market research.',
    shape: {
      keywords: z.array(z.string()).optional().describe('Search words, e.g. ["nike air max"].'),
      links: z.array(z.string()).optional().describe('Vinted search or catalogue links.'),
      country: z.enum(['co.uk', 'com', 'fr', 'de', 'it', 'es', 'nl', 'pl']).default('co.uk').describe('Vinted site by domain ending.'),
      sort_by: z.enum(['newest_first', 'relevance', 'price_low_to_high', 'price_high_to_low']).default('newest_first').describe('Order of results.'),
      min_price: z.number().min(0).optional().describe('Lowest price to keep.'),
      max_price: z.number().min(0).optional().describe('Highest price to keep.'),
      max_items: maxItems(30, 1000),
    },
    map: (a) =>
      clean({
        keywords: a.keywords,
        startUrls: a.links,
        country: a.country,
        sortBy: a.sort_by,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        maxProducts: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) =>
      (a.keywords && a.keywords.length) || (a.links && a.links.length) ? null : 'Give keywords or links.',
  },
  {
    name: 'search_indiamart_suppliers',
    actor: 'tacps126/indiamart-scraper',
    title: 'Search IndiaMART products and suppliers',
    price: 'about $0.001 per product, plus $0.006 per supplier profile',
    description:
      'IndiaMART products by keyword with price, unit, MOQ and the supplier: company, city, GST, TrustSEAL, rating and years in business; optionally the full supplier profile. Useful for sourcing from India and supplier lead lists.',
    shape: {
      queries: strings('Product keywords, e.g. ["led lights", "cotton t-shirts"].'),
      market: z.enum(['export', 'india']).default('export').describe('export (export search) or india (domestic search, filterable by city).'),
      cities: z.array(z.string()).optional().describe('Indian cities for india market, e.g. ["Delhi", "Surat"].'),
      business_type: z.enum(['', 'manufacturer', 'wholesaler', 'retailer']).default('').describe('Supplier type ("" for all).'),
      only_verified: z.boolean().default(false).describe('Keep only verified suppliers.'),
      only_gst_verified: z.boolean().default(false).describe('Keep only GST-verified suppliers.'),
      min_rating: z.number().min(0).max(5).optional().describe('Lowest supplier rating to keep.'),
      include_supplier_details: z.boolean().default(false).describe('Add each supplier\'s profile (extra cost per supplier).'),
      max_items: maxItems(25, 1000),
    },
    map: (a) =>
      clean({
        queries: a.queries,
        market: a.market,
        cities: a.cities,
        businessType: a.business_type || undefined,
        onlyVerified: a.only_verified || undefined,
        onlyGstVerified: a.only_gst_verified || undefined,
        minRating: a.min_rating,
        includeSupplierDetails: a.include_supplier_details || undefined,
        maxResultsPerQuery: a.max_items,
      }),
    limit: (a) => a.max_items * a.queries.length,
  },
  {
    name: 'check_map_and_stock',
    actor: 'tacps126/map-stock-monitor',
    title: 'Check D2C store prices against MAP and find stock-outs',
    price: 'about $0.0005 per product',
    description:
      'Reads online stores\' catalogues and flags products priced below your minimum advertised price (MAP), discounted too deep or out of stock, per product or variant. Useful for brands policing resellers and for competitor stock tracking.',
    shape: {
      stores: strings('Store links, e.g. ["https://www.allbirds.com/"].'),
      min_allowed_price: z.number().min(0).optional().describe('One MAP for every product; lower prices are flagged.'),
      map_prices: z.array(z.string()).optional().describe('Per-product MAP rules "SKU or name part, price", e.g. ["Wool Runner, 110"].'),
      max_discount_percent: z.number().min(0).max(100).optional().describe('Flag discounts deeper than this percent.'),
      include_variants: z.boolean().default(false).describe('One row per variant (size, colour) instead of per product.'),
      only_out_of_stock: z.boolean().default(false).describe('Keep only out-of-stock products.'),
      only_map_violations: z.boolean().default(false).describe('Keep only products below MAP.'),
      brands: z.array(z.string()).optional().describe('Keep only these brands (vendors).'),
      max_items: maxItems(100, 5000),
    },
    map: (a) =>
      clean({
        startUrls: a.stores.map(asUrl),
        minAllowedPrice: a.min_allowed_price,
        mapPrices: a.map_prices,
        maxDiscountPercent: a.max_discount_percent,
        includeVariants: a.include_variants || undefined,
        onlyOutOfStock: a.only_out_of_stock || undefined,
        onlyMapViolations: a.only_map_violations || undefined,
        brandFilter: a.brands,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'find_code_violations',
    actor: 'tacps126/code-violations-radar',
    title: 'Find open building and housing code violations in US cities',
    price: 'about $0.0015 per violation',
    description:
      'Open code-enforcement cases from US city open-data portals (Chicago, New York, Austin, Seattle, New Orleans, Cincinnati and more): address, violation, trade, status, days open, fine and urgency score. Useful for contractor leads (roofing, plumbing, electrical), property investors and compliance research.',
    shape: {
      cities: z.array(z.string()).default(['chicago', 'nyc']).describe('City keys, e.g. chicago, chicago-hearings, nyc, nyc-dob, austin, seattle, new-orleans, cincinnati.'),
      only_open: z.boolean().default(true).describe('Keep only open cases.'),
      keywords: z.array(z.string()).optional().describe('Words in the violation text, e.g. ["roof", "mold"].'),
      trades: z.array(z.string()).optional().describe('Contractor trades, e.g. ["Roofing", "Electrical", "Plumbing / HVAC"].'),
      max_items: maxItems(100, 5000),
    },
    map: (a) =>
      clean({
        cities: a.cities,
        onlyOpen: a.only_open,
        keywords: a.keywords,
        tradeFilter: a.trades,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'check_trust_centers',
    actor: 'tacps126/trust-center-monitor',
    title: 'Check vendor trust centers: certifications and subprocessors',
    price: 'about $0.002 per vendor',
    description:
      'Reads a vendor\'s trust or security center: frameworks (SOC 2, ISO 27001, HIPAA, GDPR...), subprocessors, security contact and hosting stack. Useful for vendor risk reviews, security questionnaires and sales intelligence.',
    shape: {
      vendors: strings('Vendor websites or trust center links, e.g. ["https://trust.drata.com/", "notion.so"].'),
      required_frameworks: z.array(z.string()).optional().describe('Keep only vendors that list all of these, e.g. ["SOC 2", "ISO 27001"].'),
      include_subprocessors: z.boolean().default(true).describe('Add the subprocessor list.'),
      include_faqs: z.boolean().default(false).describe('Add security FAQ answers.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) =>
      clean({
        startUrls: a.vendors.map(asUrl),
        requiredFrameworks: a.required_frameworks,
        includeSubprocessors: a.include_subprocessors,
        includeFaqs: a.include_faqs || undefined,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'track_saas_pricing',
    actor: 'tacps126/saas-pricing-changelog',
    title: 'Read SaaS pricing pages and changelogs',
    price: 'about $0.0015 per row',
    description:
      'Plans, prices, billing periods and feature limits from SaaS pricing pages, and dated entries from product changelogs. Useful for competitor pricing tracking and product intelligence.',
    shape: {
      pages: strings('Pricing or changelog page links, e.g. ["https://linear.app/pricing"].'),
      mode: z.enum(['auto', 'pricing', 'changelog']).default('auto').describe('Read as pricing, changelog, or detect per page.'),
      max_items: maxItems(50, 1000),
    },
    map: (a) => clean({ startUrls: a.pages.map(asUrl), mode: a.mode, maxResults: a.max_items }),
    limit: (a) => a.max_items,
  },
  {
    name: 'find_podcast_sponsors',
    actor: 'tacps126/sponsor-intelligence',
    title: 'Find who sponsors podcasts and newsletters',
    price: 'about $0.001 per sponsor mention',
    description:
      'Sponsor reads from podcast and newsletter episodes: brand, offer, promo code, landing domain and episode, from feeds, Apple Podcasts links or a podcast topic search. Useful for ad sales prospecting, competitor sponsorship tracking and media planning.',
    shape: {
      feeds: z.array(z.string()).optional().describe('Podcast RSS feeds, newsletter feeds or Apple Podcasts show links.'),
      podcast_search: z.array(z.string()).optional().describe('Podcast names or topics to find shows, e.g. ["startup", "true crime"].'),
      max_shows_per_search: z.number().int().min(1).max(50).default(5).describe('Top shows to scan per search term.'),
      sponsor_keywords: z.array(z.string()).optional().describe('Keep only sponsors matching these words, e.g. ["VPN"].'),
      max_episodes_per_feed: z.number().int().min(1).max(200).default(15).describe('Recent episodes to scan per show.'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        startUrls: a.feeds?.map(asUrl),
        podcastSearch: a.podcast_search,
        maxShowsPerSearch: a.max_shows_per_search,
        sponsorKeywords: a.sponsor_keywords,
        maxEpisodesPerFeed: a.max_episodes_per_feed,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) =>
      (a.feeds && a.feeds.length) || (a.podcast_search && a.podcast_search.length)
        ? null
        : 'Give feeds or podcast_search.',
  },
  {
    name: 'get_competitor_ads',
    actor: 'tacps126/competitor-ads',
    title: 'Get competitor ads from Google, Meta, LinkedIn, TikTok and Pinterest',
    price: 'about $0.0004-$0.0005 per ad, details extra',
    description:
      'One feed of a brand\'s ads across Google Ads Transparency, the Meta Ad Library, LinkedIn, TikTok and Pinterest: creative text, media, landing page, dates, platforms and where it ran. Useful for competitor ad research and creative swipe files.',
    shape: {
      advertisers: strings('Domains, brand names, Google advertiser IDs, Facebook Page links or LinkedIn company links, e.g. ["nike.com"].'),
      keywords: z.array(z.string()).optional().describe('Ad text keywords to search instead of or besides advertisers.'),
      sources: z.array(z.enum(['google', 'meta', 'linkedin', 'tiktok', 'pinterest'])).default(['google', 'meta', 'linkedin']).describe('Ad libraries to read.'),
      country: z.string().default('US').describe('Two-letter country code where the ads ran, or ALL.'),
      active_status: z.enum(['active', 'all']).default('active').describe('Only running ads, or all.'),
      date_from: z.string().optional().describe('Ads shown on or after (YYYY-MM-DD).'),
      media_type: z.enum(['all', 'image', 'video', 'text']).default('all').describe('Creative type.'),
      max_ads_per_advertiser: z.number().int().min(1).max(1000).default(50).describe('Ads per advertiser per source.'),
      max_items: maxItems(200, 5000),
    },
    map: (a) =>
      clean({
        advertisers: a.advertisers,
        keywords: a.keywords,
        sources: a.sources,
        country: a.country,
        activeStatus: a.active_status,
        dateFrom: a.date_from,
        mediaType: a.media_type,
        maxAdsPerAdvertiser: a.max_ads_per_advertiser,
        maxItems: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'compare_broadband_providers',
    actor: 'tacps126/broadband-isp-comparator',
    title: 'Compare internet providers and plans by postal code',
    price: 'about $0.001 per row',
    description:
      'Internet providers serving a postal code with technology, speeds, plan prices and ratings, in the US, India, UK, Canada, Australia, Germany, Singapore and the UAE. Useful for moving and relocation tools, telecom market research and ISP lead lists.',
    shape: {
      country: z.enum(['US', 'IN', 'GB', 'CA', 'AU', 'DE', 'SG', 'AE']).default('US').describe('Country.'),
      postal_codes: strings('Postal codes, e.g. US ZIP ["94107"] or India pincode ["560001"].'),
      city: z.string().optional().describe('City, where a country lists plans by city.'),
      connection_types: z.array(z.string()).optional().describe('Technologies, e.g. ["Fiber", "5G Home"].'),
      customer_types: z.array(z.enum(['residential', 'business', 'mobile'])).default(['residential', 'business']).describe('Plan types.'),
      min_download_mbps: z.number().int().min(0).optional().describe('Lowest download speed to keep.'),
      max_monthly_price: z.number().min(0).optional().describe('Highest monthly price to keep (local currency).'),
      max_items: maxItems(100, 2000),
    },
    map: (a) =>
      clean({
        country: a.country,
        postalCodes: a.postal_codes,
        city: a.city,
        connectionTypes: a.connection_types,
        customerTypes: a.customer_types,
        minDownloadMbps: a.min_download_mbps,
        maxMonthlyPrice: a.max_monthly_price,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'get_india_telecom_tariffs',
    actor: 'tacps126/india-telecom-tariffs',
    title: 'Get Indian mobile and broadband plans by circle and operator',
    price: 'about $0.001 per plan',
    description:
      'Every published Indian mobile and broadband tariff (Airtel, Jio, Vi, BSNL, MTNL, fibre ISPs) by telecom circle: price, validity, data, calls, SMS and OTT benefits. Useful for plan comparison, telecom pricing research and app content.',
    shape: {
      circles: z.array(z.string()).default(['Karnataka']).describe('Telecom circles, e.g. ["Karnataka", "Delhi", "Mumbai"], or ["all"].'),
      service_types: z.array(z.enum(['mobile', 'broadband'])).default(['mobile']).describe('Mobile or broadband plans.'),
      operators: z.array(z.string()).default(['Airtel', 'Jio', 'Vi']).describe('Operators, e.g. Airtel, Jio, Vi, BSNL, ACT Fibernet.'),
      billing_types: z.array(z.enum(['prepaid', 'postpaid'])).default(['prepaid']).describe('Prepaid or postpaid.'),
      min_price: z.number().min(0).optional().describe('Lowest price in INR.'),
      max_price: z.number().min(0).optional().describe('Highest price in INR.'),
      min_validity_days: z.number().int().min(0).optional().describe('Shortest validity to keep.'),
      only_with_ott: z.boolean().default(false).describe('Keep only plans with streaming (OTT) benefits.'),
      max_items: maxItems(300, 5000),
    },
    map: (a) =>
      clean({
        circles: a.circles,
        serviceTypes: a.service_types,
        operators: a.operators,
        billingTypes: a.billing_types,
        minPrice: a.min_price,
        maxPrice: a.max_price,
        minValidityDays: a.min_validity_days,
        onlyWithOtt: a.only_with_ott || undefined,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'compare_drug_prices',
    actor: 'tacps126/drug-prices',
    title: 'Compare drug prices across pharmacies and countries',
    price: 'about $0.002 per price, plus $0.005 per drug summary',
    description:
      'Prices for a medicine across online pharmacies and official price lists in the US, India and the UK: pack, strength, price per unit, stock and link, with reference prices, shortage status and a summary per drug naming the cheapest same-ingredient option. Useful for patients, benefits teams and pharmacy price research.',
    shape: {
      drugs: strings('Brand or generic names, optionally with strength, e.g. ["atorvastatin 20mg", "Ozempic"].'),
      countries: z.array(z.enum(['US', 'IN', 'GB'])).default(['US', 'IN', 'GB']).describe('Countries to price in.'),
      india_cities: z.array(z.string()).default(['Bangalore']).describe('Indian cities for local pharmacy prices, e.g. ["Mumbai"].'),
      same_ingredient: z.boolean().default(true).describe('Include other brands with the same ingredient and strength.'),
      only_in_stock: z.boolean().default(false).describe('Keep only offers in stock.'),
      include_summaries: z.boolean().default(true).describe('Add one summary row per drug (cheapest option, spread).'),
      max_offers_per_source: z.number().int().min(1).max(200).default(25).describe('Offers to keep per pharmacy or list.'),
      max_items: maxItems(300, 3000),
    },
    map: (a) =>
      clean({
        drugs: a.drugs,
        countries: a.countries,
        indiaCities: a.india_cities,
        sameIngredient: a.same_ingredient,
        onlyInStock: a.only_in_stock || undefined,
        includeSummaries: a.include_summaries,
        maxOffersPerSource: a.max_offers_per_source,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'estimate_medical_trip',
    actor: 'tacps126/medical-procedure-costs',
    title: 'Compare surgery costs abroad with the full trip cost',
    price: 'about $0.05 per country trip estimate, plus $0.005 per price row',
    description:
      'Cost of a surgery or treatment by country (India, Turkey, Thailand, Mexico, Korea, Germany and more) with clinics, home-country wait times, and the full trip: flights for patient and companions, hotel nights for the recovery stay and the total against the home price. Useful for medical travel planning and health-benefit comparisons.',
    shape: {
      procedure: z
        .enum(['knee-replacement', 'hip-replacement', 'shoulder-replacement', 'robotic-knee-replacement', 'spinal-fusion', 'discectomy', 'cataract-one-eye', 'cataract-both-eyes', 'lasik', 'cabg', 'angioplasty', 'heart-valve-replacement', 'ivf', 'dental-implant', 'all-on-4', 'gastric-sleeve', 'gastric-bypass', 'hysterectomy', 'prostatectomy', 'thyroidectomy', 'hernia-repair', 'tonsillectomy', 'varicose-veins', 'kidney-transplant', 'liver-transplant', 'bone-marrow-transplant', 'proton-therapy', 'rhinoplasty', 'hair-transplant', 'breast-augmentation', 'liposuction', 'tummy-tuck', 'check-up-men', 'check-up-women', 'colonoscopy', 'pet-ct'])
        .default('knee-replacement')
        .describe('Procedure to price.'),
      countries: z.array(z.string()).default(['IN', 'TR', 'TH', 'MX']).describe('Destination country codes, e.g. ["IN", "TR", "TH", "MX", "KR", "DE"].'),
      home_country: z.string().default('US').describe('Patient\'s home country code (for the home price, wait time and flights).'),
      home_city: z.string().default('New York').describe('City the patient flies from.'),
      companions: z.number().int().min(0).max(6).default(1).describe('People travelling with the patient.'),
      travel_date: z.string().optional().describe('Departure date (YYYY-MM-DD); default about a month ahead.'),
      hotel_level: z.enum(['budget', 'standard', 'comfort']).default('standard').describe('Hotel class for the recovery stay.'),
      include_trip: z.boolean().default(true).describe('Add flights and hotel to each country estimate.'),
      include_clinics: z.boolean().default(true).describe('Add clinics offering the procedure.'),
      max_clinics_per_country: z.number().int().min(0).max(30).default(5).describe('Clinics to list per country.'),
      max_items: maxItems(100, 1000),
    },
    map: (a) =>
      clean({
        procedure: a.procedure,
        countries: a.countries,
        homeCountry: a.home_country,
        homeCity: a.home_city,
        companions: a.companions,
        travelDate: a.travel_date,
        hotelLevel: a.hotel_level,
        includeTrip: a.include_trip,
        includeClinics: a.include_clinics,
        maxClinicsPerCountry: a.max_clinics_per_country,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
  {
    name: 'compare_energy_plans',
    actor: 'tacps126/energy-plans',
    title: 'Compare US electricity and gas plans by ZIP code',
    price: 'about $0.0015 per plan',
    description:
      'Retail electricity and gas offers from the official state shopping sites (Texas, Ohio, Pennsylvania, Massachusetts) by ZIP code: supplier, rate type, price per kWh, term, cancellation fee, renewable share and the monthly cost at your usage against the utility\'s default rate. Useful for switching decisions, broker leads and energy price research.',
    shape: {
      zip_codes: z.array(z.string()).optional().describe('5-digit ZIP codes, e.g. ["75201", "19103"].'),
      states: z.array(z.enum(['TX', 'OH', 'PA', 'MA'])).optional().describe('Read every utility in these states.'),
      energy_types: z.array(z.enum(['electricity', 'gas'])).default(['electricity']).describe('Electricity, gas or both.'),
      customer_type: z.enum(['residential', 'business']).default('residential').describe('Customer type.'),
      monthly_usage_kwh: z.number().int().min(1).default(1000).describe('Monthly electricity use for the cost estimate.'),
      rate_types: z.array(z.enum(['fixed', 'variable', 'indexed', 'introductory', 'flat monthly'])).optional().describe('Keep only these rate types.'),
      max_rate: z.number().min(0).optional().describe('Highest price per kWh (or per Mcf for gas), e.g. 0.12.'),
      min_term_months: z.number().int().min(0).optional().describe('Shortest contract term to keep.'),
      min_renewable_pct: z.number().int().min(0).max(100).optional().describe('Lowest renewable share to keep.'),
      no_cancellation_fee: z.boolean().default(false).describe('Keep only plans without a cancellation fee.'),
      only_cheaper_than_default: z.boolean().default(false).describe('Keep only plans cheaper than the utility default rate.'),
      max_items: maxItems(500, 5000),
    },
    map: (a) =>
      clean({
        zipCodes: a.zip_codes,
        states: a.states,
        energyTypes: a.energy_types,
        customerType: a.customer_type,
        monthlyUsageKwh: a.monthly_usage_kwh,
        rateTypes: a.rate_types,
        maxRate: a.max_rate,
        minTermMonths: a.min_term_months,
        minRenewablePct: a.min_renewable_pct,
        noCancellationFee: a.no_cancellation_fee || undefined,
        onlyCheaperThanDefault: a.only_cheaper_than_default || undefined,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) =>
      (a.zip_codes && a.zip_codes.length) || (a.states && a.states.length) ? null : 'Give zip_codes or states.',
  },
  {
    name: 'check_lead_pipes',
    actor: 'tacps126/lead-pipes-tap-water',
    title: 'Check a US address for lead pipes and tap-water problems',
    price: 'about $0.01 per address check, plus $0.001 per listed line or record',
    description:
      'For a US address: the water system serving it, the service-line material listed for that address (lead, galvanized, unknown, non-lead) where the utility publishes an inventory, lead sampling results, drinking-water violations and PFAS results. Lead-lines mode lists every lead or galvanized line near an address or in a ZIP code. Useful for home buyers, renters, inspectors and replacement contractors.',
    shape: {
      addresses: z.array(z.string()).optional().describe('Full US street addresses, e.g. ["5757 Trumbull St, Detroit, MI 48208"].'),
      zip_codes: z.array(z.string()).optional().describe('5-digit ZIP codes (lead-lines mode, or a system report per ZIP).'),
      water_system_ids: z.array(z.string()).optional().describe('EPA water system IDs like IL0316000 for a system report without an address.'),
      mode: z.enum(['check', 'lead-lines']).default('check').describe('check: one answer per address; lead-lines: list lines near each address or in each ZIP.'),
      radius_meters: z.number().int().min(25).max(3000).default(300).describe('Lead-lines mode: distance around each address.'),
      line_statuses: z.array(z.enum(['lead', 'galvanized-requiring-replacement', 'galvanized', 'unknown', 'non-lead'])).optional().describe('Lead-lines mode: statuses to list (default lead and galvanized requiring replacement).'),
      include_violations: z.boolean().default(true).describe('Add drinking-water violations of the system.'),
      include_lead_results: z.boolean().default(true).describe('Add lead and copper sampling results.'),
      include_pfas: z.boolean().default(true).describe('Add PFAS results.'),
      max_items: maxItems(500, 5000),
    },
    map: (a) =>
      clean({
        addresses: a.addresses,
        zipCodes: a.zip_codes,
        waterSystemIds: a.water_system_ids,
        mode: a.mode,
        radiusMeters: a.radius_meters,
        lineStatuses: a.line_statuses,
        includeViolations: a.include_violations,
        includeLeadResults: a.include_lead_results,
        includePfas: a.include_pfas,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
    check: (a) =>
      (a.addresses && a.addresses.length) || (a.zip_codes && a.zip_codes.length) || (a.water_system_ids && a.water_system_ids.length)
        ? null
        : 'Give addresses, zip_codes or water_system_ids.',
  },
  {
    name: 'find_grid_capacity',
    actor: 'tacps126/grid-capacity-finder',
    title: 'Find grid interconnection queue projects and capacity by area',
    price: 'about $0.001 per project, plus $0.002 per substation or county summary',
    description:
      'Generation and storage projects waiting to connect to the US grid (MISO, CAISO, NYISO, SPP, ERCOT, ISO-NE): developer-facing fields such as fuel, MW, county, connection point, status and dates, plus summaries per substation and county showing how much capacity is already in line. Useful for solar, wind and storage siting, land deals and energy market research.',
    shape: {
      operators: z.array(z.enum(['MISO', 'CAISO', 'NYISO', 'SPP', 'ERCOT', 'ISO-NE'])).default(['SPP']).describe('Grid operators to read.'),
      states: z.array(z.string()).optional().describe('Two-letter state codes, e.g. ["KS", "TX"].'),
      counties: z.array(z.string()).optional().describe('Counties, e.g. ["Kern, CA"].'),
      substation_search: z.string().optional().describe('Words in the connection point, e.g. "Spearville" or "345".'),
      resource_types: z.array(z.enum(['solar', 'wind', 'offshore wind', 'storage', 'solar + storage', 'wind + storage', 'hybrid', 'gas', 'nuclear', 'hydro', 'geothermal', 'coal', 'oil', 'biomass', 'other', 'not stated', 'load', 'transmission'])).optional().describe('Resource types to keep.'),
      statuses: z.array(z.enum(['active', 'withdrawn', 'in-service', 'suspended'])).default(['active']).describe('Queue statuses to keep.'),
      min_capacity_mw: z.number().int().min(0).optional().describe('Smallest project size in MW.'),
      max_capacity_mw: z.number().int().min(0).optional().describe('Largest project size in MW.'),
      requested_after: z.string().optional().describe('Only requests made on or after (YYYY-MM-DD).'),
      include_projects: z.boolean().default(true).describe('One row per project.'),
      include_substations: z.boolean().default(true).describe('Summary rows per substation.'),
      include_counties: z.boolean().default(true).describe('Summary rows per county.'),
      max_items: maxItems(1000, 20000),
    },
    map: (a) =>
      clean({
        operators: a.operators,
        states: a.states,
        counties: a.counties,
        substationSearch: a.substation_search,
        resourceTypes: a.resource_types,
        statuses: a.statuses,
        minCapacityMw: a.min_capacity_mw,
        maxCapacityMw: a.max_capacity_mw,
        requestedAfter: a.requested_after,
        includeProjects: a.include_projects,
        includeSubstations: a.include_substations,
        includeCounties: a.include_counties,
        maxResults: a.max_items,
      }),
    limit: (a) => a.max_items,
  },
];

export const ACTORS = [...new Set(TOOLS.map((t) => t.actor))];
