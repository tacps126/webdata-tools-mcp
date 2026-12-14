---
name: competitor-intelligence
description: What competitors say in ads, charge on pricing pages, ship in changelogs, hire for and hear from customers. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone asks what a competitor is doing, wants ad examples, or compares SaaS pricing.
---

# Competitor intelligence

What competitors say in ads, charge on pricing pages, ship in changelogs, hire for and hear from customers. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `get_competitor_ads`, `track_saas_pricing`, `get_company_jobs`, `get_trustpilot_reviews`, `get_app_reviews`, `search_google_news`.

## Tear down a competitor

What a competitor is doing now: ads it runs, pricing and changelog, hiring, reviews and news.

Inputs to get from the user:
- `competitor`: Competitor name.
- `website` (optional): Its website, e.g. "acme.com".

Steps:
1. Call get_competitor_ads with advertisers: <competitor>, active_status: active.
2. Call track_saas_pricing with pages: <website>/pricing (and its changelog page if it has one).
3. Call get_company_jobs with company_names: <competitor>, then call get_trustpilot_reviews (or get_app_reviews for an app) and search_google_news with query: <competitor>.

Answer: Sections: Positioning (from ads), Pricing and recent changes, Where they invest (hiring by team and place), What customers complain about, News. End with three openings for the user.

Also available as the MCP prompt `competitor-teardown`.

## Research ad creatives in a market

Ads competitors run across Google, Meta, LinkedIn, TikTok and Pinterest: messages, offers, formats and how long they run.

Inputs to get from the user:
- `advertisers` (optional): Brands, e.g. "Allbirds; On Running".
- `keywords` (optional): Words in the ads, e.g. "running shoes".
- `country` (optional): Country code, e.g. "US".

Steps:
1. Call get_competitor_ads with advertisers: <advertisers>, keywords: <keywords>, country: <country>, max_ads_per_advertiser: 30.

Answer: Patterns: main messages and offers, formats, platforms, longest-running ads (a sign they work), with example links. Then three ad angles the user could test.

Also available as the MCP prompt `ad-creative-research`.

## Compare SaaS pricing and recent changes

Plans, prices and limits from several SaaS pricing pages, and dated changelog entries.

Inputs to get from the user:
- `pages`: Pricing or changelog page links, e.g. "linear.app/pricing; notion.so/pricing".

Steps:
1. Call track_saas_pricing with pages: <pages>.

Answer: A comparison table per tier (price per seat per month, billing, key limits), recent changes with dates, and where the user's pricing sits.

Also available as the MCP prompt `saas-pricing-watch`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `get_competitor_ads` | `tacps126/competitor-ads` |
| `track_saas_pricing` | `tacps126/saas-pricing-changelog` |
| `get_company_jobs` | `tacps126/jobs-harvester` |
| `get_trustpilot_reviews` | `tacps126/trustpilot-reviews` |
| `get_app_reviews` | `tacps126/app-reviews` |
| `search_google_news` | `tacps126/google-news` |
