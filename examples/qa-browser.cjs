const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let passed=0;const checks=[];
 function ok(condition,label){assert(condition,label);passed++;checks.push(label)}
 const money=s=>Number(s.replace(/[^0-9]/g,''));
 for(const width of [360,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1});
  await context.route('http://**/*',route=>route.abort());await context.route('https://**/*',route=>route.abort());
  const page=await context.newPage();const errors=[];const network=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  for(const name of ['workshop','catalog']){
   await page.goto('file://'+path.resolve(name+'.html'));await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(100);
   ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' no horizontal overflow '+width);
   ok(await page.title().then(t=>t.includes('LoafWorks')),name+' title '+width);
   if([390,1280].includes(width))await page.screenshot({path:name+'-'+width+'.png',fullPage:true});
   if(name==='workshop'){
    ok(money(await page.locator('#total').innerText())===500,'workshop initial total '+width);
    await page.locator('[name=work][value="850"]').check();ok(money(await page.locator('#total').innerText())===1350,'workshop selected sum '+width);
    await page.locator('#review').click();ok((await page.locator('#message').innerText()).includes('Данные не отправлены'),'workshop review '+width);
    for(const c of await page.locator('[name=work]').all())await c.uncheck();
    ok(money(await page.locator('#total').innerText())===0,'workshop empty total '+width);
    ok(await page.locator('#review').isDisabled(),'workshop disables empty review '+width);
   }else{
    ok(await page.locator('.card').count()===6,'catalog initial count '+width);
    await page.locator('[name=category][value=table]').check();ok(await page.locator('.card').count()===2,'catalog category '+width);
    await page.locator('#budget').selectOption('9000');ok(await page.locator('.card').count()===1,'catalog budget '+width);
    await page.locator('#query').fill('нет такого');ok(await page.locator('#empty').isVisible(),'catalog empty state '+width);
    await page.locator('#reset-empty').click();ok(await page.locator('.card').count()===6,'catalog reset '+width);
    await page.locator('#sort').selectOption('asc');ok(await page.locator('.card').first().getAttribute('data-price')==='4200','catalog ascending '+width);
    await page.locator('#sort').selectOption('desc');ok(await page.locator('.card').first().getAttribute('data-price')==='14900','catalog descending '+width);
    await page.locator('button[data-id="K-01"].add').click();
    await page.locator('button[data-id="K-02"].add').click();
    ok(money(await page.locator('#sum').innerText())===13100,'catalog selection sum '+width);
    ok(await page.locator('#basket-count').innerText()==='2','catalog selection count '+width);
    await page.locator('#purpose').selectOption('Дом');await page.locator('#delivery').selectOption('Доставка');await page.locator('#make').click();
    ok((await page.locator('#confirmation').innerText()).includes('Ничего не отправлено'),'catalog local confirmation '+width);
    await page.locator('button[data-id="K-01"].remove').click();ok(money(await page.locator('#sum').innerText())===4200,'catalog remove '+width);
    await page.locator('button[data-id="K-02"].remove').click();ok(await page.locator('#make').isDisabled(),'catalog empty disabled '+width);
   }
  }
  ok(errors.length===0,'no JS exceptions '+width);ok(network.length===0,'no external requests '+width);
  await context.close()
 }
 await browser.close();console.log(JSON.stringify({passed,checks},null,2))
})().catch(e=>{console.error(e);process.exit(1)});
