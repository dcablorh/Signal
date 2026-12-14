# Minute Record

**Pitch:** Paste a Solana wallet and see what it really paid on each swap against the last closed CoinGecko minute candle; when a token moves, get a cited digest of what moved and the market context around it.

**Track:** [Analytics, Data & Media](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) · **Live:** https://signal-ledger-red.vercel.app · Data by CoinGecko API

## Problem

Traders rarely know their real execution cost: a wallet shows tokens in and out, not how far each fill landed from the market at that minute. Writers and researchers covering a token move face the opposite gap: a number without context, and a temptation to invent a cause. Minute Record measures each fill against a closed candle, leaves it unpriced when the evidence is missing, and labels market context as context rather than a cause.

### Live finding (real mainnet wallet, scanned Dec 14, 2026 at 20:16 GMT)

**A JTO trader paid $5.57 more than the market on one $718 buy: +78.2 bps worse than the last closed CoinGecko minute candle.** Wallet `CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH` bought 4,600.6 JTO at $0.156066 on Dec 11 when the candle that closed 75 s earlier said $0.154855. Its newer sell stays **unpriced** because the nearest traded candle closed 960 s before the fill, beyond the 180 s limit, so Minute Record refuses to guess.

[![Wallet hidden-slippage card](docs/screenshots/live-wallet-card.svg)](https://signal-ledger-red.vercel.app/d/v1.xZVbr6M2FIX_SuS-tCqTE-6XN5IAUQIpCZcEjkYjA-YSAk4wtzA6_73KtHM6labzUKnqo_e2vbTWt2V_Bj1QaAqUQAEDvF5RCygwAAWszDDDgnPMt7xIlwK760jfe3JojMKE6O09tCdW9zX59DhsAAVqoNALCkRAqbvrlQJ1BBTA2j5qV615ythhELKkleXcc7mKC_ZhLz_iglW7dbtkSNFhvH10-2l9OzvmKhjLKi1MQpzyAItupwVlF9iGnao7dSyLp14MlM-gLOoEKMDBV1jD2dFeAQqgOrnhom6BAvK2vRHl5QXeinkFi7pG7YcItXBOvhyYx7j6KUOtU2Q1bLsGER03apI0iJDZr7MMtW4DawLjtsD17OcLwbUNG4KSXwAFEhx3Fapb-Gx-o_XX1S8JjslLc4tfnr2XDLXkXSjFDfxDCFAAkt9SoABmwQgfaOYDzbnMQqEFheXmMiOE4I0C8Lt9aU7LfPj0DJTXzyB9RlI8A2EtPb7xzRlQgBTZNwUUqWpbputD6--XcS94mXCQel02XJRr6qUWpXiQZDHNEQnKC0sv0XEzcREqbtpu27MGLWxiBlvsAaINaXf-v5uVCijg0uJLiyt0g1KEbEntDrGAzi2vN8V2SHVrOIxMz6RytTIBBR5AAVv3t6cfoACCrldAgQ4onLCgKTACRaTZOc9xMs9SoAUKLcoiI4qSsFgsFm8UaL6O5XeC5BWemcuC-AxyyJ9KewQbRNpZ28AEJbMVLmoDxSWeVUXdtWgWwzq5oll8xQQlM1lYzMgsQilu0KzN0SwtrtfZz9eiKtoZLS1m5Jc5eKO-5cPZ6yRfJs07n6-Fe7liUcKo8lLfWw2_Mg4hT_d-gS2xlAk2RP-M7xHjTzo36pbfpANuBeg29jlGu6OuseHlAWE-yqOBwzEf_x8-Ufd4x7OYCwuJkySW_5OT9BWQIHMiK_PvgF7_rDFfoFFfdzBfVos5zXMSzwkczS1YRpQESuTnHCewMs0x9ILjBfnjP-Fl5wtm8Y73OQhvHylASqC8vgIms4VIeOiu2R3K46G88WX-uHQuzTR5aWid7CLZPVlOfJJ8UeRUxyI1S3gieLmvSc7KW3UDm1YxvO-N3Dt5m80YxOmje76J-FNHkvjTFWXgI_UK-GiyrYPVuHduQllLH3XrEOya7TEc12FwuVhBBTkTe7V6SfqUnSKzsoQ64YvbhhxPjOZu9oFmW-ZDHrjdaOPjydzcK2H7fEOqqMg63JFPLS5R_Zckc9rvalU6njc9j-qo2jjk7iTd3Qsjc0L8oUsrzO_8juFzw9Z1MeBz-uQwqREOO-fYbmIhMe6sXnqbfLeXSuNyyZYVDL_j7lwUcGrcrew8qodnyijBRS34F7J0M-LQQbwcH6Z633LWuNI1dAyj_a3xg6Nw5uBkTBXLrJ1yQ9SIO_uk3cePtd0zIfMDc0yOhq3K6tBellqfe_EpmkpeVnviZ33MS3o4pHxkyThTnVizTatEBtwOx27va7u7Q7r15K3WgXfsJXKy8diY4sh2k_oDSS6NHhsr7JpHtKRPNx-zW8MRImbarT1_cnIRleWd712x6JZdv5UmYx-jg9yOdJSGZg7DExtwlrHThyGB917VBqHEo3D_Tp7cGrsX2lprB-1kF4zHOafzmKFNc_YSHQ67pgqGyZGcLEy8fIBRhKTxgFeqptFpfcrQEKTwSLsmZIxzx-ykHLosSwfaD9z9h__139x9fPsd.HZco6oyB35Ekxe5-4wyCPYhK)

[Open this exact report](https://signal-ledger-red.vercel.app/d/v1.xZVbr6M2FIX_SuS-tCqTE-6XN5IAUQIpCZcEjkYjA-YSAk4wtzA6_73KtHM6labzUKnqo_e2vbTWt2V_Bj1QaAqUQAEDvF5RCygwAAWszDDDgnPMt7xIlwK760jfe3JojMKE6O09tCdW9zX59DhsAAVqoNALCkRAqbvrlQJ1BBTA2j5qV615ythhELKkleXcc7mKC_ZhLz_iglW7dbtkSNFhvH10-2l9OzvmKhjLKi1MQpzyAItupwVlF9iGnao7dSyLp14MlM-gLOoEKMDBV1jD2dFeAQqgOrnhom6BAvK2vRHl5QXeinkFi7pG7YcItXBOvhyYx7j6KUOtU2Q1bLsGER03apI0iJDZr7MMtW4DawLjtsD17OcLwbUNG4KSXwAFEhx3Fapb-Gx-o_XX1S8JjslLc4tfnr2XDLXkXSjFDfxDCFAAkt9SoABmwQgfaOYDzbnMQqEFheXmMiOE4I0C8Lt9aU7LfPj0DJTXzyB9RlI8A2EtPb7xzRlQgBTZNwUUqWpbputD6--XcS94mXCQel02XJRr6qUWpXiQZDHNEQnKC0sv0XEzcREqbtpu27MGLWxiBlvsAaINaXf-v5uVCijg0uJLiyt0g1KEbEntDrGAzi2vN8V2SHVrOIxMz6RytTIBBR5AAVv3t6cfoACCrldAgQ4onLCgKTACRaTZOc9xMs9SoAUKLcoiI4qSsFgsFm8UaL6O5XeC5BWemcuC-AxyyJ9KewQbRNpZ28AEJbMVLmoDxSWeVUXdtWgWwzq5oll8xQQlM1lYzMgsQilu0KzN0SwtrtfZz9eiKtoZLS1m5Jc5eKO-5cPZ6yRfJs07n6-Fe7liUcKo8lLfWw2_Mg4hT_d-gS2xlAk2RP-M7xHjTzo36pbfpANuBeg29jlGu6OuseHlAWE-yqOBwzEf_x8-Ufd4x7OYCwuJkySW_5OT9BWQIHMiK_PvgF7_rDFfoFFfdzBfVos5zXMSzwkczS1YRpQESuTnHCewMs0x9ILjBfnjP-Fl5wtm8Y73OQhvHylASqC8vgIms4VIeOiu2R3K46G88WX-uHQuzTR5aWid7CLZPVlOfJJ8UeRUxyI1S3gieLmvSc7KW3UDm1YxvO-N3Dt5m80YxOmje76J-FNHkvjTFWXgI_UK-GiyrYPVuHduQllLH3XrEOya7TEc12FwuVhBBTkTe7V6SfqUnSKzsoQ64YvbhhxPjOZu9oFmW-ZDHrjdaOPjydzcK2H7fEOqqMg63JFPLS5R_Zckc9rvalU6njc9j-qo2jjk7iTd3Qsjc0L8oUsrzO_8juFzw9Z1MeBz-uQwqREOO-fYbmIhMe6sXnqbfLeXSuNyyZYVDL_j7lwUcGrcrew8qodnyijBRS34F7J0M-LQQbwcH6Z633LWuNI1dAyj_a3xg6Nw5uBkTBXLrJ1yQ9SIO_uk3cePtd0zIfMDc0yOhq3K6tBellqfe_EpmkpeVnviZ33MS3o4pHxkyThTnVizTatEBtwOx27va7u7Q7r15K3WgXfsJXKy8diY4sh2k_oDSS6NHhsr7JpHtKRPNx-zW8MRImbarT1_cnIRleWd712x6JZdv5UmYx-jg9yOdJSGZg7DExtwlrHThyGB917VBqHEo3D_Tp7cGrsX2lprB-1kF4zHOafzmKFNc_YSHQ67pgqGyZGcLEy8fIBRhKTxgFeqptFpfcrQEKTwSLsmZIxzx-ykHLosSwfaD9z9h__139x9fPsd.HZco6oyB35Ekxe5-4wyCPYhK) (signed snapshot) · [Run a fresh scan of the wallet](https://signal-ledger-red.vercel.app/forensic?wallet=CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH) (live, changes as the wallet trades)

## Judge quick start (60 seconds)

1. Open the [live JTO trader scan](https://signal-ledger-red.vercel.app/forensic?wallet=CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH). Each swap shows the fill price, the candle it was matched to and the bps gap; one stays **unpriced** with its reason.
2. Open a [BONK digest](https://signal-ledger-red.vercel.app/lookup?mint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263): 7 completed hourly closes, plus context facts (sector 24h market-cap change, Solana trending-pool rank, top-pool buys vs sells), each with its CoinGecko source and timestamp.
3. Copy the `/d/v1.…` link into a new tab: the signed snapshot reopens identically. Add `?format=markdown` or `?format=card` for the exports.

## How CoinGecko data drives it

All calls are server-side in [`lib/coingecko.js`](lib/coingecko.js) (paths in [`lib/domain.js`](lib/domain.js)), cached and de-duplicated per endpoint.

| Endpoint | Used for | Code |
|---|---|---|
| `/onchain/networks/solana/tokens/{mint}` | Token identity, price, volume for the digest | `lib/domain.js` `marketPath` → `lib/coingecko.js` `market()` |
| `/onchain/networks/solana/tokens/{mint}/ohlcv/hour?aggregate=1&limit=7&currency=usd` | Measured move: 7 completed hourly closes | `lib/domain.js` `chartPath` → `market()` |
| `/onchain/networks/solana/tokens/{mint}/ohlcv/minute?aggregate=1&limit=12&currency=usd&before_timestamp={fill}` | Fill benchmark: last closed minute candle ≤ 180 s before each fill; also values the SOL leg of SOL-paired swaps | `lib/coingecko.js` `minuteReferences()` → `lib/swap-verify.js` |
| `/onchain/networks/solana/trending_pools?page=1` | Context: is the token in a Solana trending pool, and at what rank | `lib/coingecko.js` `context()` |
| `/coins/solana/contract/{mint}` + `/coins/categories` | Context: the token's sector and that sector's 24h market-cap change | `lib/coingecko.js` `context()` |
| `/onchain/networks/solana/tokens/{mint}/pools?page=1` | Context: top pool's 24h buys vs sells | `lib/coingecko.js` `context()` → `lib/presentation.js` |

## How Solana is used

- Read-only mainnet RPC: `getSignaturesForAddress` + `getTransaction` (jsonParsed) for the wallet's 10 latest transactions, or a single pasted signature ([`lib/solana.js`](lib/solana.js)).
- Up to 5 attempts per call with exponential backoff that honours `Retry-After`, alternating between `api.mainnet-beta.solana.com` and `api.mainnet.solana.com`.
- Pricing ([`lib/swap-verify.js`](lib/swap-verify.js)) uses the wallet's own net balance deltas, so multi-hop routes count as one swap. USDC-paired swaps use the USDC leg; SOL- and wSOL-paired swaps value the SOL leg with the CoinGecko SOL minute candle (fee added back, token-account rent netted out).
- Minute Record signs and sends nothing, so it has no Devnet transactions. Its end-to-end evidence is the set of live wallet runs below.

## Evidence

| Item | Result |
|---|---|
| Tests | `npm test`: 30/30 passing (candle alignment, unpriced reasons, SOL-pair pricing, RPC retry/failover, signed permalinks, exports) |
| Live wallet runs on the deployed site, 14 Dec 2026 | 6 distinct mainnet wallets, no RPC failures (table below) |
| Signed report | [JTO trader snapshot](#live-finding-real-mainnet-wallet-scanned-dec-14-2026-at-2016-gmt) |
| Screenshots | [Wallet card](docs/screenshots/live-wallet-card.svg) · [Live digest](docs/screenshots/judge-live-digest.jpg) · [Live audit](docs/screenshots/judge-live-audit.jpg) |
| Secret scan (14 Dec 2026) | Full git history (all 17 commits at scan time) and tracked files searched for the live CoinGecko key and Vercel token values, common key patterns (CG-, gh*_, AKIA, PEM, sk-) and 64-byte keypair arrays: 0 matches |
| Cold start (14 Dec 2026) | Fresh `git clone` → `cp .env.example .env` → `npm test` (all passing) → start command → `GET /` returned 200, with no API key set |

| Wallet | Swaps found | Priced | Net vs reference |
|---|---|---|---|
| `CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH` | 2 | 1 | +78.2 bps |
| `5HmfQs7eve8GSECKH7s6KS4PyLWDQZRp1hbnnvP9w822` | 1 | 1 | +0.3 bps |
| `ecvspNs9cecrpuJipS5Mw6va73U5f3GyQRJD4yk2xrN` | 8 | 3 | +31.9 bps |
| `BACKsEEY2z3fMk33h7jtEDnVdE3gsqAnP8U1QQsYoTki` | 0 | – | – |
| `BCm8M7RZevqb3c8RA2jaKPGQppnwTGxunGpkJb1QGucA` | 0 | – | – |
| `Bq1pvmrs49ks4DTy7ts5HDGoALaGhC81upSyZ9YttMLu` | 0 | – | – |

Positive bps = the wallet paid worse than the reference candle. Wallets with 0 swaps had no swaps in their 10 latest transactions; this is reported, not hidden. Results are live and change as wallets trade.

## Built since December 1

Swap-to-candle verification, the wallet hidden-slippage scan, SOL-paired and multi-hop pricing, RPC retry and failover, CoinGecko context facts (sector, trending pools, pool order flow), stateless signed permalinks, Markdown and card exports.

## Limitations

- Swaps paired with anything other than USDC, SOL or wSOL stay unpriced, with the reason shown.
- A fill is priced only when a traded minute candle closed within 180 s before it; otherwise it is unpriced.
- Context facts are correlation, not cause; Minute Record never states why a token moved.
- The scan reads 10 transactions at a time ("Scan 10 older transactions" pages further back).
- No top-movers feed: you start from a mint or a wallet.

Demo video: coming soon.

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
- **Live wallet scan:** `getSignaturesForAddress` (limit 10, optional `before` cursor for “Scan 10 older transactions”) + `getTransaction` (jsonParsed) per signature, with 3-way concurrency, up to 5 attempts with exponential backoff honouring `Retry-After`, and failover between the two official RPC hosts. Only swaps where *this wallet* has opposite-direction USDC or SOL/wSOL and exactly one other token delta are priced; failed transactions, transfers and ambiguous routes are listed with a reason.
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

Working live: SOL/USDC and other mint digests, single-swap and **wallet-level** USDC- and SOL-paired forensics against closed CoinGecko minute candles, CoinGecko market context on digests, Markdown export, shareable PNG/SVG cards, stateless signed permalinks, and fail-closed behavior without a key. Swaps paired with other tokens are listed as not priced rather than estimated. Still out of scope: top-movers feed. Demo video: coming soon.

Track: [Long Tail Analytics](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) · Submit by **15 Dec 2026 23:59:59 UTC**.
