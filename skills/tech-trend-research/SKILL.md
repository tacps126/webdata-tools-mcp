---
name: tech-trend-research
description: GitHub, Hacker News, research papers and the CVE feed. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone asks what developers are adopting, about a technology's momentum, or about new vulnerabilities in their stack.
---

# Tech trends and security

GitHub, Hacker News, research papers and the CVE feed. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `get_github_repos`, `search_hacker_news`, `search_research`, `search_vulnerabilities`.

## Scan what developers are adopting

Trending GitHub repositories, Hacker News discussion and recent papers for a technology.

Inputs to get from the user:
- `topic`: Technology, e.g. "vector databases".

Steps:
1. Call get_github_repos with mode: search, query: <topic>, sort_by: stars, max_items 20.
2. Call search_hacker_news with mode: search, query: <topic>, max_items 30.
3. Call search_research with queries: <topic>, posted_within_days: 365, max_items 20.

Answer: Leaders and risers (stars, growth, last release), what developers praise and complain about on Hacker News, and where research is heading.

Also available as the MCP prompt `developer-trend-scan`.

## Brief on new vulnerabilities in your stack

New and known-exploited CVEs for given vendors and products, with CVSS, EPSS and what to patch first.

Inputs to get from the user:
- `products`: Vendors or products, e.g. "fortinet; citrix; apache tomcat".
- `days` (optional): Look-back in days. Default 14.

Steps:
1. Call search_vulnerabilities with keywords: <products>, within_days: <days>, min_cvss: 7.

Answer: Patch first: known-exploited and high-EPSS CVEs (id, product, CVSS, EPSS, fix link), then the rest by severity.

Also available as the MCP prompt `vulnerability-brief`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `get_github_repos` | `tacps126/github-scraper` |
| `search_hacker_news` | `tacps126/hacker-news-scraper` |
| `search_research` | `tacps126/research-radar` |
| `search_vulnerabilities` | `tacps126/cve-feed` |
