<div align="center">

# Minute Record

**How did the price you actually got compare with the market just before your swap?**

[![live demo: signal-ledger-red.vercel.app](https://img.shields.io/badge/live%20demo-signal--ledger--red.vercel.app-2ea44f?style=flat-square)](https://signal-ledger-red.vercel.app/)
[![demo video: YouTube](https://img.shields.io/badge/demo%20video-YouTube-d73a49?style=flat-square)](https://youtu.be/RLVw9o20Q9g)
[![track: Analytics, Data & Media](https://img.shields.io/badge/track-Analytics,%20Data%20&%20Media-5a4fcf?style=flat-square)](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/)
[![tests: 34 passing](https://img.shields.io/badge/tests-34%20passing-brightgreen?style=flat-square)](#evidence)
[![chain: Solana read-only](https://img.shields.io/badge/chain-Solana%20read--only-9945ff?style=flat-square)](#how-solana-is-used)
[![data by: CoinGecko API](https://img.shields.io/badge/data%20by-CoinGecko%20API-8cc351?style=flat-square)](https://www.coingecko.com/en/api)

<a href="https://youtu.be/RLVw9o20Q9g"><img src="https://img.youtube.com/vi/RLVw9o20Q9g/hqdefault.jpg" alt="Watch the Minute Record demo video" width="480"></a>

[**Live demo**](https://signal-ledger-red.vercel.app/) · [**Watch the demo video**](https://youtu.be/RLVw9o20Q9g) · [**Analytics, Data & Media track**](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/)

</div>

Minute Record shows Solana traders **how the price they actually got compares with the market just before their swap**. Paste a wallet address or transaction signature to inspect fills. Open a token digest to see what moved and the market activity around it, with timestamps and sources you can share.

Minute Record is the product name. The repository keeps the original `Signal` slug, and the live site is hosted at `signal-ledger-red.vercel.app`.

Submitted to the Superteam Earn **Long Tail** hackathon (Superteam x CoinGecko). Data by CoinGecko API.

## Why it matters

A wallet explorer can tell you what went in and what came out. It doesn't tell you whether the fill was a good price at the time. Minute Record measures that gap against the last eligible closed CoinGecko candle. If the price evidence is missing or too old, the fill stays **unpriced**. Market activity adds context without pretending to explain what caused a move.

## What judges can verify

| Criterion | What Minute Record does | Where to look |
|---|---|---|
| **Usefulness** | Measures each fill against the last closed CoinGecko minute candle, in dollars and basis points. If the evidence is missing or too old, the fill stays **unpriced** with the reason shown, never guessed or counted as zero. Reports can be shared as a signed link, Markdown or a card. | [Live finding](#live-finding-a-real-wallet-scanned-on-14-dec-2026-at-2016-gmt) · [Try it](#try-it) |
| **CoinGecko API** | Seven server-side endpoint families: minute and hourly OHLCV, token and pool data, trending pools, and coin categories for sector context. A fallback pool candle is used when the top pool is a spoofed pair. | [How CoinGecko data drives it](#how-coingecko-data-drives-it) |
| **Solana integration** | Reads a wallet's 10 latest transactions, or one signature, with `getSignaturesForAddress` and `getTransaction`. Prices use the wallet's own net balance deltas, so multi-hop routes count as one swap. It signs and sends nothing. | [How Solana is used](#how-solana-is-used) |
| **Technical depth** | A strict alignment rule (candle fully closed, at most 180 s before the fill, no zero-volume bars), hedged RPC requests across public hosts with failover, a scan time budget that returns partial pages instead of timing out, signed permalinks, and 36 passing tests. Six live wallets re-run after the pricing fixes. | [Methodology](#methodology-timestamp-alignment) · [Evidence](#evidence) |

## Architecture

```mermaid
flowchart LR
  U["Trader: wallet address or transaction signature"] --> S["Minute Record server"]
  S -->|"getSignaturesForAddress and getTransaction"| RPC["Solana RPC, read-only"]
  RPC -->|"net balance deltas per swap"| S
  S -->|"minute candles before each fill, hourly closes, pools, context"| CG["CoinGecko API"]
  S -->|"fill vs last closed candle, or unpriced with a reason"| R["Signed report: link, Markdown, card"]
  R --> U
```

## Screenshots

Captured on 15 Dec 2026 from the live deployment with live CoinGecko data. The wallet report is the signed snapshot of the 14 Dec scan.

| | |
|---|---|
| <img src="docs/screenshots/minute-record-01-home.png" width="420" alt="Home: digests and wallet scans"> | <img src="docs/screenshots/minute-record-02-signed-report.png" width="420" alt="Signed wallet report: fill vs reference candle"> |
| <sub>Home: digests and wallet scans</sub> | <sub>Signed wallet report: fill vs reference candle</sub> |
| <img src="docs/screenshots/minute-record-03-token-digest.png" width="420" alt="BONK movement digest from completed hourly closes"> |  |
| <sub>BONK movement digest from completed hourly closes</sub> |  |

## Try it

1. Open the [signed JTO wallet report](#live-finding-a-real-wallet-scanned-on-14-dec-2026-at-2016-gmt) below. To scan a wallet yourself, paste its address on the home page or try a [live scan](https://signal-ledger-red.vercel.app/forensic?wallet=ecvspNs9cecrpuJipS5Mw6va73U5f3GyQRJD4yk2xrN), which finishes in about 1 to 2 seconds. A scan reads the wallet's 10 latest transactions from public Solana RPC. If the public history node is slow for a busy wallet, the page returns after about 7 seconds with whatever it has and offers a button to continue with older transactions; nothing is estimated. The signed report opens instantly. Compare the fill price, the reference candle, and the reason given for any unpriced trade.
2. Open a [BONK digest](https://signal-ledger-red.vercel.app/lookup?mint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263) to see completed hourly closes, sector activity and pool data.
3. Copy the report link or download the Markdown and shareable card. The signed snapshot keeps the data that was used at the time.

More detail: [demo walkthrough](docs/demo-script.md).

## Live finding: a real wallet scanned on 14 Dec 2026 at 20:16 GMT

**One $718 JTO buy cost $5.57 more than its reference price: 0.782% above the last eligible closed CoinGecko minute candle.** Wallet `CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH` bought 4,600.6 JTO at $0.156066 on Dec 11 when the candle that closed 75 s earlier said $0.154855. Its newer sell stays **unpriced** because the nearest traded candle closed 960 s before the fill, beyond the 180 s limit, so Minute Record refuses to guess.

[Open this exact report](https://signal-ledger-red.vercel.app/d/v1.xZVbr6M2FIX_SuS-tCqTE-6XN5IAUQIpCZcEjkYjA-YSAk4wtzA6_73KtHM6labzUKnqo_e2vbTWt2V_Bj1QaAqUQAEDvF5RCygwAAWszDDDgnPMt7xIlwK760jfe3JojMKE6O09tCdW9zX59DhsAAVqoNALCkRAqbvrlQJ1BBTA2j5qV615ythhELKkleXcc7mKC_ZhLz_iglW7dbtkSNFhvH10-2l9OzvmKhjLKi1MQpzyAItupwVlF9iGnao7dSyLp14MlM-gLOoEKMDBV1jD2dFeAQqgOrnhom6BAvK2vRHl5QXeinkFi7pG7YcItXBOvhyYx7j6KUOtU2Q1bLsGER03apI0iJDZr7MMtW4DawLjtsD17OcLwbUNG4KSXwAFEhx3Fapb-Gx-o_XX1S8JjslLc4tfnr2XDLXkXSjFDfxDCFAAkt9SoABmwQgfaOYDzbnMQqEFheXmMiOE4I0C8Lt9aU7LfPj0DJTXzyB9RlI8A2EtPb7xzRlQgBTZNwUUqWpbputD6--XcS94mXCQel02XJRr6qUWpXiQZDHNEQnKC0sv0XEzcREqbtpu27MGLWxiBlvsAaINaXf-v5uVCijg0uJLiyt0g1KEbEntDrGAzi2vN8V2SHVrOIxMz6RytTIBBR5AAVv3t6cfoACCrldAgQ4onLCgKTACRaTZOc9xMs9SoAUKLcoiI4qSsFgsFm8UaL6O5XeC5BWemcuC-AxyyJ9KewQbRNpZ28AEJbMVLmoDxSWeVUXdtWgWwzq5oll8xQQlM1lYzMgsQilu0KzN0SwtrtfZz9eiKtoZLS1m5Jc5eKO-5cPZ6yRfJs07n6-Fe7liUcKo8lLfWw2_Mg4hT_d-gS2xlAk2RP-M7xHjTzo36pbfpANuBeg29jlGu6OuseHlAWE-yqOBwzEf_x8-Ufd4x7OYCwuJkySW_5OT9BWQIHMiK_PvgF7_rDFfoFFfdzBfVos5zXMSzwkczS1YRpQESuTnHCewMs0x9ILjBfnjP-Fl5wtm8Y73OQhvHylASqC8vgIms4VIeOiu2R3K46G88WX-uHQuzTR5aWid7CLZPVlOfJJ8UeRUxyI1S3gieLmvSc7KW3UDm1YxvO-N3Dt5m80YxOmje76J-FNHkvjTFWXgI_UK-GiyrYPVuHduQllLH3XrEOya7TEc12FwuVhBBTkTe7V6SfqUnSKzsoQ64YvbhhxPjOZu9oFmW-ZDHrjdaOPjydzcK2H7fEOqqMg63JFPLS5R_Zckc9rvalU6njc9j-qo2jjk7iTd3Qsjc0L8oUsrzO_8juFzw9Z1MeBz-uQwqREOO-fYbmIhMe6sXnqbfLeXSuNyyZYVDL_j7lwUcGrcrew8qodnyijBRS34F7J0M-LQQbwcH6Z633LWuNI1dAyj_a3xg6Nw5uBkTBXLrJ1yQ9SIO_uk3cePtd0zIfMDc0yOhq3K6tBellqfe_EpmkpeVnviZ33MS3o4pHxkyThTnVizTatEBtwOx27va7u7Q7r15K3WgXfsJXKy8diY4sh2k_oDSS6NHhsr7JpHtKRPNx-zW8MRImbarT1_cnIRleWd712x6JZdv5UmYx-jg9yOdJSGZg7DExtwlrHThyGB917VBqHEo3D_Tp7cGrsX2lprB-1kF4zHOafzmKFNc_YSHQ67pgqGyZGcLEy8fIBRhKTxgFeqptFpfcrQEKTwSLsmZIxzx-ykHLosSwfaD9z9h__139x9fPsd.HZco6oyB35Ekxe5-4wyCPYhK) (signed snapshot)

## Evidence

| Item | Result |
|---|---|
| Tests | `npm test`: 36/36 passing (candle alignment, unpriced reasons, SOL/USDC and token-for-token pricing, spoofed-pool candle fallback, RPC retry/failover, signed permalinks, exports) |
| Live wallet runs on the deployed site, 15 Dec 2026, 12:35 GMT | Same 6 mainnet wallets, re-run after the pricing fixes (table below) |
| Signed report | [JTO trader snapshot](#live-finding-a-real-wallet-scanned-on-14-dec-2026-at-2016-gmt) |

| Wallet | Swaps found | Priced | Net vs reference | Not priced (reason shown per transaction) |
|---|---|---|---|---|
| `CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH` (JTO trader) | 7 | 7 | +18.3 bps | 3 with no balance change for this wallet |
| `5HmfQs7eve8GSECKH7s6KS4PyLWDQZRp1hbnnvP9w822` | 3 | 2 | +48.7 bps | 6 failed transactions, 1 not returned by RPC; 1 swap with no candle within 180 s |
| `ecvspNs9cecrpuJipS5Mw6va73U5f3GyQRJD4yk2xrN` | 7 | 1–3 | +14.5 bps | 3 failed transactions; its newest swaps were minutes old and CoinGecko had no traded candle within 180 s yet |
| `BACKsEEY2z3fMk33h7jtEDnVdE3gsqAnP8U1QQsYoTki` | 0 | – | – | 8 with no balance change, 2 failed |
| `BCm8M7RZevqb3c8RA2jaKPGQppnwTGxunGpkJb1QGucA` | 0 | – | – | 10 where USDC and a token moved the same way (transfers) |
| `Bq1pvmrs49ks4DTy7ts5HDGoALaGhC81upSyZ9YttMLu` | 0 | – | – | transfers, failed transactions and no-change transactions |

On 14 Dec the JTO wallet showed 2 swaps and 1 priced, because SOL/USDC swaps were skipped and CoinGecko's SOL minute chart followed a spoofed pool with no trades. Both are fixed, so all 7 of its swaps now price. The ecvsp wallet trades every few minutes, so its numbers move between runs.

Positive bps = the wallet paid worse than the reference candle. Wallets with 0 swaps had no swaps in their 10 latest transactions; this is reported, not hidden. Results are live and change as wallets trade.

## How CoinGecko data drives it

All calls are server-side in [`lib/coingecko.js`](lib/coingecko.js) (paths in [`lib/domain.js`](lib/domain.js)), cached and de-duplicated per endpoint.

| Endpoint | Used for | Code |
|---|---|---|
| `/onchain/networks/solana/tokens/{mint}` | Token identity, price, volume for the digest | `lib/domain.js` `marketPath` → `lib/coingecko.js` `market()` |
| `/onchain/networks/solana/tokens/{mint}/ohlcv/hour?aggregate=1&limit=7&currency=usd` | Measured move: 7 completed hourly closes | `lib/domain.js` `chartPath` → `market()` |
| `/onchain/networks/solana/tokens/{mint}/ohlcv/minute?aggregate=1&limit=12&currency=usd&before_timestamp={fill}` | Fill benchmark: last closed minute candle ≤ 180 s before each fill; also values the quote leg (SOL, USDT or another token) of non-USDC swaps | `lib/coingecko.js` `minuteReferences()` → `lib/swap-verify.js` |
| `/onchain/networks/solana/trending_pools?page=1` | Context: is the token in a Solana trending pool, and at what rank | `lib/coingecko.js` `context()` |
| `/coins/solana/contract/{mint}` + `/coins/categories` | Context: the token's sector and that sector's 24h market-cap change | `lib/coingecko.js` `context()` |
| `/onchain/networks/solana/pools/{pool}/ohlcv/minute?aggregate=1&limit=12&currency=usd&token={mint}&before_timestamp={fill}` | Fallback benchmark when the token's top pool is a spoofed pair or had no trade in the 180 s before the fill: the token's pool against USDC, USDT or SOL (the endpoint used is cited on the report) | `lib/coingecko.js` `trustedPoolReferences()` |
| `/onchain/networks/solana/tokens/{mint}/pools?page=1` | Context: top pool's 24h buys vs sells; also picks the fallback pool | `lib/coingecko.js` `context()` → `lib/presentation.js` |

## How Solana is used

- Read-only mainnet RPC: `getSignaturesForAddress` + `getTransaction` (jsonParsed) for the wallet's 10 latest transactions, or a single pasted signature ([`lib/solana.js`](lib/solana.js)).
- Up to 5 attempts per call with exponential backoff that honours `Retry-After`. Public hosts are used with failover: `solana-rpc.publicnode.com` for fast reads of recent history, and `api.mainnet-beta.solana.com` and `api.mainnet.solana.com` for full history. If a busy wallet's history is slow, the scan returns a labelled partial page after about 6 seconds and offers to continue.
- Pricing ([`lib/swap-verify.js`](lib/swap-verify.js)) uses the wallet's own net balance deltas, so multi-hop routes count as one swap. USDC-paired swaps (including SOL/USDC) use the USDC leg. SOL- and wSOL-paired swaps value the SOL leg with the CoinGecko SOL minute candle (fee added back, token-account rent netted out). Token-for-token swaps use USDT, PYUSD, USDS, a liquid-staking SOL token or JUP as the quote leg when one is present, otherwise the token sold, valued at that token's own closed minute candle. Plain transfers are labelled as transfers, not swaps.
- Minute Record signs and sends nothing, so it has no Devnet transactions. Its end-to-end evidence is the set of live wallet runs in the Evidence section above.

## Methodology (timestamp alignment)

Effective fill price = USD value / units. Reference = latest same-mint USD candle whose interval **fully closed at or before** the fill and is no more than **180s** earlier. Reject containing candle, zero-volume bars, stale/mismatched mint or units. Adverse bps only enter the tax total; favorable shown separately; unpriced excluded (not zero). Details: [docs/methodology.md](docs/methodology.md).

## Limitations

- Transactions where three or more tokens change for the wallet at once stay unpriced ("several tokens changed"), with the reason shown. A token-for-token swap is priced only when the quote token has its own traded minute candle within 180 s.
- A fill is priced only when a traded minute candle closed within 180 s before it; otherwise it is unpriced.
- Context facts are correlation, not cause; Minute Record never states why a token moved.
- The scan reads 10 transactions at a time ("Scan 10 older transactions" pages further back).
- No top-movers feed: you start from a mint or a wallet.

## Run locally

Requires Node.js 22+. No dependency install is needed.

```sh
git clone https://github.com/dcablorh/Signal.git
cd Signal
cp .env.example .env
npm test
node --env-file=.env server.js
```

Open http://127.0.0.1:3000. Add a server-side `COINGECKO_API_KEY` in `.env` for live requests. Configure a stable `SIGNAL_LINK_SECRET` on the server for signed reports that must survive restarts. Never commit real keys. A missing live price stays unavailable; test fixtures are not live evidence.

[Methodology notes](docs/methodology.md)

## Team and track

- **Track:** [Analytics, Data & Media](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/), Long Tail hackathon (Superteam x CoinGecko).
- **Built by:** Godrich Armah ([RicheySon](https://github.com/RicheySon)) and [dcablorh](https://github.com/dcablorh), as the [commit history](https://github.com/dcablorh/Signal/commits/main) shows.
- **Track specification:** [github.com/RicheySon/ideas/tree/main/tracks/04-analytics-why-it-moved](https://github.com/RicheySon/ideas/tree/main/tracks/04-analytics-why-it-moved)
- **Data attribution:** Data by CoinGecko API.
