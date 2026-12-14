---
name: energy-project-siting
description: US interconnection queues by operator, state, county and connection point. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone develops solar, wind, storage or large loads and asks where the grid has room.
---

# Energy project siting

US interconnection queues by operator, state, county and connection point. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `find_grid_capacity`.

## Find where the grid has room for a project

US interconnection queues by operator, state and county: proven, less crowded connection points, how long projects wait and what gets withdrawn.

Inputs to get from the user:
- `states`: US states, e.g. "TX, OK".
- `type`: Project type: solar, wind, storage, gas, load.
- `size_mw` (optional): Project size in MW.

Steps:
1. Call find_grid_capacity with states: <states>, resource_types: <type>, min_capacity_mw and max_capacity_mw around <size_mw>, include_substations: true, include_counties: true.

Answer: Where to look first: connection points with projects that reached service and few active requests, then the most crowded ones, waiting times by type, and counties ranked. Note that queue data is not a capacity study.

Also available as the MCP prompt `grid-siting`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `find_grid_capacity` | `tacps126/grid-capacity-finder` |
