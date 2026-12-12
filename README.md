# Signal / Ledger

Read-only Solana research for the Long Tail **Analytics, Data & Media** track.

**One-liner:** When a Solana token moves, get a cited digest; when you audit a fill, see the gap vs the last eligible CoinGecko candle — share the Markdown, don’t invent a cause.

No signing, trading, or wallet connection. **Analytics listing only.**

**Live demo:** https://signal-ledger-red.vercel.app (live CoinGecko + Solana mainnet RPC; key held server-side in Vercel env vars).

> **Earn submit gate:** This GitHub repository is still **private**. It **must be made public** before Superteam Earn submission. Do not submit a private repo URL.

---

## Setup

Requires **Node.js 22+**. No third-party runtime dependencies.

```sh
git clone https://github.com/dcablorh/Signal.git
cd Signal
cp .env.example .env   # leave secrets empty for the judge fail-closed path
npm test
npm start
# Open http://127.0.0.1:3000
```

`.env.example` lists empty secrets only (`COINGECKO_API_KEY=`). Never commit a filled `.env` or a real key. Live CoinGecko calls are optional; fixtures and fail-closed live routes work without a key.

### Local run (authoritative without a public deploy)

| Command | Purpose |
|---------|---------|
| `npm test` | Unit + HTTP fixture/live-mock tests (no key, no browser) |
| `npm start` | App on `http://127.0.0.1:3000` |
| `npm run smoke:live` | Fail-closed without key; with `COINGECKO_API_KEY` proves a live USDC swap ↔ closed candle match |

Optional: `node --env-file=.env server.js` after copying `.env.example`.

### Deploy URL

**Production:** https://signal-ledger-red.vercel.app (Vercel, `api/index.mjs` adapter + `vercel.json`; `COINGECKO_API_KEY` is a sensitive server-side env var).

Try it live:
- Movers: https://signal-ledger-red.vercel.app/lookup?mint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263
- Fill forensics: https://signal-ledger-red.vercel.app/forensic?signature=4Sd5cJ7SFLfKG3mTkeeMxk2hHSgmTpqGRNKGAw97rQFscVfYri4wvfdrDyPRxLEZ5nsaq8Mzj3KNgYCTGavaE5C1

Digest snapshots are process-local; a `/d/...` link can expire if a later request lands on a different serverless instance. Re-run the lookup to regenerate it. The hosted URL is not a substitute for a public GitHub repo on Earn.

---

## How CoinGecko API is used

- **Server-only key** via `COINGECKO_API_KEY` (never `NEXT_PUBLIC_` / `VITE_` / client bundle).
- Allowlisted base URL (`COINGECKO_BASE_URL`, default Pro). Auth header: `x-cg-pro-api-key` (or demo host equivalent).
- **Movers (live):** [token data by mint](https://docs.coingecko.com/reference/token-data-contract-address) + [hourly token OHLCV](https://docs.coingecko.com/reference/token-ohlcv-token-address) on network `solana`.
- **Forensics (live signature):** [minute OHLCV](https://docs.coingecko.com/reference/pool-ohlcv-contract-address) for the mint with `before_timestamp` at the fill; last **closed** candle within **180 seconds**, never the containing candle or zero-volume carry-forward.
- Caching, concurrency limits, mint/identity checks; incomplete or missing data → plain error or **unpriced** row. **No fabricated candles or matches.**
- Every HTML page footer and Markdown export: **Data by CoinGecko API**.
- Fixtures label simulated figures and cite endpoint *documentation* only — not a claim that those numbers were fetched.

`GET /v1/config` reports `hasCoinGeckoKey` (boolean only).

---

## How Solana is used

- Read-only. No wallet adapter, no signing, no swap execution.
- **Fixtures:** real mint pubkeys (e.g. wrapped SOL, USDC) with simulated prices/fills.
- **Live forensic:** allowlisted official mainnet RPC (`SOLANA_RPC_URL` → `api.mainnet-beta.solana.com` or `api.mainnet.solana.com`) `getTransaction` (jsonParsed) for a pasted **USDC-paired** swap signature. Fee payer must show opposite USDC and single other-mint deltas; USD notional from the USDC leg.
- Network badge / copy: mainnet-beta honesty for live path; fixtures are illustrative.

---

## Methodology (timestamp alignment)

Effective fill price = USD value / units. Reference = latest same-mint USD candle whose interval **fully closed at or before** the fill and is no more than **180s** earlier. Reject containing candle, zero-volume bars, stale/mismatched mint or units. Adverse bps only enter the tax total; favorable shown separately; unpriced excluded (not zero). Details: [docs/methodology.md](docs/methodology.md).

---

## Screenshots

Captured at 1440×900 from the live deploy (https://signal-ledger-red.vercel.app).

| # | Shot | File |
|---|------|------|
| 1 | Home: two research paths | [`01-home.png`](docs/screenshots/01-home.png) |
| 2 | Live BONK movement digest (completed hourly closes, CoinGecko source + timestamp) | [`02-move-digest.png`](docs/screenshots/02-move-digest.png) |
| 3 | Live swap forensics: a real Solana fill matched to the last closed CoinGecko minute candle ($0.42 adverse, +26.3 bps) | [`03-forensic-demo.png`](docs/screenshots/03-forensic-demo.png) |
| 4 | Fail-closed: a wallet address (live history scan not enabled) gets a clear unavailable page, no invented numbers | [`04-fail-closed.png`](docs/screenshots/04-fail-closed.png) |

![Home](docs/screenshots/01-home.png)
![Move digest](docs/screenshots/02-move-digest.png)
![Forensics](docs/screenshots/03-forensic-demo.png)
![Fail-closed](docs/screenshots/04-fail-closed.png)

Markdown exports from `/d/demo-sol?format=markdown` and `/d/demo-wallet?format=markdown` are also judge-reproducible artifacts.

---

## ≤3 min demo script (fail-closed judge path)

Full storyboard: [docs/demo-script.md](docs/demo-script.md).

1. **0:00–0:20** — Problem: charts without evidence; wallets without fill tax. Open Signal / Ledger; point to footer **Data by CoinGecko API**.
2. **0:20–1:10** — Open **SOL** example → measured move, volume/reserves, open a source disclosure, download Markdown. State clearly: fixture / not causation.
3. **1:10–2:10** — Forensics → **demo-wallet** → $50 adverse, $4 favorable separate, 3/4 priced, 1 unpriced; explain closed-candle rule; download Markdown; page totals match export.
4. **2:10–2:50** — Without a key: paste a signature → fail-closed credentials message. With `COINGECKO_API_KEY`: show `LIVE SWAP / MATCHED` (or unpriced) from a real closed candle — never invent a match.
5. **2:50–3:00** — Analytics track only; repo must be **public** for Earn.

---

## Judge checklist

| Check | Status |
|-------|--------|
| Setup from README | Yes |
| How CoinGecko API is used | Yes |
| How Solana is used | Yes |
| Attribution visible | Yes (every page footer + Markdown) |
| Fail-closed without key | Yes (`npm run smoke:live`) |
| Live candle match | **Proven** with bound `COINGECKO_API_KEY` via `npm run smoke:live` |
| Public GitHub for Earn | **Blocked until repo visibility → public** |
| ≤3 min video | Capture from demo script (Royale); optional live-match clip when key is set |

---

## Status and gaps

Working locally: SOL/USDC fixture digests, forensics fixture, Markdown export, fail-closed without key, and **live** USDC-paired swap ↔ CoinGecko closed minute candle match when `COINGECKO_API_KEY` is bound (`npm run smoke:live`). Still out of scope: whole-wallet scan, durable digest store, OG images, public video, top-movers feed.

Track: [Long Tail Analytics](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) · Submit by **15 Dec 2026 23:59:59 UTC**.
