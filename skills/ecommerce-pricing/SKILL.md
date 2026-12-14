---
name: ecommerce-pricing
description: Prices, discounts and stock across marketplaces and online stores. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone checks resellers for MAP breaches or stock-outs, or compares a product's price across stores.
---

# E-commerce pricing

Prices, discounts and stock across marketplaces and online stores. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `check_map_and_stock`, `get_amazon_products`, `get_walmart_products`, `get_home_depot_products`, `get_mercadolibre_products`, `get_coles_products`.

## Check resellers for MAP breaches and stock-outs

Read online stores' catalogues, flag products under the brand's minimum advertised price and list stock-outs and deep discounts.

Inputs to get from the user:
- `stores`: Store links, e.g. "shop.example.com; brandx.com".
- `map_list` (optional): MAP list, one "SKU or product name, price" per line.

Steps:
1. Call check_map_and_stock with stores: <stores>, map_prices: <map_list>.

Answer: Per store: products below MAP (price, MAP, gap), out of stock, deepest discounts, each with links. Then which store to contact first.

Also available as the MCP prompt `price-and-stock-watch`.

## Compare a product's price across marketplaces

The same product on Amazon, Walmart, Home Depot, Shopify stores, MercadoLibre or Coles: price, was-price, rating and stock.

Inputs to get from the user:
- `product`: Product, e.g. "Dyson V15".
- `country` (optional): Country code, e.g. "US". Default US.

Steps:
1. For US: call get_amazon_products, get_walmart_products (and get_home_depot_products for home and tools) with queries: <product>, max_items 10 each. For Latin America use get_mercadolibre_products; for Australia get_coles_products for groceries. Country: <country>.
2. Match the same model across sources; leave out accessories and bundles.

Answer: Cheapest offer first, then a table: store, price, was-price, rating and reviews, in stock, link.

Also available as the MCP prompt `marketplace-price-compare`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `check_map_and_stock` | `tacps126/map-stock-monitor` |
| `get_amazon_products` | `tacps126/amazon-products` |
| `get_walmart_products` | `tacps126/walmart-products` |
| `get_home_depot_products` | `tacps126/home-depot-products` |
| `get_mercadolibre_products` | `tacps126/mercadolibre-scraper` |
| `get_coles_products` | `tacps126/coles-products` |
