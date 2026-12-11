const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {readFile}=require('node:fs/promises');
(async()=>{
  const {makeServer}=await import('../server.js');
  const {SOL,USDC}=await import('../lib/domain.js');
  const {createCoinGecko}=await import('../lib/coingecko.js');
  const cutoff=Date.parse('2026-12-09T13:00:00Z');
  const clock=()=>cutoff-500;
  const candle=(hour,price)=>([(cutoff-hour*3_600_000)/1000,price,price,price,price,10]);
  // Local transport fixture; no external request or real credential.
  const live=createCoinGecko({clock,key:'test-fixture',fetcher:async url=>new Response(JSON.stringify(url.includes('ohlcv')?
    {meta:{base:{address:SOL}},data:{attributes:{ohlcv_list:[candle(1,1),candle(2,5e-13),candle(4,2.5e-13)]}}}:
    {data:{attributes:{address:SOL,symbol:'SOL',name:'Wrapped SOL'}}}))});
  const {UpstreamError}=await import('../lib/coingecko.js');
  let release=null, fail=false;
  const seed=await live(SOL);
  const adapter=async mint=>{
    if (mint===SOL && release) await release.promise;
    if (mint===USDC && fail) {fail=false;throw new UpstreamError(502,'Provider test interruption.');}
    if (mint===USDC) return {...seed,asset:{...seed.asset,symbol:'USDC'}};
    if (mint==='11111111111111111111111111111111') return {...seed,pricePoints:[]};
    return seed;
  };
  const server=makeServer({live:adapter}).listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
    for(const width of [375,1280]){
      const page=await browser.newPage({viewport:{width,height:950},acceptDownloads:true,reducedMotion:width===375?'reduce':'no-preference'});
      await page.goto(origin,{waitUntil:'networkidle'});
      await page.locator('.asset').filter({hasText:'Wrapped SOL'}).click();
      await page.getByRole('heading',{name:'SOL movement digest.'}).waitFor();
      await page.getByText('Fixture · source and timestamp').first().focus();
      await page.keyboard.press('Enter');
      const source=page.locator('details[open] p').first();
      assert.equal(await source.evaluate(e=>getComputedStyle(e).animationDuration),width===375?'0s':'0.24s');
      await page.getByRole('link',{name:'Endpoint documentation'}).first().waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download Markdown'}).click()]);
      assert.equal(download.suggestedFilename(),'movement-digest.md');
      assert.match(await readFile(await download.path(),'utf8'),/\+7\.89%/);
      await page.getByRole('status').getByText('Download requested.',{exact:false}).waitFor();
      await page.goto(origin+'/#forensic');
      await page.getByRole('button',{name:'Run audit'}).click();
      await page.getByRole('heading',{name:'$50.00 adverse.'}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.getByRole('cell',{name:'Unpriced',exact:true}).waitFor();
      await page.getByText('3 of 4 sample fills priced; 1 excluded.',{exact:false}).waitFor();
      const [forensic]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download Markdown'}).focus().then(()=>page.keyboard.press('Enter'))]);
      assert.equal(forensic.suggestedFilename(),'fill-forensics-demo.md');
      const saved=await readFile(await forensic.path(),'utf8');
      assert.match(saved,/\$50\.00 .* \$4\.00 .* 3\/4 priced; 1 excluded\./);
      assert.match(saved,/carried-forward zero-volume candles are not used/);
      assert.match(saved,/pool-ohlcv-contract-address/);
      await page.goto(origin+'/#movers');
      await page.getByLabel('Solana token mint or demo ticker').fill(SOL);
      let unlock;
      release={promise:new Promise(resolve=>{unlock=resolve;})};
      try {
        const pending=await page.getByLabel('Solana token mint or demo ticker').evaluate(input=>{
          input.form.requestSubmit();
          return [input.form.querySelector('[role=status]').textContent,input.form.querySelector('button').getAttribute('aria-disabled')];
        });
        assert.deepEqual(pending,['Checking whether market data is available…','true']);
      } finally {unlock();release=null;}
      await page.getByText('Chart gaps indicate missing eligible hours, not flat prices.').waitFor();
      await page.getByText('$2.50000e-13 to $5.00000e-13',{exact:false}).waitFor();
      await page.getByText('CoinGecko API · source and timestamp').first().click();
      await page.getByText('Completion cutoff (request start) 2026-12-09T12:59:59.500Z',{exact:false}).waitFor();
      const [fresh]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download Markdown'}).click()]);
      assert.match(await readFile(await fresh.path(),'utf8'),/\$2\.50000e-13 → \$5\.00000e-13.*completion cutoff 2026-12-09T12:59:59.500Z/);
      fail=true;
      await page.goto(origin+'/move/'+USDC);
      await page.getByRole('heading',{name:'No digest this time.'}).waitFor();
      await page.getByRole('link',{name:'Try again'}).click();
      await page.getByRole('heading',{name:'USDC movement digest.'}).waitFor();
      await page.goto(origin+'/move/11111111111111111111111111111111');
      await page.getByRole('heading',{name:'Not enough observations.'}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.close();
      console.log(width+'px mover and wallet UI, real pending/retry, empty state, source cutoff, precision, motion preferences, keyboard and downloaded files passed');
    }
  } finally {await browser?.close(); await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1});
