// Stateless, signed permalinks for digests and forensic reports.
// The full snapshot travels in the URL (deflated JSON + HMAC), so any serverless
// instance can render it on the very first hit without shared memory or storage.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

const PREFIX = 'v1.';
const TOKEN = /^v1\.([A-Za-z0-9_-]{4,16000})\.([A-Za-z0-9_-]{24})$/;

/** Stable across instances: explicit secret, else derived (one-way) from the server-side CoinGecko key. */
export function defaultLinkSecret(env = process.env) {
  if (env.SIGNAL_LINK_SECRET) return env.SIGNAL_LINK_SECRET;
  if (env.COINGECKO_API_KEY) {
    return createHash('sha256').update('signal-ledger/permalink/v1\0' + env.COINGECKO_API_KEY).digest();
  }
  return randomBytes(32);
}

export function isSealed(id) {
  return typeof id === 'string' && id.startsWith(PREFIX);
}

export function createPermalinks(secret = defaultLinkSecret()) {
  const mac = body => createHmac('sha256', secret).update(PREFIX + body).digest().subarray(0, 18).toString('base64url');
  return {
    seal(payload) {
      const body = deflateRawSync(Buffer.from(JSON.stringify(payload)), { level: 9 }).toString('base64url');
      return PREFIX + body + '.' + mac(body);
    },
    open(token) {
      const match = typeof token === 'string' ? TOKEN.exec(token) : null;
      if (!match) return null;
      const expected = Buffer.from(mac(match[1]));
      const given = Buffer.from(match[2]);
      if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
      try {
        const json = inflateRawSync(Buffer.from(match[1], 'base64url'), { maxOutputLength: 256_000 });
        const value = JSON.parse(json.toString('utf8'));
        return value && typeof value === 'object' && value.v === 1 ? value : null;
      } catch {
        return null;
      }
    },
  };
}
