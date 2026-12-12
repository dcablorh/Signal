import {audit, demoAssets, demoFills, demoPoolSource, demoReferences, demoWallet, movement, signed, usd} from './domain.js';

export const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const timestamp = ms => new Date(ms).toISOString().slice(0,16).replace('T',' ')+' UTC';
// A genuine nonzero micro-price must not be rendered as a zero-dollar trade.
const marketUsd = n => n > 0 && n < 1e-8 ? '$'+n.toExponential(5) : usd(n,n >= 1 ? 4 : 12);
const fmtBps = n => signed(n,1)+' bps';
const textSafe = value => String(value).replace(/[\r\n\u0000-\u001f\u007f]/g,' ').replace(/[&<>]/g,c=>({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[c])).replace(/[\[\]#*_~!|`]/g,c=>'\\'+c);

export function layout(subtitle, content, options={}) {
  const mode = options.demo ? 'ILLUSTRATIVE FIXTURE' : 'READ-ONLY RESEARCH';
  const title = subtitle === 'Home' ? 'Signal / Ledger' : subtitle+' · Signal / Ledger';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Source-linked Solana market digests and timestamp-aligned swap forensics."><title>${esc(title)}</title><link rel="stylesheet" href="/screen.css"><script defer src="/motion.js"></script></head>
<body><a class="skip" href="#main">Skip to content</a><header class="site"><a class="brand" href="/"><span aria-hidden="true">∿</span> Signal<b>/</b>Ledger</a><nav aria-label="Research modes"><a href="/#movers">Movers</a><a href="/#forensic">Forensics</a></nav></header>
<main id="main">${content}</main>
<footer><a class="brand" href="/">Signal<b>/</b>Ledger</a><span>${mode} <span aria-hidden="true">·</span> SOLANA</span><a href="https://www.coingecko.com/en/api" rel="noreferrer">Data by CoinGecko API</a></footer></body></html>`;
}
export function home() {
  const picks = demoAssets.map(a=>`<a class="asset" href="/d/demo-${a.symbol.toLowerCase()}"><span class="coin">${esc(a.symbol.slice(0,1))}</span><span><strong>${esc(a.symbol)}</strong><small>${esc(a.display)}</small></span><b class="arrow" aria-hidden="true">→</b></a>`).join('');
  const content = `<section class="hero"><div class="hero-copy"><p class="overline"><i></i> REPORT NO. 01 <span aria-hidden="true">/</span> SOLANA RESEARCH</p><h1>Find the move.<br><em>Read the evidence.</em></h1><p class="lede">Turn a price swing into a sourced digest, then see what a wallet’s fills cost against the market clock.</p><a class="button" href="/d/demo-sol">Open example digest <span aria-hidden="true">→</span></a>
  </div><aside class="cover-visual" aria-label="Illustrative market diagram"><p class="overline">Research field notes <span>01</span></p><h2>Not just<br>the price.</h2><svg class="hero-art" viewBox="0 0 440 170" aria-hidden="true"><path class="cover-grid" d="M0 30H440M0 90H440M0 150H440M100 0V170M220 0V170M340 0V170"/><path class="cover-line" d="M6 146 54 124 94 133 136 110 179 115 219 91 258 96 302 63 345 74 392 28 434 47"/><circle cx="392" cy="28" r="7"/></svg><p class="cover-caption"><span>Traded close</span><span>Illustrative, not live</span></p></aside></section>
  <div class="paths"><section class="panel" id="movers"><p class="overline">01 / MARKET DIGEST</p><h2>Why did it move?</h2><p>Compare the measured move, activity and liquidity. Context is evidence, not proof of a cause.</p><form method="get" action="/lookup" data-operation="lookup"><label for="mint">Solana token mint or demo ticker</label><div class="field"><input id="mint" name="mint" required maxlength="44" placeholder="Paste a mint or enter SOL" spellcheck="false" autocapitalize="off"><button type="submit">Look up</button></div><small>Paste a mint for live mode. Demo tickers use simulated data.</small><p class="operation-status" role="status"></p></form><div class="quick" aria-label="Labeled demos">${picks}</div></section>
  <section class="panel" id="forensic"><p class="overline">02 / FILL FORENSICS</p><h2>Find the fill gap.</h2><p>See the difference between execution and the closest eligible market reference. Missing matches stay unpriced.</p><form method="get" action="/forensic" data-operation="audit"><label for="wallet">Demo wallet or swap signature</label><div class="field"><input id="wallet" name="wallet" value="${demoWallet}" required maxlength="88" spellcheck="false" autocapitalize="off"><button type="submit">Run audit</button></div><small>Use <code>demo-wallet</code> for the fixture, or paste a confirmed USDC-paired swap signature for live CoinGecko alignment. No wallet connection required.</small><p class="operation-status" role="status"></p></form></section></div>`;
  return layout('Home',content);
}

function chart(series) {
  const max=Math.max(...series.map(x=>x.price)),min=Math.min(...series.map(x=>x.price));
  const range=(max-min)||1;
  const start=series[0].time,end=series.at(-1).time,span=end-start||1;
  const segments = [];
  for (const [i,row] of series.entries()) {
    if (i===0 || row.time-series[i-1].time>3_600_000) segments.push([]);
    segments.at(-1).push([12+((row.time-start)/span)*616, 140-((row.price-min)/range)*113].map(n=>n.toFixed(2)));
  }
  const plotted = segments.map(s=>s.length===1
    ? `<circle cx="${s[0][0]}" cy="${s[0][1]}" r="4" class="plot-dot"/>`
    : `<polyline fill="none" class="plot-line" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${s.map(p=>p.join(',')).join(' ')}"/>`).join('');
  return `<figure class="graph"><svg viewBox="0 0 640 150" role="img" aria-label="Price closes, ${marketUsd(series[0].price)} to ${marketUsd(series.at(-1).price)}"><path stroke="currentColor" opacity=".2" d="M12 27H628M12 82H628M12 140H628"/>${plotted}</svg>
  <figcaption><span>${timestamp(start)}</span><span>${timestamp(end)}</span></figcaption>${segments.length>1?'<p class="dim">Chart gaps indicate missing eligible hours, not flat prices.</p>':''}</figure>`;

}

export function moveFacts(market, changes) {
  const {asset, token, chart} = market;
  const facts = [{label:'Measured change', detail:`${marketUsd(changes.start.price)} → ${marketUsd(changes.end.price)} across completed hourly closes.`, value:signed(changes.percent)+'%',source:chart}];
  if (asset.volume !== null && asset.volume !== undefined) facts.push({label:'24h token volume',detail:'Reported volume for the snapshot, not trading volume attributable to the measured move.',value:usd(asset.volume,0),source:token});
  if (asset.reserve !== null && asset.reserve !== undefined) facts.push({label:'Token reserves',detail:'Reported token reserves in USD. This is not a price-impact estimate.',value:usd(asset.reserve,0),source:token});
  if (asset.spot !== null && asset.spot !== undefined) facts.push({label:'Latest token price',detail:'Spot snapshot; may be later than the last completed chart candle.',value:marketUsd(asset.spot),source:token});
  return facts;
}
function provenance(source) {
  return `<details><summary>${esc(source.kind)} · source and timestamp</summary><p><a href="${esc(source.documentation)}" rel="noreferrer">Endpoint documentation</a><br><code>${esc(source.endpoint)}</code><br>${esc(source.kind === 'Fixture'?'Scenario cutoff':'Fetched')} ${esc(source.asOf)}${source.requestedAt?`<br>Completion cutoff (request start) ${esc(source.requestedAt)}`:''}</p></details>`;
}

export function movePage(market, changes, link) {
  const {asset,mode} = market;
  const demo = mode === 'fixture';
  const cards = moveFacts(market,changes).map(f=>`<article><p class="overline">${esc(f.label)}</p><h3>${esc(f.value)}</h3><p>${esc(f.detail)}</p>${provenance(f.source)}</article>`).join('');
  return layout(`${asset.symbol} movement digest`, `<section class="digest-head"><p class="overline"><i></i> SOLANA / ${demo?'ILLUSTRATIVE FIXTURE':'LIVE SNAPSHOT'}</p><h1>${esc(asset.symbol)} movement digest.</h1><p class="lede">${esc(asset.display)} · ${marketUsd(changes.start.price)} to ${marketUsd(changes.end.price)}. Price, volume and reserve context do not establish causation.</p>${demo?'<p class="notice">Simulated market figures for a real mint. The cited endpoint shapes are documented; these numbers were not fetched live.</p>':''}<div class="action-row"><a class="button" data-export href="${esc(link+'?format=markdown')}">Download Markdown <span aria-hidden="true">↓</span></a><a class="secondary" href="/#movers">Back to movers</a></div><p class="operation-status" role="status"></p></section>
  <section class="panel digest-panel" aria-labelledby="path"><h2 id="path">Price path</h2><p class="mono dim">COMPLETED HOURLY CLOSES / USD</p>${chart(changes.points)}</section><section class="facts" aria-labelledby="evidence-heading"><h2 id="evidence-heading">Evidence notes<span>Context, not causation</span></h2>${cards}</section>`,{demo});
}

export function moveMarkdown(market, changes) {
  return `# ${textSafe(market.asset.symbol)} movement digest\n\nMode: ${market.mode==='fixture'?'Illustrative fixture. Simulated figures; not fetched live.':'CoinGecko live snapshot.'}\n\nPeriod: ${timestamp(changes.start.time)} to ${timestamp(changes.end.time)}\n\n`+
    moveFacts(market,changes).map(f=>`- **${f.label}:** ${f.value}. ${f.detail} [${f.source.kind} endpoint documentation](${f.source.documentation}) (${f.source.endpoint}; as of ${f.source.asOf}${f.source.requestedAt?'; completion cutoff '+f.source.requestedAt:''})`).join('\n')+
    '\n\nThese observations do not establish a cause.\n\nData by CoinGecko API: https://www.coingecko.com/en/api\n';
}

function demoAuditReport() {
  return {
    mode: 'fixture',
    signature: null,
    wallet: demoWallet,
    fill: null,
    result: audit(demoFills, demoReferences),
    matched: null,
    chain: null,
    chart: demoPoolSource,
  };
}

function fillRowsHtml(result) {
  return [...result.rows]
    .sort((a, b) => (b.gapBps ?? -Infinity) - (a.gapBps ?? -Infinity))
    .map(r => {
      const label = r.signature
        ? `<strong>${esc(r.id)}</strong> · ${r.side.toUpperCase()} ${esc(String(r.units))} ${esc(r.symbol)}<br><small>${new Date(r.time).toISOString().replace('T', ' ').replace('.000Z', ' UTC')}<br><code>${esc(r.signature)}</code></small>`
        : `<strong>${esc(r.id)}</strong> · ${r.side.toUpperCase()} ${esc(String(r.units))} ${esc(r.symbol)}<br><small>${new Date(r.time).toISOString().replace('T', ' ').replace('.000Z', ' UTC')}</small>`;
      return `<tr><td>${label}</td><td>${marketUsd(r.price)}</td><td>${r.ref ? `${marketUsd(r.ref.price)}<br><small>Closed ${r.skewSeconds}s before fill</small>` : '<span class="unpriced">Unpriced</span>'}</td><td>${r.ref ? `${fmtBps(r.gapBps)}<br><small>${r.disadvantage >= 0 ? `${usd(r.disadvantage)} adverse` : `${usd(-r.disadvantage)} favorable`}</small>` : 'Not counted'}</td></tr>`;
    })
    .join('');
}

export function auditPage(report = demoAuditReport(), link = '/d/demo-wallet') {
  const result = report.result;
  const demo = report.mode === 'fixture';
  const rows = fillRowsHtml(result);
  const title = demo ? 'Fill forensics' : 'Live fill verification';
  const overline = demo
    ? 'SOLANA / DEMO WALLET / ILLUSTRATIVE FIXTURE'
    : `SOLANA / LIVE SWAP${report.matched ? ' / MATCHED' : ' / UNPRICED'}`;
  const notice = demo
    ? '<p class="notice">Simulated fills and price references. This is a benchmark difference, not a fee or a statement of actual wallet losses.</p>'
    : `<p class="notice">Live Solana transaction + CoinGecko minute candle. ${report.matched ? 'On-screen totals match the Markdown export from this snapshot.' : 'No eligible closed candle was found within tolerance; the fill stays unpriced rather than inventing a match.'} Benchmark gaps are not fees.</p>`;
  const sources = demo
    ? provenance(demoPoolSource)
    : `${report.chain ? provenance(report.chain) : ''}${report.chart ? provenance(report.chart) : ''}`;
  return layout(
    title,
    `<section class="digest-head"><p class="overline"><i></i> ${overline}</p><h1>${usd(result.estimatedCost)} adverse.</h1><p class="lede">${result.priced} of ${result.rows.length} ${demo ? 'sample fills' : 'live fill(s)'} priced; ${result.excluded} excluded. Favorable fills improved on the benchmark by ${usd(result.favorableDifference)} and are shown separately.</p>${notice}<div class="action-row"><a class="button" data-export href="${esc(link + '?format=markdown')}">Download Markdown <span aria-hidden="true">↓</span></a><a class="secondary" href="/#forensic">Back to audit</a></div><p class="operation-status" role="status"></p></section>
  <section class="panel digest-panel"><h2>Fill-by-fill evidence</h2><p>Positive bps are adverse. All prices are per unit, in USD.</p><div class="table-wrap" tabindex="0" role="region" aria-label="Fill comparison"><table><thead><tr><th scope="col">Fill</th><th scope="col">Execution</th><th scope="col">Reference</th><th scope="col">Gap</th></tr></thead><tbody>${rows}</tbody></table></div><p>Eligible reference: the latest traded pool candle for the same token, quoted in USD, that closed at or before the fill and no more than ${result.maxAgeMs / 1000} seconds earlier. Empty candles and candles still open at fill time are ignored. Unpriced fills are excluded, not counted as zero.</p>${sources}</section>`,
    { demo },
  );
}

export function auditMarkdown(report = demoAuditReport()) {
  const a = report.result;
  const demo = report.mode === 'fixture';
  const header = demo
    ? '# Fill forensics · demo wallet\n\nIllustrative fixture; no real wallet queried.\n\n'
    : `# Fill forensics · live swap\n\nMode: CoinGecko + Solana live verification.\n\nSignature: \`${textSafe(report.signature)}\`\nWallet (fee payer): \`${textSafe(report.wallet)}\`\nMatched closed candle: ${report.matched ? 'yes' : 'no (unpriced)'}\n\n`;
  const rows = a.rows
    .map(r => {
      const sig = r.signature ? ` signature ${r.signature}` : '';
      return `- ${r.id} ${r.side} ${r.units} ${r.symbol} at ${new Date(r.time).toISOString()}${sig}, ${marketUsd(r.price)} execution. ${r.ref ? `Reference ${marketUsd(r.ref.price)}; traded pool candle ${new Date(r.ref.startMs).toISOString()}–${new Date(r.ref.endMs).toISOString()} (closed ${r.skewSeconds}s earlier); ${fmtBps(r.gapBps)}, signed ${usd(r.disadvantage)}.` : 'Unpriced; excluded.'}`;
    })
    .join('\n');
  const foot = demo
    ? `\n\nLatest traded same-token USD pool candle closed at or before the fill; maximum age ${a.maxAgeMs / 1000}s inclusive. The containing candle and carried-forward zero-volume candles are not used. Positive means adverse. Benchmark gaps are not fees.\n\nFixture reference endpoint documentation: ${demoPoolSource.documentation}\n\nData by CoinGecko API: https://www.coingecko.com/en/api (documentation only for this fixture)\n`
    : `\n\nLatest traded same-token USD pool candle closed at or before the fill; maximum age ${a.maxAgeMs / 1000}s inclusive. The containing candle and carried-forward zero-volume candles are not used. Positive means adverse. Benchmark gaps are not fees.\n\nSolana: ${report.chain?.endpoint || 'n/a'} (as of ${report.chain?.asOf || 'n/a'})\nCoinGecko: ${report.chart?.endpoint || 'n/a'} (as of ${report.chart?.asOf || 'n/a'}${report.chart?.requestedAt ? '; completion cutoff ' + report.chart.requestedAt : ''})\n\nData by CoinGecko API: https://www.coingecko.com/en/api\n`;
  return (
    header +
    `Adverse benchmark difference: ${usd(a.estimatedCost)} · Favorable: ${usd(a.favorableDifference)} · ${a.priced}/${a.rows.length} priced; ${a.excluded} excluded.\n\n` +
    rows +
    foot
  );
}

export function errorPage(message, {kind='error', retryPath}={}) {
  const empty = kind==='empty';
  const title=empty?'Not enough observations.':'No digest this time.';
  return layout(empty?'No observations':'Not available',`<section class="digest-head error-state"><p class="overline"><i></i> ${empty?'INSUFFICIENT EVIDENCE':'LOOKUP UNAVAILABLE'}</p><h1>${title}</h1><p class="lede">${esc(message)}</p><div class="action-row">${retryPath?`<a class="button" href="${esc(retryPath)}">Try again</a>`:''}<a class="${retryPath?'secondary':'button'}" href="/#movers">Back to research</a><a class="secondary" href="/d/demo-sol">Try labeled demo</a></div></section>`);
}
export {movement};
