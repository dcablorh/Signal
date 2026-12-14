import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from '../server.js';
import { chartPath, marketPath, SOL, USDC, audit, demoFills, demoReferences, fixtureMarket, demoAssets, isPubkey, movement } from '../lib/domain.js';
import { auditMarkdown, auditPage, moveMarkdown, movePage } from '../lib/presentation.js';
import { createCoinGecko, minuteReferencePath } from '../lib/coingecko.js';
import { normalizePoolCandles, selectClosedReference, usdPerToken } from '../lib/pool-reference.js';
import { extractUsdcPairedFill, createSwapVerifier, createWalletScanner } from '../lib/swap-verify.js';
import { combineAudits, walletSummary } from '../lib/domain.js';
import { createPermalinks } from '../lib/permalink.js';
import { moveCard, walletCard } from '../lib/card.js';
import { walletMarkdown, walletPage } from '../lib/presentation.js';
import { isSignature } from '../lib/solana.js';

test('mints must decode to exactly 32 bytes',()=>{
  assert.equal(isPubkey(SOL),true);
  assert.equal(isPubkey(USDC),true);
  assert.equal(isPubkey('1'.repeat(44)),false);
  assert.equal(isPubkey('0'.repeat(32)),false);
});
test('sort chart chronologically, reject insufficient charts',()=>{
  assert.equal(movement([{time:1,price:99}]),null);
  assert.equal(movement([{time:1,price:99},{time:1,price:100}]),null);
  assert.equal(movement([{time:2,price:11},{time:1,price:10}]).percent,10);
});
test('audit uses side-aware bps, separates favorable, excludes missing',()=>{
  const a=audit(demoFills,demoReferences);
  assert.equal(a.estimatedCost,50);
  assert.equal(a.favorableDifference,4);
  assert.equal(a.priced,3);
  assert.equal(a.excluded,1);
  assert.equal(a.rows[0].gapBps,100);
  assert.equal(a.rows[1].gapBps,20/1530*10000);
  assert.equal(a.rows[2].disadvantage,-4);
  assert.equal(a.rows[3].disadvantage,null);
});
const fillAt = Date.parse('2026-12-09T12:00:20Z');
const exampleFill = {side:'buy',mint:SOL,priceUnit:usdPerToken,units:2,valueUsd:204,time:fillAt};
const midnightNoon = Date.parse('2026-12-09T12:00:00Z');
const minute = (minutesBeforeNoon,price,volume=1) => [midnightNoon/1000-minutesBeforeNoon*60,price,price,price,price,volume];
const normalize = (rows, options={}) => normalizePoolCandles({
  timeframe:'minute',aggregate:1,currency:'usd',mint:SOL,
  response:{meta:{base:{address:SOL}},data:{attributes:{ohlcv_list:rows}}},
  ...options,
});
test('12:00:20 fill uses the 11:59–12:00 close, never the containing candle',()=>{
  const candles = normalize([minute(0,110),minute(1,100)]);
  const result = audit([exampleFill,{...exampleFill,side:'sell'}],candles);
  const [buy,sell] = result.rows;
  assert.equal(buy.ref.startMs,midnightNoon-60_000);
  assert.equal(buy.ref.endMs,midnightNoon);
  assert.equal(buy.ref.price,100);
  assert.equal(buy.skewSeconds,20);
  assert.equal(buy.disadvantage,4);
  assert.equal(buy.gapBps,200);
  assert.equal(sell.disadvantage,-4);
  assert.equal(sell.gapBps,-200);
  assert.equal(result.estimatedCost,4);
  assert.equal(result.favorableDifference,4);
});
test('skips zero-volume carried forward, stale, future, mismatched and missing candles',()=>{
  const [fresh] = normalize([minute(2,95)]);
  const candles = [
    ...normalize([minute(0,110),minute(1,111,0),minute(5,80)]),
    {...fresh,mint:USDC,price:900},
    {...fresh,unit:'USDC/token',price:940},
  ];
  assert.equal(selectClosedReference(exampleFill,candles,180_000),null);
  assert.equal(selectClosedReference(exampleFill,[...candles,fresh],180_000).price,95);
  const result=audit([exampleFill,{...exampleFill,priceUnit:'USDC/token'}],[]);
  assert.equal(result.priced,0);
  assert.equal(result.excluded,2);
  assert.equal(result.rows[0].disadvantage,null);
  assert.equal(selectClosedReference({...exampleFill,priceUnit:'USDC/token'},[fresh],180_000),null);
});
test('accepts exact close and age bounds; rejects conflicts at latest eligible close',()=>{
  const [ref]=normalize([minute(1,100)]);
  assert.equal(selectClosedReference({...exampleFill,time:ref.endMs},[ref],0),ref);
  assert.equal(selectClosedReference({...exampleFill,time:ref.endMs+180_000},[ref],180_000),ref);
  assert.equal(selectClosedReference({...exampleFill,time:ref.endMs+180_001},[ref],180_000),null);
  assert.equal(selectClosedReference(exampleFill,[ref,{...ref,price:130}],180_000),null);
});
test('normalizes only valid USD base-token candle rows with explicit aggregation',()=>{
  const [five] = normalize([minute(5,100),minute(4,100)],{aggregate:5});
  assert.equal(five.endMs,midnightNoon);
  assert.equal(normalize([minute(1,100)],{mint:USDC}).length,0);
  assert.equal(normalize([minute(1,100)],{currency:'token'}).length,0);
  assert.equal(normalize([minute(1,100)],{aggregate:10}).length,0);
  assert.equal(normalize([null,[],[...minute(1,100).slice(0,5)],minute(1,100,-1)]).length,0);
});
let server, origin, lookups=0;
before(async()=>{
  server=makeServer({allowFixtures:true,live:async mint=>{
    lookups++;
    return {mode:'live',asset:{mint,symbol:'<b>Mock</b>',display:'Mock',volume:5,reserve:4,spot:1},
      pricePoints:[{time:0,price:1},{time:1000,price:2}],
      token:{kind:'CoinGecko API',endpoint:marketPath(mint),asOf:'2026-12-10T12:00:00Z',documentation:'https://docs.coingecko.com/reference/token-data-contract-address'},
      chart:{kind:'CoinGecko API',endpoint:chartPath(mint),asOf:'2026-12-10T12:00:00Z',documentation:'https://docs.coingecko.com/reference/token-ohlcv-token-address'}};
  }}).listen(0,'127.0.0.1');
  await once(server,'listening');
  origin='http://127.0.0.1:'+server.address().port;
});
after(()=>new Promise(resolve=>server.close(resolve)));
test('home, mint picker, fixture digest and downloaded Markdown work', async()=>{
  const page=await fetch(origin);
  assert.equal(page.status,200);
  const homeHtml=await page.text();
  assert.match(homeHtml,/<h1[^>]*>Minute Record/);
  assert.match(homeHtml,/Example digest · Simulated prices/);
  assert.match(homeHtml,/\+7\.89%/);
  assert.doesNotMatch(homeHtml,/name="wallet" value=/);
  const icon=await fetch(origin+'/minute-record.svg');
  assert.equal(icon.status,200);
  assert.match(icon.headers.get('content-type'),/image\/svg\+xml/);
  assert.match(homeHtml,/Data by CoinGecko API/);
  const asset=await fetch(origin+'/lookup?mint=SOL');
  assert.match(asset.url,/\/d\/demo-sol$/);
  const html=await asset.text();
  assert.match(html,/\+7\.89%/);
  assert.match(html,/Simulated market figures/);
  assert.match(html,/CoinGecko API documentation/);
  assert.match(html,/Download SVG/);
  const score=html.match(/source and timestamp/g);
  assert.equal(score.length,3);
  const report=await fetch(origin+'/d/demo-sol?format=markdown');
  assert.match(report.headers.get('content-disposition'),/attachment/);
  assert.match(await report.text(),/do not establish a cause/);
});
test('forensics supports demo only and exports actual totals',async()=>{
  const audit=await fetch(origin+'/forensic?wallet=demo-wallet');
  const auditHtml=await audit.text();
  assert.match(auditHtml,/\$50\.00 adverse/);
  assert.match(auditHtml,/3 of 4 sample fills priced; 1 excluded/);
  assert.match(auditHtml,/pool-ohlcv-contract-address/);
  const md=await fetch(origin+'/d/demo-wallet?format=markdown');
  const content=await md.text();
  assert.match(content,/\$4\.00 · 3\/4 priced/);
  assert.match(content,/1 excluded/);
  assert.match(content,/Unpriced; excluded/);
  assert.match(content,/2026-12-09T12:02:00\.000Z–2026-12-09T12:03:00\.000Z/);
  assert.match(content,/carried-forward zero-volume candles are not used/);
  assert.match(content,/no real wallet queried/);
});
test('live route freezes data for page and download, escapes token names',async()=>{
  const r=await fetch(origin+'/lookup?mint='+SOL);
  assert.match(r.url,/\/d\/v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{24}$/);
  assert.match(await r.text(),/&lt;b&gt;Mock&lt;\/b&gt;/);
  assert.match(await (await fetch(r.url+'?format=markdown')).text(),/\+100\.00%/);
  assert.equal(lookups,1);
  assert.equal((await fetch(origin+'/lookup?mint=not-a-mint')).status,400);
  assert.equal((await fetch(origin+'/d/live-missing')).status,404);
  assert.equal((await fetch(origin+'/api/coingecko/ping')).status,404);
  assert.equal((await fetch(origin+'/move/'+SOL,{method:'POST'})).status,405);
});
test('server adapter only connects to CoinGecko, caches, never uses unfinished closes',async()=>{
  const timestamp=Date.parse('2026-12-10T10:30:00Z');
  const good=Math.floor(timestamp/3_600_000)*3600-3600;
  const started=[];
  const fetcher=async (url,options)=>{
    started.push(url);
    assert.equal(new URL(url).hostname,'pro-api.coingecko.com');
    assert.equal(options.headers['x-cg-pro-api-key'],'fake-test-key');
    assert.equal(options.redirect,'error');
    return new Response(JSON.stringify(url.includes('ohlcv')?
      {meta:{base:{address:SOL}},data:{attributes:{ohlcv_list:[[good,12,12,12,12,1],[good+3600,999,999,999,999,1]]}}}:
      {data:{attributes:{address:SOL,symbol:'SOL',name:'SOL',price_usd:'123e-2',volume_usd:{h24:null},total_reserve_in_usd:''}}}));
  };
  const adapter=createCoinGecko({key:'fake-test-key',fetcher,clock:()=>timestamp});
  const [a,b]=await Promise.all([adapter.market(SOL),adapter.market(SOL)]);
  assert.deepEqual(a,b);
  assert.equal(started.length,2);
  assert.equal(a.asset.spot,1.23);
  assert.equal(a.asset.reserve,null);
  assert.equal(a.asset.volume,null);
  assert.deepEqual(a.pricePoints,[{time:(good+3600)*1000,price:12}]);
  assert.equal(JSON.stringify(a).includes('fake-test-key'),false);
  await adapter.market(SOL);
  assert.equal(started.length,2);
});
test('server adapter fails closed on no key, 429 and wrong token data', async()=>{
  await assert.rejects(createCoinGecko({}).market(SOL),{status:503});
  const rateLimited=createCoinGecko({key:'fake-test-key',fetcher:async()=>new Response('',{status:429})});
  await assert.rejects(rateLimited.market(SOL),{status:429});
  const mismatched=createCoinGecko({key:'fake-test-key',fetcher:async()=>new Response(JSON.stringify({data:{attributes:{address:USDC,ohlcv_list:[]}}}))});
  await assert.rejects(mismatched.market(SOL),{status:502});
});

test('cached in-progress bars do not become complete after crossing an hour without a refetch',async()=>{
  const cutoff=Date.parse('2026-12-09T13:00:00Z');
  const opening = cutoff/1000-3600;
  let stamp = cutoff-500;
  let fetches = 0;
  const bar=(time,price,volume=1)=>[time,price,price,price,price,volume];
  const token={data:{attributes:{address:SOL,price_usd:'0'}}};
  const chart=()=>({meta:{base:{address:SOL}},data:{attributes:{ohlcv_list:[
    bar(null,77), bar(opening-7200,55,0), bar(opening-3600,93), bar(opening-3600,93),
    bar(opening-10800,60), bar(opening-10800,70), bar(opening,stamp<cutoff?98:101),
  ]}}});
  const market=createCoinGecko({key:'fake-test-key',clock:()=>stamp,
    fetcher:async url=>{fetches++; return new Response(JSON.stringify(url.includes('ohlcv')?chart():token));}});
  const a=await market.market(SOL);
  assert.deepEqual(a.pricePoints,[{time:cutoff-3_600_000,price:93}]);
  assert.equal(a.asset.spot,null);
  stamp=cutoff+500;
  const b=await market.market(SOL);
  assert.deepEqual(b.pricePoints,a.pricePoints);
  assert.equal(fetches,2);
  assert.equal(b.chart.requestedAt,'2026-12-09T12:59:59.500Z');
  stamp=cutoff+60_000;
  const c=await market.market(SOL);
  assert.deepEqual(c.pricePoints,[{time:cutoff-3_600_000,price:93},{time:cutoff,price:101}]);
  assert.equal(fetches,4);
});
test('fails closed if returned chart mint metadata is absent',async()=>{
  const adapter=createCoinGecko({key:'fake-test-key',fetcher:async url=>new Response(JSON.stringify(url.includes('ohlcv')?
    {data:{attributes:{ohlcv_list:[]}}}:{data:{attributes:{address:SOL}}}))});
  await assert.rejects(adapter.market(SOL),{status:502});
});
test('reports tiny nonzero prices and marks chart gaps in the rendered digest',()=>{
  const demo=fixtureMarket(demoAssets[0]);
  const series=[{time:0,price:2.5e-13},{time:7_200_000,price:5e-13}];
  const change=movement(series);
  const html=movePage(demo,change,'/d/demo-sol');
  const report=moveMarkdown(demo,change);
  assert.match(html,/\$2\.50000e-13 to \$5\.00000e-13/);
  assert.match(report,/\$2\.50000e-13 → \$5\.00000e-13/);
  assert.doesNotMatch(html,/<polyline/);
  assert.match(html,/Chart gaps indicate missing eligible hours/);
});

const liveSig = '4Sd5cJ7SFLfKG3mTkeeMxk2hHSgmTpqGRNKGAw97rQFscVfYri4wvfdrDyPRxLEZ5nsaq8Mzj3KNgYCTGavaE5C1';
const sampleMint = 'G7vQWurMkMMm2dU3iZpXYFTHT9Biio4F4gZCrwFpKNwG';
const sampleWallet = 'GJvewfRjqTUPtx6WsBSUnaFbdgXwgXnWfpDyLm65T4YA';
const fillAtMs = Date.parse('2026-12-11T09:15:31.000Z');

function sampleUsdcSwapTx({blockTime = Math.floor(fillAtMs/1000), tokenDelta = -2658, usdcDelta = 159.840092} = {}) {
  return {
    blockTime,
    meta: {
      err: null,
      preTokenBalances: [
        {accountIndex:1,owner:sampleWallet,mint:sampleMint,uiTokenAmount:{uiAmountString:String(Math.abs(tokenDelta)),decimals:0}},
        {accountIndex:2,owner:sampleWallet,mint:USDC,uiTokenAmount:{uiAmountString:'0',decimals:6}},
      ],
      postTokenBalances: [
        {accountIndex:1,owner:sampleWallet,mint:sampleMint,uiTokenAmount:{uiAmountString:'0',decimals:0}},
        {accountIndex:2,owner:sampleWallet,mint:USDC,uiTokenAmount:{uiAmountString:String(usdcDelta),decimals:6}},
      ],
    },
    transaction: {message: {accountKeys: [{pubkey: sampleWallet, signer: true}]}},
  };
}

test('signatures are longer than pubkeys', () => {
  assert.equal(isSignature(liveSig), true);
  assert.equal(isSignature(SOL), false);
  assert.equal(isSignature('demo-wallet'), false);
});

test('extracts a fee-payer USDC sell and rejects non-swaps', () => {
  const ok = extractUsdcPairedFill(sampleUsdcSwapTx(), liveSig);
  assert.equal(ok.ok, true);
  assert.equal(ok.fill.side, 'sell');
  assert.equal(ok.fill.mint, sampleMint);
  assert.equal(ok.fill.units, 2658);
  assert.equal(ok.fill.valueUsd, 159.840092);
  assert.equal(ok.fill.time, fillAtMs);
  assert.equal(extractUsdcPairedFill(sampleUsdcSwapTx({tokenDelta: -10, usdcDelta: -1}), liveSig).ok, false);
  assert.equal(extractUsdcPairedFill(sampleUsdcSwapTx(), SOL).ok, false);
});

test('minute references request closed candles before the fill and never invent matches', async () => {
  const before = Math.floor(fillAtMs / 1000);
  const containingStart = Math.floor(before / 60) * 60;
  const closedStart = containingStart - 60;
  const started = [];
  const cg = createCoinGecko({
    key: 'fake-test-key',
    clock: () => fillAtMs + 60_000,
    fetcher: async (url) => {
      started.push(url);
      assert.match(url, new RegExp(minuteReferencePath(sampleMint, before).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      return new Response(JSON.stringify({
        meta: {base: {address: sampleMint, symbol: 'DEMO'}},
        data: {attributes: {ohlcv_list: [
          [containingStart, 0.07, 0.07, 0.07, 0.07, 9],
          [closedStart, 0.06, 0.06, 0.06, 0.06, 4],
        ]}},
      }));
    },
  });
  const refs = await cg.minuteReferences(sampleMint, fillAtMs);
  assert.equal(refs.symbol, 'DEMO');
  assert.equal(refs.candles.length, 1);
  assert.equal(refs.candles[0].price, 0.06);
  assert.equal(refs.candles[0].endMs, closedStart * 1000 + 60_000);
  await assert.rejects(createCoinGecko({}).minuteReferences(sampleMint, fillAtMs), {status: 503});
});

test('swap verifier fails closed without a CoinGecko key and matches when both sources are present', async () => {
  await assert.rejects(createSwapVerifier({cg: createCoinGecko({}), rpc: {getTransaction: async () => ({tx: sampleUsdcSwapTx(), source: {}})}})(liveSig), {status: 503});
  const closedStart = Math.floor(Math.floor(fillAtMs / 1000) / 60) * 60 - 60;
  const cg = createCoinGecko({
    key: 'fake-test-key',
    clock: () => fillAtMs + 120_000,
    fetcher: async () => new Response(JSON.stringify({
      meta: {base: {address: sampleMint, symbol: 'DEMO'}},
      data: {attributes: {ohlcv_list: [[closedStart, 0.06, 0.06, 0.06, 0.06, 4]]}},
    })),
  });
  const rpc = {
    getTransaction: async (signature) => ({
      tx: sampleUsdcSwapTx(),
      source: {kind: 'Solana RPC', endpoint: 'https://api.mainnet-beta.solana.com#getTransaction', documentation: 'https://solana.com/docs/rpc/http/gettransaction', asOf: '2026-12-11T09:16:00.000Z'},
    }),
  };
  const report = await createSwapVerifier({cg, rpc})(liveSig);
  assert.equal(report.mode, 'live');
  assert.equal(report.matched, true);
  assert.equal(report.result.priced, 1);
  assert.ok(report.result.rows[0].ref);
  const html = auditPage(report, '/d/live-swap-test');
  const md = auditMarkdown(report);
  assert.match(html, /LIVE SWAP \/ MATCHED/);
  assert.match(html, /\$0\.060135474793/);
  assert.match(html, /\$0\.36 favorable/);
  assert.match(md, /Matched closed candle: yes/);
  assert.match(md, new RegExp(liveSig));
  assert.equal(md.includes('fake-test-key'), false);
});

test('live forensic route freezes page and markdown from one verified swap', async () => {
  const closedStart = Math.floor(Math.floor(fillAtMs / 1000) / 60) * 60 - 60;
  const cg = {
    hasKey: true,
    market: async () => { throw new Error('market unused'); },
  };
  const verify = async (signature) => {
    assert.equal(signature, liveSig);
    const fill = extractUsdcPairedFill(sampleUsdcSwapTx(), signature).fill;
    fill.symbol = 'DEMO';
    const candles = normalizePoolCandles({
      mint: sampleMint, currency: 'usd', timeframe: 'minute', aggregate: 1,
      response: {meta: {base: {address: sampleMint}}, data: {attributes: {ohlcv_list: [[closedStart, 0.06, 0.06, 0.06, 0.06, 4]]}}},
      source: {kind: 'CoinGecko API', endpoint: '/x', documentation: 'https://docs.coingecko.com/demo/reference/pool-ohlcv-contract-address', asOf: '2026-12-11T09:16:00.000Z'},
    });
    const result = audit([fill], candles);
    return {
      mode: 'live', signature, wallet: fill.wallet, fill, result, matched: true,
      chain: {kind: 'Solana RPC', endpoint: 'rpc#getTransaction', documentation: 'https://solana.com/docs/rpc/http/gettransaction', asOf: '2026-12-11T09:16:00.000Z'},
      chart: candles[0].source,
    };
  };
  const local = makeServer({cg, rpc: {}, verify}).listen(0, '127.0.0.1');
  await once(local, 'listening');
  const base = 'http://127.0.0.1:' + local.address().port;
  try {
    const page = await fetch(base + '/forensic?signature=' + liveSig);
    assert.match(page.url, /\/d\/v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{24}$/);
    const html = await page.text();
    assert.match(html, /LIVE SWAP \/ MATCHED/);
    assert.match(html, /\$0\.06/);
    const md = await (await fetch(page.url + '?format=markdown')).text();
    assert.match(md, /Matched closed candle: yes/);
    assert.match(md, /0\.06/);
    assert.match(md, new RegExp(liveSig));
    const cfg = await (await fetch(base + '/v1/config')).json();
    assert.equal(cfg.hasCoinGeckoKey, true);
    assert.equal(cfg.liveSwapVerification, 'signature');
    const noKey = makeServer({
      cg: createCoinGecko({}),
      rpc: {},
      verify: createSwapVerifier({cg: createCoinGecko({}), rpc: {}}),
    }).listen(0, '127.0.0.1');
    await once(noKey, 'listening');
    try {
      const blocked = await fetch('http://127.0.0.1:' + noKey.address().port + '/forensic?signature=' + liveSig);
      assert.equal(blocked.status, 503);
      assert.match(await blocked.text(), /CoinGecko server credentials are not configured/);
    } finally {
      await new Promise(resolve => noKey.close(resolve));
    }
  } finally {
    await new Promise(resolve => local.close(resolve));
  }
});


// ---- Stateless permalinks, wallet forensic aggregation, shareable cards ----

async function listen(app) {
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  return {base: 'http://127.0.0.1:' + app.address().port, close: () => new Promise(resolve => app.close(resolve))};
}
const mockMarket = mint => ({mode:'live',asset:{mint,symbol:'BONK',display:'Bonk',volume:5,reserve:4,spot:2},
  pricePoints:[{time:Date.parse('2026-12-10T10:00:00Z'),price:1},{time:Date.parse('2026-12-10T11:00:00Z'),price:1.25}],
  token:{kind:'CoinGecko API',endpoint:marketPath(mint),asOf:'2026-12-10T12:00:00Z',documentation:'https://docs.coingecko.com/reference/token-data-contract-address'},
  chart:{kind:'CoinGecko API',endpoint:chartPath(mint),asOf:'2026-12-10T12:00:00Z',documentation:'https://docs.coingecko.com/reference/token-ohlcv-token-address'}});

test('permalinks are signed, tamper-evident and need no shared memory', () => {
  const a = createPermalinks('secret-a');
  const token = a.seal({v: 1, k: 'move', m: {x: 1}});
  assert.deepEqual(a.open(token), {v: 1, k: 'move', m: {x: 1}});
  assert.deepEqual(createPermalinks('secret-a').open(token), {v: 1, k: 'move', m: {x: 1}});
  assert.equal(createPermalinks('secret-b').open(token), null);
  const [p, body, mac] = token.split('.');
  assert.equal(a.open([p, body.slice(0, -2) + (body.endsWith('AA') ? 'BB' : 'AA'), mac].join('.')), null);
  assert.equal(a.open('live-0123456789abcdef01234567'), null);
});

test('a digest permalink renders on the first hit of a fresh (cold) instance, page and export match', async () => {
  let calls = 0;
  const warm = await listen(makeServer({linkSecret: 'shared', live: async mint => { calls++; return mockMarket(mint); }}));
  const cold = await listen(makeServer({linkSecret: 'shared', live: async () => { throw new Error('cold instance must not refetch'); }}));
  const other = await listen(makeServer({linkSecret: 'different', live: async mint => mockMarket(mint)}));
  try {
    const first = await fetch(warm.base + '/lookup?mint=' + SOL);
    assert.equal(first.status, 200);
    const path = new URL(first.url).pathname;
    const html = await (await fetch(cold.base + path)).text();
    assert.match(html, /\+25\.00%/);
    assert.match(html, /Data by CoinGecko API/);
    assert.match(html, /Download Shareable Card/);
    const md = await fetch(cold.base + path + '?format=markdown');
    assert.equal(md.status, 200);
    assert.match(await md.text(), /\+25\.00%/);
    const card = await fetch(cold.base + path + '?format=card');
    assert.equal(card.status, 200);
    assert.match(card.headers.get('content-type'), /image\/svg\+xml/);
    const svg = await card.text();
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1200" height="630"/);
    assert.match(svg, /\+25\.00%/);
    assert.match(svg, /Data by CoinGecko API/);
    assert.doesNotMatch(svg, /<script|<style|href=/);
    assert.equal(calls, 1);
    assert.equal((await fetch(other.base + path)).status, 404);
    const direct = await fetch(warm.base + '/lookup?mint=' + SOL + '&format=markdown');
    assert.match(direct.headers.get('content-disposition'), /attachment/);
  } finally {
    await warm.close(); await cold.close(); await other.close();
  }
});

const walletUnderTest = sampleWallet;
const sig = n => (String(n).repeat(88)).slice(0, 87) + 'A';
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
function walletTx({mint, tokenDelta, usdcDelta, blockTime, owner = walletUnderTest, feePayer = 'So11111111111111111111111111111111111111112'}) {
  const rows = (pre) => [
    {accountIndex: 1, owner, mint, uiTokenAmount: {uiAmountString: String(pre ? 1000 : 1000 + tokenDelta)}},
    {accountIndex: 2, owner, mint: USDC, uiTokenAmount: {uiAmountString: String(pre ? 500 : 500 + usdcDelta)}},
  ];
  return {blockTime, meta: {err: null, preTokenBalances: rows(true), postTokenBalances: rows(false)},
    transaction: {message: {accountKeys: [{pubkey: feePayer}]}}};
}
function walletMocks({cgFails = false} = {}) {
  const t0 = Date.parse('2026-12-11T09:15:30Z') / 1000;
  const txs = {
    [sig(1)]: walletTx({mint: sampleMint, tokenDelta: 100, usdcDelta: -10.1, blockTime: t0}),          // buy at 0.101 vs 0.1 → +100 bps adverse
    [sig(2)]: walletTx({mint: sampleMint, tokenDelta: -50, usdcDelta: 5.1, blockTime: t0 - 600}),      // sell at 0.102 vs 0.1 → favorable
    [sig(3)]: walletTx({mint: BONK, tokenDelta: 10, usdcDelta: -1, blockTime: t0 - 1200}),             // no candle → unpriced
    [sig(4)]: walletTx({mint: sampleMint, tokenDelta: 5, usdcDelta: 1, blockTime: t0 - 1800}),         // same direction → skipped
  };
  const rpc = {
    getSignaturesForAddress: async (address, {limit, before}) => {
      assert.equal(address, walletUnderTest);
      assert.equal(limit, 10);
      return {signatures: [sig(1), sig(2), sig(3), sig(4), sig(5)].map((s, i) => ({signature: s, failed: i === 4, blockTime: null})),
        source: {kind: 'Solana RPC', endpoint: 'rpc#getSignaturesForAddress', documentation: 'https://solana.com/docs/rpc/http/getsignaturesforaddress', asOf: '2026-12-11T10:00:00.000Z'}};
    },
    getTransaction: async s => ({tx: txs[s], source: {}}),
  };
  const cg = {
    hasKey: true,
    minuteReferences: async (mint, beforeMs) => {
      if (cgFails || mint === BONK) return {candles: [], source: {kind: 'CoinGecko API', endpoint: '/x', documentation: 'd', asOf: 'now'}};
      const closeStart = Math.floor(beforeMs / 60_000) * 60 - 60;
      const candles = normalizePoolCandles({mint, currency: 'usd', timeframe: 'minute', aggregate: 1,
        response: {meta: {base: {address: mint}}, data: {attributes: {ohlcv_list: [[closeStart, 0.1, 0.1, 0.1, 0.1, 9], [closeStart + 60, 0.5, 0.5, 0.5, 0.5, 9]]}}},
        source: {kind: 'CoinGecko API', endpoint: minuteReferencePath(mint, Math.floor(beforeMs / 1000)), documentation: 'd', asOf: '2026-12-11T10:00:01.000Z'}});
      return {candles, symbol: 'DEMO', source: candles[0].source};
    },
  };
  return {rpc, cg};
}

test('combineAudits and walletSummary aggregate priced rows only, weighting bps by reference notional', () => {
  const a = audit([{...exampleFill}], normalize([minute(1, 100)]));
  const b = audit([{...exampleFill, side: 'sell', units: 1, valueUsd: 103}], normalize([minute(1, 100)]));
  const c = audit([{...exampleFill, units: 1, valueUsd: 1}], []);
  const s = walletSummary(combineAudits([a, b, c]));
  assert.equal(s.swaps, 3);
  assert.equal(s.matched, 2);
  assert.equal(s.unpriced, 1);
  assert.equal(s.adverseUsd, 4);
  assert.equal(s.favorableUsd, 3);
  assert.equal(s.netUsd, 1);
  assert.equal(s.referenceNotionalUsd, 300);
  assert.equal(s.netBps, 1 / 300 * 10_000);
  assert.equal(walletSummary(combineAudits([c])).netBps, null);
});

test('wallet scan prices USDC swaps against closed candles, keeps unpriced honest, skips non-swaps', async () => {
  const {rpc, cg} = walletMocks();
  const report = await createWalletScanner({cg, rpc, clock: () => Date.parse('2026-12-11T10:00:02Z')})(walletUnderTest);
  const s = walletSummary(report.result);
  assert.equal(report.scanned, 5);
  assert.equal(s.swaps, 3);
  assert.equal(s.matched, 2);
  assert.equal(s.unpriced, 1);
  assert.equal(report.skipped.length, 2);
  assert.deepEqual(report.skipped.map(k => k.reason).sort(), ['failed_or_missing_tx', 'not_a_usdc_swap']);
  assert.ok(Math.abs(s.adverseUsd - 0.1) < 1e-9);
  assert.ok(Math.abs(s.favorableUsd - 0.1) < 1e-9);
  const unpriced = report.entries.find(e => !e.row.ref);
  assert.equal(unpriced.row.disadvantage, null);
  assert.match(unpriced.reason, /No traded CoinGecko minute candle/);
  const md = walletMarkdown(report);
  assert.match(md, /USDC- or SOL-paired swaps: 3/);
  assert.match(md, /Matched to a closed candle: 2/);
  assert.match(md, /Unpriced: No traded CoinGecko/);
  assert.match(md, /Data by CoinGecko API/);
  const html = walletPage(report, '/d/x');
  assert.match(html, /LIVE WALLET SCAN \/ 2\/3 MATCHED/);
  assert.match(html, /Download Shareable Card/);
  assert.match(walletCard(report), /Data by CoinGecko API/);
  await assert.rejects(createWalletScanner({cg: createCoinGecko({}), rpc})(walletUnderTest), {status: 503});
});

test('wallet scan route seals the digest; a cold instance renders identical page, Markdown and card', async () => {
  const {rpc, cg} = walletMocks();
  const warm = await listen(makeServer({cg, rpc, linkSecret: 'shared'}));
  const cold = await listen(makeServer({cg: {hasKey: true}, rpc: {}, linkSecret: 'shared'}));
  try {
    const res = await fetch(warm.base + '/forensic?wallet=' + walletUnderTest);
    assert.equal(res.status, 200);
    const path = new URL(res.url).pathname;
    const warmHtml = await res.text();
    const coldHtml = await (await fetch(cold.base + path)).text();
    assert.equal(coldHtml, warmHtml);
    assert.match(coldHtml, /\$0\.10 adverse across 2 swaps/);
    const md = await (await fetch(cold.base + path + '?format=markdown')).text();
    assert.match(md, /Adverse execution: \$0\.10 /);
    const card = await (await fetch(cold.base + path + '?format=card')).text();
    assert.match(card, /WALLET HIDDEN-SLIPPAGE DIGEST/);
    assert.match(card, /Data by CoinGecko API/);
    assert.equal((await fetch(warm.base + '/forensic?wallet=' + walletUnderTest + '&before=bad')).status, 400);
  } finally {
    await warm.close(); await cold.close();
  }
});

test('move card renders headline, attribution and fixture label', () => {
  const demo = fixtureMarket(demoAssets[0]);
  const svg = moveCard(demo, movement(demo.pricePoints));
  assert.match(svg, /\+7\.89%/);
  assert.match(svg, /ILLUSTRATIVE FIXTURE/);
  assert.match(svg, /Data by CoinGecko API/);
});
