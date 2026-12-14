---
name: real-estate-research
description: Listings in the US, Germany and Austria and property auctions in Germany, Spain, Italy and India. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone looks for a home to rent or buy, or for property auction deals.
---

# Real estate research

Listings in the US, Germany and Austria and property auctions in Germany, Spain, Italy and India. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `search_us_property_listings`, `search_german_property_listings`, `check_lead_pipes`, `find_property_auctions`.

## Find homes to rent or buy

Listings in the US (city or ZIP), Germany and Austria, with price per square metre or foot and what is new.

Inputs to get from the user:
- `place`: City or ZIP code with country.
- `offer`: "rent" or "buy".
- `needs` (optional): Budget, rooms, size, e.g. "under 2,000 a month, 2 bedrooms".

Steps:
1. US: call search_us_property_listings with locations: <place>, offer_type: <offer>. Germany or Austria: call search_german_property_listings with locations: <place>, offer_type: <offer>. Set min/max price, rooms and area from "<needs>".
2. For US homes the user is serious about, call check_lead_pipes with the address.

Answer: The best 10 by value: address, price, size, price per unit area, rooms, days listed, link. Then the price range in the area.

Also available as the MCP prompt `home-search`.

## Find property auction deals

Court, tax and bank property auctions in Germany, Spain, Italy and India scored against similar lots.

Inputs to get from the user:
- `countries`: Countries, e.g. "DE, ES".
- `budget` (optional): Budget with currency, e.g. "under 200,000 EUR".
- `place` (optional): Region or city.

Steps:
1. Call find_property_auctions with countries: <countries>, location: <place>, budget_max from "<budget>", sort_by: score.

Answer: Top lots: deal score, asset type, place, starting bid, estimated value, auction date, link. Then how auctions work in that country and the risks (occupancy, debts on the property).

Also available as the MCP prompt `property-auction-deals`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `search_us_property_listings` | `tacps126/realtor-scraper` |
| `search_german_property_listings` | `tacps126/immobilienscout24-scraper` |
| `check_lead_pipes` | `tacps126/lead-pipes-tap-water` |
| `find_property_auctions` | `tacps126/auctions-radar` |
