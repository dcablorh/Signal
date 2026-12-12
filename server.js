import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createCoinGecko, UpstreamError } from './lib/coingecko.js';
import { demoAssets, demoWallet, fixtureMarket, isPubkey } from './lib/domain.js';
import { auditMarkdown, auditPage, errorPage, home, movement, moveMarkdown, movePage } from './lib/presentation.js';
import { createSolanaRpc, isSignature, RpcError, SOLANA_MAINNET_RPC } from './lib/solana.js';
import { createSwapVerifier } from './lib/swap-verify.js';

const css = await readFile(new URL('./public/screen.css', import.meta.url));
const script = await readFile(new URL('./public/motion.js', import.meta.url));
const demos = new Map(demoAssets.map(a => ['demo-' + a.symbol.toLowerCase(), a]));
const headers = {
  'Content-Security-Policy':
    "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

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
  live,
} = {}) {
  // Tests historically injected `live` as an async mint → market adapter.
  const marketOf = live || ((mint) => cg.market(mint));
  const snapshots = new Map();

  return createServer(async (req, res) => {
    const start = (status, type = 'text/html; charset=utf-8', extra = {}) =>
      res.writeHead(status, { ...headers, 'Content-Type': type, ...extra });
    const page = (body, status = 200) => {
      start(status);
      res.end(body);
    };
    const redirect = (url) => {
      start(303, 'text/plain; charset=utf-8', { Location: url });
      res.end();
    };
    const markdown = (content, fileName) => {
      start(200, 'text/markdown; charset=utf-8', { 'Content-Disposition': 'attachment; filename="' + fileName + '"' });
      res.end(content);
    };
    let retryPath;
    try {
      if (req.method !== 'GET') {
        start(405, 'text/plain; charset=utf-8', { Allow: 'GET' });
        res.end('Only GET is supported.');
        return;
      }
      const url = new URL(req.url, 'http://localhost');
      const format = url.searchParams.get('format');
      if (url.pathname === '/') return page(home());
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
      if (url.pathname === '/v1/config') {
        start(200, 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            hasCoinGeckoKey: Boolean(cg?.hasKey),
            solanaRpcConfigured: Boolean(rpc),
            solanaNetwork: process.env.SOLANA_NETWORK || 'mainnet-beta',
            liveSwapVerification: 'signature',
          }),
        );
        return;
      }
      if (url.pathname === '/lookup') {
        const input = url.searchParams.get('mint')?.trim() ?? '';
        const fixture = demos.get('demo-' + input.toLowerCase());
        if (fixture) return redirect('/d/demo-' + fixture.symbol.toLowerCase());
        if (!isPubkey(input)) return page(errorPage('Enter a valid Solana token mint or choose a demo ticker.'), 400);
        return redirect('/move/' + input);
      }
      if (url.pathname === '/forensic') {
        const input =
          (url.searchParams.get('signature')?.trim() || url.searchParams.get('wallet')?.trim() || '');
        if (input.toLowerCase() === demoWallet) return redirect('/d/demo-wallet');
        if (isSignature(input)) {
          retryPath = '/forensic?signature=' + encodeURIComponent(input);
          const report = await verify(input);
          const key =
            'live-swap-' +
            createHash('sha256').update(JSON.stringify({
              signature: report.signature,
              fill: report.fill,
              matched: report.matched,
              result: {
                estimatedCost: report.result.estimatedCost,
                favorableDifference: report.result.favorableDifference,
                priced: report.result.priced,
                excluded: report.result.excluded,
                rows: report.result.rows.map(r => ({
                  id: r.id,
                  gapBps: r.gapBps,
                  disadvantage: r.disadvantage,
                  ref: r.ref
                    ? { startMs: r.ref.startMs, endMs: r.ref.endMs, price: r.ref.price, volume: r.ref.volume }
                    : null,
                })),
              },
              chain: report.chain,
              chart: report.chart,
            })).digest('hex').slice(0, 24);
          if (snapshots.size >= 128 && !snapshots.has(key)) snapshots.delete(snapshots.keys().next().value);
          snapshots.set(key, { kind: 'forensic', report, until: Date.now() + 24 * 3_600_000 });
          return redirect('/d/' + key + (format === 'markdown' ? '?format=markdown' : ''));
        }
        if (isPubkey(input)) {
          return page(
            errorPage(
              'Live wallet history scan is not enabled. Paste a confirmed USDC-paired swap signature, or use demo-wallet for the fixture.',
            ),
            501,
          );
        }
        return page(errorPage('Enter demo-wallet or a valid Solana transaction signature.'), 400);
      }
      if (url.pathname === '/d/demo-wallet') {
        return format === 'markdown'
          ? markdown(auditMarkdown(), 'fill-forensics-demo.md')
          : page(auditPage());
      }
      const route = url.pathname.match(/^\/(d|move)\/([^/]+)$/);
      if (route) {
        const [, mode, id] = route;
        if (mode === 'move') {
          if (!isPubkey(id)) return page(errorPage('That Solana token mint is invalid.'), 400);
          retryPath = '/move/' + id;
          const market = await marketOf(id);
          if (!movement(market.pricePoints)) {
            return page(
              errorPage('At least two eligible hourly closes are needed to report a move. No change was estimated.', {
                kind: 'empty',
                retryPath,
              }),
              422,
            );
          }
          const key = 'live-' + createHash('sha256').update(JSON.stringify(market)).digest('hex').slice(0, 24);
          if (snapshots.size >= 128 && !snapshots.has(key)) snapshots.delete(snapshots.keys().next().value);
          snapshots.set(key, { kind: 'move', market, until: Date.now() + 24 * 3_600_000 });
          return redirect('/d/' + key + (format === 'markdown' ? '?format=markdown' : ''));
        }
        const snapshot = snapshots.get(id);
        if (snapshot && snapshot.until <= Date.now()) snapshots.delete(id);
        const current = snapshots.get(id);
        if (current?.kind === 'forensic') {
          const link = url.pathname;
          return format === 'markdown'
            ? markdown(auditMarkdown(current.report), 'fill-forensics-live.md')
            : page(auditPage(current.report, link));
        }
        const market = demos.has(id) ? fixtureMarket(demos.get(id)) : current?.kind === 'move' ? current.market : null;
        if (!market) return page(errorPage('This digest is missing or expired. Start a new lookup.'), 404);
        const changes = movement(market.pricePoints);
        return format === 'markdown'
          ? markdown(moveMarkdown(market, changes), 'movement-digest.md')
          : page(movePage(market, changes, url.pathname));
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
      console.error(error?.name ?? 'Unexpected error');
      return page(errorPage('Something went wrong. Please try again.'), 500);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  makeServer().listen(port, process.env.HOST || '127.0.0.1', () =>
    console.log('Signal / Ledger is running on port ' + port),
  );
}
