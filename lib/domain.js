import {normalizePoolCandles, poolChartDoc, selectClosedReference, usdPerToken} from './pool-reference.js';

export const SOL = 'So11111111111111111111111111111111111111112';
export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const LIVE_TOKENS = Object.freeze({ sol: SOL, usdc: USDC, bonk: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  jup: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  jitosol: 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
  pyusd: '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
});
export const toleranceMs = 180_000;
export const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function isPubkey(value) {
  if (typeof value !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return false;
  let n = 0n;
  for (const char of value) n = n * 58n + BigInt(alphabet.indexOf(char));
  let bytes = 0;
  while (n) { n >>= 8n; bytes++; }
  return bytes + (value.match(/^1+/)?.[0].length ?? 0) === 32;
}

export const usd = (n, max = 2) => new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: max}).format(n);
export const signed = (n, digits = 2) => (n > 0 ? '+' : '') + n.toFixed(digits);

export function audit(fills, candles, maxAgeMs = toleranceMs) {
  if (!Number.isSafeInteger(maxAgeMs) || maxAgeMs < 0) throw new TypeError('Invalid candle max age');
  const rows = fills.map(fill => {
    if (!['buy', 'sell'].includes(fill.side) || ![fill.units, fill.valueUsd].every(n => Number.isFinite(n) && n > 0) || !Number.isFinite(fill.time)) {
      throw new TypeError('Invalid fill');
    }
    const ref = selectClosedReference(fill, candles, maxAgeMs);
    const price = fill.valueUsd / fill.units;
    if (!ref) return {...fill, price, ref: null, gapBps: null, disadvantage: null};
    // Positive means a worse fill for this side; favorable fills never count as tax.
    const disadvantage = (fill.valueUsd - ref.price * fill.units) * (fill.side === 'buy' ? 1 : -1);
    const gapBps = disadvantage / (ref.price * fill.units) * 10_000;
    return {...fill, price, ref, gapBps, disadvantage, skewSeconds: (fill.time - ref.endMs) / 1000};
  });
  const priced = rows.filter(row => row.ref).length;
  return {
    rows, priced, excluded: rows.length - priced, maxAgeMs,
    estimatedCost: rows.reduce((sum, row) => sum + Math.max(row.disadvantage ?? 0, 0), 0),
    favorableDifference: rows.reduce((sum, row) => sum + Math.max(-(row.disadvantage ?? 0), 0), 0),
  };
}

/** Merge independent per-fill audits (each with its own candle fetch) into one result. */
export function combineAudits(results, maxAgeMs = toleranceMs) {
  const rows = results.flatMap(r => r.rows);
  const priced = rows.filter(row => row.ref).length;
  return {
    rows, priced, excluded: rows.length - priced, maxAgeMs,
    estimatedCost: rows.reduce((sum, row) => sum + Math.max(row.disadvantage ?? 0, 0), 0),
    favorableDifference: rows.reduce((sum, row) => sum + Math.max(-(row.disadvantage ?? 0), 0), 0),
  };
}

/** Aggregate stats over priced rows only; unpriced rows never contribute a number. */
export function walletSummary(result) {
  const priced = result.rows.filter(row => row.ref);
  const notional = priced.reduce((sum, row) => sum + row.ref.price * row.units, 0);
  const net = priced.reduce((sum, row) => sum + row.disadvantage, 0);
  const executedUsd = priced.reduce((sum, row) => sum + row.valueUsd, 0);
  return {
    swaps: result.rows.length,
    matched: priced.length,
    unpriced: result.rows.length - priced.length,
    adverseUsd: result.estimatedCost,
    favorableUsd: result.favorableDifference,
    netUsd: net,
    executedUsd,
    referenceNotionalUsd: notional,
    netBps: notional > 0 ? net / notional * 10_000 : null,
    adverseBps: notional > 0 ? result.estimatedCost / notional * 10_000 : null,
  };
}

export function movement(points) {
  const sorted = points.filter(p => Number.isFinite(p.time) && Number.isFinite(p.price) && p.price > 0).sort((a,b) => a.time-b.time);
  if (sorted.length < 2 || sorted[0].time === sorted.at(-1).time) return null;
  const start = sorted[0], end = sorted.at(-1);
  return { start, end, percent: (end.price - start.price) / start.price * 100, points: sorted };
}

export const at = s => Date.parse(s);
const base = at('2026-12-09T12:00:00Z');
const demoSource = (endpoint, documentation) => ({kind:'Fixture', endpoint, documentation, asOf:'2026-12-09T18:00:00Z'});
export const demoWallet = 'demo-wallet';
export const demoAssets = [
  {mint: SOL, symbol:'SOL', display:'Wrapped SOL', prices:[152, 154, 153, 157, 156, 161, 164], volume:2387000, reserve:12500000},
  {mint: USDC, symbol:'USDC', display:'USD Coin', prices:[1.0002, 1, .9998, 1.0001, 1, 1.0001, .9999], volume:8413000, reserve:19750000},
];
export const tokenDoc = 'https://docs.coingecko.com/reference/token-data-contract-address';
export const chartDoc = 'https://docs.coingecko.com/reference/token-ohlcv-token-address';
export const marketPath = mint => '/onchain/networks/solana/tokens/' + mint;
export const chartPath = mint => marketPath(mint) + '/ohlcv/hour?aggregate=1&limit=7&currency=usd';
export function fixtureMarket(asset) {
  const pricePoints = asset.prices.map((price,i) => ({price, time:base+i*3_600_000}));
  return {mode:'fixture', asset, pricePoints, token:demoSource(marketPath(asset.mint),tokenDoc), chart:demoSource(chartPath(asset.mint),chartDoc)};
}

const fillTime = (m, s = 0) => base + m*60_000 + s*1000;
export const demoFills = [
  {id:'F01', mint:SOL, priceUnit:usdPerToken, symbol:'SOL', side:'buy', units:20, valueUsd:3030, time:fillTime(3,30)},
  {id:'F02', mint:SOL, priceUnit:usdPerToken, symbol:'SOL', side:'sell', units:10, valueUsd:1510, time:fillTime(9,30)},
  {id:'F03', mint:SOL, priceUnit:usdPerToken, symbol:'SOL', side:'buy', units:4, valueUsd:604, time:fillTime(14,20)},
  {id:'F04', mint:SOL, priceUnit:usdPerToken, symbol:'SOL', side:'sell', units:3, valueUsd:440, time:fillTime(32)},
];
// Simulated response in the documented minute-pool shape. No real pool is queried.
export const demoPoolSource = demoSource('/onchain/networks/solana/pools/{pool_address}/ohlcv/minute?aggregate=1&currency=usd&token=base',poolChartDoc);
const minute = (closeMinute, close, volume) => [(fillTime(closeMinute)-60_000)/1000, close, close, close, close, volume];
export const demoReferences = normalizePoolCandles({
  mint:SOL, currency:'usd', timeframe:'minute', aggregate:1, source:demoPoolSource,
  response: {meta:{base:{address:SOL}}, data:{attributes:{ohlcv_list:[
    minute(4, 110, 8), // Contains F01, so would reveal trades after the fill.
    minute(3, 150, 45),
    minute(9, 153, 33),
    minute(14, 152, 31),
    minute(22, 149, 17),
    minute(31, 149, 0), // Carried forward; not a fresh trade.
  ]}}},
});
