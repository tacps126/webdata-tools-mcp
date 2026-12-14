---
name: public-sector-sales
description: Tenders, contract awards and grants from official procurement and funding portals. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone wants public tenders to bid on, who wins government contracts, or grants and funding calls.
---

# Public sector sales

Tenders, contract awards and grants from official procurement and funding portals. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `search_tenders`, `get_supplier_contracts`, `search_grants`.

## Find public tenders to bid on

Open public tenders matching what the user sells, across US, EU, UK and other official portals, with deadlines and values.

Inputs to get from the user:
- `offer`: What the user sells, e.g. "cybersecurity services".
- `countries`: Countries, e.g. "DE, FR, GB".

Steps:
1. Call search_tenders with keywords from "<offer>", countries: <countries>, notice_types: tender, posted_within_days: 30.
2. Call get_supplier_contracts for two or three competitors the user names, or search_tenders with notice_types: award, to see who wins and at what price.

Answer: Open tenders by deadline: title, buyer, country, value, deadline, link. Then who usually wins this kind of contract and at what value.

Also available as the MCP prompt `tender-finder`.

## Find grants and funding calls

Open and upcoming public funding calls (US Grants.gov, EU Funding and Tenders and others) by topic and country.

Inputs to get from the user:
- `topic`: Topic, e.g. "battery recycling".
- `countries` (optional): Countries or "EU".

Steps:
1. Call search_grants with keywords: <topic>, countries: <countries>, min_days_to_deadline: 14, include_forecasts: true.

Answer: Calls by deadline: programme, funder, amount, deadline, who can apply, link. Mark forecasts as not yet open.

Also available as the MCP prompt `grant-finder`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `search_tenders` | `tacps126/tenders-radar` |
| `get_supplier_contracts` | `tacps126/tenders-radar` |
| `search_grants` | `tacps126/grants-radar` |
