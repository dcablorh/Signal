# Minute Record: live walkthrough (≤3 minutes)

## 60-second judging cut

| Time | What to say and show |
|---|---|
| 0–10 seconds | A price headline does not explain the move or tell a wallet owner how their fill compared with the market. |
| 10–40 seconds | Open a live market digest. Then paste a public wallet and point to a priced fill and its closed reference candle. |
| 40–60 seconds | Export Markdown or the card and show that the figures, timestamps and attribution follow the report. |

**If the live demo is down:** Use the saved live digest and wallet audit. Read the comparison from the captures and explain how missing candles stay unpriced.

Use the signed-out hosted demo. The deployed interface may still say Signal / Ledger. The public repository slug remains `dcablorh/Signal`. No wallet connection, signing, trading, or API key entry on screen.

1. **0:00–0:20 · Open the app.** Explain that the project links a token move or fill to the exact data used. Show the CoinGecko attribution and note that research is read-only.
2. **0:20–1:15 · Open the live [BONK movement digest](https://signal-ledger-red.vercel.app/lookup?mint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263).** Confirm **LIVE SNAPSHOT**, show the completed hourly closes, then expand a source and its cutoff. Trading activity and liquidity are context, not proof of causation. Export Markdown.
3. **1:15–2:25 · Open the [fixed mainnet swap](https://signal-ledger-red.vercel.app/forensic?signature=4Sd5cJ7SFLfKG3mTkeeMxk2hHSgmTpqGRNKGAw97rQFscVfYri4wvfdrDyPRxLEZ5nsaq8Mzj3KNgYCTGavaE5C1).** The Dec 12 signed-out check showed **LIVE SWAP / MATCHED**, one priced and none excluded. Confirm the current result before recording. Show execution versus the candle that finished before the fill, the age at fill time, and the Solana/CoinGecko sources. A benchmark gap is not a fee. If the current result is unpriced, explain why rather than substituting a number.
4. **2:25–3:00 · Show what can be reused.** Download Markdown and the visual card from the signed report. Copy the browser address to open the same snapshot on a fresh instance; use an exact mint or signature for a new snapshot. End with the [public repository](https://github.com/dcablorh/Signal).

## If a provider is unavailable

Show the unavailable or unpriced state honestly. `/v1/config` reports configuration booleans, not service health. No fallback substitutes fixture figures for a failed live result. `/d/demo-sol` and `/d/demo-wallet` are expressly local illustrations for testing the interface, not judge evidence.
