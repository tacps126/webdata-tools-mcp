---
name: supplier-sourcing
description: Suppliers from Alibaba, 1688, AliExpress and IndiaMART, and who imports what into the US. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone wants suppliers or manufacturers for a product, wholesale prices or MOQs.
---

# Supplier sourcing

Suppliers from Alibaba, 1688, AliExpress and IndiaMART, and who imports what into the US. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `search_china_wholesale`, `search_indiamart_suppliers`, `search_import_records`.

## Find and compare suppliers for a product

Suppliers for a product from Alibaba, 1688, AliExpress and IndiaMART with price, MOQ and ratings, plus who imports it into the US.

Inputs to get from the user:
- `product`: Product, e.g. "silicone baking mats".
- `target_price` (optional): Target unit price and quantity, e.g. "under $2 at 1,000 units".

Steps:
1. Call search_china_wholesale with queries: <product>, max_items 30.
2. Call search_indiamart_suppliers with queries: <product>, market: export, max_items 30.
3. Optionally call search_import_records with the top importers' names to see who buys from which factories.

Answer: A shortlist: supplier, country, price range, MOQ, rating and years, verification, link, and whether it meets the target price when one is given. Then questions to send in the first message (samples, lead time, certifications).

Also available as the MCP prompt `supplier-sourcing`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `search_china_wholesale` | `tacps126/china-sourcing` |
| `search_indiamart_suppliers` | `tacps126/indiamart-scraper` |
| `search_import_records` | `tacps126/us-import-records` |
