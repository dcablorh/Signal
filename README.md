# Minute Record

Minute Record shows Solana traders **how the price they actually got compares with the market just before their swap**. Paste a wallet address or transaction signature to inspect fills. Open a token digest to see what moved and the market activity around it, with timestamps and sources you can share.

[Open the app](https://signal-ledger-red.vercel.app/) · [Analytics, Data & Media track](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/) · Data by CoinGecko API

## Why it matters

A wallet explorer can tell you what went in and what came out. It doesn't tell you whether the fill was a good price at the time. Minute Record measures that gap against the last eligible closed CoinGecko candle. If the price evidence is missing or too old, the fill stays **unpriced**. Market activity adds context without pretending to explain what caused a move.

## Try it

1. Open the [JTO wallet scan](https://signal-ledger-red.vercel.app/forensic?wallet=CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH). Compare the fill price, the reference candle, and the reason given for any unpriced trade.
2. Open a [BONK digest](https://signal-ledger-red.vercel.app/lookup?mint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263) to see completed hourly closes, sector activity and pool data.
3. Copy the report link or download the Markdown and shareable card. The signed snapshot keeps the data that was used at the time.

[Demo walkthrough](docs/demo-script.md) · [Wallet scan screenshot](docs/screenshots/judge-live-audit.jpg) · [Token digest screenshot](docs/screenshots/judge-live-digest.jpg)

## Live finding (real mainnet wallet, scanned Dec 14, 2026 at 20:16 GMT)

**One $718 JTO buy cost $5.57 more than its reference price: 0.782% above the last eligible closed CoinGecko minute candle.** Wallet `CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH` bought 4,600.6 JTO at $0.156066 on Dec 11 when the candle that closed 75 s earlier said $0.154855. Its newer sell stays **unpriced** because the nearest traded candle closed 960 s before the fill, beyond the 180 s limit, so Minute Record refuses to guess.

[Open this exact report](https://signal-ledger-red.vercel.app/d/v1.xZVbr6M2FIX_SuS-tCqTE-6XN5IAUQIpCZcEjkYjA-YSAk4wtzA6_73KtHM6labzUKnqo_e2vbTWt2V_Bj1QaAqUQAEDvF5RCygwAAWszDDDgnPMt7xIlwK760jfe3JojMKE6O09tCdW9zX59DhsAAVqoNALCkRAqbvrlQJ1BBTA2j5qV615ythhELKkleXcc7mKC_ZhLz_iglW7dbtkSNFhvH10-2l9OzvmKhjLKi1MQpzyAItupwVlF9iGnao7dSyLp14MlM-gLOoEKMDBV1jD2dFeAQqgOrnhom6BAvK2vRHl5QXeinkFi7pG7YcItXBOvhyYx7j6KUOtU2Q1bLsGER03apI0iJDZr7MMtW4DawLjtsD17OcLwbUNG4KSXwAFEhx3Fapb-Gx-o_XX1S8JjslLc4tfnr2XDLXkXSjFDfxDCFAAkt9SoABmwQgfaOYDzbnMQqEFheXmMiOE4I0C8Lt9aU7LfPj0DJTXzyB9RlI8A2EtPb7xzRlQgBTZNwUUqWpbputD6--XcS94mXCQel02XJRr6qUWpXiQZDHNEQnKC0sv0XEzcREqbtpu27MGLWxiBlvsAaINaXf-v5uVCijg0uJLiyt0g1KEbEntDrGAzi2vN8V2SHVrOIxMz6RytTIBBR5AAVv3t6cfoACCrldAgQ4onLCgKTACRaTZOc9xMs9SoAUKLcoiI4qSsFgsFm8UaL6O5XeC5BWemcuC-AxyyJ9KewQbRNpZ28AEJbMVLmoDxSWeVUXdtWgWwzq5oll8xQQlM1lYzMgsQilu0KzN0SwtrtfZz9eiKtoZLS1m5Jc5eKO-5cPZ6yRfJs07n6-Fe7liUcKo8lLfWw2_Mg4hT_d-gS2xlAk2RP-M7xHjTzo36pbfpANuBeg29jlGu6OuseHlAWE-yqOBwzEf_x8-Ufd4x7OYCwuJkySW_5OT9BWQIHMiK_PvgF7_rDFfoFFfdzBfVos5zXMSzwkczS1YRpQESuTnHCewMs0x9ILjBfnjP-Fl5wtm8Y73OQhvHylASqC8vgIms4VIeOiu2R3K46G88WX-uHQuzTR5aWid7CLZPVlOfJJ8UeRUxyI1S3gieLmvSc7KW3UDm1YxvO-N3Dt5m80YxOmje76J-FNHkvjTFWXgI_UK-GiyrYPVuHduQllLH3XrEOya7TEc12FwuVhBBTkTe7V6SfqUnSKzsoQ64YvbhhxPjOZu9oFmW-ZDHrjdaOPjydzcK2H7fEOqqMg63JFPLS5R_Zckc9rvalU6njc9j-qo2jjk7iTd3Qsjc0L8oUsrzO_8juFzw9Z1MeBz-uQwqREOO-fYbmIhMe6sXnqbfLeXSuNyyZYVDL_j7lwUcGrcrew8qodnyijBRS34F7J0M-LQQbwcH6Z633LWuNI1dAyj_a3xg6Nw5uBkTBXLrJ1yQ9SIO_uk3cePtd0zIfMDc0yOhq3K6tBellqfe_EpmkpeVnviZ33MS3o4pHxkyThTnVizTatEBtwOx27va7u7Q7r15K3WgXfsJXKy8diY4sh2k_oDSS6NHhsr7JpHtKRPNx-zW8MRImbarT1_cnIRleWd712x6JZdv5UmYx-jg9yOdJSGZg7DExtwlrHThyGB917VBqHEo3D_Tp7cGrsX2lprB-1kF4zHOafzmKFNc_YSHQ67pgqGyZGcLEy8fIBRhKTxgFeqptFpfcrQEKTwSLsmZIxzx-ykHLosSwfaD9z9h__139x9fPsd.HZco6oyB35Ekxe5-4wyCPYhK) (signed snapshot) · [Run a fresh scan of the wallet](https://signal-ledger-red.vercel.app/forensic?wallet=CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH) (live, changes as the wallet trades)

## Evidence

| Item | Result |
|---|---|
| Tests | `npm test`: 34/34 passing (candle alignment, unpriced reasons, SOL/USDC and token-for-token pricing, spoofed-pool candle fallback, RPC retry/failover, signed permalinks, exports) |
| Live wallet runs on the deployed site, 15 Dec 2026, 12:35 GMT | Same 6 mainnet wallets, re-run after the pricing fixes (table below) |
| Signed report | [JTO trader snapshot](#live-finding-real-mainnet-wallet-scanned-dec-14-2026-at-2016-gmt) |
| Screenshots | [Wallet card](docs/screenshots/live-wallet-card.svg) · [Live digest](docs/screenshots/judge-live-digest.jpg) · [Live audit](docs/screenshots/judge-live-audit.jpg) |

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
- Up to 5 attempts per call with exponential backoff that honours `Retry-After`, alternating between `api.mainnet-beta.solana.com` and `api.mainnet.solana.com`.
- Pricing ([`lib/swap-verify.js`](lib/swap-verify.js)) uses the wallet's own net balance deltas, so multi-hop routes count as one swap. USDC-paired swaps (including SOL/USDC) use the USDC leg. SOL- and wSOL-paired swaps value the SOL leg with the CoinGecko SOL minute candle (fee added back, token-account rent netted out). Token-for-token swaps use USDT, PYUSD, USDS, a liquid-staking SOL token or JUP as the quote leg when one is present, otherwise the token sold, valued at that token's own closed minute candle. Plain transfers are labelled as transfers, not swaps.
- Minute Record signs and sends nothing, so it has no Devnet transactions. Its end-to-end evidence is the set of live wallet runs below.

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
