# Methodology and traceability

## Fixture vs. live

Rows in the sample movement scenarios are invented and labeled. Timestamp, endpoint shape, and documentation indicate where a future live response would be sourced; they do not attest the fixture value. The live path derives each report from a fixed pair of normalized server responses. Source details show the endpoint and fetch timestamp. Live price candles use the vendor's Unix start timestamp plus one hour as the close time, use the original chart request start as the latest eligible close, and use USD. This prevents a cached, partial candle from being relabeled complete on the next hour. Invalid and conflicting duplicate rows, nontraded bars, and unmatched chart-token metadata are not accepted. Chart gaps do not imply flat prices. A chart with fewer than two distinct close times cannot produce a movement figure.

## Slippage proxy

The wallet demo normalizes simulated [CoinGecko pool OHLCV](https://docs.coingecko.com/demo/reference/pool-ohlcv-contract-address) tuples from a base-token USD series, not the live hourly mover chart. Epoch seconds mark the start; the specified interval and aggregation determine its end. CoinGecko explains that `before_timestamp` can return the candle containing that exact time, including swaps after it. It also documents optional gap-filling with previous-close prices and zero volume. Neither a containing candle that has not closed at the fill nor a zero-volume candle can act as a reference.

An eligible reference matches the fill mint and price unit (USD per whole token), has positive close and traded volume, and has a full interval end at or before the fill. Its close age must be **0–180 seconds inclusive**; select the latest eligible close. Invalid or ambiguous data is not priced, and excluded fills are counted separately. This is a traded-close benchmark, not a guaranteed contemporaneous market mid or a fee. Position direction is essential: buying above or selling below the benchmark is adverse. Notional, side, amount, time, comparison price, and money gap are derived separately; only display rounds. The sample does not represent a production financial decimal ledger.

Example regression: for a **12:00:20 UTC** fill, the **11:59–12:00 UTC** candle close of **$100** qualifies. The **12:00–12:01 UTC** candle close of **$110** does not. At $204 for 2 units, the same fill economics give **+$4 / +200 bps** signed disadvantage on a buy and **−$4 / −200 bps** on a sell.

Example demo: 20 SOL at an execution cost of $3,030, with a $150 traded close 30 seconds earlier. The benchmark total is $3,000. This is $30 adverse and +100 basis points relative to benchmark. A separate sell costs $20 against its benchmark, a separate buy is $4 favorable, and one trade has no eligible close. Aggregate: **$50 adverse; $4 favorable; 3 of 4 priced, 1 excluded**.

When live wallet support is added, extract or verify swap quantities, fees, USD conversion, slot/block timestamp, and token mint independently before matching historical quotes. Keep fee and benchmark quality separate. Reject incomplete or ambiguous rows. This MVP never calls the chain or executes a trade. The wallet path uses fixtures only; no pool reference request or wallet query is sent.
