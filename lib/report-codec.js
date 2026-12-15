// Compact, lossless snapshot codecs. Reports are re-derived from the stored fill and the
// exact closed candle that was selected, so page, Markdown and card always agree.
import { audit, combineAudits, movement } from './domain.js';
import { minuteReferencePath } from './coingecko.js';
import { poolChartDoc, usdPerToken } from './pool-reference.js';

const SOL_MINT = 'So11111111111111111111111111111111111111112';
const packFill = f => ({ id: f.id, sig: f.signature, w: f.wallet, m: f.mint, y: f.symbol, s: f.side, u: f.units, x: f.valueUsd, t: f.time, ...(f.quote ? { q: f.quote.mint === SOL_MINT ? [f.quote.units, f.quote.price, f.quote.endMs] : [f.quote.units, f.quote.price, f.quote.endMs, f.quote.mint, f.quote.symbol] } : {}) });
const unpackFill = p => ({ id: p.id, signature: p.sig, wallet: p.w, mint: p.m, symbol: p.y, priceUnit: usdPerToken, side: p.s, units: p.u, valueUsd: p.x, time: p.t,
  ...(Array.isArray(p.q) ? { quote: { mint: p.q[3] || SOL_MINT, symbol: p.q[4] || 'SOL', units: p.q[0], price: p.q[1], endMs: p.q[2] } } : {}) });
const packRef = r => (r ? [r.startMs, r.endMs, r.price, r.volume] : null);
const unpackRef = (r, mint, source) => ({ mint, unit: usdPerToken, startMs: r[0], endMs: r[1], price: r[2], volume: r[3], source });

export function packMove(market) {
  return { v: 1, k: 'move', m: market };
}
export function unpackMove(p) {
  const market = p?.m;
  if (!market?.asset || !Array.isArray(market.pricePoints) || !movement(market.pricePoints)) return null;
  return market;
}

export function packSwap(report) {
  return { v: 1, k: 'swap', sig: report.signature, w: report.wallet, f: packFill(report.fill), r: packRef(report.result.rows[0]?.ref), c: report.chain, g: report.chart };
}
export function unpackSwap(p) {
  if (!p?.f) return null;
  const fill = unpackFill(p.f);
  const result = audit([fill], p.r ? [unpackRef(p.r, fill.mint, p.g)] : []);
  return { mode: 'live', signature: p.sig, wallet: p.w, fill, result, matched: Boolean(result.rows[0]?.ref), chain: p.c, chart: p.g };
}

export function packWallet(report) {
  return {
    v: 1, k: 'wallet', w: report.wallet, n: report.scanned, b: report.before || null, nb: report.nextBefore || null,
    c: report.chain, a: report.scannedAt,
    e: report.entries.map(e => ({ f: packFill(e.fill), r: packRef(e.row.ref), a: e.chart?.asOf || null, why: e.reason || null })),
    sk: report.skipped.map(s => [s.signature, s.reason]),
  };
}

export function chartSourceFor(fill, asOf) {
  return { kind: 'CoinGecko API', endpoint: minuteReferencePath(fill.mint, Math.floor(fill.time / 1000)), documentation: poolChartDoc, asOf };
}

/** Build the wallet report model from per-fill selected candles (also used right after a live scan). */
export function walletReport({ wallet, scanned, before, nextBefore, chain, scannedAt, entries, skipped }) {
  const rebuilt = entries.map(e => {
    const chart = e.chart || (e.asOf ? chartSourceFor(e.fill, e.asOf) : null);
    const one = audit([e.fill], e.ref ? [{ ...e.ref, source: chart }] : []);
    const row = one.rows[0];
    return { fill: e.fill, row, chart, reason: row.ref ? null : e.reason || 'No traded CoinGecko minute candle closed within 180 s before this fill.', audit: one };
  });
  const result = combineAudits(rebuilt.map(e => e.audit));
  return { mode: 'wallet', wallet, scanned, before: before || null, nextBefore: nextBefore || null, chain, scannedAt, entries: rebuilt.map(({ audit: _a, ...rest }) => rest), skipped, result };
}

export function unpackWallet(p) {
  if (typeof p?.w !== 'string' || !Array.isArray(p.e)) return null;
  return walletReport({
    wallet: p.w, scanned: p.n, before: p.b, nextBefore: p.nb, chain: p.c, scannedAt: p.a,
    entries: p.e.map(e => {
      const fill = unpackFill(e.f);
      return { fill, ref: e.r ? unpackRef(e.r, fill.mint) : null, asOf: e.a, reason: e.why };
    }),
    skipped: (p.sk || []).map(([signature, reason]) => ({ signature, reason })),
  });
}
