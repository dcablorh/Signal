import { chartPath, chartDoc, isPubkey, marketPath, tokenDoc } from './domain.js';
import { normalizePoolCandles, poolChartDoc } from './pool-reference.js';

const ALLOWED_BASES = new Set([
  'https://pro-api.coingecko.com/api/v3',
  'https://api.coingecko.com/api/v3',
]);
const DEFAULT_BASE = 'https://pro-api.coingecko.com/api/v3';

export class UpstreamError extends Error {
  constructor(status, text) {
    super(text);
    this.status = status;
  }
}

function numeric(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(?:\.\d+)?(?:e[-+]?\d+)?$/i.test(value))) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function resolveBase(baseUrl) {
  const raw = (baseUrl || DEFAULT_BASE).trim().replace(/\/$/, '');
  if (!ALLOWED_BASES.has(raw)) {
    throw new UpstreamError(503, 'COINGECKO_BASE_URL must be an allowlisted CoinGecko API root.');
  }
  return raw;
}

function authHeader(base, key) {
  return base.includes('pro-api.coingecko.com')
    ? { 'x-cg-pro-api-key': key }
    : { 'x-cg-demo-api-key': key };
}

export function minuteReferencePath(mint, beforeSeconds) {
  return (
    '/onchain/networks/solana/tokens/' +
    mint +
    '/ohlcv/minute?aggregate=1&limit=12&currency=usd&before_timestamp=' +
    beforeSeconds
  );
}

/** Counter-assets trusted enough to anchor a fallback pool (avoids spoofed pairs with fake reserves). */
const TRUSTED_QUOTES = ['EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', 'So11111111111111111111111111111111111111112'];

export function createCoinGecko({
  key,
  baseUrl = process.env.COINGECKO_BASE_URL,
  fetcher = fetch,
  clock = Date.now,
} = {}) {
  const base = resolveBase(baseUrl);
  const cache = new Map();
  const pending = new Map();
  const windowMs = 60_000;
  let windowStart = clock();
  let calls = 0;

  async function get(endpoint, documentation) {
    if (!key) throw new UpstreamError(503, 'Live lookups are not configured. Try a labeled demo.');
    const now = clock();
    const hit = cache.get(endpoint);
    if (hit?.expires > now) return hit.value;
    if (pending.has(endpoint)) return pending.get(endpoint);
    if (now - windowStart >= windowMs) {
      windowStart = now;
      calls = 0;
    }
    if (calls >= 24 || pending.size >= 8) {
      throw new UpstreamError(429, 'Live lookup capacity was reached. Try again in a minute.');
    }
    calls++;
    const task = (async () => {
      let response;
      try {
        response = await fetcher(base + endpoint, {
          headers: { ...authHeader(base, key), accept: 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(6500),
        });
      } catch {
        throw new UpstreamError(502, 'CoinGecko did not respond. Please try again.');
      }
      if (response.status === 404) throw new UpstreamError(404, 'CoinGecko did not find data for this Solana token.');
      if (response.status === 429) throw new UpstreamError(429, 'CoinGecko rate limited this request. Try again shortly.');
      if (!response.ok) throw new UpstreamError(502, 'CoinGecko could not provide market data for this request.');
      let body;
      try {
        body = await response.json();
      } catch {
        throw new UpstreamError(502, 'CoinGecko returned unreadable market data.');
      }
      const value = {
        body,
        requestedAt: now,
        source: {
          kind: 'CoinGecko API',
          endpoint,
          documentation,
          asOf: new Date(clock()).toISOString(),
        },
      };
      if (cache.size >= 64) cache.delete(cache.keys().next().value);
      cache.set(endpoint, { expires: clock() + windowMs, value });
      return value;
    })();
    pending.set(endpoint, task);
    try {
      return await task;
    } finally {
      pending.delete(endpoint);
    }
  }

  async function market(mint) {
    if (!isPubkey(mint)) throw new UpstreamError(400, 'Enter a valid 32-byte Solana mint.');
    const [token, chart] = await Promise.all([get(marketPath(mint), tokenDoc), get(chartPath(mint), chartDoc)]);
    const t = token.body?.data?.attributes;
    const bars = chart.body?.data?.attributes?.ohlcv_list;
    if (t?.address !== mint || !Array.isArray(bars) || chart.body?.meta?.base?.address !== mint) {
      throw new UpstreamError(502, 'CoinGecko did not return a comparable chart for this Solana mint.');
    }
    // A cached candle was not guaranteed complete if the original request began
    // before its close, even when read again after the hour rolls over.
    const hourly = normalizePoolCandles({
      response: { meta: chart.body.meta, data: { attributes: { ohlcv_list: bars.slice(0, 100) } } },
      mint,
      currency: 'usd',
      timeframe: 'hour',
      aggregate: 1,
    });
    const byClose = new Map();
    for (const candle of hourly) {
      if (candle.endMs > chart.requestedAt || candle.volume === 0) continue;
      const prior = byClose.get(candle.endMs);
      byClose.set(candle.endMs, prior === undefined || prior === candle.price ? candle.price : null);
    }
    const pricePoints = [...byClose].flatMap(([time, price]) => (price === null ? [] : [{ time, price }]));
    const spot = numeric(t.price_usd);
    return {
      mode: 'live',
      asset: {
        mint,
        symbol: typeof t.symbol === 'string' ? t.symbol.slice(0, 20) : 'Token',
        display: typeof t.name === 'string' ? t.name.slice(0, 100) : 'Solana token',
        volume: numeric(t.volume_usd?.h24),
        reserve: numeric(t.total_reserve_in_usd),
        spot: spot > 0 ? spot : null,
      },
      pricePoints,
      token: token.source,
      chart: { ...chart.source, requestedAt: new Date(chart.requestedAt).toISOString() },
    };
  }

  /** Minute USD closes for the token's top pool, capped at the fill time. */
  async function minuteReferences(mint, beforeMs) {
    if (!isPubkey(mint)) throw new UpstreamError(400, 'Enter a valid 32-byte Solana mint.');
    if (!Number.isSafeInteger(beforeMs) || beforeMs <= 0) {
      throw new UpstreamError(400, 'A valid fill timestamp is required for candle alignment.');
    }
    const beforeSeconds = Math.floor(beforeMs / 1000);
    const endpoint = minuteReferencePath(mint, beforeSeconds);
    const chart = await get(endpoint, poolChartDoc);
    const bars = chart.body?.data?.attributes?.ohlcv_list;
    const primaryOk = chart.body?.meta?.base?.address === mint && Array.isArray(bars);
    const primary = primaryOk ? chartCandles(chart, mint, beforeMs) : null;
    const latestTraded = primary ? Math.max(0, ...primary.candles.filter(c => c.volume > 0).map(c => c.endMs)) : 0;
    if (!primary || beforeMs - latestTraded > 180_000) {
      // The token-level chart follows CoinGecko's top pool, which can be a spoofed pair with no trades
      // (seen for SOL). Fall back to the token's deepest pool against USDC, USDT or SOL.
      // Also used when the top pool had no trade in the 180 s before the fill; the more recent traded candle wins.
      const fallback = await trustedPoolReferences(mint, beforeSeconds, beforeMs).catch(() => null);
      if (fallback && Math.max(...fallback.candles.filter(c => c.volume > 0).map(c => c.endMs)) > latestTraded) return fallback;
    }
    if (!primary) throw new UpstreamError(502, 'CoinGecko did not return minute candles for this Solana mint.');
    return primary;
  }

  function chartCandles(chart, mint, beforeMs) {
    const candles = normalizePoolCandles({
      response: { meta: chart.body.meta, data: { attributes: { ohlcv_list: chart.body.data.attributes.ohlcv_list.slice(0, 100) } } },
      mint,
      currency: 'usd',
      timeframe: 'minute',
      aggregate: 1,
      source: { ...chart.source, requestedAt: new Date(chart.requestedAt).toISOString() },
    }).filter(candle => candle.endMs <= chart.requestedAt && candle.endMs <= beforeMs);
    const symbol = chart.body?.meta?.base?.symbol;
    return {
      candles,
      symbol: typeof symbol === 'string' ? symbol : undefined,
      source: { ...chart.source, requestedAt: new Date(chart.requestedAt).toISOString() },
    };
  }

  async function trustedPoolReferences(mint, beforeSeconds, beforeMs) {
    const pools = await get('/onchain/networks/solana/tokens/' + mint + '/pools?page=1', 'https://docs.coingecko.com/reference/top-pools-contract-address');
    const id = m => 'solana_' + m;
    const pool = (pools.body?.data || []).find(p => {
      const b = p?.relationships?.base_token?.data?.id, q = p?.relationships?.quote_token?.data?.id;
      const other = b === id(mint) ? q : q === id(mint) ? b : null;
      return other && other !== id(mint) && TRUSTED_QUOTES.some(t => id(t) === other) && isPubkey(p?.attributes?.address);
    });
    if (!pool) return null;
    const path = '/onchain/networks/solana/pools/' + pool.attributes.address + '/ohlcv/minute?aggregate=1&limit=12&currency=usd&token=' + mint + '&before_timestamp=' + beforeSeconds;
    const chart = await get(path, poolChartDoc);
    if (chart.body?.meta?.base?.address !== mint || !Array.isArray(chart.body?.data?.attributes?.ohlcv_list)) return null;
    const out = chartCandles(chart, mint, beforeMs);
    return out.candles.some(c => c.volume > 0) ? out : null;
  }

  /**
   * Context for "why it moved" (never a cause): GeckoTerminal trending rank, the token's CoinGecko categories
   * and how its main category moved, and buy/sell counts in its top pool. Each part is optional and cited.
   */
  async function context(mint) {
    if (!isPubkey(mint)) throw new UpstreamError(400, 'Enter a valid 32-byte Solana mint.');
    const soft = p => p.catch(() => null);
    const [trending, coin, pools] = await Promise.all([
      soft(get('/onchain/networks/solana/trending_pools?page=1', 'https://docs.coingecko.com/reference/trending-pools-network')),
      soft(get('/coins/solana/contract/' + mint, 'https://docs.coingecko.com/reference/coins-contract-address')),
      soft(get('/onchain/networks/solana/tokens/' + mint + '/pools?page=1', 'https://docs.coingecko.com/reference/top-pools-contract-address')),
    ]);
    const out = {};
    if (Array.isArray(trending?.body?.data)) {
      const rank = trending.body.data.findIndex(p => [p?.relationships?.base_token?.data?.id, p?.relationships?.quote_token?.data?.id].includes('solana_' + mint));
      out.trending = { rank: rank >= 0 ? rank + 1 : null, of: trending.body.data.length, source: trending.source };
    }
    const categories = Array.isArray(coin?.body?.categories) ? coin.body.categories.filter(c => typeof c === 'string' && !/Ecosystem|Index|Portfolio/i.test(c)).slice(0, 8) : [];
    if (categories.length) {
      const list = await soft(get('/coins/categories', 'https://docs.coingecko.com/reference/coins-categories'));
      const rows = Array.isArray(list?.body) ? list.body : [];
      const match = categories.map(name => rows.find(r => r?.name === name)).find(r => r && typeof r.market_cap_change_24h === 'number' && Number.isFinite(r.market_cap_change_24h));
      out.category = {
        names: categories,
        main: match ? { name: match.name, change24h: Number(match.market_cap_change_24h) } : null,
        token24h: Number.isFinite(coin.body?.market_data?.price_change_percentage_24h) ? coin.body.market_data.price_change_percentage_24h : null,
        source: coin.source, categorySource: list?.source ?? null,
      };
    }
    const top = Array.isArray(pools?.body?.data) ? pools.body.data[0] : null;
    const tx = top?.attributes?.transactions?.h24;
    if (top && Number.isFinite(tx?.buys) && Number.isFinite(tx?.sells)) {
      out.pool = { name: String(top.attributes.name ?? '').slice(0, 60), dex: String(top.relationships?.dex?.data?.id ?? '').slice(0, 40),
        buys: tx.buys, sells: tx.sells, buyers: tx.buyers ?? null, sellers: tx.sellers ?? null, source: pools.source };
    }
    return out;
  }

  return { hasKey: Boolean(key), base, market, minuteReferences, context };
}
