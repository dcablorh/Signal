import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createCoinGecko, UpstreamError } from './lib/coingecko.js';
import { demoAssets, demoWallet, fixtureMarket, isPubkey } from './lib/domain.js';
import { auditMarkdown, auditPage, errorPage, home, movement, moveMarkdown, movePage } from './lib/presentation.js';

const css = await readFile(new URL('./public/screen.css',import.meta.url));
const script = await readFile(new URL('./public/motion.js',import.meta.url));
const demos = new Map(demoAssets.map(a=>['demo-'+a.symbol.toLowerCase(),a]));
const headers = {
  'Content-Security-Policy':"default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'
};
export function makeServer({live=createCoinGecko({key:process.env.COINGECKO_API_KEY})}={}) {
  const snapshots = new Map();
  return createServer(async (req,res) => {
    const start = (status,type='text/html; charset=utf-8',extra={}) => res.writeHead(status,{...headers,'Content-Type':type,...extra});
    const page = (body,status=200) => { start(status); res.end(body); };
    const redirect = url => { start(303,'text/plain; charset=utf-8',{Location:url}); res.end(); };
    const markdown = (content,fileName) => { start(200,'text/markdown; charset=utf-8',{'Content-Disposition':'attachment; filename="'+fileName+'"'}); res.end(content); };
    let retryPath;
    try {
      if (req.method!=='GET') {start(405,'text/plain; charset=utf-8',{Allow:'GET'}); res.end('Only GET is supported.'); return;}
      const url = new URL(req.url,'http://localhost');
      const format=url.searchParams.get('format');
      if (url.pathname==='/') return page(home());
      if (url.pathname==='/screen.css') {start(200,'text/css; charset=utf-8');res.end(css);return;}
      if (url.pathname==='/motion.js') {start(200,'text/javascript; charset=utf-8');res.end(script);return;}
      if (url.pathname==='/lookup') {
        const input=url.searchParams.get('mint')?.trim() ?? '';
        const fixture=demos.get('demo-'+input.toLowerCase());
        if (fixture) return redirect('/d/demo-'+fixture.symbol.toLowerCase());
        if (!isPubkey(input)) return page(errorPage('Enter a valid Solana token mint or choose a demo ticker.'),400);
        return redirect('/move/'+input);
      }
      if (url.pathname==='/forensic') {
        const wallet=url.searchParams.get('wallet')?.trim() ?? '';
        if (wallet.toLowerCase()===demoWallet) return redirect('/d/demo-wallet');
        return page(errorPage(isPubkey(wallet)?'Live wallet history is not connected. Use demo-wallet to test the method.':'Enter demo-wallet or a valid Solana wallet address.'),isPubkey(wallet)?501:400);
      }
      if (url.pathname==='/d/demo-wallet') return format==='markdown'?markdown(auditMarkdown(),'fill-forensics-demo.md'):page(auditPage());
      const route=url.pathname.match(/^\/(d|move)\/([^/]+)$/);
      if (route) {
        const [,mode,id]=route;
        if (mode==='move') {
          if (!isPubkey(id)) return page(errorPage('That Solana token mint is invalid.'),400);
          retryPath='/move/'+id;
          const market=await live(id);
          if (!movement(market.pricePoints)) return page(errorPage('At least two eligible hourly closes are needed to report a move. No change was estimated.',{kind:'empty',retryPath}),422);
          const key='live-'+createHash('sha256').update(JSON.stringify(market)).digest('hex').slice(0,24);
          if (snapshots.size>=128 && !snapshots.has(key)) snapshots.delete(snapshots.keys().next().value);
          snapshots.set(key,{market,until:Date.now()+24*3_600_000});
          return redirect('/d/'+key+(format==='markdown'?'?format=markdown':''));
        }
        const snapshot=snapshots.get(id);
        if (snapshot && snapshot.until<=Date.now()) snapshots.delete(id);
        const market=demos.has(id)?fixtureMarket(demos.get(id)):snapshots.get(id)?.market;
        if (!market) return page(errorPage('This digest is missing or expired. Start a new lookup.'),404);
        const changes=movement(market.pricePoints);
        return format==='markdown'?markdown(moveMarkdown(market,changes),'movement-digest.md'):page(movePage(market,changes,url.pathname));
      }
      return page(errorPage('That page was not found.'),404);
    } catch (error) {
      if (error instanceof UpstreamError) return page(errorPage(error.message,{kind:error.status===404?'empty':'error',retryPath:[429,502].includes(error.status)?retryPath:undefined}),error.status);
      console.error(error?.name ?? 'Unexpected error');
      return page(errorPage('Something went wrong. Please try again.'),500);
    }
  });
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.env.PORT || 3000);
  makeServer().listen(port,process.env.HOST || '127.0.0.1',()=>console.log('Signal / Ledger is running on port '+port));
}
