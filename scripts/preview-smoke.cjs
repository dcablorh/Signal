const assert=require('node:assert/strict');
const {once}=require('node:events');
const {readFile}=require('node:fs/promises');
const {extname,resolve}=require('node:path');
const {createServer}=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.md':'text/markdown','.svg':'image/svg+xml'};
const directory=resolve(process.argv[2] ?? 'dist/signal-ledger');
(async()=>{
  const server=createServer(async(req,res)=>{
    const match=/^\/signal-ledger\/([a-z.-]+)$/.exec(req.url);
    if(!match || !types[extname(match[1])]){res.writeHead(404).end();return;}
    try{res.writeHead(200,{'Content-Type':types[extname(match[1])]+'; charset=utf-8'}).end(await readFile(resolve(directory,match[1])));}
    catch{res.end();}
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  const prefix='http://127.0.0.1:'+server.address().port+'/signal-ledger/';
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,ignoreDefaultArgs:process.env.QA_USE_SHM?['--disable-dev-shm-usage']:[]});
    for(const width of [375,1280]){
      const page=await browser.newPage({viewport:{width,height:900},acceptDownloads:true,reducedMotion:'reduce'});
      await page.route('**/*',route=>{assert.ok(route.request().url().startsWith(prefix));return route.continue();});
      await page.goto(prefix+'index.html');
      await page.getByText('Local fixtures only.',{exact:false}).waitFor();
      await page.getByRole('link',{name:'SOL digest'}).click();
      await page.getByRole('heading',{name:'SOL movement digest.'}).waitFor();
      await page.getByText('Fixture · source and timestamp').first().focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('details[open] p').first().evaluate(el=>getComputedStyle(el).animationDuration),'0s');
      await page.getByRole('link',{name:'USDC digest'}).click();
      await page.getByRole('heading',{name:'USDC movement digest.'}).waitFor();
      await page.getByRole('link',{name:'Precision example'}).click();
      await page.getByText('$2.50000e-13 to $5.00000e-13',{exact:false}).waitFor();
      const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download Markdown'}).focus().then(()=>page.keyboard.press('Enter'))]);
      const precision=await readFile(await file.path(),'utf8');
      assert.match(precision,/\$2\.50000e-13 → \$5\.00000e-13/);
      assert.match(precision,/13:00 UTC candle is missing/);
      await page.getByRole('status').getByText('Download requested.',{exact:false}).waitFor();
      await page.getByRole('link',{name:'Overview'}).click();
      const mint=page.getByLabel('Solana token mint or demo ticker');
      await mint.fill('UNKNOWN');
      await mint.press('Enter');
      await page.getByText('Only the SOL and USDC fixtures are available in this preview.').waitFor();
      await page.getByLabel('Demo wallet reference').fill('demo-wallet');
      await page.getByRole('button',{name:'Run audit'}).click();
      await page.getByRole('heading',{name:'$50.00 adverse.'}).waitFor();
      const [audit]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download Markdown'}).click()]);
      assert.match(await readFile(await audit.path(),'utf8'),/3\/4 priced; 1 excluded\./);
      await page.getByRole('link',{name:'States'}).click();
      await page.getByRole('heading',{name:'Feedback states.'}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      console.log(width+'px nested static preview, states, precision and keyboard downloads passed');
      await page.close();
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1});
