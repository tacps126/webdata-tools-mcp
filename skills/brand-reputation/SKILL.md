---
name: brand-reputation
description: Mentions across news and social platforms and reviews from Trustpilot and the app stores, grouped into themes. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone asks what people say about a brand or product, or wants insights from reviews.
---

# Brand reputation

Mentions across news and social platforms and reviews from Trustpilot and the app stores, grouped into themes. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `monitor_brand`, `search_hacker_news`, `get_trustpilot_reviews`, `get_app_reviews`.

## Digest of what people say about a brand

Mentions across news, X, Threads, Bluesky, YouTube, Instagram, TikTok, Trustpilot and app reviews, with sentiment and the posts that matter.

Inputs to get from the user:
- `brand`: Brand name.
- `days` (optional): Look-back in days. Default 7.

Steps:
1. Call monitor_brand with brand: <brand>, lookback_days: <days>.
2. For tech brands also call search_hacker_news with mode: search, query: <brand>.

Answer: Sentiment split, top themes, the five mentions with most reach (with links), complaints that repeat, and what to reply to first.

Also available as the MCP prompt `brand-mentions-digest`.

## Turn reviews into product insights

Reviews from Trustpilot or the app stores grouped into themes: what people love, what breaks, what they ask for.

Inputs to get from the user:
- `company` (optional): Company or website for Trustpilot, e.g. "acme.com".
- `app` (optional): App name or store link for app reviews.

Steps:
1. Call get_trustpilot_reviews with companies: <company>, max_reviews: 200, sort: recency.
2. Call get_app_reviews with apps: <app>, max_items: 200.
3. Group into themes with counts and the star split per theme; quote short lines as evidence.

Answer: Themes ranked by count: praise, problems, requests, each with a share and two short quotes with links. Then the three fixes that would lift the rating most.

Also available as the MCP prompt `review-insights`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `monitor_brand` | `tacps126/brand-monitor` |
| `search_hacker_news` | `tacps126/hacker-news-scraper` |
| `get_trustpilot_reviews` | `tacps126/trustpilot-reviews` |
| `get_app_reviews` | `tacps126/app-reviews` |
