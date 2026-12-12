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
  async function call(method, params) {
    let response;
    try {
      response = await fetcher(rpc, {
        method: 'POST',
        redirect: 'error',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      throw new RpcError(502, 'Solana RPC did not respond. Please try again.');
    }
    if (!response.ok) throw new RpcError(502, 'Solana RPC could not complete this request.');
    let body;
    try {
      body = await response.json();
    } catch {
      throw new RpcError(502, 'Solana RPC returned unreadable data.');
    }
    if (body?.error) throw new RpcError(502, 'Solana RPC rejected this request.');
    return { result: body?.result, fetchedAt: new Date(clock()).toISOString(), endpoint: rpc, method };
  }

  return {
    url: rpc,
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
