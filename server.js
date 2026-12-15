import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createCoinGecko, UpstreamError } from './lib/coingecko.js';
import { demoAssets, demoWallet, fixtureMarket, isPubkey, LIVE_TOKENS } from './lib/domain.js';
import { auditMarkdown, auditPage, errorPage, home, movement, moveMarkdown, movePage, walletMarkdown, walletPage } from './lib/presentation.js';
import { moveCard, swapCard, walletCard } from './lib/card.js';
import { createPermalinks, defaultLinkSecret, isSealed } from './lib/permalink.js';
import { packMove, packSwap, packWallet, unpackMove, unpackSwap, unpackWallet } from './lib/report-codec.js';
import { createSolanaRpc, isSignature, RpcError, SOLANA_MAINNET_RPC } from './lib/solana.js';
import { createSwapVerifier, createWalletScanner } from './lib/swap-verify.js';

const css = await readFile(new URL('./public/screen.css', import.meta.url));
const script = await readFile(new URL('./public/motion.js', import.meta.url));
const brandMark = await readFile(new URL('./public/minute-record.svg', import.meta.url), 'utf8');
const demos = new Map(demoAssets.map(a => ['demo-' + a.symbol.toLowerCase(), a]));
const headers = {
  'Content-Security-Policy':
    "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};
// Sealed permalinks are immutable snapshots, so they may be cached by the browser/CDN.
const immutable = { 'Cache-Control': 'public, max-age=86400, immutable' };

function defaultCg() {
  return createCoinGecko({ key: process.env.COINGECKO_API_KEY, baseUrl: process.env.COINGECKO_BASE_URL });
}

function defaultRpc() {
  try {
    return createSolanaRpc({ url: process.env.SOLANA_RPC_URL || SOLANA_MAINNET_RPC });
  } catch (error) {
    if (error instanceof RpcError) return null;
    throw error;
  }
}

export function makeServer({
  cg = defaultCg(),
  rpc = defaultRpc(),
  verify = createSwapVerifier({ cg, rpc }),
  scan = createWalletScanner({ cg, rpc }),
  linkSecret = defaultLinkSecret(),
  live,
  allowFixtures = false,
} = {}) {
  // Tests historically injected `live` as an async mint → market adapter.
  const marketOf = live || ((mint) => cg.market(mint));
  const links = createPermalinks(linkSecret);

  /** Resolve a /d/:id snapshot without any server-side state. */
  function snapshotOf(id) {
    if (allowFixtures && demos.has(id)) return { kind: 'move', market: fixtureMarket(demos.get(id)), fixed: true };
    if (allowFixtures && id === demoWallet) return { kind: 'demo-audit', fixed: true };
    if (!isSealed(id)) return null;
    const payload = links.open(id);
    if (payload?.k === 'move') { const market = unpackMove(payload); return market && { kind: 'move', market }; }
    if (payload?.k === 'swap') { const report = unpackSwap(payload); return report && { kind: 'swap', report }; }
    if (payload?.k === 'wallet') { const report = unpackWallet(payload); return report && { kind: 'wallet', report }; }
    return null;
  }

  return createServer(async (req, res) => {
    const start = (status, type = 'text/html; charset=utf-8', extra = {}) =>
      res.writeHead(status, { ...headers, 'Content-Type': type, ...extra });
    const page = (body, status = 200, extra) => {
      start(status, undefined, extra);
      res.end(body);
    };
    const redirect = (url) => {
      start(303, 'text/plain; charset=utf-8', { Location: url });
      res.end();
    };
    const markdown = (content, fileName, extra = {}) => {
      start(200, 'text/markdown; charset=utf-8', { 'Content-Disposition': 'attachment; filename="' + fileName + '"', ...extra });
      res.end(content);
    };
    const svg = (content, fileName, extra = {}) => {
      start(200, 'image/svg+xml; charset=utf-8', { 'Content-Disposition': 'inline; filename="' + fileName + '"', ...extra });
      res.end(content);
    };
    const sealedRedirect = (payload, format) =>
      redirect('/d/' + links.seal(payload) + (['markdown', 'card'].includes(format) ? '?format=' + format : ''));
    let retryPath;
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        start(405, 'text/plain; charset=utf-8', { Allow: 'GET, HEAD' });
        res.end('Only GET is supported.');
        return;
      }
      const url = new URL(req.url, 'http://localhost');
      const format = url.searchParams.get('format');
      if (url.pathname === '/') return page(home({ allowFixtures }));
      if (url.pathname === '/screen.css') {
        start(200, 'text/css; charset=utf-8');
        res.end(css);
        return;
      }
      if (url.pathname === '/motion.js') {
        start(200, 'text/javascript; charset=utf-8');
        res.end(script);
        return;
      }
      if (url.pathname === '/minute-record.svg') {
        start(200, 'image/svg+xml; charset=utf-8');
        res.end(brandMark);
        return;
      }
      if (url.pathname === '/v1/config') {
        start(200, 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            hasCoinGeckoKey: Boolean(cg?.hasKey),
            solanaRpcConfigured: Boolean(rpc),
            solanaNetwork: process.env.SOLANA_NETWORK || 'mainnet-beta',
            liveSwapVerification: 'signature',
            liveWalletScan: 'recent-10',
            permalinks: 'stateless-signed',
          }),
        );
        return;
      }
      if (url.pathname === '/lookup') {
        const input = url.searchParams.get('mint')?.trim() ?? '';
        const fixture = demos.get('demo-' + input.toLowerCase());
        if (allowFixtures && fixture) return redirect('/d/demo-' + fixture.symbol.toLowerCase());
        const ticker = input.toLowerCase();
        const mint = Object.hasOwn(LIVE_TOKENS, ticker) ? LIVE_TOKENS[ticker] : input;
        if (!isPubkey(mint)) return page(errorPage('Enter a valid Solana token mint or use one of the listed tickers.'), 400);
        return redirect('/move/' + mint + (format ? '?format=' + encodeURIComponent(format) : ''));
      }
      if (url.pathname === '/forensic') {
        const input =
          (url.searchParams.get('signature')?.trim() || url.searchParams.get('wallet')?.trim() || '');
        if (allowFixtures && input.toLowerCase() === demoWallet) return redirect('/d/demo-wallet');
        if (isSignature(input)) {
          retryPath = '/forensic?signature=' + encodeURIComponent(input);
          const report = await verify(input);
          return sealedRedirect(packSwap(report), format);
        }
        if (isPubkey(input)) {
          const before = url.searchParams.get('before')?.trim() || undefined;
          if (before && !isSignature(before)) return page(errorPage('The scan cursor is not a valid transaction signature.'), 400);
          retryPath = '/forensic?wallet=' + encodeURIComponent(input) + (before ? '&before=' + encodeURIComponent(before) : '');
          const report = await scan(input, { before });
          return sealedRedirect(packWallet(report), format);
        }
        return page(errorPage('Enter a Solana wallet address or transaction signature.'), 400);
      }
      if (url.pathname.startsWith('/move/')) {
        const id = url.pathname.slice('/move/'.length);
        if (!isPubkey(id)) return page(errorPage('That Solana token mint is invalid.'), 400);
        retryPath = '/move/' + id;
        const market = await marketOf(id);
        if (market?.mode === 'live' && cg?.context) market.context = await cg.context(id).catch(() => null);
        if (!movement(market.pricePoints)) {
          return page(
            errorPage('At least two eligible hourly closes are needed to report a move. No change was estimated.', {
              kind: 'empty',
              retryPath,
            }),
            422,
          );
        }
        return sealedRedirect(packMove(market), format);
      }
      const route = url.pathname.match(/^\/d\/([^/]+)$/);
      if (route) {
        const id = route[1];
        const snap = snapshotOf(id);
        if (!snap) return page(errorPage('This digest link is missing, expired or was altered. Start a new lookup.'), 404);
        const cache = snap.fixed ? {} : immutable;
        const link = url.pathname;
        if (snap.kind === 'demo-audit') {
          if (format === 'markdown') return markdown(auditMarkdown(), 'fill-forensics-demo.md');
          if (format === 'card') return svg(swapCard(auditDemo()), 'demo-wallet-card.svg');
          return page(auditPage());
        }
        if (snap.kind === 'swap') {
          if (format === 'markdown') return markdown(auditMarkdown(snap.report), 'fill-forensics-live.md', cache);
          if (format === 'card') return svg(swapCard(snap.report), 'swap-card.svg', cache);
          return page(auditPage(snap.report, link), 200, cache);
        }
        if (snap.kind === 'wallet') {
          if (format === 'markdown') return markdown(walletMarkdown(snap.report), 'wallet-slippage-digest.md', cache);
          if (format === 'card') return svg(walletCard(snap.report), 'wallet-card.svg', cache);
          return page(walletPage(snap.report, link), 200, cache);
        }
        const changes = movement(snap.market.pricePoints);
        if (format === 'markdown') return markdown(moveMarkdown(snap.market, changes), 'movement-digest.md', cache);
        if (format === 'card') return svg(moveCard(snap.market, changes), 'movement-card.svg', cache);
        return page(movePage(snap.market, changes, link), 200, cache);
      }
      return page(errorPage('That page was not found.'), 404);
    } catch (error) {
      if (error instanceof UpstreamError || error instanceof RpcError) {
        return page(
          errorPage(error.message, {
            kind: error.status === 404 ? 'empty' : 'error',
            retryPath: [429, 502].includes(error.status) ? retryPath : undefined,
          }),
          error.status,
        );
      }
      console.error(error?.name ?? 'Unexpected error', String(error?.message ?? '').slice(0, 200), String(error?.stack ?? '').split('\n').slice(1, 4).join(' | '));
      return page(errorPage('Something went wrong. Please try again.'), 500);
    }
  });
}

import { audit, demoFills, demoPoolSource, demoReferences } from './lib/domain.js';
function auditDemo() {
  return { mode: 'fixture', signature: null, wallet: demoWallet, fill: null, result: audit(demoFills, demoReferences), matched: null, chain: null, chart: demoPoolSource };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  makeServer().listen(port, process.env.HOST || '127.0.0.1', () =>
    console.log('Minute Record is running on port ' + port),
  );
}
