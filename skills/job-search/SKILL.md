---
name: job-search
description: Searches the right job boards for the place, removes duplicates and ranks jobs against a person's profile; benchmarks pay from postings. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone is looking for a job, wants a shortlist of openings, or asks what a role pays.
---

# Job search

Searches the right job boards for the place, removes duplicates and ranks jobs against a person's profile; benchmarks pay from postings. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `find_remote_jobs`, `search_indeed_jobs`, `search_tech_jobs`, `search_europe_jobs`, `search_asia_pacific_jobs`, `search_naukri_jobs`, `search_startup_jobs`.

## Build a job shortlist for a person

Search the right job boards for a role and place, remove duplicates, and rank the jobs against the person's profile.

Inputs to get from the user:
- `role`: Role, e.g. "data engineer".
- `place`: City and country, or "remote".
- `profile` (optional): A few lines about the person: skills, years, salary floor, must-haves.

Steps:
1. Pick the boards by place for "<place>": remote: find_remote_jobs; US: search_indeed_jobs (country us) and search_tech_jobs for tech roles; UK, Ireland, Canada, Australia, Germany, France, Netherlands, Singapore: search_indeed_jobs with that country; other Europe: search_europe_jobs; Asia-Pacific: search_asia_pacific_jobs; India: search_naukri_jobs; startups: search_startup_jobs.
2. Search "<role>" on two or three of them, posted in the last 14 days, max_items 30 each. Where the tool has a profile field, pass "<profile>" to score the match.
3. Merge and drop duplicates (same company and title). Rank by fit with the profile, salary and freshness.

Answer: The top 10: title, company, place or remote, salary, posted date, why it fits, link. Then gaps (skills many of these jobs ask for that the profile lacks).

Also available as the MCP prompt `job-search-shortlist`.

## Benchmark the pay for a role

Pay ranges for a role and place from job postings that show salary.

Inputs to get from the user:
- `role`: Role, e.g. "product designer".
- `place`: City and country, or "remote".

Steps:
1. Search "<role>" in "<place>" on the board that fits the place (search_indeed_jobs, search_europe_jobs, search_naukri_jobs or find_remote_jobs), max_items 50, keeping only rows with a salary.
2. Convert to yearly pay in one currency; drop hourly or daily rates you cannot convert reliably and say so.

Answer: Median, middle half and range, by seniority where the rows show it, with the number of postings behind each figure and links to examples.

Also available as the MCP prompt `salary-benchmark`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `find_remote_jobs` | `tacps126/remote-jobs-scraper` |
| `search_indeed_jobs` | `tacps126/indeed-jobs` |
| `search_tech_jobs` | `tacps126/dice-jobs-scraper` |
| `search_europe_jobs` | `tacps126/europe-jobs-scraper` |
| `search_asia_pacific_jobs` | `tacps126/asia-pacific-jobs-scraper` |
| `search_naukri_jobs` | `tacps126/naukri-jobs-scraper` |
| `search_startup_jobs` | `tacps126/wellfound-jobs-scraper` |
