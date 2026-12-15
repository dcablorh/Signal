import {SOL, LIVE_TOKENS, audit, demoAssets, demoFills, demoPoolSource, demoReferences, demoWallet, fixtureMarket, movement, signed, usd, walletSummary} from './domain.js';
import {skipReason} from './swap-verify.js';

export const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const timestamp = ms => new Date(ms).toISOString().slice(0,16).replace('T',' ')+' UTC';
// A genuine nonzero micro-price must not be rendered as a zero-dollar trade.
const marketUsd = n => n > 0 && n < 1e-8 ? '$'+n.toExponential(5) : usd(n,n >= 1 ? 4 : 12);
const fmtBps = n => (Math.abs(n) < 0.05 ? '0.0' : signed(n,1))+' bps';
const textSafe = value => String(value).replace(/[\r\n\u0000-\u001f\u007f]/g,' ').replace(/[&<>]/g,c=>({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[c])).replace(/[\[\]#*_~!|`]/g,c=>'\\'+c);

const brand = '<a class="brand" href="/"><img width="27" height="27" src="/minute-record.svg" alt="">Minute Record</a>';

export function layout(subtitle, content, options={}) {
  const title = subtitle === 'Home' ? 'Minute Record · Solana research' : subtitle+' · Minute Record';
  const attribution = options.demo ? 'CoinGecko API documentation' : 'Data by CoinGecko API';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f3f6f9"><meta name="description" content="Source-linked Solana market digests and timestamp-aligned swap forensics."><title>${esc(title)}</title><link rel="icon" type="image/svg+xml" href="/minute-record.svg"><link rel="stylesheet" href="/screen.css"><script defer src="/motion.js"></script></head>
<body><a class="skip" href="#main">Skip to content</a><header class="site">${brand}<nav aria-label="Research modes"><a href="/#movers">Digests</a><a href="/#forensic">Wallet &amp; swaps</a></nav></header>
<main id="main" tabindex="-1">${content}</main>
<footer><span>Read-only Solana research</span><a href="https://www.coingecko.com/en/api" rel="noreferrer">${attribution}</a></footer></body></html>`;
}

const shortKey = value => (typeof value === 'string' && value.length > 12 ? value.slice(0, 4) + '…' + value.slice(-4) : String(value ?? ''));
const cardName = value => String(value || 'token').replace(/[^A-Za-z0-9]+/g, '').slice(0, 16).toLowerCase() || 'token';
function exportPanel(link, label, filename) {
  const svg = esc(link+'?format=card');
  return `<section class="export" aria-labelledby="export-title"><h2 id="export-title">Export this report.</h2><p>Take the numbers, sources, and timestamp with you.</p>
  <div class="action-row"><a class="button" data-export href="${esc(link+'?format=markdown')}">Download Markdown <span class="link-icon link-icon-down" aria-hidden="true"></span></a>
  <a class="secondary" data-card data-filename="${esc(filename)}" href="${svg}">Download Shareable Card <span class="format">PNG</span></a>
  <a class="secondary" href="${svg}" download="${esc(filename.replace(/\.png$/, '.svg'))}">Download SVG</a></div>
  <p class="operation-status" role="status"></p>
  <details class="preview-export"><summary>Preview the visual card</summary><img class="card-preview" src="${svg}" width="1200" height="630" loading="lazy" alt="${esc(label)}"></details></section>`;
}

export function home({ allowFixtures = false } = {}) {
  const picks = allowFixtures
    ? demoAssets.map(a=>`<a class="asset" href="/d/demo-${a.symbol.toLowerCase()}">${esc(a.display)} example</a>`).join('')
    : Object.entries(LIVE_TOKENS).map(([ticker, mint]) => {
      const label = ticker === 'sol' ? 'Wrapped SOL' : ticker === 'jitosol' ? 'JitoSOL' : ticker.toUpperCase();
      return `<li><a href="/move/${mint}"><span>${label}</span><span aria-hidden="true">↗</span></a></li>`;
    }).join('');
  const sample = allowFixtures ? fixtureMarket(demoAssets[0]) : null;
  const series = sample ? movement(sample.pricePoints) : null;
  return layout('Home',`<section class="hero ${allowFixtures ? '' : 'market-cover'}" aria-labelledby="intro">
    <div class="hero-copy"><h1 id="intro">Minute Record<span>.</span></h1><p class="hero-promise">Read the move. Check the fill.</p>
    <p class="lede">Read source-linked Solana market reports, or compare a wallet’s trades with the last closed CoinGecko candle.</p>
    <div class="hero-actions"><a class="button" href="#movers">Look up a token <span class="link-icon link-icon-down-right" aria-hidden="true"></span></a><a class="secondary" href="#forensic">Audit a wallet</a></div></div>
    ${sample ? `<article class="cover-visual" aria-labelledby="sample-title">
      <p class="overline">Example digest · Simulated prices</p>
      <h2 id="sample-title">${esc(sample.asset.symbol)} movement digest</h2>
      <p class="cover-number">${signed(series.percent)}%</p>
      <p class="cover-context">Measured across completed hourly closes</p>
      ${chart(series.points)}
      <a class="secondary" href="/d/demo-sol">Read the full SOL example <span class="link-icon link-icon-up-right" aria-hidden="true"></span></a>
    </article>` : `<aside class="market-index" aria-labelledby="market-index-title">
      <header><h2 id="market-index-title">Market index</h2><span>CoinGecko</span></header>
      <ul>${picks}</ul>
    </aside>`}</section>
    <div class="research"><section class="research-form" id="movers" aria-labelledby="market-title">
      <div><p class="overline">Market digests</p><h2 id="market-title">Look up a token.</h2><p>Read the measured move, trading activity and liquidity. Those figures don’t explain what caused the move.</p></div>
      <form method="get" action="/lookup" data-operation="lookup">
        <label for="mint">Solana token mint or ticker</label><div class="field"><input id="mint" name="mint" required maxlength="44" placeholder="Paste a mint address" spellcheck="false" autocapitalize="off" aria-describedby="mint-help"><button type="submit">Look up</button></div>
        <small id="mint-help">${allowFixtures ? 'An exact mint requests live data. SOL and USDC tickers open labeled examples.' : 'Enter a mint address or use one of the listed tickers to request live data.'}</small><p class="operation-status" role="status"></p>
        ${allowFixtures ? `<div class="quick" aria-label="Labeled examples">${picks}</div>` : ''}</form>
    </section>
    <section class="research-form" id="forensic" aria-labelledby="forensic-title">
      <div><p class="overline">Wallet &amp; swap research</p><h2 id="forensic-title">Compare a fill.</h2><p>See how a USDC-, SOL- or token-paired swap compares with the last closed candle. If there’s no eligible candle, the fill stays unpriced.</p></div>
      <form method="get" action="/forensic" data-operation="audit">
        <label for="wallet">Solana wallet or swap signature</label><div class="field"><input id="wallet" name="wallet" required maxlength="88" placeholder="Paste an address or signature" spellcheck="false" autocapitalize="off" aria-describedby="wallet-help"><button type="submit">Run audit</button></div>
        <small id="wallet-help">A wallet address checks up to 10 recent transactions. A signature checks one swap.</small><p class="operation-status" role="status"></p>
        ${allowFixtures ? '<div class="quick"><a class="asset" href="/d/demo-wallet">Example wallet audit</a></div>' : '<div class="quick" aria-label="Live example"><a class="asset" href="/forensic?wallet=CLZgo6SRhJ571k63KusvvU9ZGx6ze1JqZPz3FVE9WyQH">Try a live wallet (JTO trader)</a></div>'}</form>
    </section></div>`);
}

/** SOL-paired fills: say how the SOL leg was valued (CoinGecko SOL minute candle). */
function solLegNote(row) {
  if (!row.quote) return '';
  const q = row.quote.symbol || 'SOL';
  return ' for ' + row.quote.units.toLocaleString('en-US', { maximumFractionDigits: 6 }) + ' ' + q + ' (' + q + ' leg valued at ' + marketUsd(row.quote.price) + ', ' + q + ' candle closed ' + new Date(row.quote.endMs).toISOString() + ')';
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
    : `<polyline pathLength="1" fill="none" class="plot-line" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${s.map(p=>p.join(',')).join(' ')}"/>`).join('');
  return `<figure class="graph"><svg viewBox="0 0 640 150" role="img" aria-label="Price closes, ${marketUsd(series[0].price)} to ${marketUsd(series.at(-1).price)}"><path stroke="currentColor" opacity=".2" d="M12 27H628M12 82H628M12 140H628"/>${plotted}</svg>
  <figcaption><span>${timestamp(start)}</span><span>${timestamp(end)}</span></figcaption>${segments.length>1?'<p class="dim">Chart gaps indicate missing eligible hours, not flat prices.</p>':''}</figure>`;

}

export function moveFacts(market, changes) {
  const {asset, token, chart} = market;
  const facts = [{label:'Measured change', detail:`${marketUsd(changes.start.price)} → ${marketUsd(changes.end.price)} across completed hourly closes.`, value:signed(changes.percent)+'%',source:chart}];
  if (asset.volume !== null && asset.volume !== undefined) facts.push({label:'24h token volume',detail:'Reported volume for the snapshot, not trading volume attributable to the measured move.',value:usd(asset.volume,0),source:token});
  if (asset.reserve !== null && asset.reserve !== undefined) facts.push({label:'Token reserves',detail:'Reported token reserves in USD. This is not a price-impact estimate.',value:usd(asset.reserve,0),source:token});
  if (asset.spot !== null && asset.spot !== undefined) facts.push({label:'Latest token price',detail:'Spot snapshot; may be later than the last completed chart candle.',value:marketUsd(asset.spot),source:token});
  const ctx = market.context;
  if (ctx?.category?.main) {
    const t = ctx.category.token24h, c = ctx.category.main.change24h;
    const vs = t === null ? '' : Math.sign(t) === Math.sign(c) ? ' The token moved in the same direction as its category over 24h.' : ' The token moved against its category over 24h.';
    facts.push({label:'Sector context',detail:'CoinGecko category "'+ctx.category.main.name+'" market cap change over 24h'+(t===null?'':'; token 24h price change '+signed(t)+'%')+'.'+vs+' A shared sector move is context, not a cause.',value:signed(c)+'%',source:ctx.category.categorySource||ctx.category.source});
  } else if (ctx?.category?.names?.length) {
    facts.push({label:'CoinGecko categories',detail:'Categories listed for this token. No category market data matched.',value:ctx.category.names.slice(0,2).join(', '),source:ctx.category.source});
  }
  if (ctx?.trending) facts.push({label:'Solana trending pools',detail:ctx.trending.rank?'A pool with this token is in the current GeckoTerminal Solana trending list ('+ctx.trending.of+' pools). Attention, not a cause.':'No pool with this token is in the current GeckoTerminal Solana trending list ('+ctx.trending.of+' pools).',value:ctx.trending.rank?'#'+ctx.trending.rank:'Not trending',source:ctx.trending.source});
  if (ctx?.pool) facts.push({label:'Top pool order flow (24h)',detail:ctx.pool.name+(ctx.pool.dex?' on '+ctx.pool.dex:'')+': '+ctx.pool.buys.toLocaleString('en-US')+' buys vs '+ctx.pool.sells.toLocaleString('en-US')+' sells'+(ctx.pool.buyers!==null&&ctx.pool.sellers!==null?' from '+ctx.pool.buyers.toLocaleString('en-US')+' buyers and '+ctx.pool.sellers.toLocaleString('en-US')+' sellers':'')+'. Counts, not volume.',value:ctx.pool.buys+ctx.pool.sells>0?Math.round(100*ctx.pool.buys/(ctx.pool.buys+ctx.pool.sells))+'% buys':'No trades',source:ctx.pool.source});
  return facts;
}
function provenance(source) {
  return `<details><summary>${esc(source.kind)} · source and timestamp</summary><p><a href="${esc(source.documentation)}" rel="noreferrer">Endpoint documentation</a><br><code>${esc(source.endpoint)}</code><br>${esc(source.kind === 'Fixture'?'Scenario cutoff':'Fetched')} ${esc(source.asOf)}${source.requestedAt?`<br>Completion cutoff (request start) ${esc(source.requestedAt)}`:''}</p></details>`;
}

export function movePage(market, changes, link) {
  const {asset,mode} = market;
  const demo = mode === 'fixture';
  const cards = moveFacts(market,changes).map(f=>`<article><p class="overline">${esc(f.label)}</p><h3>${esc(f.value)}</h3><p>${esc(f.detail)}</p>${provenance(f.source)}</article>`).join('');
  return layout(`${asset.symbol} movement digest`, `<section class="digest-head"><p class="overline"><i></i> SOLANA / ${demo?'ILLUSTRATIVE FIXTURE':'LIVE SNAPSHOT'}</p><h1>${esc(asset.symbol)} movement digest.</h1><p class="report-value">${signed(changes.percent)}%</p><p class="lede">${esc(asset.display)} · ${marketUsd(changes.start.price)} to ${marketUsd(changes.end.price)}. Price, volume and reserve context do not establish causation.</p>${demo?'<p class="notice">Simulated market figures for a real mint. The cited endpoint shapes are documented; these numbers were not fetched live.</p>':''}</section>
  <section class="panel digest-panel" aria-labelledby="path"><h2 id="path">Price path</h2><p class="mono dim">COMPLETED HOURLY CLOSES / USD</p>${chart(changes.points)}</section><section class="facts" aria-labelledby="evidence-heading"><h2 id="evidence-heading">Evidence notes<span>Context, not causation</span></h2>${cards}</section>${exportPanel(link, 'Shareable card: '+asset.symbol+' '+signed(changes.percent)+'% movement digest', cardName(asset.symbol)+'-move-card.png')}`,{demo});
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
  const headline = result.priced ? usd(result.estimatedCost)+' adverse.' : 'This fill is unpriced.';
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
    `<section class="digest-head"><p class="overline"><i></i> ${overline}</p><h1>${headline}</h1><p class="lede">${result.priced} of ${result.rows.length} ${demo ? 'sample fills' : 'live fill(s)'} priced; ${result.excluded} excluded.${result.priced ? ' Favorable fills improved on the benchmark by '+usd(result.favorableDifference)+' and are shown separately.' : ' No dollar gap was estimated.'}</p>${notice}</section>
  <section class="panel digest-panel"><h2>Fill-by-fill evidence</h2><p>Positive bps are adverse. All prices are per unit, in USD.</p><div class="table-wrap" tabindex="0" role="region" aria-label="Fill comparison, scroll to see all columns"><table><thead><tr><th scope="col">Fill</th><th scope="col">Execution</th><th scope="col">Reference</th><th scope="col">Gap</th></tr></thead><tbody>${rows}</tbody></table></div><p>Candles come from the token's top CoinGecko pool, or from its USDC, USDT or SOL pool when the top pool is a spoofed pair or had no trade in the 180 s before the fill. Eligible reference: the latest traded pool candle for the same token, quoted in USD, that closed at or before the fill and no more than ${result.maxAgeMs / 1000} seconds earlier. Empty candles and candles still open at fill time are ignored. Unpriced fills are excluded, not counted as zero.</p>${sources}</section>${exportPanel(link, 'Shareable card: fill forensics', demo ? 'demo-wallet-card.png' : 'swap-'+String(report.signature).slice(0,8)+'-card.png')}`,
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
  return layout(empty?'No observations':'Not available',`<section class="digest-head error-state"><p class="overline"><i></i> ${empty?'INSUFFICIENT EVIDENCE':'LOOKUP UNAVAILABLE'}</p><h1>${title}</h1><p class="lede">${esc(message)}</p><div class="action-row">${retryPath?`<a class="button" href="${esc(retryPath)}">Try again</a>`:''}<a class="${retryPath?'secondary':'button'}" href="/#movers">Back to research</a></div></section>`);
}
export {movement};

const usdx = n => usd(n, n !== 0 && Math.abs(n) < 1 ? 4 : 2);
const solscanTx = sig => 'https://solscan.io/tx/' + encodeURIComponent(sig);
const fmtUnits = n => n.toLocaleString('en-US', {maximumFractionDigits: 6});

function walletRowsHtml(report) {
  return report.entries.map(({row, reason}) => {
    const when = new Date(row.time).toISOString().replace('T', ' ').replace('.000Z', ' UTC');
    const label = `<strong>${row.side.toUpperCase()} ${esc(fmtUnits(row.units))} ${esc(row.symbol)}</strong><br><small>${esc(solLegNote(row))}${row.quote ? '<br>' : ''}${when}<br><a href="${esc(solscanTx(row.signature))}" rel="noreferrer"><code>${esc(shortKey(row.signature))}</code></a></small>`;
    const ref = row.ref ? `${marketUsd(row.ref.price)}<br><small>Closed ${row.skewSeconds}s before fill</small>` : `<span class="unpriced">Unpriced</span><br><small>${esc(reason || '')}</small>`;
    const gap = row.ref ? `${fmtBps(row.gapBps)}<br><small>${row.disadvantage >= 0 ? `${usdx(row.disadvantage)} adverse` : `${usdx(-row.disadvantage)} favorable`}</small>` : 'Not counted';
    return `<tr><td>${label}</td><td>${usdx(row.valueUsd)}<br><small>${marketUsd(row.price)} / token</small></td><td>${ref}</td><td>${gap}</td></tr>`;
  }).join('');
}

function statGrid(items) {
  return '<dl class="stats">' + items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('') + '</dl>';
}

export function walletPage(report, link) {
  const s = walletSummary(report.result);
  const plural = n => (n === 1 ? '' : 's');
  const head = s.matched
    ? `${usdx(s.adverseUsd)} adverse across ${s.matched} swap${plural(s.matched)}.`
    : s.swaps ? 'Swaps found. None priced.' : 'No USDC or SOL swaps found.';
  const lede = `Wallet <code>${esc(shortKey(report.wallet))}</code> · ${report.scanned} recent transactions${report.before ? ' (older page)' : ''}. ${s.swaps} single-pair swap${plural(s.swaps)} detected, ${s.matched} matched to a closed CoinGecko minute candle, ${s.unpriced} unpriced and excluded.${report.nextBefore && report.scanned < 10 ? ' Fewer than 10 transactions came back before the time limit, so this page is partial; use the button below to continue with older ones.' : ''}`;
  const stats = statGrid([
    ['Transactions scanned', String(report.scanned)],
    ['Single-pair swaps found', String(s.swaps)],
    ['Matched / unpriced', `${s.matched} / ${s.unpriced}`],
    ['Executed notional (priced)', usdx(s.executedUsd)],
    ['Adverse execution', usdx(s.adverseUsd)],
    ['Favorable execution', usdx(s.favorableUsd)],
    ['Net vs. reference', s.netBps == null ? 'Unpriced' : fmtBps(s.netBps)],
    ['Adverse only', s.adverseBps == null ? 'Unpriced' : fmtBps(s.adverseBps)],
  ]);
  const older = report.nextBefore ? `<a class="secondary" href="/forensic?wallet=${esc(encodeURIComponent(report.wallet))}&amp;before=${esc(encodeURIComponent(report.nextBefore))}">Scan 10 older transactions</a>` : '';
  const skipped = report.skipped.length
    ? `<details open><summary>${report.skipped.length} transaction${plural(report.skipped.length)} not priced, with the reason for each</summary><ul class="skipped">${report.skipped.map(k => `<li><a href="${esc(solscanTx(k.signature))}" rel="noreferrer"><code>${esc(shortKey(k.signature))}</code></a> · ${esc(skipReason[k.reason] || k.reason)}</li>`).join('')}</ul></details>`
    : '';
  const table = s.swaps
    ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Per-swap comparison, scroll to see all columns"><table><thead><tr><th scope="col">Swap</th><th scope="col">Execution</th><th scope="col">Closed candle</th><th scope="col">Gap</th></tr></thead><tbody>${walletRowsHtml(report)}</tbody></table></div>`
    : '<p class="notice">None of these transactions was a single-pair swap for this wallet, so there is nothing to price. The reason for each transaction is listed below. Try older transactions or another wallet.</p>';
  const file = 'wallet-' + report.wallet.slice(0, 6) + '-card.png';
  const cgSource = {kind: 'CoinGecko API', endpoint: '/onchain/networks/solana/tokens/{mint}/ohlcv/minute?aggregate=1&limit=12&currency=usd&before_timestamp={fill}', documentation: 'https://docs.coingecko.com/demo/reference/pool-ohlcv-contract-address', asOf: report.scannedAt};
  return layout('Wallet hidden-slippage digest',
    `<section class="digest-head"><p class="overline"><i></i> SOLANA / LIVE WALLET SCAN / ${s.matched}/${s.swaps} MATCHED</p><h1>${esc(head)}</h1><p class="lede">${lede}</p><p class="notice">Live Solana RPC + CoinGecko minute candles. Net bps are weighted by reference notional over matched swaps only; unpriced swaps are excluded, never counted as zero. Benchmark gaps are not fees.</p></section>
  <section class="panel digest-panel"><h2>Swap-by-swap evidence</h2>${stats}<p>Positive bps are adverse for the wallet. Execution is the quote leg in USD (USDC as-is; SOL, USDT or another token valued at its own closed CoinGecko minute candle) divided by token units.</p>${table}${skipped}${older}<p>Eligible reference: the latest traded pool candle for the same token, quoted in USD, that closed at or before the fill and no more than ${report.result.maxAgeMs / 1000} seconds earlier.</p>${report.chain ? provenance(report.chain) : ''}${provenance(cgSource)}</section>${exportPanel(link, 'Shareable card: wallet hidden-slippage digest', file)}`);
}

export function walletMarkdown(report) {
  const s = walletSummary(report.result);
  const rows = report.entries.map(({row, reason}) =>
    `| ${new Date(row.time).toISOString()} | \`${textSafe(row.signature)}\` | ${row.side} ${row.units} ${textSafe(row.symbol)}${solLegNote(row)} | ${marketUsd(row.price)} | ${row.ref ? `${marketUsd(row.ref.price)} (candle ${new Date(row.ref.startMs).toISOString()}–${new Date(row.ref.endMs).toISOString()}, closed ${row.skewSeconds}s earlier)` : 'Unpriced: ' + textSafe(reason || '')} | ${row.ref ? `${fmtBps(row.gapBps)} (${usdx(row.disadvantage)})` : 'excluded'} |`).join('\n');
  const skipped = report.skipped.map(k => `- \`${textSafe(k.signature)}\`: ${skipReason[k.reason] || k.reason}`).join('\n');
  return `# Wallet hidden-slippage forensic digest\n\nMode: live Solana RPC + CoinGecko minute candles.\n\nWallet: \`${textSafe(report.wallet)}\`\nScanned: ${report.scannedAt} · ${report.scanned} recent transactions${report.before ? ' before ' + textSafe(report.before) : ''}\n\n` +
    `## Summary\n\n- Transactions scanned: ${report.scanned}\n- Single-pair swaps found: ${s.swaps}\n- Matched to a closed candle: ${s.matched}\n- Unpriced (excluded): ${s.unpriced}\n- Executed notional (priced): ${usdx(s.executedUsd)}\n- Adverse execution: ${usdx(s.adverseUsd)}${s.adverseBps == null ? '' : ' (' + fmtBps(s.adverseBps) + ')'}\n- Favorable execution: ${usdx(s.favorableUsd)}\n- Net vs. reference: ${s.netBps == null ? 'unpriced' : `${usdx(s.netUsd)} (${fmtBps(s.netBps)}, reference-notional weighted)`}\n\n` +
    (s.swaps ? `## Swaps\n\n| Time (UTC) | Signature | Fill | Execution | Reference | Gap |\n|---|---|---|---|---|---|\n${rows}\n\n` : 'No single-pair swaps in this window.\n\n') +
    (skipped ? `## Not priced (reason per transaction)\n\n${skipped}\n\n` : '') +
    `Reference: latest traded same-token USD pool candle closed at or before the fill; maximum age ${report.result.maxAgeMs / 1000}s inclusive. Positive means adverse. Unpriced swaps are excluded, not zero. Benchmark gaps are not fees.\n\nSolana: ${report.chain?.endpoint || 'n/a'} (as of ${report.chain?.asOf || 'n/a'})\n\nData by CoinGecko API: https://www.coingecko.com/en/api\n`;
}
