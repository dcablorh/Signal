// CoinGecko Pool OHLCV: the row timestamp starts its interval.
// before_timestamp can return the complete candle that contains the requested time.
export const poolChartDoc = 'https://docs.coingecko.com/demo/reference/pool-ohlcv-contract-address';
export const usdPerToken = 'USD/token';
const widths = { minute: [60, [1,5,15]], hour: [3600,[1,4,12]], day: [86400,[1]] };

export function normalizePoolCandles({response, mint, currency, timeframe, aggregate, source}) {
  const interval = Object.hasOwn(widths,timeframe) ? widths[timeframe] : null;
  if (!interval?.[1].includes(aggregate) || currency !== 'usd' || typeof mint !== 'string' ||
      response?.meta?.base?.address !== mint) return [];
  const rows = response?.data?.attributes?.ohlcv_list;
  if (!Array.isArray(rows)) return [];

  const widthMs = interval[0] * aggregate * 1000;
  return rows.flatMap(row => {
    if (!Array.isArray(row) || row.length !== 6) return [];
    const [startSeconds, open, high, low, close, volume] = row;
    if (!Number.isSafeInteger(startSeconds) || startSeconds < 0 ||
        ![open, high, low, close].every(n => Number.isFinite(n) && n > 0) ||
        high < Math.max(open, close) || low > Math.min(open, close) ||
        !Number.isFinite(volume) || volume < 0) return [];
    const startMs = startSeconds * 1000;
    const endMs = startMs + widthMs;
    if (!Number.isSafeInteger(endMs) || endMs > 8.64e15 || startMs % widthMs !== 0) return [];
    return [{mint, unit: usdPerToken, startMs, endMs, price: close, volume, source}];
  });
}

export function selectClosedReference(fill, candles, maxAgeMs) {
  if (!Number.isSafeInteger(maxAgeMs) || maxAgeMs < 0) throw new TypeError('Invalid candle max age');
  if (typeof fill?.mint !== 'string' || fill?.priceUnit !== usdPerToken || !Number.isSafeInteger(fill.time)) return null;
  let latest = null;
  let conflicting = false;
  for (const candle of candles) {
    if (candle?.mint !== fill.mint || candle.unit !== fill.priceUnit ||
        !Number.isSafeInteger(candle.startMs) || !Number.isSafeInteger(candle.endMs) ||
        candle.endMs <= candle.startMs || candle.endMs > fill.time || fill.time - candle.endMs > maxAgeMs ||
        !Number.isFinite(candle.price) || candle.price <= 0 ||
        !Number.isFinite(candle.volume) || candle.volume <= 0) continue;
    if (!latest || candle.endMs > latest.endMs) {
      latest = candle;
      conflicting = false;
    } else if (candle.endMs === latest.endMs &&
        (candle.startMs !== latest.startMs || candle.price !== latest.price || candle.volume !== latest.volume)) {
      conflicting = true;
    }
  }
  // A conflicting most-recent reference is ambiguous; do not pick whichever arrived first.
  return conflicting ? null : latest;
}
