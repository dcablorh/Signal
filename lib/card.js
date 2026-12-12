// Shareable 1200x630 intelligence cards rendered as plain SVG (no scripts, no external
// fonts or images), so the browser can rasterize them to PNG for social sharing.
import { signed, usd, walletSummary } from './domain.js';

const SERIF = "Georgia, 'DejaVu Serif', 'Times New Roman', serif";
const MONO = "'DejaVu Sans Mono', Menlo, Consolas, monospace";
const SANS = "'DejaVu Sans', system-ui, Arial, sans-serif";
const INK = '#241817', QUIET = '#604b47', WINE = '#6c2540', DEEP = '#49182c', PAPER = '#f8f4e9', LINE = '#cbbcaa', GOOD = '#1d5a3c';

const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (value, n) => { const s = String(value ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const short = value => (typeof value === 'string' && value.length > 12 ? value.slice(0, 4) + '…' + value.slice(-4) : String(value ?? ''));
const price = n => (n > 0 && n < 1e-8 ? '$' + n.toExponential(3) : usd(n, n >= 1 ? 4 : 8));
const bps = n => (Math.abs(n) < 0.05 ? '0.0' : signed(n, 1)) + ' bps';
const usdx = n => usd(n, n !== 0 && Math.abs(n) < 1 ? 4 : 2);
const stamp = ms => new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

function sparkline(points, x0, y0, w, h) {
  if (!points?.length) return '';
  const max = Math.max(...points.map(p => p.price)), min = Math.min(...points.map(p => p.price));
  const range = max - min || 1, t0 = points[0].time, span = points.at(-1).time - t0 || 1;
  const xy = points.map(p => [(x0 + ((p.time - t0) / span) * w).toFixed(1), (y0 + h - ((p.price - min) / range) * h).toFixed(1)]);
  const last = xy.at(-1);
  return '<rect x="' + (x0 - 18) + '" y="' + (y0 - 22) + '" width="' + (w + 36) + '" height="' + (h + 44) + '" fill="' + DEEP + '"/>' +
    '<path d="M' + x0 + ' ' + (y0 + h / 2) + 'H' + (x0 + w) + '" stroke="#9c6477" stroke-width="1" stroke-dasharray="4 6"/>' +
    '<polyline fill="none" stroke="#f8d5df" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" points="' + xy.map(p => p.join(',')).join(' ') + '"/>' +
    '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="9" fill="#f8d5df"/>';
}

function frame({ mode, overline, headline, tone = INK, sub, detail, stats = [], art = '', footLeft }) {
  const boxes = stats.slice(0, 4).map((s, i) => {
    const x = 56 + i * 276;
    return '<rect x="' + x + '" y="430" width="258" height="98" fill="#fffcf4" stroke="' + LINE + '"/>' +
      '<text x="' + (x + 18) + '" y="462" font-family="' + MONO + '" font-size="14" font-weight="700" letter-spacing="1.5" fill="' + QUIET + '">' + esc(clip(s.label, 24).toUpperCase()) + '</text>' +
      '<text x="' + (x + 18) + '" y="507" font-family="' + SERIF + '" font-size="31" fill="' + INK + '">' + esc(clip(s.value, 15)) + '</text>';
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="' + esc(headline + ' · ' + sub + ' · Data by CoinGecko API') + '">' +
    '<rect width="1200" height="630" fill="' + PAPER + '"/>' +
    '<rect width="1200" height="74" fill="' + DEEP + '"/>' +
    '<text x="56" y="48" font-family="' + SERIF + '" font-size="31" font-weight="700" letter-spacing="-1" fill="#fffcf5">∿ Signal<tspan fill="#f3a9bf">/</tspan>Ledger</text>' +
    '<text x="1144" y="46" text-anchor="end" font-family="' + MONO + '" font-size="16" font-weight="700" letter-spacing="2" fill="#f3ced9">' + esc(mode) + '</text>' +
    '<text x="56" y="128" font-family="' + MONO + '" font-size="18" font-weight="700" letter-spacing="2.5" fill="' + WINE + '">' + esc(clip(overline, 60)) + '</text>' +
    '<text x="50" y="275" font-family="' + SERIF + '" font-size="148" letter-spacing="-6" fill="' + tone + '">' + esc(clip(headline, 11)) + '</text>' +
    '<text x="56" y="340" font-family="' + SERIF + '" font-size="36" fill="' + INK + '">' + esc(clip(sub, 58)) + '</text>' +
    '<text x="56" y="384" font-family="' + MONO + '" font-size="20" fill="' + QUIET + '">' + esc(clip(detail, 86)) + '</text>' +
    art + boxes +
    '<path d="M56 562H1144" stroke="' + INK + '" stroke-width="2"/>' +
    '<text x="56" y="600" font-family="' + MONO + '" font-size="17" fill="' + QUIET + '">' + esc(clip(footLeft, 80)) + '</text>' +
    '<text x="1144" y="601" text-anchor="end" font-family="' + SANS + '" font-size="21" font-weight="700" fill="' + WINE + '">Data by CoinGecko API</text>' +
    '</svg>';
}

export function moveCard(market, changes) {
  const { asset } = market;
  const demo = market.mode === 'fixture';
  const stats = [
    { label: 'First close', value: price(changes.start.price) },
    { label: 'Last close', value: price(changes.end.price) },
  ];
  if (asset.volume != null) stats.push({ label: '24h volume', value: usd(asset.volume, 0) });
  if (asset.reserve != null) stats.push({ label: 'Token reserves', value: usd(asset.reserve, 0) });
  return frame({
    mode: demo ? 'ILLUSTRATIVE FIXTURE' : 'LIVE SNAPSHOT',
    overline: 'MOVEMENT DIGEST · SOLANA',
    headline: signed(changes.percent) + '%',
    tone: changes.percent < 0 ? WINE : INK,
    sub: String(asset.symbol).toLowerCase() === String(asset.display).toLowerCase() ? asset.display : asset.symbol + ' · ' + asset.display,
    detail: stamp(changes.start.time) + ' → ' + stamp(changes.end.time) + ' · hourly closes',
    stats,
    art: sparkline(changes.points, 790, 150, 336, 150),
    footLeft: 'Mint ' + short(asset.mint) + ' · context, not causation' + (demo ? ' · simulated' : ''),
  });
}

/** Single live swap or the labeled demo wallet fixture. */
export function swapCard(report) {
  const s = walletSummary(report.result);
  const demo = report.mode === 'fixture';
  const row = report.result.rows[0];
  const single = !demo && report.fill;
  return frame({
    mode: demo ? 'ILLUSTRATIVE FIXTURE' : 'LIVE · SOLANA MAINNET',
    overline: single ? 'SWAP FILL FORENSICS · LAST CLOSED CANDLE' : 'FILL FORENSICS · DEMO WALLET',
    headline: s.netBps == null ? 'Unpriced' : bps(s.netBps),
    tone: s.netBps == null ? QUIET : s.netBps > 0 ? WINE : GOOD,
    sub: s.matched ? usd(s.adverseUsd) + ' adverse · ' + usd(s.favorableUsd) + ' favorable' : 'No closed candle within tolerance; not estimated',
    detail: single ? row.side.toUpperCase() + ' ' + row.units.toLocaleString('en-US', { maximumFractionDigits: 4 }) + ' ' + row.symbol + ' · ' + stamp(row.time) : s.matched + ' of ' + s.swaps + ' sample fills priced · positive bps = adverse',
    stats: single
      ? [
          { label: 'Execution', value: price(row.price) },
          { label: 'Closed candle', value: row.ref ? price(row.ref.price) : 'Unpriced' },
          { label: 'Candle age', value: row.ref ? row.skewSeconds + ' s' : 'n/a' },
          { label: 'Wallet', value: short(report.wallet) },
        ]
      : [
          { label: 'Fills priced', value: s.matched + ' / ' + s.swaps },
          { label: 'Adverse', value: usd(s.adverseUsd) },
          { label: 'Favorable', value: usd(s.favorableUsd) },
          { label: 'Net (USD)', value: usd(s.netUsd) },
        ],
    footLeft: single ? 'Tx ' + short(report.signature) + ' · benchmark gap, not a fee' : 'Simulated fills · benchmark gap, not a fee',
  });
}

export function walletCard(report) {
  const s = walletSummary(report.result);
  return frame({
    mode: 'LIVE · SOLANA MAINNET',
    overline: 'WALLET HIDDEN-SLIPPAGE DIGEST',
    headline: s.netBps == null ? (s.swaps ? 'Unpriced' : 'No swaps') : bps(s.netBps),
    tone: s.netBps == null ? QUIET : s.netBps > 0 ? WINE : GOOD,
    sub: s.matched ? usdx(s.adverseUsd) + ' adverse across ' + s.matched + ' matched swap' + (s.matched === 1 ? '' : 's') : s.swaps ? 'Swaps found, none matched to a closed candle' : 'No USDC-paired swaps in this window',
    detail: 'Wallet ' + short(report.wallet) + ' · last ' + report.scanned + ' transactions · notional-weighted',
    stats: [
      { label: 'Tx scanned', value: String(report.scanned) },
      { label: 'USDC swaps', value: String(s.swaps) },
      { label: 'Matched', value: s.matched + ' / ' + s.swaps },
      { label: 'Favorable', value: usdx(s.favorableUsd) },
    ],
    footLeft: 'Scanned ' + stamp(Date.parse(report.scannedAt)) + ' · benchmark gap, not a fee',
  });
}
