# webdata-tools-mcp

[![npm](https://img.shields.io/npm/v/webdata-tools-mcp)](https://www.npmjs.com/package/webdata-tools-mcp)
[![GitHub release](https://img.shields.io/github/v/release/tacps126/webdata-tools-mcp)](https://github.com/tacps126/webdata-tools-mcp/releases/latest)
[![CI](https://github.com/tacps126/webdata-tools-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/tacps126/webdata-tools-mcp/actions/workflows/ci.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-io.github.tacps126%2Fwebdata--tools--mcp-2b6cb0)](https://github.com/modelcontextprotocol/registry)
[![Smithery](https://img.shields.io/badge/Smithery-tacps126%2Fwebdata--tools--mcp-ff5601)](https://smithery.ai/servers/tacps126/webdata-tools-mcp)
[![webdata-tools-mcp MCP server](https://glama.ai/mcp/servers/tacps126/webdata-tools-mcp/badges/score.svg)](https://glama.ai/mcp/servers/tacps126/webdata-tools-mcp)

An [MCP](https://modelcontextprotocol.io) server that gives AI agents ninety-four web-data tools: stock
analysis (verdicts, technicals, rules, watchlist alerts), smart money (13F funds, insiders, Congress trades, options,
futures positioning), brand mentions, job
postings (company career sites, remote jobs, startups on Wellfound, US tech jobs on Dice, Indeed,
Naukri), hiring signals, Google News, official government updates (US, UK, EU, India), public tenders and contract awards (US, EU, UK, France, Spain, Canada, Australia and more), official weather and disaster warnings (US, Europe, India, Brazil, worldwide), public funding calls (US Grants.gov, EU Horizon Europe and more, UKRI, Australia), notices from all 748 Indian district websites, new laws and bills (EU, UK, US, Australia, Canada), sanctions screening, product recalls, company registers (Europe and US states), research papers and patents, field trends and idea validation, Trustpilot and app-store reviews,
YouTube transcripts, website contacts, German and Austrian property listings, Shopify products and
store analysis, Amazon products, Facebook Page details, Instagram, Threads and Pinterest posts, App Store and Google Play apps, any website or web search as Markdown, US homes for rent or sale, Google Hotels prices, trade-show exhibitor lists and upcoming events, prediction-market odds,
sports scores, box scores and betting lines, lottery results, podcasts with owner contacts, new startup funding rounds, court, bank and government property auctions scored against similar lots, local businesses by category and city with their contacts, clinical trials, CVE vulnerabilities, FDA device clearances, US healthcare providers, US import records with suppliers and lookalike importers, BBB business profiles, GitHub repositories, Hacker News, Quora answers, Substack posts, Patreon creators, Twitch, Kick and Bilibili, Tabelog restaurants, Vinted listings, IndiaMART suppliers, MAP and stock-out checks on online stores, US city code violations, vendor trust centers, SaaS pricing pages and changelogs, podcast sponsors, competitor ads across five ad libraries, broadband providers by postal code, Indian telecom tariffs, US electricity and gas plans by ZIP code, grid interconnection queues, lead pipes and tap water for a US address, drug prices across pharmacies and countries, and surgery costs abroad with the full trip. Two ready-made prompts turn the research
tools into an innovation analyst that works the same with any model.

Each tool runs a ready-made [Apify](https://apify.com/tacps126) Actor and returns clean JSON. You
pay Apify per result (about $1-3 per 1,000 results); there is no subscription and nothing is sent
anywhere except Apify.

## Tools

| Tool | What it returns | Cost (approx.) | Actor |
|------|-----------------|----------------|-------|
| `search_google_news` | News articles with the publisher's real URL, date, related coverage | $1 / 1,000 articles | [google-news](https://apify.com/tacps126/google-news) |
| `find_hiring_companies` | Which companies are hiring for given roles (buying-intent signal) | 1¢ per company with a signal | [hiring-signals](https://apify.com/tacps126/hiring-signals) |
| `get_company_jobs` | All open jobs from career pages or company names (13 job-board systems: Greenhouse, Lever, Ashby, Workday, Rippling, ...) | $1.50 / 1,000 jobs | [jobs-harvester](https://apify.com/tacps126/jobs-harvester) |
| `find_remote_jobs` | Remote jobs from company job boards plus the Remote OK, Jobicy, Working Nomads and Himalayas feeds | $2 / 1,000 jobs | [remote-jobs-scraper](https://apify.com/tacps126/remote-jobs-scraper) |
| `search_startup_jobs` | Startup jobs on Wellfound by role and city: salary and equity, startup size and pitch | $2 / 1,000 jobs | [wellfound-jobs-scraper](https://apify.com/tacps126/wellfound-jobs-scraper) |
| `search_tech_jobs` | US tech jobs on Dice: salary, employer type, Easy Apply, remote flag | $0.55 / 1,000 jobs | [dice-jobs-scraper](https://apify.com/tacps126/dice-jobs-scraper) |
| `search_indeed_jobs` | Indeed listings in 9 countries | $3 / 1,000 jobs | [indeed-jobs](https://apify.com/tacps126/indeed-jobs) |
| `search_naukri_jobs` | Naukri.com jobs (India): full description, salary in rupees, experience, rating | $1.50 / 1,000 jobs | [naukri-jobs-scraper](https://apify.com/tacps126/naukri-jobs-scraper) |
| `search_europe_jobs` | Jobs from Europe's main job boards in one format, optional AI job match | $1 / 1,000 jobs | [europe-jobs-scraper](https://apify.com/tacps126/europe-jobs-scraper) |
| `search_asia_pacific_jobs` | Jobs from Asia-Pacific job boards in one format, optional AI job match | $0.80 / 1,000 jobs | [asia-pacific-jobs-scraper](https://apify.com/tacps126/asia-pacific-jobs-scraper) |
| `get_trustpilot_reviews` | Reviews, TrustScore and company profile | $0.28 / 1,000 reviews | [trustpilot-reviews](https://apify.com/tacps126/trustpilot-reviews) |
| `get_app_reviews` | App Store and Google Play reviews | $0.15 / 1,000 reviews | [app-reviews](https://apify.com/tacps126/app-reviews) |
| `search_gov_updates` | Official government updates: Federal Register rules and notices, GOV.UK, European Commission, SEC, RBI and SEBI circulars, any RSS feed; sector and keyword filters | $3 / 1,000 updates | [gov-radar](https://apify.com/tacps126/gov-radar) |
| `get_alerts` | Official weather and disaster warnings: US NWS, MeteoAlarm (38 countries), India NDMA, Brazil INMET, GDACS, USGS; hazard, severity, area filters | $2 / 1,000 alerts | [alerts-radar](https://apify.com/tacps126/alerts-radar) |
| `search_grants` | Open and forecast funding calls: US Grants.gov, EU Funding & Tenders (Horizon Europe...), UKRI; grant size, budget, deadline, eligibility | $3 / 1,000 calls | [grants-radar](https://apify.com/tacps126/grants-radar) |
| `get_india_district_notices` | Tenders, recruitment and announcements from India's 748 district websites, by state and district | $3 / 1,000 notices | [india-district-notices](https://apify.com/tacps126/india-district-notices) |
| `search_legislation` | New laws and bills: EU regulations and directives (EUR-Lex), UK Acts and SIs, US public laws and bills, Australian and Canadian regulations | $3 / 1,000 laws | [legislation-radar](https://apify.com/tacps126/legislation-radar) |
| `find_companies` | New companies and insolvencies (France, Norway, Finland, Estonia, US: New York, Colorado, Connecticut, Oregon) and company search with officers, plus the LEI index | $2.50 / 1,000 companies | [company-registry](https://apify.com/tacps126/company-registry) |
| `get_supplier_contracts` | Public contracts a company won (USAspending, TED, Contracts Finder) with a summary per company | $4 / 1,000 awards | [tenders-radar](https://apify.com/tacps126/tenders-radar) |
| `screen_sanctions` | Screen names against official OFAC, UN, EU, UK, Canada and Switzerland sanctions lists (verdict per name) | $3 / 1,000 names | [sanctions-screener](https://apify.com/tacps126/sanctions-screener) |
| `search_recalls` | Product recalls and safety alerts: FDA, CPSC, Health Canada, UK FSA/OPSS, EU Safety Gate | $2 / 1,000 recalls | [recalls-radar](https://apify.com/tacps126/recalls-radar) |
| `search_tenders` | Public tenders and contract awards: US SAM.gov, EU TED, UK, France, Spain, Germany, Netherlands, Canada, Colombia, Australia, South Africa; sector, CPV/UNSPSC, value filters | $4 / 1,000 notices | [tenders-radar](https://apify.com/tacps126/tenders-radar) |
| `get_youtube_transcripts` | Full transcripts of videos, playlists, channels or searches, with timed captions and video details | $2.50 / 1,000 transcripts | [youtube-transcripts](https://apify.com/tacps126/youtube-transcripts) |
| `search_research` | Papers, preprints and patents from OpenAlex, arXiv, PubMed, Europe PMC and the European Patent Office (worldwide patents), merged; newest or most influential first, with field-normalized impact | $3 / 1,000 results | [research-radar](https://apify.com/tacps126/research-radar) |
| `analyze_field` | A technology field's opportunity score with reasons, growth and momentum, industry participation and top companies, leading countries, institutions and funders, rising topics, patent trend and possibly free-to-use patents; several fields ranked | $0.03 / field | [innovation-radar](https://apify.com/tacps126/innovation-radar) |
| `validate_idea` | How new or crowded an idea is, who is working on it, and the closest prior work | $0.03 / idea | [innovation-radar](https://apify.com/tacps126/innovation-radar) |
| `find_website_contacts` | Emails, phones, socials from websites | $1.75 / 1,000 sites with contacts | [contact-details](https://apify.com/tacps126/contact-details) |
| `find_local_businesses` | Local businesses by category and city (open map data) with the contacts found on their websites | $1.25 / 1,000 businesses + $1.75 / 1,000 with site contacts | [contact-details](https://apify.com/tacps126/contact-details) |
| `search_german_property_listings` | Rent/buy listings in Germany and Austria (ImmoScout24) | $0.95 / 1,000 listings | [immobilienscout24-scraper](https://apify.com/tacps126/immobilienscout24-scraper) |
| `get_shopify_products` | Prices, discounts, stock, variants from Shopify stores; filter and sort across stores (best deals first) | $0.40 / 1,000 products | [shopify-products](https://apify.com/tacps126/shopify-products) |
| `get_walmart_products` | Walmart products with price, was-price, rating, seller and stock; optional full details (brand, UPC, specs) | $3 / 1,000 products, +$2.20 / 1,000 with details | [walmart-products](https://apify.com/tacps126/walmart-products) |
| `get_coles_products` | Coles (Australia) groceries with price, was-price, specials, unit price and stock; optional barcode, ingredients and nutrition | $1.50 / 1,000 products, +$0.50 / 1,000 with details | [coles-products](https://apify.com/tacps126/coles-products) |
| `get_mercadolibre_products` | MercadoLibre products in 18 Latin American countries: price, discount, installments, shipping, seller, sold count; optional specs and seller reputation | $2.50 / 1,000 products, +$6 / 1,000 with details | [mercadolibre-scraper](https://apify.com/tacps126/mercadolibre-scraper) |
| `get_home_depot_products` | Home Depot (US) products with store price and stock, specs, reviews, Q&A, stores and installation cost guides | $1 / 1,000 products, +$2 / 1,000 with details | [home-depot-products](https://apify.com/tacps126/home-depot-products) |
| `search_china_wholesale` | Alibaba.com and AliExpress search plus Alibaba and 1688 product pages: price tiers, MOQ, supplier, ratings, variants | $2.50 / 1,000 search results, $4 / 1,000 full products | [china-sourcing](https://apify.com/tacps126/china-sourcing) |
| `get_amazon_products` | Amazon products on 14 marketplaces: price, list price, rating, bought last month, sponsored; optional full details (brand, features, specs, seller) | $1 / 1,000 results, or $2.50 / 1,000 with full details | [amazon-products](https://apify.com/tacps126/amazon-products) |
| `get_facebook_pages` | Facebook Page details: categories, e-mail, phone, address, websites, social accounts, followers, rating, services | $3 / 1,000 pages | [facebook-pages](https://apify.com/tacps126/facebook-pages) |
| `get_threads_posts` | Threads profiles, posts and replies: followers, text, media, likes, replies, reposts | $1.50 / 1,000 profiles or posts, $1 / 1,000 replies | [threads-scraper](https://apify.com/tacps126/threads-scraper) |
| `get_pinterest_pins` | Pinterest pins, profiles and boards: image, title, outbound link, saves, product price, pinner | $1.50 / 1,000 pins, $1 / 1,000 search previews | [pinterest-scraper](https://apify.com/tacps126/pinterest-scraper) |
| `find_music_artists` | SoundCloud and Spotify artists: verified, independent or signed, followers, monthly listeners, releases, concerts, socials, emails, lead score | $2.50 / 1,000 artists, $1 / 1,000 tracks | [media-profiles](https://apify.com/tacps126/media-profiles) |
| `find_creators` | YouTube, Instagram, TikTok and Vimeo creators: followers, average views, engagement rate, last post, socials, emails, lead score | $2 / 1,000 creators, $1 / 1,000 videos or posts | [creator-finder](https://apify.com/tacps126/creator-finder) |
| `get_instagram_posts` | Instagram profiles, posts, reels and comments: followers, caption, likes, comments count, media, pinned flag | $1.50 / 1,000 profiles or posts, $0.80 / 1,000 comments | [instagram-scraper](https://apify.com/tacps126/instagram-scraper) |
| `search_meta_ads` | Meta Ad Library ads by advertiser or keyword: text, media, call to action, landing page, dates, platforms | $0.50 / 1,000 ads | [meta-ad-library-scraper](https://apify.com/tacps126/meta-ad-library-scraper) |
| `get_x_profiles` | X (Twitter) profiles and latest posts by username, link or numeric id: followers, bio, likes, reposts, views | $0.40 / 1,000 profiles, $0.20 / 1,000 posts | [twitter-profile-scraper](https://apify.com/tacps126/twitter-profile-scraper) |
| `get_x_trends` | X (Twitter) trending topics worldwide or by country or city, with rank and post count | $0.20 / 1,000 trends | [x-trends-scraper](https://apify.com/tacps126/x-trends-scraper) |
| `search_app_stores` | App Store and Google Play apps by search, link or top chart: rating, price, category, developer, updates | $0.60 / 1,000 apps | [app-stores](https://apify.com/tacps126/app-stores) |
| `get_website_markdown` | Any website or search results as clean Markdown for RAG and agents | $1 / 1,000 pages | [website-markdown](https://apify.com/tacps126/website-markdown) |
| `search_web_for_rag` | Web search that reads the top results as Markdown, ready for a prompt | $1 / 1,000 pages | [rag-web-search](https://apify.com/tacps126/rag-web-search) |
| `search_us_property_listings` | US homes to rent or buy by city or ZIP: price, beds, baths, size, status, agent, photos | $1 / 1,000 listings | [realtor-scraper](https://apify.com/tacps126/realtor-scraper) |
| `search_google_hotels` | Google Hotels for a place and dates: class, rating, nightly and total price with taxes, deal vs usual price | $2 / 1,000 hotels | [google-hotels](https://apify.com/tacps126/google-hotels) |
| `analyze_shopify_stores` | Store location, currency, catalog size and snapshot, e-mails, phones, socials; filter by size, price, activity, e-mail and sort | $4 / 1,000 stores | [shopify-store-analyzer](https://apify.com/tacps126/shopify-store-analyzer) |
| `get_trade_show_exhibitors` | Trade-show exhibitors: booth, email, phone, website, address (91 shows or any supported exhibitor-list link; changes-only monitoring) | $1 / 1,000 exhibitors | [exhibition-scraper](https://apify.com/tacps126/exhibition-scraper) |
| `find_events` | Upcoming events from Luma, Eventbrite, Meetup: venue, organiser, hosts, tickets, attendees | $1 / 1,000 events | [events-scraper](https://apify.com/tacps126/events-scraper) |
| `analyze_stocks` | Bullish-to-bearish verdict per ticker with confidence, reasons, support and resistance, 5-day range, today's session; optional rules backtested | $2 / 1,000 tickers | [stock-analyzer](https://apify.com/tacps126/stock-analyzer) |
| `get_stock_market_data` | Full technical read per ticker: indicators, rating, levels, backtested signals, session parts, factor scores, fundamentals, news, sentiment | $3 / 1,000 tickers | [market-data](https://apify.com/tacps126/market-data) |
| `get_market_pulse` | Watchlist alerts: what moved and why, gaps, signals, sentiment, insider trades, filings, short interest, score -100 to 100 | $8 / 1,000 tickers | [market-pulse](https://apify.com/tacps126/market-pulse) |
| `track_smart_money` | 13F fund holdings and quarter changes, 13D/13G stakes, insider clusters, US House trades, unusual options, CFTC positioning, India FII/DII | from $1 / 1,000 rows | [smart-money](https://apify.com/tacps126/smart-money) |
| `monitor_brand` | Brand mentions from news, X, Threads, Bluesky, YouTube, Instagram, TikTok, Trustpilot and app reviews with sentiment and a digest | $0.80 / 1,000 mentions | [brand-monitor](https://apify.com/tacps126/brand-monitor) |
| `get_prediction_markets` | Kalshi, Polymarket, Manifold and PredictIt markets: probability, bid/ask, 24h and 7d change, volume, result, daily history | $3 / 1,000 markets | [prediction-markets](https://apify.com/tacps126/prediction-markets) |
| `get_sports_data` | Scores, box scores, betting odds (open, close, settled), standings and rosters for 24 leagues incl. NFL, NBA, MLB, NHL, top football leagues, F1, ATP/WTA | $0.80 / 1,000 rows, $1 / 1,000 player lines | [sports-data](https://apify.com/tacps126/sports-data) |
| `get_lottery_results` | Powerball, Mega Millions and 11 state games: winning numbers, jackpots, winners; hot and cold numbers | $3 / 1,000 rows | [lottery-results](https://apify.com/tacps126/lottery-results) |
| `search_podcasts` | Apple Podcasts search and charts with owner email, website, activity and latest episodes | $4 / 1,000 podcasts | [podcasts](https://apify.com/tacps126/podcasts) |
| `search_startup_funding` | New startup raises from SEC Form D: amounts, industry, founders and executives | $5 / 1,000 filings | [startup-funding](https://apify.com/tacps126/startup-funding) |
| `find_property_auctions` | Court, bank and government auctions in Germany, Spain, Italy and India: price, valuation, debts, area, possession, dates; scored against similar lots and your budget | $15 / 1,000 lots | [auctions-radar](https://apify.com/tacps126/auctions-radar) |
| `search_clinical_trials` | ClinicalTrials.gov studies by condition, drug, sponsor, site, phase and status, with contacts and sites | $3 / 1,000 studies | [clinical-trials](https://apify.com/tacps126/clinical-trials) |
| `search_vulnerabilities` | CVEs from NVD with CVSS, CWE, vendors and products, CISA known-exploited status and EPSS | $3 / 1,000 CVEs | [cve-feed](https://apify.com/tacps126/cve-feed) |
| `search_fda_device_clearances` | FDA 510(k) clearances and PMA approvals: applicant, contact, device, product code, class, review days | $4 / 1,000 decisions | [fda-device-clearances](https://apify.com/tacps126/fda-device-clearances) |
| `search_healthcare_providers` | US doctors, dentists and clinics from the NPI Registry by specialty, state, city or ZIP; new practices | $3 / 1,000 providers | [npi-providers](https://apify.com/tacps126/npi-providers) |
| `search_import_records` | US customs import records for an importer or overseas supplier: shipment trend, suppliers or US customers, HS codes, bills of lading, lookalike importers | $4 / 1,000 profiles, $1 / 1,000 suppliers | [us-import-records](https://apify.com/tacps126/us-import-records) |
| `search_bbb_businesses` | BBB business profiles by category and city (US, Canada): phone, address, rating, accreditation | $1 / 1,000 businesses | [bbb-scraper](https://apify.com/tacps126/bbb-scraper) |
| `get_github_repos` | GitHub trending, search, topic, user or listed repositories: stars, forks, language, topics, latest release | $1 / 1,000 repos | [github-scraper](https://apify.com/tacps126/github-scraper) |
| `search_hacker_news` | Hacker News lists, search, stories with comments and user submissions | $0.20 / 1,000 items | [hacker-news-scraper](https://apify.com/tacps126/hacker-news-scraper) |
| `get_quora_answers` | Quora questions with answers (upvotes, views, author), profiles, spaces and topics | $2 / 1,000 items | [quora-scraper](https://apify.com/tacps126/quora-scraper) |
| `get_substack_posts` | Substack posts with text, reactions, free or paid, and comments | $0.50 / 1,000 posts | [substack-scraper](https://apify.com/tacps126/substack-scraper) |
| `search_patreon_creators` | Patreon creators with patrons, tiers and socials, or their posts | $1 / 1,000 items | [patreon-scraper](https://apify.com/tacps126/patreon-scraper) |
| `get_twitch_streams` | Twitch live streams, channels with followers and videos, top games | $1.50 / 1,000 items | [twitch-scraper](https://apify.com/tacps126/twitch-scraper) |
| `get_kick_channels` | Kick channels, live streams, videos, clips and categories | $1.50 / 1,000 items | [kick-scraper](https://apify.com/tacps126/kick-scraper) |
| `get_bilibili_videos` | Bilibili popular, ranked and searched videos, video and user pages, comments | $1 / 1,000 items | [bilibili-scraper](https://apify.com/tacps126/bilibili-scraper) |
| `search_tabelog_restaurants` | Tabelog restaurants in Japan: rating, reviews, genre, price band, station, hours | $1.50 / 1,000 restaurants | [tabelog-scraper](https://apify.com/tacps126/tabelog-scraper) |
| `search_vinted` | Vinted second-hand listings in 8 countries: price, brand, size, condition, seller | $1.50 / 1,000 listings | [vinted-scraper](https://apify.com/tacps126/vinted-scraper) |
| `search_indiamart_suppliers` | IndiaMART products with price and MOQ, and the supplier's GST, TrustSEAL, rating and profile | $1 / 1,000 products | [indiamart-scraper](https://apify.com/tacps126/indiamart-scraper) |
| `check_map_and_stock` | Online store products below your MAP, discounted too deep or out of stock | $0.50 / 1,000 products | [map-stock-monitor](https://apify.com/tacps126/map-stock-monitor) |
| `find_code_violations` | Open code-enforcement cases in US cities: address, trade, days open, fine, urgency | $1.50 / 1,000 violations | [code-violations-radar](https://apify.com/tacps126/code-violations-radar) |
| `check_trust_centers` | Vendor trust centers: SOC 2, ISO 27001 and other frameworks, subprocessors, security contact | $2 / 1,000 vendors | [trust-center-monitor](https://apify.com/tacps126/trust-center-monitor) |
| `track_saas_pricing` | SaaS plans, prices and limits from pricing pages; dated changelog entries | $1.50 / 1,000 rows | [saas-pricing-changelog](https://apify.com/tacps126/saas-pricing-changelog) |
| `find_podcast_sponsors` | Sponsors read on podcasts and newsletters: brand, offer, promo code, episode | $1 / 1,000 mentions | [sponsor-intelligence](https://apify.com/tacps126/sponsor-intelligence) |
| `get_competitor_ads` | One feed of a brand's ads from Google, Meta, LinkedIn, TikTok and Pinterest ad libraries | $0.40-0.50 / 1,000 ads | [competitor-ads](https://apify.com/tacps126/competitor-ads) |
| `compare_broadband_providers` | Internet providers, technologies, speeds and plan prices by postal code in 8 countries | $1 / 1,000 rows | [broadband-isp-comparator](https://apify.com/tacps126/broadband-isp-comparator) |
| `get_india_telecom_tariffs` | Indian mobile and broadband plans by circle and operator: price, validity, data, OTT | $1 / 1,000 plans | [india-telecom-tariffs](https://apify.com/tacps126/india-telecom-tariffs) |
| `compare_drug_prices` | Drug prices across pharmacies and official lists in the US, India and UK, with the cheapest same-ingredient option | $2 / 1,000 prices | [drug-prices](https://apify.com/tacps126/drug-prices) |
| `estimate_medical_trip` | Surgery costs abroad by country with clinics, wait times, flights, hotel and the total against home | 5¢ per country estimate | [medical-procedure-costs](https://apify.com/tacps126/medical-procedure-costs) |
| `compare_energy_plans` | US electricity and gas plans by ZIP code (TX, OH, PA, MA): rate, term, fees, monthly cost against the default rate | $1.50 / 1,000 plans | [energy-plans](https://apify.com/tacps126/energy-plans) |
| `check_lead_pipes` | A US address's water system, service-line material, lead results, violations and PFAS; lead lines near an address | 1¢ per address | [lead-pipes-tap-water](https://apify.com/tacps126/lead-pipes-tap-water) |
| `find_grid_capacity` | Grid interconnection queue projects (MISO, CAISO, NYISO, SPP, ERCOT, ISO-NE) with substation and county summaries | $1 / 1,000 projects | [grid-capacity-finder](https://apify.com/tacps126/grid-capacity-finder) |

Every tool also takes an optional `extra_input` object for any other field the Actor documents.
Every result comes back as text and as structured content (`tool`, `count`, `shown`, `truncated`,
`items`), and every tool is marked read-only, so clients can run it without asking.

More about the tools: <https://tacps126.github.io/mcp.html>

## Free data, no token

Want to see real output before connecting anything? These need no Apify account:

- Weekly datasets on Hugging Face (latest 7 days, CSV and JSONL): [new company registrations](https://huggingface.co/datasets/tacps126/new-company-registrations), [product recalls](https://huggingface.co/datasets/tacps126/product-recalls), [bank and court property auctions](https://huggingface.co/datasets/tacps126/bank-property-auctions).
- Sample CSV and JSON files from recent runs of the exhibitor, auctions, hiring signals, sanctions and company registry tools: [tacps126.github.io/datasets.html](https://tacps126.github.io/datasets.html).

## Prompts and agent skill

Two ready-made prompts turn the research tools into an analyst, whichever model you use (Claude, GPT, Gemini, a local model): the evidence, the reading guide and the answer shape are fixed, so results stay comparable.

| Prompt | What it does |
|--------|--------------|
| `field-opportunity-analysis` | Runs `analyze_field` on your fields, then writes ranked opportunities: what to build, for whom, why now, capital needed, who to talk to |
| `idea-validation` | Runs `validate_idea`, then assesses novelty, closest prior work, timing, who is already there, capital, risks and next steps |

For agents that load skills (Claude Code, Codex, Cursor and others), copy a skill folder into your skills folder:

| Skill | What it does |
|-------|--------------|
| [`sales-signals`](skills/sales-signals/SKILL.md) | Finds companies likely to buy now from public signals (hiring for given roles, new funding, new registrations, contracts won, import growth, trade shows, news), scores them and adds contacts and a reason to reach out |
| [`innovation-analyst`](skills/innovation-analyst/SKILL.md) | Analyses technology fields and validates ideas from research and patent data, then writes evidence-backed opportunities |

## Setup

1. Create a free [Apify account](https://console.apify.com/sign-up) and copy your API token from
   **Console > Settings > API & Integrations**.
2. Add the server to your client. The token goes in `APIFY_TOKEN`.

**Claude Desktop, one click:** download `webdata-tools-mcp-<version>.mcpb` from the
[latest release](https://github.com/tacps126/webdata-tools-mcp/releases/latest) and open it. Claude
Desktop installs it and asks for your Apify token.

**Claude Desktop / Cursor / Windsurf** (`mcpServers` config):

```json
{
  "mcpServers": {
    "webdata": {
      "command": "npx",
      "args": ["-y", "webdata-tools-mcp"],
      "env": { "APIFY_TOKEN": "<your Apify token>" }
    }
  }
}
```

**Claude Code:**

```bash
claude mcp add webdata -e APIFY_TOKEN=<your Apify token> -- npx -y webdata-tools-mcp
```

Requires Node.js 18 or newer.

Releases are tagged and published by CI from `main` (`.github/workflows/release.yml`).

## Try it

- "Which of these companies are hiring data engineers right now? https://boards.greenhouse.io/stripe, https://jobs.lever.co/spotify"
- "Find remote senior engineer jobs open to people in Canada posted this week."
- "Analyze these Shopify stores and give me their country, product count and contact e-mail: allbirds.com, gymshark.com"
- "Show the 1 and 2 star Trustpilot reviews of example.com from the last 30 days and group the complaints."
- "Find news from the last 7 days about open-source LLM licensing, with the real publisher links."
- "What should a seed-stage founder build in sodium-ion batteries? Compare it with solid-state." (field-opportunity-analysis prompt)
- "Find the most influential papers of the last three years on retrieval augmented generation."
- "Get contact emails for these 20 agency websites." (use only for lawful business outreach)

## Settings

| Environment variable | Default | Meaning |
|---|---|---|
| `APIFY_TOKEN` | required | Your Apify API token |
| `WEBDATA_MAX_CHARGE_USD` | `0.5` | Spend cap per tool call; Apify stops the run when it is reached |
| `WEBDATA_TIMEOUT_SECS` | `150` | How long one call may run (30 to 300) |

## Cost safety

- Every call is capped at **$0.50** of Apify spend (`WEBDATA_MAX_CHARGE_USD` changes it). Apify stops
  the run when the cap is reached.
- `max_items` defaults to small numbers (20-100) and has a hard maximum per tool.
- Long text fields are shortened to 600 characters, and one result is limited to about 60,000
  characters, so a call cannot flood the agent's context.

## No install: Apify's hosted MCP server

You can also use Apify's own server with these Actors selected, with nothing to install:

```json
{
  "mcpServers": {
    "apify": { "url": "https://mcp.apify.com?tools=tacps126/google-news,tacps126/hiring-signals,tacps126/trustpilot-reviews" }
  }
}
```

It signs you in with OAuth. The tools take the Actors' raw input fields instead of the simplified
arguments above.

## Development

```bash
npm install
npm test                                  # offline: mapping, errors, size limits, MCP handshake
node scripts/sync-actor-inputs.mjs        # refresh test/fixtures from the published Actors
APIFY_TOKEN=... node scripts/smoke.mjs    # live check, a few cents
```

`test/fixtures/actor-inputs.json` lists the input fields of each published Actor; the tests fail if
a tool sends a field the Actor does not accept.

## Responsible use

The Actors read publicly available pages. You are responsible for following each site's terms and
the law that applies to you (GDPR, CAN-SPAM) when you use the data, especially contact details.

## Listed on

<a href="https://glama.ai/mcp/servers/tacps126/webdata-tools-mcp"><img width="380" height="200" src="https://glama.ai/mcp/servers/tacps126/webdata-tools-mcp/badges/card.svg" alt="webdata-tools-mcp on Glama" /></a>
<a href="https://mcprush.com/to/webdata-tools-mcp?ref=badge"><img width="380" height="200" src="https://mcprush.com/badge/webdata-tools-mcp/card.svg" alt="Webdata Tools MCP server on MCPRush" /></a>

Also on [npm](https://www.npmjs.com/package/webdata-tools-mcp), the official [MCP Registry](https://github.com/modelcontextprotocol/registry) (`io.github.tacps126/webdata-tools-mcp`), and [Smithery](https://smithery.ai/servers/tacps126/webdata-tools-mcp).

## License

MIT
