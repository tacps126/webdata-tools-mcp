---
name: creator-marketing
description: Creators, streamers and podcasts with audience, engagement, contacts and current sponsors. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone wants influencers, streamers or podcasts to sponsor, or podcasts to pitch as a guest.
---

# Creator marketing

Creators, streamers and podcasts with audience, engagement, contacts and current sponsors. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `find_creators`, `search_podcasts`, `find_podcast_sponsors`.

## Find creators and podcasts to sponsor

Creators on YouTube, Instagram, TikTok, Twitch and Patreon, and podcasts with owner contacts, plus what brands already sponsor them.

Inputs to get from the user:
- `niche`: Niche, e.g. "home espresso".
- `audience_size` (optional): Follower range, e.g. "10k to 200k".

Steps:
1. Call find_creators with queries: <niche>, min_followers and max_followers from "<audience_size>".
2. Call search_podcasts with search_terms: <niche>, with_email_only: true, active_within_days: 60.
3. Call find_podcast_sponsors with podcast_search: <niche> to see which brands buy reads in this niche.

Answer: A shortlist: creator or show, platform, audience, engagement, contact, current sponsors. Then a fair price range and an outreach note.

Also available as the MCP prompt `creator-sponsorship-scout`.

## Find podcasts to pitch as a guest

Active podcasts in a niche with the host's email, recent episodes and a pitch angle per show.

Inputs to get from the user:
- `topic`: Topic the guest can speak on.
- `country` (optional): Country code for charts, e.g. "US".

Steps:
1. Call search_podcasts with search_terms: <topic>, country: <country>, include_episodes: true, active_within_days: 45, with_email_only: true.

Answer: A table: show, host, email, episodes per month, a recent episode, and a one-line pitch angle tied to it.

Also available as the MCP prompt `podcast-guest-pitch`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `find_creators` | `tacps126/creator-finder` |
| `search_podcasts` | `tacps126/podcasts` |
| `find_podcast_sponsors` | `tacps126/sponsor-intelligence` |
