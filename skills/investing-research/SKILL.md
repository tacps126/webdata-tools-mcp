---
name: investing-research
description: Reads market data, smart-money filings and prediction markets. Describes the data; never gives investment advice. Uses the webdata-tools MCP server (or the Apify MCP server). Use when someone asks about a stock, ETF, crypto, what funds, insiders or Congress bought, or the odds of an event.
---

# Investing research

Reads market data, smart-money filings and prediction markets. Describes the data; never gives investment advice. Every fact comes from a public or official source with a link, so the user can check it.

Tools used: `analyze_stocks`, `get_market_pulse`, `track_smart_money`, `get_prediction_markets`.

## Check stocks before you act

A plain read on one or more tickers: verdict with reasons, what moved today and why, and what funds, insiders and Congress did.

Inputs to get from the user:
- `tickers`: Tickers, e.g. "AAPL, NVDA, SPY".

Steps:
1. Call analyze_stocks with tickers: <tickers>.
2. Call get_market_pulse with tickers: <tickers>.
3. Call track_smart_money with tickers: <tickers>, congress_trades: true.

Rule: Not investment advice: describe the data, never tell the user to buy or sell.

Answer: Per ticker: the verdict and confidence, the two or three reasons, what disagrees, today's alerts, and smart-money moves with dates. End with the risks.

Also available as the MCP prompt `stock-check`.

## See what the big players did

Hedge fund 13F changes, large stakes, insider and Congress trades, and unusual options activity for tickers or funds.

Inputs to get from the user:
- `tickers` (optional): Tickers, e.g. "TSLA, MSFT".
- `funds` (optional): Funds or filers, e.g. "Berkshire Hathaway".

Steps:
1. Call track_smart_money with tickers: <tickers>, funds: <funds>, changes_only: true, congress_trades: true, options_activity: true.

Rule: Not investment advice.

Answer: What changed, biggest first: who, what, how much, when, with the filing link. Then what it can and cannot tell (13F data is up to 45 days old).

Also available as the MCP prompt `smart-money-watch`.

## Read the prediction markets on a question

Market-implied odds for an event across Kalshi, Polymarket, Manifold and PredictIt, with recent moves.

Inputs to get from the user:
- `question`: The event, e.g. "Fed rate cut in March".

Steps:
1. Call get_prediction_markets with search: <question>, status: open, history_days: 30.

Answer: The probability per platform and outcome, the 24 hour and 30 day move, volume, and where platforms disagree.

Also available as the MCP prompt `prediction-odds`.

## Rules

- Every tool call is a paid run on the user's Apify account and states its price. Start small (max_items 10 to 50), and say the expected cost before a large pull.
- Use only what the tools return. Give each fact its source link and date; say when a source returned nothing or failed, and never fill a gap with a guess.
- Do not call the same tool twice with the same input; reuse the rows you have.

## Without the webdata-tools server

The same Actors work through Apify's own MCP server (`https://mcp.apify.com`) with `call-actor`. Fetch each Actor's input schema (`fetch-actor-details`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
| `analyze_stocks` | `tacps126/stock-analyzer` |
| `get_market_pulse` | `tacps126/market-pulse` |
| `track_smart_money` | `tacps126/smart-money` |
| `get_prediction_markets` | `tacps126/prediction-markets` |
