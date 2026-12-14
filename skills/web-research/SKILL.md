---
name: web-research
description: Web search that reads the pages, and Google News in any country and language. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone needs an answer from the live web with sources, or a news briefing.
---

# Web research

Web search that reads the pages, and Google News in any country and language. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `search_web_for_rag`, `get_website_markdown`, `search_google_news`.

## Answer a question from the live web with sources

Search the web, read the top pages as clean text and answer with citations.

Inputs to get from the user:
- `question`: The question.

Steps:
1. Call search_web_for_rag with queries: <question> (and one or two rephrasings), results_per_query: 5.
2. If a key page is missing, call get_website_markdown with its link.

Answer: A direct answer, then the evidence with a citation per claim (title and link). Say where sources disagree.

Also available as the MCP prompt `research-with-sources`.

## News briefing on a topic

The latest articles on a topic from Google News in any country and language, clustered into stories.

Inputs to get from the user:
- `topic`: Topic or company.
- `country` (optional): Country code, e.g. "US".

Steps:
1. Call search_google_news with query: <topic>, country: <country>, timeframe: 7d, max_items 40.

Answer: Stories, biggest first: a one-line summary, why it matters, the best two sources with dates.

Also available as the MCP prompt `news-briefing`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `search_web_for_rag` | `tacps126/rag-web-search` |
| `get_website_markdown` | `tacps126/website-markdown` |
| `search_google_news` | `tacps126/google-news` |
