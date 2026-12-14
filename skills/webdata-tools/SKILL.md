---
name: webdata-tools
description: Picks the right webdata-tools MCP tool for a question about public web data (jobs, leads, companies, reviews, news, social media, government, tenders, research, health prices, shopping, property, markets, utilities, travel) and runs it at a small, known cost. Use when someone asks for live data from the web that one of these tools covers, or asks what data you can fetch.
---

# Web data tools

94 tools run ready-made data collectors (Apify Actors) on the user's own Apify account and return clean JSON rows. Each tool states its price; every call has a spend cap.

## Which tool answers what

| Topic | Use for | Tools |
|---|---|---|
| Jobs and hiring | job search, salaries, who is hiring, company job lists | `get_company_jobs`, `find_remote_jobs`, `search_startup_jobs`, `search_tech_jobs`, `search_indeed_jobs`, `search_naukri_jobs`, `search_europe_jobs`, `search_asia_pacific_jobs`, `find_hiring_companies` |
| Leads and companies | lead lists, contacts, company facts, buying signals, trade shows | `find_website_contacts`, `find_local_businesses`, `search_bbb_businesses`, `find_companies`, `search_startup_funding`, `get_trade_show_exhibitors`, `find_events`, `get_facebook_pages`, `analyze_shopify_stores`, `find_code_violations`, `search_import_records` |
| Competitors and market | competitor ads, pricing pages, changelogs, vendor security, sponsors | `get_competitor_ads`, `search_meta_ads`, `track_saas_pricing`, `check_trust_centers`, `find_podcast_sponsors` |
| Reviews, news and social | what people say: reviews, news, mentions, social posts, forums | `monitor_brand`, `get_trustpilot_reviews`, `get_app_reviews`, `search_app_stores`, `search_google_news`, `get_x_profiles`, `get_x_trends`, `get_threads_posts`, `get_instagram_posts`, `get_pinterest_pins`, `get_youtube_transcripts`, `search_hacker_news`, `get_quora_answers`, `get_substack_posts`, `get_github_repos` |
| Creators, streamers and podcasts | influencers, streamers, podcasts, music artists, creator outreach | `find_creators`, `find_music_artists`, `search_podcasts`, `get_twitch_streams`, `get_kick_channels`, `search_patreon_creators`, `get_bilibili_videos` |
| Government, tenders and compliance | tenders, grants, new laws, regulator updates, sanctions, recalls, alerts | `search_tenders`, `get_supplier_contracts`, `search_grants`, `search_legislation`, `search_gov_updates`, `get_india_district_notices`, `screen_sanctions`, `search_recalls`, `get_alerts` |
| Research, patents and technology | papers, patents, field trends, idea checks, vulnerabilities | `search_research`, `analyze_field`, `validate_idea`, `search_vulnerabilities` |
| Health | medicine prices, surgery costs abroad, clinical trials, medical devices, doctors | `compare_drug_prices`, `estimate_medical_trip`, `search_clinical_trials`, `search_fda_device_clearances`, `search_healthcare_providers` |
| Shopping, products and sourcing | product prices, stock, MAP checks, marketplaces, wholesale suppliers, resale | `get_amazon_products`, `get_walmart_products`, `get_home_depot_products`, `get_coles_products`, `get_mercadolibre_products`, `get_shopify_products`, `check_map_and_stock`, `search_china_wholesale`, `search_indiamart_suppliers`, `search_vinted` |
| Property | homes to rent or buy, property auctions | `search_us_property_listings`, `search_german_property_listings`, `find_property_auctions` |
| Markets and finance | stocks, ETFs, crypto, fund holdings, insider and congress trades, prediction odds | `analyze_stocks`, `get_stock_market_data`, `get_market_pulse`, `track_smart_money`, `get_prediction_markets` |
| Home bills and utilities | electricity and gas plans, internet providers, phone plans, tap water, grid capacity | `compare_energy_plans`, `compare_broadband_providers`, `get_india_telecom_tariffs`, `check_lead_pipes`, `find_grid_capacity` |
| Travel, food and leisure | hotels, restaurants, sports scores and odds, lottery numbers | `search_google_hotels`, `search_tabelog_restaurants`, `get_sports_data`, `get_lottery_results` |
| Read the web | read any page as Markdown, web search for an answer with sources | `get_website_markdown`, `search_web_for_rag` |

## Workflows

For common jobs, follow the matching skill or MCP prompt instead of improvising:

| Job | Prompt | Skill |
|---|---|---|
| Find the cheapest price for a medicine | `cheapest-medicine` | [household-savings](../household-savings/SKILL.md) |
| Find a cheaper electricity or gas plan | `energy-plan-switch` | [household-savings](../household-savings/SKILL.md) |
| Compare internet and phone plans | `internet-and-phone-plans` | [household-savings](../household-savings/SKILL.md) |
| Check lead pipes and tap water at a US address | `home-water-check` | [household-savings](../household-savings/SKILL.md) |
| Price a surgery abroad, whole trip included | `surgery-abroad-plan` | [health-research](../health-research/SKILL.md) |
| Find clinical trials | `clinical-trial-finder` | [health-research](../health-research/SKILL.md) |
| Scan a medical device market | `medtech-market-scan` | [health-research](../health-research/SKILL.md) |
| Find doctors or clinics in the US | `find-a-provider` | [health-research](../health-research/SKILL.md) |
| Build a job shortlist for a person | `job-search-shortlist` | [job-search](../job-search/SKILL.md) |
| Benchmark the pay for a role | `salary-benchmark` | [job-search](../job-search/SKILL.md) |
| Check stocks before you act | `stock-check` | [investing-research](../investing-research/SKILL.md) |
| See what the big players did | `smart-money-watch` | [investing-research](../investing-research/SKILL.md) |
| Read the prediction markets on a question | `prediction-odds` | [investing-research](../investing-research/SKILL.md) |
| Check a company before doing business | `company-due-diligence` | [company-due-diligence](../company-due-diligence/SKILL.md) |
| Screen names against sanctions lists | `sanctions-screening` | [company-due-diligence](../company-due-diligence/SKILL.md) |
| Review a vendor's security posture | `vendor-security-review` | [company-due-diligence](../company-due-diligence/SKILL.md) |
| Tear down a competitor | `competitor-teardown` | [competitor-intelligence](../competitor-intelligence/SKILL.md) |
| Research ad creatives in a market | `ad-creative-research` | [competitor-intelligence](../competitor-intelligence/SKILL.md) |
| Compare SaaS pricing and recent changes | `saas-pricing-watch` | [competitor-intelligence](../competitor-intelligence/SKILL.md) |
| Digest of what people say about a brand | `brand-mentions-digest` | [brand-reputation](../brand-reputation/SKILL.md) |
| Turn reviews into product insights | `review-insights` | [brand-reputation](../brand-reputation/SKILL.md) |
| Build a local business lead list | `local-lead-list` | [local-lead-generation](../local-lead-generation/SKILL.md) |
| Leads for contractors from code violations | `contractor-leads-from-violations` | [local-lead-generation](../local-lead-generation/SKILL.md) |
| Prospects from a trade show | `trade-show-prospects` | [local-lead-generation](../local-lead-generation/SKILL.md) |
| Find public tenders to bid on | `tender-finder` | [public-sector-sales](../public-sector-sales/SKILL.md) |
| Find grants and funding calls | `grant-finder` | [public-sector-sales](../public-sector-sales/SKILL.md) |
| What changed in the rules for an industry | `regulatory-watch` | [regulatory-watch](../regulatory-watch/SKILL.md) |
| Official warnings and recalls for a place | `safety-alerts` | [regulatory-watch](../regulatory-watch/SKILL.md) |
| Find and compare suppliers for a product | `supplier-sourcing` | [supplier-sourcing](../supplier-sourcing/SKILL.md) |
| Check resellers for MAP breaches and stock-outs | `price-and-stock-watch` | [ecommerce-pricing](../ecommerce-pricing/SKILL.md) |
| Compare a product's price across marketplaces | `marketplace-price-compare` | [ecommerce-pricing](../ecommerce-pricing/SKILL.md) |
| Find homes to rent or buy | `home-search` | [real-estate-research](../real-estate-research/SKILL.md) |
| Find property auction deals | `property-auction-deals` | [real-estate-research](../real-estate-research/SKILL.md) |
| Find where the grid has room for a project | `grid-siting` | [energy-project-siting](../energy-project-siting/SKILL.md) |
| Scan what developers are adopting | `developer-trend-scan` | [tech-trend-research](../tech-trend-research/SKILL.md) |
| Brief on new vulnerabilities in your stack | `vulnerability-brief` | [tech-trend-research](../tech-trend-research/SKILL.md) |
| Find creators and podcasts to sponsor | `creator-sponsorship-scout` | [creator-marketing](../creator-marketing/SKILL.md) |
| Find podcasts to pitch as a guest | `podcast-guest-pitch` | [creator-marketing](../creator-marketing/SKILL.md) |
| Answer a question from the live web with sources | `research-with-sources` | [web-research](../web-research/SKILL.md) |
| News briefing on a topic | `news-briefing` | [web-research](../web-research/SKILL.md) |
| Find opportunities in a technology field | `field-opportunity-analysis` | [innovation-analyst](../innovation-analyst/SKILL.md) |
| Validate a product or research idea | `idea-validation` | [innovation-analyst](../innovation-analyst/SKILL.md) |
| Warm B2B leads from buying signals | | [sales-signals](../sales-signals/SKILL.md) |

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.
