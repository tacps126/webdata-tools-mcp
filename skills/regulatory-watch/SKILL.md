---
name: regulatory-watch
description: New laws, regulator updates, recalls and official warnings from the publishers themselves. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone asks what changed in laws or rules for an industry, about recalls, or about official warnings for a place.
---

# Regulatory watch

New laws, regulator updates, recalls and official warnings from the publishers themselves. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `search_legislation`, `search_gov_updates`, `search_recalls`, `get_alerts`.

## What changed in the rules for an industry

New laws, regulator updates, proposed rules with comment deadlines and recalls for an industry and countries.

Inputs to get from the user:
- `industry`: Industry or topic, e.g. "medical devices", "crypto", "food labelling".
- `countries`: Countries or jurisdictions, e.g. "US, EU, GB".
- `days` (optional): Look-back in days. Default 30.

Steps:
1. Call search_legislation with keywords: <industry>, countries: <countries>, posted_within_days: <days>.
2. Call search_gov_updates with keywords: <industry>, jurisdictions: <countries>, posted_within_days: <days>.
3. If the industry sells products, call search_recalls with keywords: <industry>, countries: <countries>.

Rule: Not legal advice.

Answer: What changed, most important first: title, jurisdiction, kind (law, rule, proposed rule, guidance, recall), date, what it means in one line, link. List open comment deadlines separately.

Also available as the MCP prompt `regulatory-watch`.

## Official warnings and recalls for a place

Weather and disaster warnings in force from national services, plus product recalls, for a country or region.

Inputs to get from the user:
- `place`: Country, state or area, e.g. "US, TX", "DE".

Steps:
1. Call get_alerts with countries and states from "<place>", min_severity: moderate.

Answer: Warnings in force by severity: hazard, area, from and until, what to do, link.

Also available as the MCP prompt `safety-alerts`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `search_legislation` | `tacps126/legislation-radar` |
| `search_gov_updates` | `tacps126/gov-radar` |
| `search_recalls` | `tacps126/recalls-radar` |
| `get_alerts` | `tacps126/alerts-radar` |
