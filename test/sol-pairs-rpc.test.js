import test from 'node:test';
import assert from 'node:assert/strict';
import { extractUsdcPairedFill, valueSolLeg } from '../lib/swap-verify.js';
import { createSolanaRpc } from '../lib/solana.js';
import { usdPerToken } from '../lib/pool-reference.js';

const wallet = 'CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH';
const JTO = 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL';
const SOL = 'So11111111111111111111111111111111111111112';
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

test('Solana RPC retries 429s and fails over to the second official endpoint', async () => {
  const seen = [];
  const fetcher = async (url) => {
    seen.push(url);
    if (seen.length < 3) return new Response('busy', { status: 429, headers: { 'retry-after': '0' } });
    return Response.json({ jsonrpc: '2.0', id: 1, result: [] });
  };
  const rpc = createSolanaRpc({ fetcher });
  const out = await rpc.getSignaturesForAddress(wallet, { limit: 10 });
  assert.deepEqual(out.signatures, []);
  assert.equal(seen.length, 3);
  assert.notEqual(seen[0], seen[1]);
});
