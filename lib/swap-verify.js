import { audit, isPubkey, SOL, USDC } from './domain.js';

const TOKEN_ACCOUNT_RENT_LAMPORTS = 2_039_280;
/** Wallet's native SOL change in this tx with the network fee added back and token-account rent netted out (tips stay in). */
function nativeSolDelta(tx, wallet, rentAccounts) {
  const keys = tx?.transaction?.message?.accountKeys ?? [];
  const i = keys.findIndex(k => (typeof k === 'string' ? k : k?.pubkey) === wallet);
  if (i < 0) return null;
  const pre = tx.meta?.preBalances?.[i], post = tx.meta?.postBalances?.[i];
  if (!Number.isFinite(pre) || !Number.isFinite(post)) return null;
  let lamports = post - pre + rentAccounts * TOKEN_ACCOUNT_RENT_LAMPORTS;
  if (i === 0) lamports += Number(tx.meta.fee) || 0;
  return lamports / 1e9;
}

/** Value the quote leg (SOL, USDT or another token) with the last CoinGecko minute candle for that mint that closed within 180 s before the fill. */
export async function valueQuoteLeg(cg, fill) {
  const qm = fill.quote.mint;
  const { candles, source, symbol } = await cg.minuteReferences(qm, fill.time);
  const ref = audit([{ ...fill, mint: qm, units: 1, valueUsd: 1 }], candles).rows[0].ref;
  if (!ref) return null;
  fill.valueUsd = fill.quote.units * ref.price;
  fill.quote = { ...fill.quote, ...(qm !== SOL && typeof symbol === 'string' && symbol ? { symbol: symbol.slice(0, 12) } : {}), price: ref.price, endMs: ref.endMs };
  return source;
}
/** Kept for callers and tests that value SOL legs. */
export const valueSolLeg = valueQuoteLeg;

const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
/** When neither leg is USDC or SOL, prefer these as the quote leg (stablecoins first, then liquid staking SOL and majors). */
const QUOTE_PREFERENCE = [
  [USDT, 'USDT'],
  ['2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo', 'PYUSD'],
  ['USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA', 'USDS'],
  ['J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn', 'JitoSOL'],
  ['mSoLzYCxHdYgdzU16g5QSh3i5K3z3KkK7jK3QZ1sD1W', 'mSOL'],
  ['jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v', 'JupSOL'],
  ['bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1', 'bSOL'],
  ['JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', 'JUP'],
];
/** Below this net native SOL move (fees and tips aside), a two-token trade is treated as token-for-token. */
const SOL_NOISE = 0.005;
import { usdPerToken } from './pool-reference.js';
import { UpstreamError } from './coingecko.js';
import { isSignature, RpcError } from './solana.js';
import { walletReport } from './report-codec.js';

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
export function extractUsdcPairedFill(tx, signature, { owner } = {}) {
  if (!isSignature(signature)) return { ok: false, reason: 'invalid_signature' };
  if (!tx || tx.meta?.err) return { ok: false, reason: 'failed_or_missing_tx' };
  if (!Number.isSafeInteger(tx.blockTime) || tx.blockTime <= 0) {
    return { ok: false, reason: 'missing_block_time' };
  }
  const wallet = owner ?? feePayerOf(tx);
  if (!isPubkey(wallet)) return { ok: false, reason: 'missing_fee_payer' };

  const byIndex = new Map();
  for (const row of tx.meta.preTokenBalances || []) {
    byIndex.set(row.accountIndex, { ...(byIndex.get(row.accountIndex) || {}), pre: row });
  }
  for (const row of tx.meta.postTokenBalances || []) {
    byIndex.set(row.accountIndex, { ...(byIndex.get(row.accountIndex) || {}), post: row });
  }

  const deltas = new Map();
  let rentAccounts = 0;
  for (const { pre, post } of byIndex.values()) {
    const row = post || pre;
    if (row?.owner !== wallet || typeof row.mint !== 'string') continue;
    if (post && !pre) rentAccounts++;
    if (pre && !post) rentAccounts--;
    const before = pre ? uiAmount(pre) : 0;
    const after = post ? uiAmount(post) : 0;
    if (before === null || after === null) return { ok: false, reason: 'unreadable_token_amount' };
    const delta = after - before;
    if (Math.abs(delta) < 1e-12) continue;
    deltas.set(row.mint, (deltas.get(row.mint) || 0) + delta);
  }

  if (!deltas.has(USDC)) {
    // SOL-paired (native or wrapped) swaps, including multi-hop routes: only the wallet's net deltas count.
    const native = nativeSolDelta(tx, wallet, rentAccounts);
    if (native === null) return { ok: false, reason: 'no_usdc_leg' };
    const sol = native + (deltas.get(SOL) || 0);
    const rest = [...deltas.entries()].filter(([mint, delta]) => mint !== SOL && Math.abs(delta) > 0);
    if (rest.length === 2 && Math.abs(sol) < SOL_NOISE && rest[0][1] * rest[1][1] < 0) {
      // Token-for-token swap: value it through the quote leg's own CoinGecko minute candle.
      const pref = mint => { const i = QUOTE_PREFERENCE.findIndex(([m]) => m === mint); return i < 0 ? Infinity : i; };
      const sorted = [...rest].sort((x, y) => (pref(x[0]) - pref(y[0])) || (x[1] - y[1])); // preferred quote first, else the token sold
      const [[quoteMint, quoteDelta], [mint, tokenDelta]] = sorted;
      if (!isPubkey(mint) || !isPubkey(quoteMint)) return { ok: false, reason: 'ambiguous_token_leg' };
      const known = QUOTE_PREFERENCE.find(([m]) => m === quoteMint);
      return {
        ok: true,
        fill: {
          id: signature.slice(0, 8), signature, wallet, mint, symbol: mint.slice(0, 4), priceUnit: usdPerToken,
          side: tokenDelta > 0 ? 'buy' : 'sell', units: Math.abs(tokenDelta), valueUsd: null, time: tx.blockTime * 1000,
          quote: { mint: quoteMint, symbol: known ? known[1] : quoteMint.slice(0, 4), units: Math.abs(quoteDelta) },
        },
      };
    }
    if (Math.abs(sol) < 1e-4) return { ok: false, reason: rest.length === 0 ? 'no_balance_change' : rest.length === 1 ? 'single_token_transfer' : 'ambiguous_token_leg' };
    if (rest.length === 0) return { ok: false, reason: 'sol_transfer_only' };
    if (rest.length !== 1) return { ok: false, reason: 'ambiguous_token_leg' };
    const [mint, tokenDelta] = rest[0];
    if (!isPubkey(mint) || tokenDelta * sol >= 0) return { ok: false, reason: 'not_a_usdc_swap' };
    return {
      ok: true,
      fill: {
        id: signature.slice(0, 8), signature, wallet, mint, symbol: mint.slice(0, 4), priceUnit: usdPerToken,
        side: tokenDelta > 0 ? 'buy' : 'sell', units: Math.abs(tokenDelta), valueUsd: null, time: tx.blockTime * 1000,
        quote: { mint: SOL, symbol: 'SOL', units: Math.abs(sol) },
      },
    };
  }
  const others = [...deltas.entries()].filter(([mint, delta]) => mint !== USDC && Math.abs(delta) > 0);
  if (others.length === 0) {
    // SOL <-> USDC: the SOL side is native lamports (temporary wSOL accounts are opened and closed inside the swap).
    const usdc = deltas.get(USDC);
    const native = nativeSolDelta(tx, wallet, rentAccounts);
    if (native !== null && Math.abs(native) >= 1e-4 && native * usdc < 0) {
      return {
        ok: true,
        fill: {
          id: signature.slice(0, 8), signature, wallet, mint: SOL, symbol: 'SOL', priceUnit: usdPerToken,
          side: native > 0 ? 'buy' : 'sell', units: Math.abs(native), valueUsd: Math.abs(usdc), time: tx.blockTime * 1000,
        },
      };
    }
    return { ok: false, reason: 'single_token_transfer' };
  }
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
  no_usdc_leg: 'Live verification needs a fee-payer USDC or SOL leg on this swap. This transaction had neither.',
  sol_leg_unpriced: 'The SOL leg could not be valued: no CoinGecko SOL minute candle closed within 180 s before this swap.',
  quote_leg_unpriced: 'The quote-token leg could not be valued: no CoinGecko minute candle for that token closed within 180 s before this swap.',
  no_balance_change: 'This transaction did not change the fee payer SOL or token balances, so there is no swap to price.',
  sol_transfer_only: 'Only native SOL moved for the fee payer (a transfer, not a swap).',
  single_token_transfer: 'Only one token moved for the fee payer (a transfer, not a swap).',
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
      throw new RpcError(422, reasonMessage[extracted.reason] || 'This transaction could not be verified as a single-pair swap.');
    }

    const { fill } = extracted;
    if (fill.quote && !(await valueQuoteLeg(cg, fill))) throw new RpcError(422, fill.quote.mint === SOL ? reasonMessage.sol_leg_unpriced : reasonMessage.quote_leg_unpriced);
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

/** Short, plain reasons for transactions a wallet scan does not treat as a priced swap. */
export const skipReason = {
  failed_or_missing_tx: 'Failed or unavailable transaction',
  missing_block_time: 'No block time from Solana',
  missing_fee_payer: 'No wallet account in transaction',
  unreadable_token_amount: 'Unreadable token amounts',
  no_usdc_leg: 'No priceable quote leg (USDC, SOL or a second token) for this wallet',
  sol_leg_unpriced: 'SOL leg unpriced: no SOL minute candle within 180 s',
  quote_leg_unpriced: 'Quote-token leg unpriced: no minute candle for that token within 180 s',
  no_balance_change: 'No SOL or token balance change for this wallet (not a swap)',
  sol_transfer_only: 'SOL transfer only (not a swap)',
  single_token_transfer: 'Single-token transfer (not a swap)',
  ambiguous_token_leg: 'Several tokens changed at once (not a single-pair swap); left unpriced rather than guessed',
  not_a_usdc_swap: 'USDC and token moved the same way (transfer, not a swap)',
  non_positive_amounts: 'Non-positive amounts',
  invalid_signature: 'Invalid signature',
  rpc_unavailable: 'Solana RPC did not return this transaction',
  unreadable_tx: 'This transaction has an unusual layout that could not be read, so it was left unpriced',
  time_budget: 'Skipped to keep the scan within its time budget. Use Scan again to retry; nothing was estimated.',
};

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/**
 * Wallet-level hidden-slippage scan: recent signatures -> parsed transactions ->
 * wallet-owned single-pair swap fills (USDC, SOL, or token-for-token) -> last closed CoinGecko minute candle each.
 * Anything that cannot be priced stays unpriced with a reason; nothing is estimated.
 */
export function createWalletScanner({ cg, rpc, limit = 10, clock = Date.now, budgetMs = 40_000 } = {}) {
  return async function scanWallet(wallet, { before } = {}) {
    const startedAt = Date.now();
    const overBudget = () => Date.now() - startedAt > budgetMs;
    if (!isPubkey(wallet)) throw new RpcError(400, 'Enter a valid Solana wallet address.');
    if (!cg?.hasKey) {
      throw new UpstreamError(503, 'CoinGecko server credentials are not configured. Live wallet scans are unavailable.');
    }
    if (!rpc?.getSignaturesForAddress) throw new RpcError(503, 'Solana RPC is not configured. Live wallet scans are unavailable.');

    const { signatures, source: chain, partial } = await rpc.getSignaturesForAddress(wallet, { limit, before });
    const skipped = [];
    const fills = [];
    const loaded = await mapLimit(signatures, 5, async row => {
      if (row.failed) return { row, reason: 'failed_or_missing_tx' };
      if (overBudget()) return { row, reason: 'time_budget' };
      try {
        const { tx } = await rpc.getTransaction(row.signature);
        return { row, tx };
      } catch (error) {
        if (error instanceof RpcError) return { row, reason: error.status === 404 ? 'failed_or_missing_tx' : 'rpc_unavailable' };
        throw error;
      }
    });
    for (const item of loaded) {
      if (item.reason) { skipped.push({ signature: item.row.signature, reason: item.reason }); continue; }
      let extracted;
      try {
        extracted = extractUsdcPairedFill(item.tx, item.row.signature, { owner: wallet });
      } catch {
        extracted = { ok: false, reason: 'unreadable_tx' };
      }
      if (!extracted.ok) skipped.push({ signature: item.row.signature, reason: extracted.reason });
      else fills.push(extracted.fill);
    }

    const entries = (await mapLimit(fills, 4, async fill => {
      if (overBudget()) return { skip: { signature: fill.signature, reason: 'time_budget' } };
      try {
        if (fill.quote && !(await valueQuoteLeg(cg, fill))) return { skip: { signature: fill.signature, reason: fill.quote.mint === SOL ? 'sol_leg_unpriced' : 'quote_leg_unpriced' } };
        const { candles, source, symbol } = await cg.minuteReferences(fill.mint, fill.time);
        if (typeof symbol === 'string' && symbol) fill.symbol = symbol.slice(0, 12);
        const one = audit([fill], candles);
        const ref = one.rows[0].ref;
        let reason = null;
        if (!ref) {
          const prior = candles.filter(c => c.mint === fill.mint && c.endMs <= fill.time && c.volume > 0).sort((a, b) => b.endMs - a.endMs)[0];
          reason = prior
            ? 'Nearest traded CoinGecko minute candle closed ' + Math.round((fill.time - prior.endMs) / 1000) + ' s before the fill (limit 180 s).'
            : 'No traded CoinGecko minute candle at or before this fill yet.';
        }
        return { fill, chart: source, ref: ref ? { ...ref, source: undefined } : null, reason };
      } catch (error) {
        if (error instanceof UpstreamError && error.status === 503) throw error;
        if (error instanceof UpstreamError) {
          return { fill, chart: null, ref: null, reason: 'CoinGecko minute candles unavailable: ' + error.message };
        }
        if (error instanceof RpcError) throw error;
        return { fill, chart: null, ref: null, reason: 'Candle data for this token could not be read, so the fill is left unpriced.' };
      }
    })).filter(e => {
      if (e.skip) { skipped.push(e.skip); return false; }
      return true;
    });
    entries.sort((a, b) => b.fill.time - a.fill.time);
    return walletReport({
      wallet,
      scanned: signatures.length,
      before: before || null,
      nextBefore: signatures.length >= limit || (partial && signatures.length) ? signatures.at(-1).signature : null,
      chain,
      scannedAt: new Date(clock()).toISOString(),
      entries,
      skipped,
    });
  };
}
