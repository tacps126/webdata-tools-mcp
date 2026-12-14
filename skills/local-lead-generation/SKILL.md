---
name: local-lead-generation
description: Lead lists from maps data, BBB, city code-violation cases and trade-show exhibitor lists, with public contacts. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone needs a list of local businesses, contractor leads or trade-show prospects with contacts.
---

# Local and event lead generation

Lead lists from maps data, BBB, city code-violation cases and trade-show exhibitor lists, with public contacts. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `find_local_businesses`, `search_bbb_businesses`, `find_code_violations`, `get_trade_show_exhibitors`.

## Build a local business lead list

Every business of given kinds in a city with website, email and phone, plus BBB profiles for US trades.

Inputs to get from the user:
- `categories`: Kinds of business, e.g. "dentist; plumber; gym".
- `city`: City, e.g. "Austin".
- `country`: Country code, e.g. "US".

Steps:
1. Call find_local_businesses with categories: <categories>, city: <city>, country_code: <country>, exclude_chains: true, require_website: true.
2. If the country is the US, also call search_bbb_businesses with search_terms: <categories>, location: <city>.
3. Merge on name and phone; keep one row per business.

Rule: Public business contacts only; follow the outreach law where the user is (CAN-SPAM, GDPR, CASL).

Answer: A table: business, category, address, phone, email, website, rating or BBB rating, source. Then counts (how many with email, phone, website).

Also available as the MCP prompt `local-lead-list`.

## Leads for contractors from code violations

Open building and housing code cases in US cities (roofing, plumbing, electrical and more): property owners who must fix something.

Inputs to get from the user:
- `cities`: US cities, e.g. "Chicago; Austin".
- `trades` (optional): Trades, e.g. "roofing, plumbing".

Steps:
1. Call find_code_violations with cities: <cities>, trades: <trades>, only_open: true.

Answer: Cases by trade and area with counts, then the newest 20: address, violation, date opened, status, link.

Also available as the MCP prompt `contractor-leads-from-violations`.

## Prospects from a trade show

Exhibitors of a trade show with booth, website, email and phone, ready for pre-show outreach.

Inputs to get from the user:
- `show`: Show name or exhibitor-list link, e.g. "MEDICA 2026".
- `filter` (optional): Who to keep, e.g. "German manufacturers of sensors".

Steps:
1. Call get_trade_show_exhibitors with shows: <show>, include_contacts: true.
2. Keep exhibitors that match "<filter>" by category and country.

Answer: A table: company, country, hall and booth, categories, website, email, phone. Then a two-line opener that mentions the show.

Also available as the MCP prompt `trade-show-prospects`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `find_local_businesses` | `tacps126/contact-details` |
| `search_bbb_businesses` | `tacps126/bbb-scraper` |
| `find_code_violations` | `tacps126/code-violations-radar` |
| `get_trade_show_exhibitors` | `tacps126/exhibition-scraper` |
