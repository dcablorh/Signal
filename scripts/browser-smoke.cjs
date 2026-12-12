const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {mkdir,readFile}=require('node:fs/promises');
const {resolve}=require('node:path');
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
  const seed=await live.market(SOL);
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
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,ignoreDefaultArgs:process.env.QA_USE_SHM?['--disable-dev-shm-usage']:[]});
    const shotDir=process.env.MINUTE_RECORD_SHOTS;
    if(shotDir) await mkdir(shotDir,{recursive:true});
    for(const [width,height] of [[320,568],[390,844],[1440,900]]){
      const page=await browser.newPage({viewport:{width,height},acceptDownloads:true,reducedMotion:width<1440?'reduce':'no-preference'});
      const errors=[], external=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',message=>{if (message.type()==='warning' || /content security policy/i.test(message.text())) errors.push(message.text());});
      await page.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();external.push(new URL(r.request().url()).origin);return r.abort();});
      const screen=async name=>{if(shotDir){await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:resolve(shotDir,width+'-'+name+'.png'),animations:'disabled'});}};
      await page.goto(origin,{waitUntil:'networkidle'});
      assert.equal(await page.title(),'Minute Record · Solana research');
      await page.getByRole('heading',{name:'Minute Record.'}).waitFor();
      if(await page.evaluate(()=>document.documentElement.scrollWidth)>width) console.log('overflow',await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>[e.className.baseVal??e.className,e.localName,Math.round(e.getBoundingClientRect().right),e.textContent.slice(0,35)])));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      const hero=page.locator('.hero');
      assert.equal(await hero.getByRole('link',{name:'Look up a token'}).count(),1);
      const primary=await hero.getByRole('link',{name:'Look up a token'}).boundingBox();
      assert(primary && primary.y+primary.height<height);
      await hero.getByText('Example digest · Simulated prices').waitFor();
      assert.match(await hero.locator('.cover-number').textContent(),/\+7\.89%/);
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Skip to content');
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
      await page.locator('main').evaluate(e=>e.blur());
      await screen('landing');
      await hero.getByRole('link',{name:'Read the full SOL example'}).click();
      await page.getByRole('heading',{name:'SOL movement digest.'}).waitFor();
      await page.getByText('Fixture · source and timestamp').first().focus();
      await page.keyboard.press('Enter');
      const source=page.locator('details[open] p').first();
      assert.equal(await source.evaluate(e=>getComputedStyle(e).animationDuration),width<1440?'0s':'0.24s');
      await page.getByRole('link',{name:'Endpoint documentation'}).first().waitFor();
      await screen('digest');
      await page.getByText('Preview the visual card').click();
      assert.equal(await page.locator('.card-preview').evaluate(async image=>{await image.decode();return image.naturalWidth;}),1200);
      const [png]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download Shareable Card'}).click()]);
      const rendered=await readFile(await png.path());
      assert.equal(rendered.subarray(1,4).toString(),'PNG');
      assert.equal(rendered.readUInt32BE(16),2400);
      assert.equal(rendered.readUInt32BE(20),1260);
      const [visual]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download SVG'}).click()]);
      assert.match(await readFile(await visual.path(),'utf8'),/Minute Record.*ILLUSTRATIVE FIXTURE/);
      // Force a distinct request to exercise SVG recovery even if preview was cached.
      await page.locator('a[data-card]').evaluate(a=>a.href+='&qa=conversion');
      await page.route(/qa=conversion$/,r=>r.abort(),{times:1});
      await page.getByRole('link',{name:'Download Shareable Card'}).click();
      await page.getByRole('status').getByText('PNG conversion is unavailable.',{exact:false}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download Markdown'}).click()]);
      assert.equal(download.suggestedFilename(),'movement-digest.md');
      assert.match(await readFile(await download.path(),'utf8'),/\+7\.89%/);
      await page.getByRole('status').getByText('Download requested.',{exact:false}).waitFor();
      await page.goto(origin+'/#forensic');
      const wallet=page.getByLabel('Solana wallet or swap signature');
      assert.equal(await wallet.inputValue(),'');
      await page.getByRole('button',{name:'Run audit'}).click();
      assert.equal(await wallet.evaluate(e=>e.validity.valueMissing),true);
      await wallet.fill('demo-wallet');
      await wallet.press('Enter');
      await page.getByRole('heading',{name:'$50.00 adverse.'}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.getByRole('cell',{name:'Unpriced',exact:true}).waitFor();
      if(width<1440) {
        await page.locator('.table-wrap').focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(()=>document.querySelector('.table-wrap').scrollLeft>0);
      }
      await screen('fill-forensics');
      await page.getByText('3 of 4 sample fills priced; 1 excluded.',{exact:false}).waitFor();
      const [forensic]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download Markdown'}).focus().then(()=>page.keyboard.press('Enter'))]);
      assert.equal(forensic.suggestedFilename(),'fill-forensics-demo.md');
      const saved=await readFile(await forensic.path(),'utf8');
      assert.match(saved,/\$50\.00 .* \$4\.00 .* 3\/4 priced; 1 excluded\./);
      assert.match(saved,/carried-forward zero-volume candles are not used/);
      assert.match(saved,/pool-ohlcv-contract-address/);
      const invalid = await page.goto(origin+'/lookup?mint=not-a-mint');
      assert.equal(invalid.status(),400);
      await page.getByRole('heading',{name:'No digest this time.'}).waitFor();
      const bad = await page.goto(origin+'/d/not-a-signed-report');
      assert.equal(bad.status(),404);
      await page.getByRole('link',{name:'Back to research'}).click();
      await page.getByRole('heading',{name:'Look up a token.'}).waitFor();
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
      assert.deepEqual(errors,[]);
      assert.deepEqual(external,[]);
      await page.close();
      console.log(width+'px mover and wallet UI, real pending/retry, empty state, source cutoff, precision, motion preferences, keyboard and downloaded files passed');
    }
  } finally {await browser?.close(); await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1});
