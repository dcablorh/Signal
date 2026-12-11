# Signal / Ledger

Read-only Solana research for the Long Tail **Analytics, Data & Media** track. Create a cited token-movement digest, then see the gap between sample swap fills and a timestamp-aligned benchmark. No signing, trading, or wallet connection.

## Run

Requires Node 22+; the first slice has no third-party runtime dependencies.

```sh
npm test
npm start
# Open http://127.0.0.1:3000
```

- Open the SOL example, inspect a source disclosure, and download its Markdown from `/d/demo-sol`. USDC is a second illustrated scenario. Demo token prices and balances are simulated, even though the mint references are real.
- Enter **demo-wallet** to reproduce **$50.00 adverse**, **$4.00 favorable separately**, with **3 of 4** sample fills priced and **1 excluded**. The unpriced fill stays visible. Download the forensic Markdown from `/d/demo-wallet`.
- For live market research, supply your CoinGecko Analyst/Pro API key server-side and paste a 32-byte Solana mint, such as wrapped SOL (`So11111111111111111111111111111111111111112`).
- For live fill verification, paste a **confirmed USDC-paired swap signature** into Forensics (fee payer must show opposite USDC and token deltas). The app loads the transaction from Solana RPC, fetches CoinGecko minute USD candles for that mint, and prices only against the last closed candle before the fill (180s max age). Page and Markdown export share one frozen snapshot. Missing key, RPC, or eligible candle fails closed — never invents a match.

```sh
# Set COINGECKO_API_KEY through your local environment or host secret manager.
# Optional: SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
npm start
# Or: node --env-file=.env server.js  (copy .env.example first)
npm run smoke:live   # fail-closed without key; live match when key is bound
```

### CoinGecko and Solana

The server uses CoinGecko [token data](https://docs.coingecko.com/reference/token-data-contract-address), [hourly token candles](https://docs.coingecko.com/reference/token-ohlcv-token-address), and [minute token/pool OHLCV](https://docs.coingecko.com/reference/pool-ohlcv-contract-address) on its Solana network. Solana reads use allowlisted official mainnet RPC (`getTransaction`, jsonParsed). The live adapters validate mint/signature shape and returned identity, exclude candles not closed by their original request (including when a cached response spans a boundary), limit concurrency and upstream calls per instance, and cache CoinGecko payloads for 60 seconds. Credentials never go into the client bundle or report. `GET /v1/config` reports whether a CoinGecko key and RPC are configured (never the secret).

A live lookup returns a frozen digest URL and Markdown from the same snapshot. These links retain up to 128 records in server memory, for a maximum of 24 hours or until restart; sample links are stable. This is not yet durable hosting.

### Methodology

- **Mover:** percentage change between first and last completed hourly close among the returned candles, not a uniform 24-hour price change. 24-hour volume and reserves are accompanying observations with separate provenance, not causal explanations. Token spot may be more current than the final candle. Hourly gaps are not interpolated; malformed, conflicting, and no-trade candle rows are not evidence.
- **Forensic:** effective fill price = USD value / asset units. Select the latest traded same-mint pool candle (USD per token) whose full interval closed at or before the fill and no more than **180 seconds** earlier. Reject the containing candle, carried-forward zero-volume candles, stale/missing references and mismatched mint or price units. No lookahead. Signed disadvantage = fill USD value minus benchmark USD value for a buy, reversed for a sell. Basis points divide that disadvantage by benchmark USD notional, then multiply by 10,000. Sum only adverse rows into the cost estimate. Report favorable differences separately; exclude missing prices rather than reporting missing values as zero. The sample market reference is a candle close proxy, not a market-wide mid, and no result is a fee or proof of loss. See [method details](docs/methodology.md).
- **Attribution:** Data by CoinGecko API. Fixture disclosure links to the corresponding endpoint schema and is not a claim that data was fetched.

### Status and gaps

Working locally: SOL/USDC fixture digests, compare chart, source disclosures, file exports, demo wallet forensics using simulated pool OHLCV rows, credentialed mover adapter, and signature-based live USDC-swap verification (fail-closed without `COINGECKO_API_KEY`). Connector behavior is tested with mocked responses; this Cloud Agent environment had no Analyst key, so live matched evidence is unproven until the key is bound. Arbitrary-wallet history scan, public deployment, durable digest storage, a public video, top-movers feed, and OG images are not part of this slice. HTML/CSS and Markdown run without AI, ads, or analytics trackers. [Demo walkthrough](docs/demo-script.md).

### Optional desktop and mobile browser smoke

With Playwright available locally and a compatible browser installed, run `node scripts/browser-smoke.cjs`. To use an installed browser instead of Playwright-managed Chromium, set `CHROMIUM_PATH`. The smoke visits both flows at 375 and 1440 px, opens an evidence disclosure, checks layout width, and exercises both file downloads, including keyboard activation. The default `npm test` needs no browser or Playwright.

### Motion and feedback

The server-rendered interface uses paper, burgundy, clear chart breaks, readable labels and native disclosures. Controls transition within 180 ms; source notes reveal in 240 ms with 6 px of travel. Reduced motion removes movement and transitions. No scroll animation, autoplay or timed loading overlay runs.

The lookup status appears only after a real form submission. A temporary upstream error offers retry for the same validated mint; insufficient observations have their own empty state. Download feedback says the download was requested, not that the browser saved it. No page requires JavaScript to display a digest or download the server report.

Build the network-free review mirror with `node scripts/build-preview.js /tmp/signal-preview/signal-ledger`. It preserves the relative nested URLs, labels fixtures and source revision, and includes a separate explained gallery for pending, retry, empty and export states (the specimens make no requests). Verify with `CHROMIUM_PATH=/path/to/chromium node scripts/preview-smoke.cjs /tmp/signal-preview/signal-ledger`. The server smoke also checks actual request events against a controlled transport fixture and reads the downloaded Markdown files.
