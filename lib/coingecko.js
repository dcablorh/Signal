import {chartPath, chartDoc, isPubkey, marketPath, tokenDoc} from './domain.js';
import {normalizePoolCandles} from './pool-reference.js';

const PRO_HOST = 'https://pro-api.coingecko.com/api/v3';
export class UpstreamError extends Error {
  constructor(status, text) { super(text); this.status = status; }
}

function numeric(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(?:\.\d+)?(?:e[-+]?\d+)?$/i.test(value))) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function createCoinGecko({key, fetcher = fetch, clock = Date.now} = {}) {
  const cache = new Map();
  const pending = new Map();
  const windowMs = 60_000;
  let windowStart = clock(), calls = 0;
  async function get(endpoint, documentation) {
    if (!key) throw new UpstreamError(503, 'Live lookups are not configured. Try a labeled demo.');
    const now = clock();
    const hit = cache.get(endpoint);
    if (hit?.expires > now) return hit.value;
    if (pending.has(endpoint)) return pending.get(endpoint);
    if (now - windowStart >= windowMs) { windowStart = now; calls = 0; }
    if (calls >= 24 || pending.size >= 8) throw new UpstreamError(429,'Live lookup capacity was reached. Try again in a minute.');
    calls++;
    const task = (async () => {
      let response;
      try {
        response = await fetcher(PRO_HOST + endpoint, {headers:{'x-cg-pro-api-key':key, accept:'application/json'}, redirect:'error', signal:AbortSignal.timeout(6500)});
      } catch {
        throw new UpstreamError(502,'CoinGecko did not respond. Please try again.');
      }
      if (response.status === 404) throw new UpstreamError(404,'CoinGecko did not find data for this Solana token.');
      if (response.status === 429) throw new UpstreamError(429,'CoinGecko rate limited this request. Try again shortly.');
      if (!response.ok) throw new UpstreamError(502,'CoinGecko could not provide market data for this request.');
      let body;
      try { body = await response.json(); } catch { throw new UpstreamError(502,'CoinGecko returned unreadable market data.'); }
      const value = {body, requestedAt:now, source:{kind:'CoinGecko API',endpoint,documentation,asOf:new Date(clock()).toISOString()}};
      if (cache.size >= 64) cache.delete(cache.keys().next().value);
      cache.set(endpoint,{expires:clock()+windowMs,value});
      return value;
    })();
    pending.set(endpoint,task);
    try { return await task; } finally { pending.delete(endpoint); }
  }
  return async function market(mint) {
    if (!isPubkey(mint)) throw new UpstreamError(400,'Enter a valid 32-byte Solana mint.');
    const [token, chart] = await Promise.all([get(marketPath(mint),tokenDoc),get(chartPath(mint),chartDoc)]);
    const t = token.body?.data?.attributes;
    const bars = chart.body?.data?.attributes?.ohlcv_list;
    if (t?.address !== mint || !Array.isArray(bars) || chart.body?.meta?.base?.address !== mint) {
      throw new UpstreamError(502,'CoinGecko did not return a comparable chart for this Solana mint.');
    }
    // A cached candle was not guaranteed complete if the original request began
    // before its close, even when read again after the hour rolls over.
    const hourly = normalizePoolCandles({
      response:{meta:chart.body.meta,data:{attributes:{ohlcv_list:bars.slice(0,100)}}},
      mint, currency:'usd', timeframe:'hour', aggregate:1,
    });
    const byClose = new Map();
    for (const candle of hourly) {
      if (candle.endMs > chart.requestedAt || candle.volume === 0) continue;
      const prior = byClose.get(candle.endMs);
      byClose.set(candle.endMs, prior === undefined || prior === candle.price ? candle.price : null);
    }
    const pricePoints = [...byClose].flatMap(([time,price])=>price===null?[]:[{time,price}]);
    const spot = numeric(t.price_usd);
    return {mode:'live', asset:{mint,symbol:typeof t.symbol==='string' ? t.symbol.slice(0,20) : 'Token',
      display:typeof t.name==='string' ? t.name.slice(0,100) : 'Solana token',
      volume:numeric(t.volume_usd?.h24), reserve:numeric(t.total_reserve_in_usd), spot:spot>0?spot:null},
      pricePoints,token:token.source,chart:{...chart.source,requestedAt:new Date(chart.requestedAt).toISOString()}};
  };
}
