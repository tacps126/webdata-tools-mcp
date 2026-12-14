---
name: household-savings
description: Answers everyday money and safety questions from official price lists and public records: medicine prices, energy plans, internet and phone plans, lead pipes and tap water. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone wants a cheaper medicine, electricity or gas plan, internet or phone plan, or asks whether their tap water has lead.
---

# Household savings

Answers everyday money and safety questions from official price lists and public records: medicine prices, energy plans, internet and phone plans, lead pipes and tap water. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `compare_drug_prices`, `compare_energy_plans`, `compare_broadband_providers`, `get_india_telecom_tariffs`, `check_lead_pipes`.

## Find the cheapest price for a medicine

Compare one or more medicines across online pharmacies and official price lists (US, India, UK), with generics that have the same ingredient, and say where to buy.

Inputs to get from the user:
- `drugs`: Medicines with strength, e.g. "atorvastatin 20mg; metformin 500mg".
- `countries` (optional): Countries to compare: US, IN, GB. Default all three.
- `city` (optional): Indian city for local pharmacy prices, e.g. "Bangalore".

Steps:
1. Call compare_drug_prices with drugs: <drugs>, countries: <countries>, india_cities: <city>, same_ingredient: true, only_in_stock: true, include_summaries: true.
2. Group the offers per medicine and strength; compare price per unit (per tablet), not per pack.
3. Pick the cheapest in-stock offer per country, the cheapest generic with the same ingredient, and the gap between countries.

Rule: Never advise changing a medicine or dose; say to ask a pharmacist or doctor before switching to a generic.

Answer: A short answer first (where it is cheapest and the price per unit), then a table per medicine: pharmacy, pack, price, price per unit, in stock, link. End with what to check (prescription rules, shipping, same strength and form).

Also available as the MCP prompt `cheapest-medicine`.

## Find a cheaper electricity or gas plan

Compare retail electricity and gas plans for a US ZIP code against the default utility price and name the plans worth switching to.

Inputs to get from the user:
- `zip`: US ZIP code, e.g. "75201".
- `usage_kwh` (optional): Monthly use in kWh. Default 1000.
- `prefs` (optional): Preferences, e.g. "fixed rate, no cancellation fee, 100% renewable".

Steps:
1. Call compare_energy_plans with zip_codes: <zip>, monthly_usage_kwh: <usage_kwh>, energy_types: electricity and set the filters that match "<prefs>" (rate_types, no_cancellation_fee, min_renewable_pct, min_term_months).
2. Rank by the monthly cost at the user's usage, including all charges. Compare with the utility default price when the rows carry one.
3. Name picks: cheapest overall, cheapest fixed with no cancellation fee, cheapest 12+ months, cheapest 100% renewable.

Answer: The yearly saving against the default first, then a picks table (plan, provider, rate, term, cancellation fee, renewable share, monthly cost, link) and what to check before signing (introductory rates, minimum usage charges, contract end).

Also available as the MCP prompt `energy-plan-switch`.

## Compare internet and phone plans

Internet providers serving a postal code (US, India, UK, Canada, Australia, Germany and more) and, in India, every mobile and broadband tariff by circle.

Inputs to get from the user:
- `country`: Country code, e.g. "US", "IN", "GB".
- `postal_code` (optional): Postal or ZIP code for home internet.
- `circle` (optional): Indian telecom circle for mobile plans, e.g. "Delhi".
- `needs` (optional): What matters, e.g. "fibre, 300 Mbps, under $60", "unlimited calls, 2GB a day".

Steps:
1. Call compare_broadband_providers with country: <country>, postal_codes: <postal_code> and set min_download_mbps, max_monthly_price and connection_types from "<needs>".
2. Call get_india_telecom_tariffs with circles: <circle>, billing_types: prepaid, and filter from "<needs>" (min_validity_days, only_with_ott).
3. Compare price per month (and for mobile, price per day and per GB).

Answer: Best value pick first with the reason, then a table: provider or operator, plan, speed or data, validity, price, price per month or per day, link.

Also available as the MCP prompt `internet-and-phone-plans`.

## Check lead pipes and tap water at a US address

For a US address or ZIP code: the water system that serves it, the service line material on record, lead at the tap over time, PFAS tests and violations.

Inputs to get from the user:
- `address` (optional): US street address with city and state.
- `zip` (optional): US ZIP code (when no address).

Steps:
1. Call check_lead_pipes with addresses: <address>, mode: check, include_lead_results: true, include_pfas: true, include_violations: true.
2. Read the service line status (lead, galvanized, not lead, not known), the latest lead 90th percentile against the 15 ppb action level, PFAS against EPA limits, and health-based violations.

Rule: Service-line records are what the utility published; a line marked not known may still be lead. Lead results are a system-wide percentile, not a test of this tap. Never say the water is safe for a specific home.

Answer: A one-line answer (is there lead on record, is the water system over any limit), then the facts with dates, then next steps: ask the utility for a free tap test if the line is lead, galvanized or not known; use a certified filter meanwhile.

Also available as the MCP prompt `home-water-check`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `compare_drug_prices` | `tacps126/drug-prices` |
| `compare_energy_plans` | `tacps126/energy-plans` |
| `compare_broadband_providers` | `tacps126/broadband-isp-comparator` |
| `get_india_telecom_tariffs` | `tacps126/india-telecom-tariffs` |
| `check_lead_pipes` | `tacps126/lead-pipes-tap-water` |
