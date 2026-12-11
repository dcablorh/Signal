import { audit, isPubkey, USDC } from './domain.js';
import { usdPerToken } from './pool-reference.js';
import { UpstreamError } from './coingecko.js';
import { isSignature, RpcError } from './solana.js';

function uiAmount(balance) {
  const ui = balance?.uiTokenAmount;
  if (!ui) return null;
  if (typeof ui.uiAmountString === 'string' && /^-?\d+(?:\.\d+)?(?:e[-+]?\d+)?$/i.test(ui.uiAmountString)) {
    const n = Number(ui.uiAmountString);
    return Number.isFinite(n) ? n : null;
  }
  if (typeof ui.uiAmount === 'number' && Number.isFinite(ui.uiAmount)) return ui.uiAmount;
  return null;
}

function feePayerOf(tx) {
  const key = tx?.transaction?.message?.accountKeys?.[0];
  if (typeof key === 'string') return key;
  return typeof key?.pubkey === 'string' ? key.pubkey : null;
}

/**
 * Extract one fee-payer USDC↔token fill from a confirmed parsed transaction.
 * Only opposite-direction USDC + single other mint deltas qualify; otherwise unpriced / rejected.
 */
export function extractUsdcPairedFill(tx, signature) {
  if (!isSignature(signature)) return { ok: false, reason: 'invalid_signature' };
  if (!tx || tx.meta?.err) return { ok: false, reason: 'failed_or_missing_tx' };
  if (!Number.isSafeInteger(tx.blockTime) || tx.blockTime <= 0) {
    return { ok: false, reason: 'missing_block_time' };
  }
  const wallet = feePayerOf(tx);
  if (!isPubkey(wallet)) return { ok: false, reason: 'missing_fee_payer' };

  const byIndex = new Map();
  for (const row of tx.meta.preTokenBalances || []) {
    byIndex.set(row.accountIndex, { ...(byIndex.get(row.accountIndex) || {}), pre: row });
  }
  for (const row of tx.meta.postTokenBalances || []) {
    byIndex.set(row.accountIndex, { ...(byIndex.get(row.accountIndex) || {}), post: row });
  }

  const deltas = new Map();
  for (const { pre, post } of byIndex.values()) {
    const row = post || pre;
    if (row?.owner !== wallet || typeof row.mint !== 'string') continue;
    const before = pre ? uiAmount(pre) : 0;
    const after = post ? uiAmount(post) : 0;
    if (before === null || after === null) return { ok: false, reason: 'unreadable_token_amount' };
    const delta = after - before;
    if (Math.abs(delta) < 1e-12) continue;
    deltas.set(row.mint, (deltas.get(row.mint) || 0) + delta);
  }

  if (!deltas.has(USDC)) return { ok: false, reason: 'no_usdc_leg' };
  const others = [...deltas.entries()].filter(([mint, delta]) => mint !== USDC && Math.abs(delta) > 0);
  if (others.length !== 1) return { ok: false, reason: 'ambiguous_token_leg' };
  const [mint, tokenDelta] = others[0];
  const usdcDelta = deltas.get(USDC);
  if (!isPubkey(mint) || tokenDelta * usdcDelta >= 0) return { ok: false, reason: 'not_a_usdc_swap' };
  const units = Math.abs(tokenDelta);
  const valueUsd = Math.abs(usdcDelta);
  if (!(units > 0) || !(valueUsd > 0)) return { ok: false, reason: 'non_positive_amounts' };

  return {
    ok: true,
    fill: {
      id: signature.slice(0, 8),
      signature,
      wallet,
      mint,
      symbol: mint.slice(0, 4),
      priceUnit: usdPerToken,
      side: tokenDelta > 0 ? 'buy' : 'sell',
      units,
      valueUsd,
      time: tx.blockTime * 1000,
    },
  };
}

const reasonMessage = {
  invalid_signature: 'Enter a valid Solana transaction signature.',
  failed_or_missing_tx: 'That transaction failed or could not be loaded.',
  missing_block_time: 'Solana did not provide a block time for this transaction.',
  missing_fee_payer: 'Could not identify the fee payer for this transaction.',
  unreadable_token_amount: 'Token balance amounts in this transaction were not readable.',
  no_usdc_leg: 'Live verification needs a fee-payer USDC leg on this swap. This transaction had none.',
  ambiguous_token_leg: 'Live verification needs exactly one non-USDC mint changing for the fee payer.',
  not_a_usdc_swap: 'Fee-payer USDC and token deltas were not opposite directions, so this is not treated as a swap fill.',
  non_positive_amounts: 'Swap amounts must be positive.',
};

export function createSwapVerifier({ cg, rpc } = {}) {
  return async function verifySwap(signature) {
    if (!isSignature(signature)) throw new RpcError(400, reasonMessage.invalid_signature);
    if (!cg?.hasKey) {
      throw new UpstreamError(503, 'CoinGecko server credentials are not configured. Live swap verification is unavailable.');
    }
    if (!rpc) throw new RpcError(503, 'Solana RPC is not configured. Live swap verification is unavailable.');

    const { tx, source: chainSource } = await rpc.getTransaction(signature);
    const extracted = extractUsdcPairedFill(tx, signature);
    if (!extracted.ok) {
      throw new RpcError(422, reasonMessage[extracted.reason] || 'This transaction could not be verified as a USDC-paired swap.');
    }

    const { fill } = extracted;
    const { candles, source: chartSource, symbol } = await cg.minuteReferences(fill.mint, fill.time);
    if (typeof symbol === 'string' && symbol) fill.symbol = symbol.slice(0, 12);

    const result = audit([fill], candles);
    const row = result.rows[0];
    return {
      mode: 'live',
      signature,
      wallet: fill.wallet,
      fill,
      result,
      matched: Boolean(row?.ref),
      chain: chainSource,
      chart: chartSource,
    };
  };
}
