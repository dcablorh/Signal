import test from 'node:test';
import assert from 'node:assert/strict';
import { extractUsdcPairedFill, valueSolLeg, valueQuoteLeg } from '../lib/swap-verify.js';
import { createSolanaRpc } from '../lib/solana.js';
import { createCoinGecko } from '../lib/coingecko.js';
import { usdPerToken } from '../lib/pool-reference.js';

const wallet = 'CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH';
const JTO = 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL';
const SOL = 'So11111111111111111111111111111111111111112';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const sig = '4PDdhBdrqkC3ed2A9BFNMr5CGQZ51vVioM7k9soG7VXoqb2VzF4xFMVrfwot6aTrPXceKRFE3Zjyaahx9xGoZxhx';
const bal = (i, mint, amount) => ({ accountIndex: i, mint, owner: wallet, uiTokenAmount: { uiAmountString: String(amount) } });

test('SOL-paired buy: native SOL spent is the quote leg, with the fee added back and new token-account rent netted out', () => {
  const tx = {
    blockTime: 1_797_000_000,
    meta: { err: null, fee: 5000, preBalances: [2_000_000_000, 0], postBalances: [2_000_000_000 - 500_000_000 - 5000 - 2_039_280, 2_039_280],
      preTokenBalances: [], postTokenBalances: [bal(1, JTO, 100)] },
    transaction: { message: { accountKeys: [{ pubkey: wallet }, { pubkey: 'Ata1111111111111111111111111111111111111111' }] } },
  };
  const out = extractUsdcPairedFill(tx, sig);
  assert.equal(out.ok, true);
  assert.equal(out.fill.side, 'buy');
  assert.equal(out.fill.units, 100);
  assert.equal(out.fill.quote.mint, SOL);
  assert.ok(Math.abs(out.fill.quote.units - 0.5) < 1e-9);
  assert.equal(out.fill.valueUsd, null);
});

test('Wrapped SOL counts as the SOL leg; two non-SOL tokens stay excluded', () => {
  const base = { blockTime: 1_797_000_000, transaction: { message: { accountKeys: [{ pubkey: wallet }] } } };
  const sell = extractUsdcPairedFill({ ...base, meta: { err: null, fee: 5000, preBalances: [1e9], postBalances: [1e9 - 5000],
    preTokenBalances: [bal(1, JTO, 50), bal(2, SOL, 0)], postTokenBalances: [bal(1, JTO, 0), bal(2, SOL, 0.25)] } }, sig);
  assert.equal(sell.ok, true);
  assert.equal(sell.fill.side, 'sell');
  assert.ok(Math.abs(sell.fill.quote.units - 0.25) < 1e-9);
  const two = extractUsdcPairedFill({ ...base, meta: { err: null, fee: 5000, preBalances: [1e9], postBalances: [0.5e9],
    preTokenBalances: [bal(1, JTO, 0), bal(2, 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', 0)], postTokenBalances: [bal(1, JTO, 5), bal(2, 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', 9)] } }, sig);
  assert.equal(two.ok, false);
  assert.equal(two.reason, 'ambiguous_token_leg');
});

test('SOL leg is valued only from a SOL candle that closed within 180 s before the fill', async () => {
  const time = 1_797_000_000_000;
  const cg = { minuteReferences: async () => ({ candles: [{ mint: SOL, unit: usdPerToken, startMs: time - 120_000, endMs: time - 60_000, price: 150, volume: 10 }], source: { kind: 'test' } }) };
  const fill = { side: 'buy', units: 100, time, mint: JTO, priceUnit: usdPerToken, valueUsd: null, quote: { mint: SOL, units: 0.5 } };
  assert.ok(await valueSolLeg(cg, fill));
  assert.equal(fill.valueUsd, 75);
  assert.equal(fill.quote.price, 150);
  const stale = { minuteReferences: async () => ({ candles: [{ mint: SOL, unit: usdPerToken, startMs: time - 900_000, endMs: time - 840_000, price: 150, volume: 10 }] }) };
  assert.equal(await valueSolLeg(stale, { ...fill, valueUsd: null }), null);
});

test('Solana RPC fails over from rate-limited endpoints to one that answers', async () => {
  const seen = [];
  const fetcher = async (url) => {
    seen.push(url);
    if (!url.includes('api.mainnet.solana.com')) return new Response('busy', { status: 429, headers: { 'retry-after': '0' } });
    return Response.json({ jsonrpc: '2.0', id: 1, result: [] });
  };
  const rpc = createSolanaRpc({ fetcher });
  const out = await rpc.getSignaturesForAddress(wallet, { limit: 10 });
  assert.deepEqual(out.signatures, []);
  assert.ok(new Set(seen).size >= 2);
});

test('A full page from the fast public node is used without waiting for the slow official endpoints', async () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({ signature: sig.slice(0, -2) + String.fromCharCode(97 + i), blockTime: 1_797_000_000 - i, err: null }));
  const seen = [];
  const fetcher = async (url, init) => {
    seen.push(url);
    if (url.includes('publicnode')) return Response.json({ jsonrpc: '2.0', id: 1, result: rows });
    return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))));
  };
  const started = Date.now();
  const out = await createSolanaRpc({ fetcher }).getSignaturesForAddress(wallet, { limit: 10 });
  assert.equal(out.signatures.length, 10);
  assert.equal(out.partial, false);
  assert.ok(Date.now() - started < 2000);
});

test('A short fast page is replaced by the complete official page when it arrives in time', async () => {
  const rows = n => Array.from({ length: n }, (_, i) => ({ signature: sig.slice(0, -2) + String.fromCharCode(97 + i), blockTime: 1_797_000_000 - i, err: null }));
  const fetcher = async (url) => Response.json({ jsonrpc: '2.0', id: 1, result: url.includes('publicnode') ? rows(2) : rows(10) });
  const out = await createSolanaRpc({ fetcher }).getSignaturesForAddress(wallet, { limit: 10 });
  assert.equal(out.signatures.length, 10);
  assert.equal(out.partial, false);
});

test('SOL <-> USDC swaps price the native SOL leg against USDC instead of being skipped', () => {
  const tx = {
    blockTime: 1_797_000_000,
    meta: { err: null, fee: 5000, preBalances: [60e9], postBalances: [60e9 - 49.5e9 - 5000],
      preTokenBalances: [bal(1, USDC_MINT, 0)], postTokenBalances: [bal(1, USDC_MINT, 2842.5)] },
    transaction: { message: { accountKeys: [{ pubkey: wallet }, { pubkey: 'Ata1111111111111111111111111111111111111111' }] } },
  };
  const out = extractUsdcPairedFill(tx, sig, { owner: wallet });
  assert.equal(out.ok, true);
  assert.equal(out.fill.mint, SOL);
  assert.equal(out.fill.side, 'sell');
  assert.ok(Math.abs(out.fill.units - 49.5) < 1e-9);
  assert.equal(out.fill.valueUsd, 2842.5);
});

test('Token-for-token swaps use USDT (or the token sold) as the quote leg; plain transfers get specific skip reasons', () => {
  const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
  const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
  const base = { blockTime: 1_797_000_000, transaction: { message: { accountKeys: [{ pubkey: wallet }] } } };
  const meta = (pre, post) => ({ err: null, fee: 5000, preBalances: [1e9], postBalances: [1e9 - 5000], preTokenBalances: pre, postTokenBalances: post });
  const usdt = extractUsdcPairedFill({ ...base, meta: meta([bal(1, JTO, 0), bal(2, USDT, 100)], [bal(1, JTO, 600), bal(2, USDT, 0)]) }, sig);
  assert.equal(usdt.ok, true);
  assert.equal(usdt.fill.mint, JTO);
  assert.equal(usdt.fill.side, 'buy');
  assert.equal(usdt.fill.quote.mint, USDT);
  assert.equal(usdt.fill.quote.units, 100);
  const sold = extractUsdcPairedFill({ ...base, meta: meta([bal(1, JTO, 10), bal(2, BONK, 0)], [bal(1, JTO, 0), bal(2, BONK, 1e6)]) }, sig);
  assert.equal(sold.ok, true);
  assert.equal(sold.fill.mint, BONK);
  assert.equal(sold.fill.quote.mint, JTO);
  const transfer = extractUsdcPairedFill({ ...base, meta: meta([bal(1, JTO, 10)], [bal(1, JTO, 0)]) }, sig);
  assert.equal(transfer.reason, 'single_token_transfer');
  const nothing = extractUsdcPairedFill({ ...base, meta: meta([], []) }, sig);
  assert.equal(nothing.reason, 'no_balance_change');
  const solOnly = extractUsdcPairedFill({ ...base, meta: { ...meta([], []), postBalances: [0.5e9] } }, sig);
  assert.equal(solOnly.reason, 'sol_transfer_only');
});

test('A non-SOL quote leg is valued from its own minute candle and survives the report codec', async () => {
  const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
  const time = 1_797_000_000_000;
  const cg = { minuteReferences: async mint => ({ candles: [{ mint, unit: usdPerToken, startMs: time - 120_000, endMs: time - 60_000, price: 0.999, volume: 10 }], source: { kind: 'test' }, symbol: 'USDT' }) };
  const fill = { side: 'buy', units: 600, time, mint: JTO, priceUnit: usdPerToken, valueUsd: null, quote: { mint: USDT, symbol: 'USDT', units: 100 } };
  assert.ok(await valueQuoteLeg(cg, fill));
  assert.ok(Math.abs(fill.valueUsd - 99.9) < 1e-9);
  assert.equal(fill.quote.symbol, 'USDT');
});

test('Minute candles fall back to a USDC/USDT/SOL pool when the top pool is a spoofed pair with no trades', async () => {
  const time = 1_797_000_000_000, sec = time / 1000;
  const USDC_ID = 'solana_EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  const fetcher = async url => {
    const u = String(url);
    if (u.includes('/tokens/' + SOL + '/ohlcv/minute')) return Response.json({ meta: { base: { address: SOL, symbol: 'SOL' }, quote: { address: 'G2NsNu3SC5biCWqviBfFMbWycvGHSwu8jwY4LEU7nEty' } }, data: { attributes: { ohlcv_list: [] } } });
    if (u.includes('/tokens/' + SOL + '/pools')) return Response.json({ data: [
      { attributes: { address: 'A7M5wtZHfAPfmcWZBuUUYknq4uxpNFxZCsBV5hjyvff4', reserve_in_usd: '1063538731' }, relationships: { base_token: { data: { id: 'solana_G2NsNu3SC5biCWqviBfFMbWycvGHSwu8jwY4LEU7nEty' } }, quote_token: { data: { id: 'solana_' + SOL } } } },
      { attributes: { address: 'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE', reserve_in_usd: '13938635' }, relationships: { base_token: { data: { id: 'solana_' + SOL } }, quote_token: { data: { id: USDC_ID } } } },
    ] });
    if (u.includes('/pools/Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE/ohlcv/minute')) return Response.json({ meta: { base: { address: SOL, symbol: 'SOL' } }, data: { attributes: { ohlcv_list: [[sec - 120, 57.5, 57.6, 57.4, 57.52, 1000]] } } });
    return new Response('not found', { status: 404 });
  };
  const cg = createCoinGecko({ key: 'test-key', fetcher, clock: () => time + 1000 });
  const out = await cg.minuteReferences(SOL, time);
  assert.equal(out.candles.length, 1);
  assert.equal(out.candles[0].price, 57.52);
  assert.match(out.source.endpoint, /pools\/Czfq3x/);
});
