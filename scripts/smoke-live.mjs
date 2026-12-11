#!/usr/bin/env node
/**
 * Live swap verification smoke.
 * Without COINGECKO_API_KEY: proves fail-closed (never invents a match).
 * With key + RPC: verifies LIVE_SWAP_SIGNATURE (or discovers one Jupiter USDC swap).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { makeServer } from '../server.js';
import { createCoinGecko } from '../lib/coingecko.js';
import { createSolanaRpc, isSignature, SOLANA_MAINNET_RPC } from '../lib/solana.js';
import { createSwapVerifier } from '../lib/swap-verify.js';
import { USDC } from '../lib/domain.js';

const outDir = process.env.SMOKE_LIVE_OUT || 'artifacts/live-smoke';
const sampleSig =
  process.env.LIVE_SWAP_SIGNATURE ||
  '4Sd5cJ7SFLfKG3mTkeeMxk2hHSgmTpqGRNKGAw97rQFscVfYri4wvfdrDyPRxLEZ5nsaq8Mzj3KNgYCTGavaE5C1';

function summarize(entry) {
  return {
    at: new Date().toISOString(),
    hasCoinGeckoKey: Boolean(process.env.COINGECKO_API_KEY),
    solanaRpc: process.env.SOLANA_RPC_URL || SOLANA_MAINNET_RPC,
    ...entry,
  };
}

async function discoverUsdcSwapSignature(rpcUrl) {
  const rpc = createSolanaRpc({ url: rpcUrl });
  const jupiter = 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4';
  const response = await fetch(rpc.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getSignaturesForAddress',
      params: [jupiter, { limit: 30 }],
    }),
    signal: AbortSignal.timeout(8000),
  });
  const body = await response.json();
  for (const row of body.result || []) {
    if (!isSignature(row.signature) || row.err) continue;
    try {
      const { tx } = await rpc.getTransaction(row.signature);
      const keys = tx.transaction.message.accountKeys;
      const feePayer = typeof keys[0] === 'string' ? keys[0] : keys[0]?.pubkey;
      const deltas = new Map();
      const by = new Map();
      for (const b of tx.meta.preTokenBalances || []) by.set(b.accountIndex, { ...(by.get(b.accountIndex) || {}), pre: b });
      for (const b of tx.meta.postTokenBalances || []) by.set(b.accountIndex, { ...(by.get(b.accountIndex) || {}), post: b });
      for (const { pre, post } of by.values()) {
        const rowBal = post || pre;
        if (rowBal?.owner !== feePayer) continue;
        const before = Number(pre?.uiTokenAmount?.uiAmountString || pre?.uiTokenAmount?.uiAmount || 0);
        const after = Number(post?.uiTokenAmount?.uiAmountString || post?.uiTokenAmount?.uiAmount || 0);
        const delta = after - before;
        if (Math.abs(delta) < 1e-12) continue;
        deltas.set(rowBal.mint, (deltas.get(rowBal.mint) || 0) + delta);
      }
      if (!deltas.has(USDC)) continue;
      const others = [...deltas.entries()].filter(([mint, d]) => mint !== USDC && Math.abs(d) > 0);
      if (others.length === 1 && others[0][1] * deltas.get(USDC) < 0) return row.signature;
    } catch {
      // keep scanning
    }
  }
  return null;
}

await mkdir(outDir, { recursive: true });
const results = [];

const cg = createCoinGecko({
  key: process.env.COINGECKO_API_KEY,
  baseUrl: process.env.COINGECKO_BASE_URL,
});
let rpc = null;
try {
  rpc = createSolanaRpc({ url: process.env.SOLANA_RPC_URL || SOLANA_MAINNET_RPC });
} catch (error) {
  results.push(summarize({ case: 'rpc-config', ok: false, error: error.message }));
}

const verify = createSwapVerifier({ cg, rpc });
const server = makeServer({ cg, rpc, verify }).listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;

try {
  const blocked = await fetch(origin + '/forensic?signature=' + encodeURIComponent(sampleSig));
  const blockedText = await blocked.text();
  results.push(
    summarize({
      case: 'no-key-fail-closed',
      ok: !cg.hasKey ? blocked.status === 503 && /CoinGecko server credentials are not configured/.test(blockedText) : null,
      skipped: cg.hasKey ? 'key present; no-key case N/A' : undefined,
      status: blocked.status,
      excerpt: blockedText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180),
    }),
  );

  const config = await (await fetch(origin + '/v1/config')).json();
  results.push(summarize({ case: 'config', ok: true, config }));

  if (cg.hasKey && rpc) {
    let signature = process.env.LIVE_SWAP_SIGNATURE || null;
    if (!signature) {
      try {
        signature = await discoverUsdcSwapSignature(rpc.url);
      } catch (error) {
        results.push(summarize({ case: 'discover-swap', ok: false, error: error.message }));
      }
    }
    if (!signature) {
      results.push(summarize({ case: 'live-match', ok: false, error: 'No USDC-paired swap signature available to verify.' }));
    } else {
      const page = await fetch(origin + '/forensic?signature=' + encodeURIComponent(signature));
      const html = await page.text();
      const matched = page.ok && /LIVE SWAP \/ MATCHED/.test(html);
      const unpriced = page.ok && /LIVE SWAP \/ UNPRICED/.test(html);
      let markdown = '';
      if (page.ok && page.url.includes('/d/live-swap-')) {
        markdown = await (await fetch(page.url + '?format=markdown')).text();
      }
      const htmlAdverse = html.match(/\$[\d,.]+ adverse/)?.[0] || null;
      const mdAdverse = markdown.match(/Adverse benchmark difference: (\$[\d,.]+)/)?.[1] || null;
      results.push(
        summarize({
          case: 'live-match',
          ok: matched || unpriced,
          matched,
          unpriced,
          status: page.status,
          signature,
          digestUrl: page.url,
          htmlAdverse,
          mdAdverse,
          pageExportAligned: Boolean(htmlAdverse && mdAdverse && htmlAdverse.startsWith(mdAdverse)),
          invented: false,
        }),
      );
    }
  } else {
    results.push(
      summarize({
        case: 'live-match',
        ok: false,
        blocked: true,
        reason: !cg.hasKey ? 'missing COINGECKO_API_KEY' : 'missing or invalid SOLANA_RPC_URL',
      }),
    );
  }
} finally {
  await new Promise((resolve) => server.close(resolve));
}

const latest = { generatedAt: new Date().toISOString(), results };
await writeFile(outDir + '/latest.json', JSON.stringify(latest, null, 2) + '\n');
const failed = results.some((r) => r.ok === false && r.case === 'no-key-fail-closed' && !cg.hasKey);
const liveBlockedExpected = results.some((r) => r.case === 'live-match' && r.blocked);
console.log(JSON.stringify(latest, null, 2));
if (failed) process.exitCode = 1;
if (!cg.hasKey && liveBlockedExpected) {
  console.error('Smoke completed fail-closed (no COINGECKO_API_KEY). Bind the key to prove a live match.');
}
