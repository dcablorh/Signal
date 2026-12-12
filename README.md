# Signal / Ledger

Read-only Solana research for the Long Tail **Analytics, Data & Media** track.

**One-liner:** When a Solana token moves, get a cited digest; paste a wallet and see its hidden slippage, swap by swap, against the last closed CoinGecko candle. Share the Markdown or a one-click card, and never invent a cause.

Read-only: paste a wallet address or signature. No signing or trading. **Analytics listing only.**

**What’s new (Dec 12):**
- **Wallet hidden-slippage scan:** paste any Solana wallet. Signal reads its 10 most recent transactions from mainnet RPC, extracts the wallet-owned USDC-paired swaps, matches each to the last *closed* CoinGecko minute candle, and aggregates adverse/favorable USD and notional-weighted bps. Swaps without an eligible candle are shown as **unpriced** with the reason, never estimated.
- **Stateless permalinks:** every digest and report link (`/d/v1.…`) carries a compact, HMAC-signed snapshot, so it opens on the first hit on any serverless instance, with no in-memory store and no “expired” pages.
- **Shareable card:** every digest and report has **Download Shareable Card** (1200×630, saved as a 2× PNG in the browser; SVG also available) with the headline number, timestamp and **Data by CoinGecko API**.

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

Try it live (each link opens on the first hit):
- Movers (BONK): https://signal-ledger-red.vercel.app/lookup?mint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263
- Wallet hidden-slippage scan: https://signal-ledger-red.vercel.app/forensic?wallet=5XyDTJZXBQ1ToHr1UZZLuECGFqDC3ZGuveLZGk3CQ4iE (live, so results change as the wallet trades)
- Single swap forensics: https://signal-ledger-red.vercel.app/forensic?signature=4Sd5cJ7SFLfKG3mTkeeMxk2hHSgmTpqGRNKGAw97rQFscVfYri4wvfdrDyPRxLEZ5nsaq8Mzj3KNgYCTGavaE5C1
- Labeled fixtures: https://signal-ledger-red.vercel.app/d/demo-sol · https://signal-ledger-red.vercel.app/d/demo-wallet

Append `?format=markdown` to any `/d/...` link for the Markdown export, or `?format=card` for the SVG card.

**Permalinks are stateless.** A lookup redirects to `/d/v1.<payload>.<mac>`, where the payload is the deflated snapshot (market data, or each fill plus the exact closed candle it was matched to) and the MAC is an HMAC-SHA256 tag (key: `SIGNAL_LINK_SECRET`, server-side only). Any instance re-derives the identical page, Markdown and card from the link. Tampered links return 404. The hosted URL is not a substitute for a public GitHub repo on Earn.

---

## How CoinGecko API is used

- **Server-only key** via `COINGECKO_API_KEY` (never `NEXT_PUBLIC_` / `VITE_` / client bundle).
- Allowlisted base URL (`COINGECKO_BASE_URL`, default Pro). Auth header: `x-cg-pro-api-key` (or demo host equivalent).
- **Movers (live):** [token data by mint](https://docs.coingecko.com/reference/token-data-contract-address) + [hourly token OHLCV](https://docs.coingecko.com/reference/token-ohlcv-token-address) on network `solana`.
- **Forensics (live signature):** [minute OHLCV](https://docs.coingecko.com/reference/pool-ohlcv-contract-address) for the mint with `before_timestamp` at the fill; last **closed** candle within **180 seconds**, never the containing candle or zero-volume carry-forward.
- Caching, concurrency limits, mint/identity checks; incomplete or missing data → plain error or **unpriced** row. **No fabricated candles or matches.**
- Every HTML page footer and Markdown export: **Data by CoinGecko API**.
- Fixtures label simulated figures and cite endpoint *documentation* only — not a claim that those numbers were fetched.

`GET /v1/config` reports `hasCoinGeckoKey` (boolean only), plus `liveWalletScan` and `permalinks` capability flags.

---

## How Solana is used

- Read-only. Paste an address or signature; no signing, no swap execution.
- **Fixtures:** real mint pubkeys (e.g. wrapped SOL, USDC) with simulated prices/fills.
- **Live forensic:** allowlisted official mainnet RPC (`SOLANA_RPC_URL` → `api.mainnet-beta.solana.com` or `api.mainnet.solana.com`) `getTransaction` (jsonParsed) for a pasted **USDC-paired** swap signature. Fee payer must show opposite USDC and single other-mint deltas; USD notional from the USDC leg.
- **Live wallet scan:** `getSignaturesForAddress` (limit 10, optional `before` cursor for “Scan 10 older transactions”) + `getTransaction` (jsonParsed) per signature, with 3-way concurrency and 429 back-off. Only swaps where *this wallet* owns opposite-direction USDC and exactly one other token delta are priced; failed transactions, transfers and multi-token routes are listed as “not treated as USDC-paired swaps” with a reason.
- Network badge / copy: mainnet-beta honesty for live path; fixtures are illustrative.

---

## Methodology (timestamp alignment)

Effective fill price = USD value / units. Reference = latest same-mint USD candle whose interval **fully closed at or before** the fill and is no more than **180s** earlier. Reject containing candle, zero-volume bars, stale/mismatched mint or units. Adverse bps only enter the tax total; favorable shown separately; unpriced excluded (not zero). Details: [docs/methodology.md](docs/methodology.md).

---

## Screenshots

Captured at 1440×900 from the live deploy (https://signal-ledger-red.vercel.app).

| # | Shot | File |
|---|------|------|
| 1 | Home: market digest + wallet / swap forensics | [`01-home.png`](docs/screenshots/01-home.png) |
| 2 | Live BONK movement digest with **Download Shareable Card** (completed hourly closes, CoinGecko source + timestamp) | [`02-move-digest.png`](docs/screenshots/02-move-digest.png) |
| 3 | Live **wallet hidden-slippage digest** for a real mainnet wallet: 10 transactions scanned, 2 USDC-paired JTO swaps, 1 matched to a closed CoinGecko minute candle (+52.6 bps, $0.1992 adverse), 1 unpriced | [`03-forensic-demo.png`](docs/screenshots/03-forensic-demo.png) |
| 4 | Fail-closed per swap: the unmatched swap stays **Unpriced** with its reason (nearest traded candle too old), plus the shareable card preview | [`04-fail-closed.png`](docs/screenshots/04-fail-closed.png) |

![Home](docs/screenshots/01-home.png)
![Move digest](docs/screenshots/02-move-digest.png)
![Forensics](docs/screenshots/03-forensic-demo.png)
![Fail-closed](docs/screenshots/04-fail-closed.png)

Markdown exports from `/d/demo-sol?format=markdown` and `/d/demo-wallet?format=markdown` are also judge-reproducible artifacts. Screenshots 2–4 were captured on Dec 12, 2026 from live data, so a fresh scan will show newer numbers.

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
| Live candle match | **Proven** with bound `COINGECKO_API_KEY` via `npm run smoke:live` and live on Vercel |
| Wallet-level scan | **Live** (`/forensic?wallet=<pubkey>`): aggregated digest, per-swap table, Markdown + card |
| Permalinks survive cold starts | **Yes**: signed stateless `/d/v1.…` links (tests cover a fresh instance rendering the identical page) |
| Shareable card | **Yes**: PNG (in-browser) + SVG on every digest/report |
| Public GitHub for Earn | **Blocked until repo visibility → public** |
| ≤3 min video | Capture from demo script (Royale); optional live-match clip when key is set |

---

## Status and gaps

Working live: SOL/USDC fixture digests, live mint digests, single-swap and **wallet-level** USDC-paired forensics against closed CoinGecko minute candles, Markdown export, shareable PNG/SVG cards, stateless signed permalinks, and fail-closed behavior without a key. Wallet scans cover USDC-paired swaps only (SOL-routed swaps that unwrap native SOL are listed as not priced rather than estimated). Still out of scope: top-movers feed, public video.

Track: [Long Tail Analytics](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) · Submit by **15 Dec 2026 23:59:59 UTC**.
