import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from '../server.js';
import { chartPath, marketPath, SOL, USDC, audit, demoFills, demoReferences, fixtureMarket, demoAssets, isPubkey, movement } from '../lib/domain.js';
import {moveMarkdown, movePage} from '../lib/presentation.js';
import { createCoinGecko } from '../lib/coingecko.js';
import { normalizePoolCandles, selectClosedReference, usdPerToken } from '../lib/pool-reference.js';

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
  server=makeServer({live:async mint=>{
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
  assert.match(await page.text(),/Why did it move/);
  const asset=await fetch(origin+'/lookup?mint=SOL');
  assert.match(asset.url,/\/d\/demo-sol$/);
  const html=await asset.text();
  assert.match(html,/\+7\.89%/);
  assert.match(html,/Simulated market figures/);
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
  assert.equal((await fetch(origin+'/forensic?wallet='+SOL)).status,501);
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
  assert.match(r.url,/\/d\/live-[a-f0-9]{24}$/);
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
  const [a,b]=await Promise.all([adapter(SOL),adapter(SOL)]);
  assert.deepEqual(a,b);
  assert.equal(started.length,2);
  assert.equal(a.asset.spot,1.23);
  assert.equal(a.asset.reserve,null);
  assert.equal(a.asset.volume,null);
  assert.deepEqual(a.pricePoints,[{time:(good+3600)*1000,price:12}]);
  assert.equal(JSON.stringify(a).includes('fake-test-key'),false);
  await adapter(SOL);
  assert.equal(started.length,2);
});
test('server adapter fails closed on no key, 429 and wrong token data', async()=>{
  await assert.rejects(createCoinGecko({})(SOL),{status:503});
  const rateLimited=createCoinGecko({key:'fake-test-key',fetcher:async()=>new Response('',{status:429})});
  await assert.rejects(rateLimited(SOL),{status:429});
  const mismatched=createCoinGecko({key:'fake-test-key',fetcher:async()=>new Response(JSON.stringify({data:{attributes:{address:USDC,ohlcv_list:[]}}}))});
  await assert.rejects(mismatched(SOL),{status:502});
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
  const a=await market(SOL);
  assert.deepEqual(a.pricePoints,[{time:cutoff-3_600_000,price:93}]);
  assert.equal(a.asset.spot,null);
  stamp=cutoff+500;
  const b=await market(SOL);
  assert.deepEqual(b.pricePoints,a.pricePoints);
  assert.equal(fetches,2);
  assert.equal(b.chart.requestedAt,'2026-12-09T12:59:59.500Z');
  stamp=cutoff+60_000;
  const c=await market(SOL);
  assert.deepEqual(c.pricePoints,[{time:cutoff-3_600_000,price:93},{time:cutoff,price:101}]);
  assert.equal(fetches,4);
});
test('fails closed if returned chart mint metadata is absent',async()=>{
  const adapter=createCoinGecko({key:'fake-test-key',fetcher:async url=>new Response(JSON.stringify(url.includes('ohlcv')?
    {data:{attributes:{ohlcv_list:[]}}}:{data:{attributes:{address:SOL}}}))});
  await assert.rejects(adapter(SOL),{status:502});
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
