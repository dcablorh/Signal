# Minute Record

**Submission description:** Turn a Solana token move into a source-linked digest, then audit what a wallet actually paid against the last closed market candle. Share the result as Markdown or a visual card.

**Track:** [Analytics, Data & Media](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/)

### Live finding (real mainnet wallet, scanned Dec 14, 2026 at 20:16 GMT)

**A JTO trader paid $5.57 more than the market on one $718 buy: +78.2 bps worse than the last closed CoinGecko minute candle.** Wallet `CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH` bought 4,600.6 JTO at $0.156066 on Dec 11 when the candle that closed 75 s earlier said $0.154855. Its newer sell stays **unpriced** because the nearest traded candle closed 960 s before the fill, beyond the 180 s limit, so Minute Record refuses to guess.

[![Wallet hidden-slippage card](docs/screenshots/live-wallet-card.svg)](https://signal-ledger-red.vercel.app/d/v1.xZVbr6M2FIX_SuS-tCqTE-6XN5IAUQIpCZcEjkYjA-YSAk4wtzA6_73KtHM6labzUKnqo_e2vbTWt2V_Bj1QaAqUQAEDvF5RCygwAAWszDDDgnPMt7xIlwK760jfe3JojMKE6O09tCdW9zX59DhsAAVqoNALCkRAqbvrlQJ1BBTA2j5qV615ythhELKkleXcc7mKC_ZhLz_iglW7dbtkSNFhvH10-2l9OzvmKhjLKi1MQpzyAItupwVlF9iGnao7dSyLp14MlM-gLOoEKMDBV1jD2dFeAQqgOrnhom6BAvK2vRHl5QXeinkFi7pG7YcItXBOvhyYx7j6KUOtU2Q1bLsGER03apI0iJDZr7MMtW4DawLjtsD17OcLwbUNG4KSXwAFEhx3Fapb-Gx-o_XX1S8JjslLc4tfnr2XDLXkXSjFDfxDCFAAkt9SoABmwQgfaOYDzbnMQqEFheXmMiOE4I0C8Lt9aU7LfPj0DJTXzyB9RlI8A2EtPb7xzRlQgBTZNwUUqWpbputD6--XcS94mXCQel02XJRr6qUWpXiQZDHNEQnKC0sv0XEzcREqbtpu27MGLWxiBlvsAaINaXf-v5uVCijg0uJLiyt0g1KEbEntDrGAzi2vN8V2SHVrOIxMz6RytTIBBR5AAVv3t6cfoACCrldAgQ4onLCgKTACRaTZOc9xMs9SoAUKLcoiI4qSsFgsFm8UaL6O5XeC5BWemcuC-AxyyJ9KewQbRNpZ28AEJbMVLmoDxSWeVUXdtWgWwzq5oll8xQQlM1lYzMgsQilu0KzN0SwtrtfZz9eiKtoZLS1m5Jc5eKO-5cPZ6yRfJs07n6-Fe7liUcKo8lLfWw2_Mg4hT_d-gS2xlAk2RP-M7xHjTzo36pbfpANuBeg29jlGu6OuseHlAWE-yqOBwzEf_x8-Ufd4x7OYCwuJkySW_5OT9BWQIHMiK_PvgF7_rDFfoFFfdzBfVos5zXMSzwkczS1YRpQESuTnHCewMs0x9ILjBfnjP-Fl5wtm8Y73OQhvHylASqC8vgIms4VIeOiu2R3K46G88WX-uHQuzTR5aWid7CLZPVlOfJJ8UeRUxyI1S3gieLmvSc7KW3UDm1YxvO-N3Dt5m80YxOmje76J-FNHkvjTFWXgI_UK-GiyrYPVuHduQllLH3XrEOya7TEc12FwuVhBBTkTe7V6SfqUnSKzsoQ64YvbhhxPjOZu9oFmW-ZDHrjdaOPjydzcK2H7fEOqqMg63JFPLS5R_Zckc9rvalU6njc9j-qo2jjk7iTd3Qsjc0L8oUsrzO_8juFzw9Z1MeBz-uQwqREOO-fYbmIhMe6sXnqbfLeXSuNyyZYVDL_j7lwUcGrcrew8qodnyijBRS34F7J0M-LQQbwcH6Z633LWuNI1dAyj_a3xg6Nw5uBkTBXLrJ1yQ9SIO_uk3cePtd0zIfMDc0yOhq3K6tBellqfe_EpmkpeVnviZ33MS3o4pHxkyThTnVizTatEBtwOx27va7u7Q7r15K3WgXfsJXKy8diY4sh2k_oDSS6NHhsr7JpHtKRPNx-zW8MRImbarT1_cnIRleWd712x6JZdv5UmYx-jg9yOdJSGZg7DExtwlrHThyGB917VBqHEo3D_Tp7cGrsX2lprB-1kF4zHOafzmKFNc_YSHQ67pgqGyZGcLEy8fIBRhKTxgFeqptFpfcrQEKTwSLsmZIxzx-ykHLosSwfaD9z9h__139x9fPsd.HZco6oyB35Ekxe5-4wyCPYhK)

[Open this exact report](https://signal-ledger-red.vercel.app/d/v1.xZVbr6M2FIX_SuS-tCqTE-6XN5IAUQIpCZcEjkYjA-YSAk4wtzA6_73KtHM6labzUKnqo_e2vbTWt2V_Bj1QaAqUQAEDvF5RCygwAAWszDDDgnPMt7xIlwK760jfe3JojMKE6O09tCdW9zX59DhsAAVqoNALCkRAqbvrlQJ1BBTA2j5qV615ythhELKkleXcc7mKC_ZhLz_iglW7dbtkSNFhvH10-2l9OzvmKhjLKi1MQpzyAItupwVlF9iGnao7dSyLp14MlM-gLOoEKMDBV1jD2dFeAQqgOrnhom6BAvK2vRHl5QXeinkFi7pG7YcItXBOvhyYx7j6KUOtU2Q1bLsGER03apI0iJDZr7MMtW4DawLjtsD17OcLwbUNG4KSXwAFEhx3Fapb-Gx-o_XX1S8JjslLc4tfnr2XDLXkXSjFDfxDCFAAkt9SoABmwQgfaOYDzbnMQqEFheXmMiOE4I0C8Lt9aU7LfPj0DJTXzyB9RlI8A2EtPb7xzRlQgBTZNwUUqWpbputD6--XcS94mXCQel02XJRr6qUWpXiQZDHNEQnKC0sv0XEzcREqbtpu27MGLWxiBlvsAaINaXf-v5uVCijg0uJLiyt0g1KEbEntDrGAzi2vN8V2SHVrOIxMz6RytTIBBR5AAVv3t6cfoACCrldAgQ4onLCgKTACRaTZOc9xMs9SoAUKLcoiI4qSsFgsFm8UaL6O5XeC5BWemcuC-AxyyJ9KewQbRNpZ28AEJbMVLmoDxSWeVUXdtWgWwzq5oll8xQQlM1lYzMgsQilu0KzN0SwtrtfZz9eiKtoZLS1m5Jc5eKO-5cPZ6yRfJs07n6-Fe7liUcKo8lLfWw2_Mg4hT_d-gS2xlAk2RP-M7xHjTzo36pbfpANuBeg29jlGu6OuseHlAWE-yqOBwzEf_x8-Ufd4x7OYCwuJkySW_5OT9BWQIHMiK_PvgF7_rDFfoFFfdzBfVos5zXMSzwkczS1YRpQESuTnHCewMs0x9ILjBfnjP-Fl5wtm8Y73OQhvHylASqC8vgIms4VIeOiu2R3K46G88WX-uHQuzTR5aWid7CLZPVlOfJJ8UeRUxyI1S3gieLmvSc7KW3UDm1YxvO-N3Dt5m80YxOmje76J-FNHkvjTFWXgI_UK-GiyrYPVuHduQllLH3XrEOya7TEc12FwuVhBBTkTe7V6SfqUnSKzsoQ64YvbhhxPjOZu9oFmW-ZDHrjdaOPjydzcK2H7fEOqqMg63JFPLS5R_Zckc9rvalU6njc9j-qo2jjk7iTd3Qsjc0L8oUsrzO_8juFzw9Z1MeBz-uQwqREOO-fYbmIhMe6sXnqbfLeXSuNyyZYVDL_j7lwUcGrcrew8qodnyijBRS34F7J0M-LQQbwcH6Z633LWuNI1dAyj_a3xg6Nw5uBkTBXLrJ1yQ9SIO_uk3cePtd0zIfMDc0yOhq3K6tBellqfe_EpmkpeVnviZ33MS3o4pHxkyThTnVizTatEBtwOx27va7u7Q7r15K3WgXfsJXKy8diY4sh2k_oDSS6NHhsr7JpHtKRPNx-zW8MRImbarT1_cnIRleWd712x6JZdv5UmYx-jg9yOdJSGZg7DExtwlrHThyGB917VBqHEo3D_Tp7cGrsX2lprB-1kF4zHOafzmKFNc_YSHQ67pgqGyZGcLEy8fIBRhKTxgFeqptFpfcrQEKTwSLsmZIxzx-ykHLosSwfaD9z9h__139x9fPsd.HZco6oyB35Ekxe5-4wyCPYhK) (signed snapshot) · [Run a fresh scan of the wallet](https://signal-ledger-red.vercel.app/forensic?wallet=CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH) (live, changes as the wallet trades)

## Why this matters

A researcher, trader or editor needs to separate a measured price move from a story about why it happened. A wallet owner may also want to know whether an execution price was worse than the nearby market. Minute Record turns both questions into shareable reports and leaves a fill unpriced when the evidence is missing.

| What the judge can check | How to verify |
|---|---|
| Measured market move | Open a live digest for SOL, BONK, JUP or another mint. Inspect the time window, price path and source disclosures. |
| Verified wallet execution | Paste a public wallet or swap signature. Inspect the USDC-paired fills, their timestamps and the eligible closed candles. |
| Evidence a reader can reuse | Open the signed report link in a second tab and download Markdown or the visual card. |

**If the demo is unavailable:** Read the [walkthrough](docs/demo-script.md), [methodology](docs/methodology.md) and [screenshots](docs/screenshots/README.md). Run `npm test` to verify timestamp alignment, ineligible or unpriced fills, and stateless exports. See the [swap verifier](lib/swap-verify.js) and [report codec](lib/report-codec.js).

### Live browser evidence

These captures show the hosted app with live data at the time of testing. Market values can change.

[Live digest](docs/screenshots/judge-live-digest.jpg) · [Live audit](docs/screenshots/judge-live-audit.jpg)

### How CoinGecko API is used

CoinGecko supplies the hourly closes for market digests and the eligible minute candles for fill benchmarks.

### How Solana is used

Solana mainnet RPC supplies executed transaction timestamps and token balance changes. Minute Record compares actual wallet-owned USDC-paired fills with the last closed eligible candle. A benchmark gap is an execution comparison, not a fee total or proof of causation.

**Deployed program relevant to the report:** SPL Token on Solana mainnet, `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`, is the program behind the USDC token changes the app observes. Minute Record reads public transactions and does not deploy a report program. [Mainnet Explorer](https://explorer.solana.com/address/TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA)

### Built during the December 1–15 window

Live swap-to-candle verification, wallet-level USDC-paired forensics, stateless signed report links and shareable cards.

**Judging focus:** Show a sourced move, a timestamped wallet fill and a shareable report. Explain when an observation is excluded and why it is unpriced.

**Pitch:** “See what moved, check what a wallet paid, and give your reader a report they can verify without trusting a screenshot.”

Read-only Solana research for the Long Tail **Analytics, Data & Media** track. Formerly Signal / Ledger; the GitHub repository and existing report URLs are unchanged.

**One-liner:** When a Solana token moves, get a cited digest; paste a wallet and see its hidden slippage, swap by swap, against the last closed CoinGecko candle. Share the Markdown or a one-click card, and never invent a cause.

Read-only: paste a wallet address or signature. No signing or trading. **Analytics listing only.**

**What’s new (Dec 12):**
- **Wallet hidden-slippage scan:** paste any Solana wallet. Minute Record reads its 10 most recent transactions from mainnet RPC, extracts the wallet-owned USDC-paired swaps, matches each to the last *closed* CoinGecko minute candle, and aggregates adverse/favorable USD and notional-weighted bps. Swaps without an eligible candle are shown as **unpriced** with the reason, never estimated.
- **Stateless permalinks:** every digest and report link (`/d/v1.…`) carries a compact, HMAC-signed snapshot, so it opens on the first hit on any serverless instance, with no in-memory store and no “expired” pages.
- **Shareable card:** every digest and report has **Download Shareable Card** (1200×630, saved as a 2× PNG in the browser; SVG also available) with the headline number, timestamp and **Data by CoinGecko API**.

**Live demo:** https://signal-ledger-red.vercel.app (live CoinGecko + Solana mainnet RPC; key held server-side in Vercel env vars).

The repository is public. The hosted demo may still show the earlier Signal/Ledger interface until the new branch is released.

---

## Setup

Requires **Node.js 22+**. No third-party runtime dependencies.

```sh
git clone https://github.com/dcablorh/Signal.git
cd Signal
cp .env.example .env   # configure the server-side CoinGecko key
npm test
npm start
# Open http://127.0.0.1:3000
```

`.env.example` lists empty secrets only (`COINGECKO_API_KEY=`). Never commit a filled `.env` or a real key. The public app uses live CoinGecko data and shows an unavailable state if the provider cannot respond. Fixtures are confined to automated tests.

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
- Wallet hidden-slippage scan: https://signal-ledger-red.vercel.app/forensic?wallet=CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH (a public mainnet JTO/USDC trader; live, so results change as the wallet trades)
- Single swap forensics: https://signal-ledger-red.vercel.app/forensic?signature=4Sd5cJ7SFLfKG3mTkeeMxk2hHSgmTpqGRNKGAw97rQFscVfYri4wvfdrDyPRxLEZ5nsaq8Mzj3KNgYCTGavaE5C1

Append `?format=markdown` to any `/d/...` link for the Markdown export, or `?format=card` for the SVG card.

**Permalinks are stateless.** A lookup redirects to `/d/v1.<payload>.<mac>`, where the payload is the deflated snapshot (market data, or each fill plus the exact closed candle it was matched to) and the MAC is an HMAC-SHA256 tag (key: `SIGNAL_LINK_SECRET`, server-side only). Any instance re-derives the identical page, Markdown and card from the link. Tampered links return 404. The hosted URL is not a substitute for a public GitHub repo on Earn.

---

## How CoinGecko API is used

- **Server-only key** via `COINGECKO_API_KEY` (never `NEXT_PUBLIC_` / `VITE_` / client bundle).
- Allowlisted base URL (`COINGECKO_BASE_URL`, default Pro). Auth header: `x-cg-pro-api-key` (or demo host equivalent).
- **Movers (live):** [token data by mint](https://docs.coingecko.com/reference/token-data-contract-address) + [hourly token OHLCV](https://docs.coingecko.com/reference/token-ohlcv-token-address) on network `solana`.
- **Forensics (live signature):** [minute OHLCV](https://docs.coingecko.com/reference/pool-ohlcv-contract-address) for the mint with `before_timestamp` at the fill; last **closed** candle within **180 seconds**, never the containing candle or zero-volume carry-forward.
- Caching, concurrency limits, mint/identity checks; incomplete or missing data → plain error or **unpriced** row. **No fabricated candles or matches.**
- Live report footers, Markdown exports and visual cards credit **Data by CoinGecko API**. Fixture reports identify simulated values and link to API documentation.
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

Archived 1440×900 captures from the previous interface on the [live deployment](https://signal-ledger-red.vercel.app). These document a historical data run, not the latest design.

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

Automated tests use labeled fixtures. For submission evidence, download Markdown from either of the live workflows above. Screenshots 2–4 were captured on Dec 12, 2026 from live data, so a fresh scan will show newer numbers.

---

## Live walkthrough (≤3 minutes)

Use the [live-first storyboard](docs/demo-script.md). Start with the exact BONK mint, then open the fixed Solana swap signature listed above. Read the source and cutoff, compare on-screen evidence with Markdown, and download the visual card. If a provider fails or no eligible candle exists, show the unavailable or unpriced state; do not present a fixture as live evidence.

---

## Judge checklist

| Check | Status |
|-------|--------|
| Setup from README | Yes |
| How CoinGecko API is used | Yes |
| How Solana is used | Yes |
| Attribution visible | Yes (sources, report footer, Markdown and visual card; examples labeled) |
| Fail-closed without key | Yes (`npm run smoke:live`) |
| Live candle match | Dec 12 signed-out check: fixed signature returned a matched SOL/USDC fill; hosted data may later be unavailable |
| Wallet-level scan | **Live** (`/forensic?wallet=<pubkey>`): aggregated digest, per-swap table, Markdown + card |
| Permalinks survive cold starts | **Yes**: signed stateless `/d/v1.…` links (tests cover a fresh instance rendering the identical page) |
| Shareable card | **Yes**: PNG (in-browser) + SVG on every digest/report |
| Public GitHub for Earn | [Public source repository](https://github.com/dcablorh/Signal) |
| ≤3 min video | Demo video: coming soon |

---

## Status and gaps

Working live: SOL/USDC and other mint digests, single-swap and **wallet-level** USDC-paired forensics against closed CoinGecko minute candles, Markdown export, shareable PNG/SVG cards, stateless signed permalinks, and fail-closed behavior without a key. Wallet scans cover USDC-paired swaps only (SOL-routed swaps that unwrap native SOL are listed as not priced rather than estimated). Still out of scope: top-movers feed. Demo video: coming soon.

Track: [Long Tail Analytics](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) · Submit by **15 Dec 2026 23:59:59 UTC**.
