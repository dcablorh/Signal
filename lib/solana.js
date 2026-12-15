import { isPubkey } from './domain.js';

const PUBLICNODE_RPC = 'https://solana-rpc.publicnode.com';
export const SOLANA_MAINNET_RPC = 'https://api.mainnet-beta.solana.com';
const allowed = new Set([
  SOLANA_MAINNET_RPC,
  'https://api.mainnet.solana.com',
  PUBLICNODE_RPC,
]);

export class RpcError extends Error {
  constructor(status, text) {
    super(text);
    this.status = status;
  }
}

/** Base58 signature length is longer than a pubkey (32 bytes). */
export function isSignature(value) {
  return typeof value === 'string' && /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(value);
}

function normalizeRpcUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  return url.trim().replace(/\/$/, '');
}

export function createSolanaRpc({
  url = process.env.SOLANA_RPC_URL || SOLANA_MAINNET_RPC,
  fetcher = fetch,
  clock = Date.now,
} = {}) {
  const rpc = normalizeRpcUrl(url);
  if (!rpc || !allowed.has(rpc)) {
    throw new RpcError(503, 'SOLANA_RPC_URL must be an allowlisted public Solana mainnet RPC URL.');
  }
  let nextId = 1;
  // Hedged requests. The official endpoints answer a busy wallet's history in 3 to 30 s (cold) so a second
  // request is started after a short stagger and the first valid answer wins; the rest are cancelled.
  // publicnode serves single transactions in well under a second but keeps only a short signature history,
  // so it is used for getTransaction (hedged against the official endpoints) and never for signature lists.
  const official = [...new Set([rpc, ...allowed])].filter(u => u !== PUBLICNODE_RPC);
  const txEndpoints = [PUBLICNODE_RPC, ...official];
  const sigEndpoints = [official[0], official[1] ?? official[0], official[0]];
  const partialAfterMs = 6_000;
  const pause = (ms, signal) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new RpcError(499, 'cancelled')); }, { once: true });
  });
  async function once(endpoint, method, params, signal, timeoutMs, notNull) {
    let response;
    try {
      response = await fetcher(endpoint, {
        method: 'POST',
        redirect: 'error',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
      });
    } catch {
      throw Object.assign(new RpcError(502, 'Solana RPC did not respond. Please try again.'), { retryable: true });
    }
    if (response.status === 429) {
      throw Object.assign(new RpcError(429, 'Solana RPC rate limited this request. Try again shortly.'), { retryable: true, retryAfter: Number(response.headers?.get?.('retry-after')) || 0 });
    }
    if (response.status >= 500) throw Object.assign(new RpcError(502, 'Solana RPC could not complete this request.'), { retryable: true });
    if (!response.ok) throw new RpcError(502, 'Solana RPC could not complete this request.');
    let body;
    try {
      body = await response.json();
    } catch {
      throw new RpcError(502, 'Solana RPC returned unreadable data.');
    }
    if (body?.error) throw new RpcError(502, 'Solana RPC rejected this request.');
    if (notNull && body?.result == null) throw new RpcError(404, 'Solana RPC did not find that transaction.');
    return { result: body?.result, fetchedAt: new Date(clock()).toISOString(), endpoint, method };
  }
  async function call(method, params, { endpoints = official, stagger = 700, timeoutMs = 7_000, maxAttempts = 2, notNull = false, signal } = {}, attempt = 0) {
    const ac = new AbortController();
    signal?.addEventListener('abort', () => ac.abort(), { once: true });
    try {
      return await Promise.any(endpoints.map(async (endpoint, i) => {
        if (i > 0) await pause(i * stagger, ac.signal);
        return once(endpoint, method, params, ac.signal, timeoutMs, notNull);
      }));
    } catch (aggregate) {
      const errors = (aggregate?.errors ?? [aggregate]).filter(e => e instanceof RpcError && e.status !== 499);
      if (errors.some(e => e.retryable) && attempt + 1 < maxAttempts) {
        const hint = Math.max(0, ...errors.map(e => e.retryAfter || 0));
        await pause(hint > 0 ? Math.min(hint * 1000, 2000) : 300 + Math.floor(Math.random() * 150));
        return call(method, params, { endpoints, stagger, timeoutMs, maxAttempts, notNull, signal }, attempt + 1);
      }
      throw errors.find(e => e.status === 429) ?? errors.find(e => e.status !== 404) ?? errors[0] ?? new RpcError(502, 'Solana RPC could not complete this request.');
    } finally {
      ac.abort();
    }
  }

  return {
    url: rpc,
    /** Most recent confirmed signatures for an address (newest first). */
    async getSignaturesForAddress(address, { limit = 10, before } = {}) {
      if (!isPubkey(address)) throw new RpcError(400, 'Enter a valid Solana wallet address.');
      const options = { limit: Math.max(1, Math.min(25, Math.trunc(limit) || 10)), commitment: 'confirmed' };
      if (before) {
        if (!isSignature(before)) throw new RpcError(400, 'The scan cursor is not a valid transaction signature.');
        options.before = before;
      }
      // Fast path: publicnode answers in well under a second and holds about two days of history, so a full page
      // from it is complete. The official endpoints hold all history but can take 3 to 40 s on a busy wallet, so they
      // run in parallel and win whenever the fast page is short. If they have not answered after 6 s the short
      // page is returned as a partial page (the caller exposes a cursor to continue) rather than timing out.
      const params = [address, options];
      const settle = p => p.then(value => ({ value }), error => ({ error }));
      const fast = settle(call('getSignaturesForAddress', params, { endpoints: [PUBLICNODE_RPC], timeoutMs: 6_000, maxAttempts: 2 }));
      const slowAc = new AbortController();
      const slow = settle(call('getSignaturesForAddress', params, { endpoints: sigEndpoints, stagger: 2_500, timeoutMs: 20_000, maxAttempts: 1, signal: slowAc.signal }));
      const fastOut = await fast;
      let picked = null;
      let partial = false;
      if (Array.isArray(fastOut.value?.result) && fastOut.value.result.length >= options.limit) {
        picked = fastOut.value;
      } else {
        const early = await Promise.race([slow, new Promise(resolve => setTimeout(() => resolve(null), partialAfterMs))]);
        if (early?.value) picked = early.value;
        else if (Array.isArray(fastOut.value?.result) && fastOut.value.result.length > 0) { picked = fastOut.value; partial = true; }
        else {
          const late = early ?? await slow;
          if (late.value) picked = late.value;
          else throw late.error;
        }
      }
      slowAc.abort();
      const { result, fetchedAt, endpoint, method } = picked;
      if (!Array.isArray(result)) throw new RpcError(502, 'Solana RPC returned an unreadable signature list.');
      return {
        signatures: result.filter(row => isSignature(row?.signature)).map(row => ({
          signature: row.signature,
          failed: row.err != null,
          blockTime: Number.isSafeInteger(row.blockTime) ? row.blockTime : null,
        })),
        source: {
          kind: 'Solana RPC',
          endpoint: endpoint + '#' + method + ' + getTransaction (jsonParsed)',
          documentation: 'https://solana.com/docs/rpc/http/getsignaturesforaddress',
          asOf: fetchedAt,
        },
        partial,
      };
    },
    async getTransaction(signature) {
      if (!isSignature(signature)) throw new RpcError(400, 'Enter a valid Solana transaction signature.');
      const { result, fetchedAt, endpoint, method } = await call('getTransaction', [
        signature,
        { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, commitment: 'confirmed' },
      ], { endpoints: txEndpoints, stagger: 700, timeoutMs: 7_000, maxAttempts: 2, notNull: true });
      if (result == null) throw new RpcError(404, 'Solana RPC did not find that transaction.');
      return {
        tx: result,
        source: {
          kind: 'Solana RPC',
          endpoint: `${endpoint}#${method}`,
          documentation: 'https://solana.com/docs/rpc/http/gettransaction',
          asOf: fetchedAt,
        },
      };
    },
  };
}
