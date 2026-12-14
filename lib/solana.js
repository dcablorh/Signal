import { isPubkey } from './domain.js';

export const SOLANA_MAINNET_RPC = 'https://api.mainnet-beta.solana.com';
const allowed = new Set([
  SOLANA_MAINNET_RPC,
  'https://api.mainnet.solana.com',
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
    throw new RpcError(503, 'SOLANA_RPC_URL must be an allowlisted official Solana mainnet RPC URL.');
  }
  let nextId = 1;
  // Retry with exponential backoff (honouring Retry-After) and alternate between the two official mainnet endpoints.
  const endpoints = [rpc, ...[...allowed].filter(u => u !== rpc)];
  const maxAttempts = 5;
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function call(method, params, attempt = 0) {
    const endpoint = endpoints[attempt % endpoints.length];
    const retry = async (retryAfter) => {
      const wait = retryAfter > 0 ? Math.min(retryAfter * 1000, 4000) : Math.min(250 * 2 ** attempt, 3000) + Math.floor(Math.random() * 150);
      await pause(wait);
      return call(method, params, attempt + 1);
    };
    let response;
    try {
      response = await fetcher(endpoint, {
        method: 'POST',
        redirect: 'error',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      if (attempt + 1 < maxAttempts) return retry(0);
      throw new RpcError(502, 'Solana RPC did not respond. Please try again.');
    }
    if ((response.status === 429 || response.status >= 500) && attempt + 1 < maxAttempts) {
      return retry(Number(response.headers?.get?.('retry-after')) || 0);
    }
    if (response.status === 429) throw new RpcError(429, 'Solana RPC rate limited this request. Try again shortly.');
    if (!response.ok) throw new RpcError(502, 'Solana RPC could not complete this request.');
    let body;
    try {
      body = await response.json();
    } catch {
      throw new RpcError(502, 'Solana RPC returned unreadable data.');
    }
    if (body?.error) throw new RpcError(502, 'Solana RPC rejected this request.');
    return { result: body?.result, fetchedAt: new Date(clock()).toISOString(), endpoint, method };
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
      const { result, fetchedAt, endpoint, method } = await call('getSignaturesForAddress', [address, options]);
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
      };
    },
    async getTransaction(signature) {
      if (!isSignature(signature)) throw new RpcError(400, 'Enter a valid Solana transaction signature.');
      const { result, fetchedAt, endpoint, method } = await call('getTransaction', [
        signature,
        { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, commitment: 'confirmed' },
      ]);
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
