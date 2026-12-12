import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { auditMarkdown, auditPage, errorPage, home, layout, moveMarkdown, movePage } from '../lib/presentation.js';
import { audit, demoAssets, demoFills, demoReferences, fixtureMarket, movement } from '../lib/domain.js';

import { moveCard, swapCard } from '../lib/card.js';

const root=new URL('../',import.meta.url);
const revision=execFileSync('git',['rev-parse','--short=7','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const dir=resolve(process.argv[2] ?? './dist/signal-ledger');
await mkdir(dir,{recursive:true});
const write=(name,body)=>writeFile(join(dir,name),body);
const marked=md=>md+`\nPreview source revision: \`${revision}\`. Local illustrative fixture only.\n`;
const menu=[
  ['index.html','Overview'],['sol.html','SOL digest'],['usdc.html','USDC digest'],
  ['wallet.html','Wallet forensics'],['precision.html','Precision example'],['states.html','States'],
];
function shell(html,active){
  return html
    .replace('href="/screen.css"','href="./screen.css"')
    .replace('src="/motion.js"','src="./motion.js"')
    .replaceAll('/minute-record.svg','./minute-record.svg')
    .replaceAll('href="/"','href="./index.html"')
    .replaceAll('href="/#','href="./index.html#')
    .replaceAll('href="/d/demo-sol"','href="./sol.html"').replaceAll('href="/d/demo-usdc"','href="./usdc.html"')
    .replaceAll('href="/d/demo-wallet"','href="./wallet.html"')
    .replace('Data by CoinGecko API</a>','CoinGecko API documentation</a>')
    .replace('<main id="main" tabindex="-1">',`<main id="main" tabindex="-1"><aside class="preview-banner"><strong>Browser demo</strong><span>Local fixtures only. No live prices or wallet access.</span><span>Source <code>${revision}</code></span></aside>
    <nav class="preview-nav" aria-label="Demo views">${menu.map(([path,label],i)=>`<a href="./${path}"${i===active?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`);
}
const homePreview=shell(home(),0)
  .replace('method="get" action="/lookup" data-operation="lookup"','data-demo="lookup"')
  .replace('method="get" action="/forensic" data-operation="audit"','data-demo="audit"')
  .replace(' name="mint"','').replace(' name="wallet"','')
  .replace('Solana wallet or swap signature','Demo wallet reference')
  .replace('placeholder="Paste an address or signature"','placeholder="Enter demo-wallet"')
  .replace('An exact mint requests live data. SOL and USDC tickers open labeled examples.','Use SOL or USDC, or the known mint for either fixture. No lookup leaves your browser.')
  .replace('A wallet address checks up to 10 recent transactions. A signature checks one swap.','This preview accepts demo-wallet only. No address is sent.')
  .replace('</head>','<script defer src="./demo.js"></script></head>');
await write('index.html',homePreview);
for (const [i,asset] of demoAssets.entries()){
  const slug=asset.symbol.toLowerCase(), market=fixtureMarket(asset), changes=movement(market.pricePoints);
  const html=shell(movePage(market,changes,'./'+slug),i+1).replace(`href="./${slug}?format=markdown"`,`href="./${slug}-digest.md" download`).replaceAll(`./${slug}?format=card`,`./${slug}-card.svg`);
  await write(slug+'-card.svg',moveCard(market,changes));
  await write(slug+'.html',html);
  await write(slug+'-digest.md',marked(moveMarkdown(market,changes)));
}
await write('wallet.html',shell(auditPage(),3).replace('href="/d/demo-wallet?format=markdown"','href="./wallet-forensics.md" download').replaceAll('/d/demo-wallet?format=card','./wallet-card.svg'));
await write('wallet-card.svg',swapCard({ mode:'fixture', result:audit(demoFills,demoReferences) }));
await write('wallet-forensics.md',marked(auditMarkdown()));
const micro=fixtureMarket({mint:'{token_address}',symbol:'MICRO',display:'Synthetic precision sample',prices:[],volume:null,reserve:null});
micro.pricePoints=[{time:Date.parse('2026-12-09T12:00:00Z'),price:2.5e-13},{time:Date.parse('2026-12-09T14:00:00Z'),price:5e-13}];
const changes=movement(micro.pricePoints);
await write('precision.html',shell(movePage(micro,changes,'./precision'),4)
  .replaceAll('./precision?format=card','./precision-card.svg')
  .replace('href="./precision?format=markdown"','href="./precision-digest.md" download')
  .replace('Simulated market figures for a real mint. The cited endpoint shapes are documented; these numbers were not fetched live.',
    'Synthetic token fixture, not a real mint. The 13:00 UTC candle is missing. The two observed closes remain disconnected. Small nonzero prices use scientific notation.'));
await write('precision-card.svg',moveCard(micro,changes));
await write('precision-digest.md',marked(moveMarkdown(micro,changes)+'\nSynthetic token fixture, not a real mint. The 13:00 UTC candle is missing; no price is inferred for that hour.\n'));
const specimens=`<section class="digest-head"><p class="overline">Read-only preview / component specimens</p><h1>Feedback states.</h1><p class="lede">These examples illustrate presentation, not current market or connection status. This page does not run a timer or call an API.</p></section>
<div class="paths"><article class="panel"><p class="overline">01 / Pending</p><h2>Checking availability</h2><p>Shown only while a real request is pending on the server version. An outstanding request keeps the input and action in view.</p><button type="button" disabled>Look up</button><p class="operation-status">Checking whether market data is available…</p></article>
<article class="panel"><p class="overline">02 / Retry</p><h2>Lookup unavailable</h2><p>On a temporary error, the server shows a retry for the same mint. This fixture link opens a working sample instead.</p><a class="button" href="./sol.html">Open sample digest</a></article>
<article class="panel"><p class="overline">03 / Empty</p><h2>Not enough observations.</h2><p>At least two eligible closes are needed. No movement or price is estimated for missing evidence.</p></article>
<article class="panel"><p class="overline">04 / Export feedback</p><h2>Download requested</h2><p>Feedback confirms the action, not that the browser saved the file.</p><a class="button" href="./wallet.html">Try wallet export</a></article></div>`;
await write('states.html',shell(layout('Feedback states',specimens,{demo:true}),5));
await write('minute-record.svg',await readFile(new URL('../public/minute-record.svg',import.meta.url)));
await write('motion.js',await readFile(new URL('../public/motion.js',import.meta.url)));
await write('demo.js',await readFile(new URL('../public/fixture-navigation.js',import.meta.url)));
const css=await readFile(new URL('../public/screen.css',import.meta.url),'utf8');
await write('screen.css',css+`
.preview-banner { display:flex; align-items:center; flex-wrap:wrap; gap:8px 12px; padding:12px 0; border-bottom:1px solid var(--line); color:var(--muted); font-size:.85rem; }
.preview-banner strong { color:var(--ink); background:var(--sheet); border-radius:4px; padding:2px 7px; }
.preview-banner span:last-child { margin-left:auto; white-space:nowrap; }
.preview-nav { display:flex; flex-wrap:wrap; gap:0 16px; }
.preview-nav a { display:inline-flex; min-height:44px; align-items:center; color:var(--muted); }
.preview-nav a[aria-current=page] { color:var(--focus); font-weight:750; }
button:disabled { cursor:not-allowed; opacity:.82; }
`);
