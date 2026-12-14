---
name: company-due-diligence
description: One brief from official registers, sanctions lists, regulators, contracts, reviews, news and trust centers. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone wants to check a company, customer, supplier or vendor, screen names for sanctions, or review a vendor's security.
---

# Company due diligence

One brief from official registers, sanctions lists, regulators, contracts, reviews, news and trust centers. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `find_companies`, `screen_sanctions`, `search_google_news`, `get_trustpilot_reviews`, `search_recalls`, `get_supplier_contracts`, `check_trust_centers`, `find_website_contacts`, `search_vulnerabilities`.

## Check a company before doing business

One brief on a company: official register record, sanctions screening, public contracts, recalls, reviews, news, security posture and hiring.

Inputs to get from the user:
- `company`: Company name, with its country, e.g. "Acme Ltd, GB".
- `website` (optional): Its website, if known.

Steps:
1. Call find_companies with mode: search, names: <company> (status, registration date, address, officers where the register has them).
2. Call screen_sanctions with names: <company>, entity_type: entity.
3. Call search_google_news with query: <company>, timeframe: 1y.
4. Call get_trustpilot_reviews for the company (<website>) with max_reviews 50.
5. If it sells products, call search_recalls with keywords: the company name. If it may sell to governments, call get_supplier_contracts with suppliers: the company name.
6. Call check_trust_centers with vendors: <website>, and find_website_contacts with websites: <website>.

Rule: A sanctions hit is a possible match until the date of birth, country or registration number confirms it; say so.

Answer: A one-paragraph verdict (green, amber or red flags), then sections: Identity, Sanctions, Legal and regulatory, Reputation, Security, Activity (contracts, hiring), each with links and dates. List what could not be checked.

Also available as the MCP prompt `company-due-diligence`.

## Screen names against sanctions lists

Screen people and organisations against OFAC, UN, EU, UK and other official sanctions lists, with match scores.

Inputs to get from the user:
- `names`: Names, one per line or separated by semicolons.
- `country` (optional): Country to narrow matches.

Steps:
1. Call screen_sanctions with names: <names>, country: <country>, min_score: 80.

Rule: Never call a person sanctioned on a name match alone.

Answer: Per name: clear, possible match or strong match, with the list, the listed name, score, program and the identifiers that confirm or rule it out.

Also available as the MCP prompt `sanctions-screening`.

## Review a vendor's security posture

SOC 2, ISO 27001 and other frameworks from vendors' trust centers, subprocessors, plus recent known-exploited vulnerabilities in their products.

Inputs to get from the user:
- `vendors`: Vendor websites or trust-center links, e.g. "notion.so; slack.com".
- `frameworks` (optional): Frameworks you require, e.g. "SOC 2, ISO 27001".

Steps:
1. Call check_trust_centers with vendors: <vendors>, required_frameworks: <frameworks>, include_subprocessors: true.
2. Call search_vulnerabilities with vendors set to the vendors' company names, within_days: 180, known_exploited_only: true.

Answer: A table: vendor, frameworks shown, missing required ones, subprocessors count, security contact, recent exploited CVEs. Then the questions to send each vendor.

Also available as the MCP prompt `vendor-security-review`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `find_companies` | `tacps126/company-registry` |
| `screen_sanctions` | `tacps126/sanctions-screener` |
| `search_google_news` | `tacps126/google-news` |
| `get_trustpilot_reviews` | `tacps126/trustpilot-reviews` |
| `search_recalls` | `tacps126/recalls-radar` |
| `get_supplier_contracts` | `tacps126/tenders-radar` |
| `check_trust_centers` | `tacps126/trust-center-monitor` |
| `find_website_contacts` | `tacps126/contact-details` |
| `search_vulnerabilities` | `tacps126/cve-feed` |
