// Offline DOM integration. Real content scripts, simulated extension runtime.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'extension');
const manifest=require(path.join(root,'manifest.json'));
async function testPlacement(page){
  const host=page.locator('aside[data-charlie-owner]');
  const box=()=>host.boundingBox();
  async function drag(x,y){
    const from=await box();
    await page.mouse.move(from.x+40,from.y+45);
    await page.mouse.down();
    await page.mouse.move(x+40,y+45,{steps:5});
    await page.mouse.up();
  }
  async function at(x,y){
    const rect=await box();
    assert.ok(Math.abs(rect.x-x)<=1 && Math.abs(rect.y-y)<=1,JSON.stringify({rect,x,y}));
  }
  await drag(502,268);
  await at(502,268);
  assert.equal(await page.locator('html').getAttribute('data-charlie-side'),null);
  await page.evaluate(()=>portrait.querySelector('figure').focus());
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Shift+ArrowUp');
  await at(486,267);
  await page.evaluate(()=>{flip(false);flip(true)});
  await page.waitForFunction(()=>portrait.querySelector('figure').hasAttribute('data-scene'));
  await at(486,267);
  await page.setViewportSize({width:540,height:390});
  await page.waitForFunction(()=>{
    const r=document.querySelector('aside[data-charlie-owner]').getBoundingClientRect();
    return r.x>0 && r.y>0 && r.right<=innerWidth && r.bottom<=innerHeight;
  });
  await page.setViewportSize({width:1280,height:720});
  await page.waitForFunction(()=>document.querySelector('aside[data-charlie-owner]').offsetLeft===486);
  await at(486,267);
  await drag(-35,153);
  await at(10,153);
  assert.equal(await page.locator('html').getAttribute('data-charlie-side'),'left');
  await drag(703,221);
  await at(703,221);
  console.log('PASS placement libre, clavier, mémoire, fenêtre et bord');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try {
    for(const url of ['https://ia.tibco.fr/tibco','https://ia.tibco.fr/finance-rpa/','https://chatgpt.com/c/qa']){
      const page=await browser.newPage(), errors=[];
      page.setDefaultTimeout(5000);
      page.on('pageerror',e=>errors.push(String(e)));
      await page.route('**/*',r=>{
        const file=new URL(r.request().url()).pathname;
        if(/^\/assets\/[a-z]+\.webp$/.test(file))return r.fulfill({path:path.join(root,file)});
        if(r.request().url()===url)return r.fulfill({contentType:'text/html',body:
          '<!doctype html><main><div id="chat"><div class="assistant-message">History</div></div><form><textarea></textarea><button type="button" id="sendBtn">Send</button></form></main>'});
        return r.abort();
      });
      await page.goto(url);
      await page.evaluate(()=>{
        const original=Element.prototype.attachShadow;
        Element.prototype.attachShadow=function(o){return window.portrait=original.call(this,o)};
        let state={revision:0,mode:null};
        window.chrome??={};window.chrome.runtime={id:'qa',getURL:p=>location.origin+'/'+p,
          onConnect:{addListener(){}},onMessage:{addListener(f){window.receive=f}},
          sendMessage:async m=>m.charlie==='tab-mode'?state:{}};
        window.flip=mode=>receive({charlie:'apply-tab-mode',state:state={revision:state.revision+1,mode}},{id:'qa'},()=>{});
        window.busy=()=>portrait.querySelector('figure').hasAttribute('data-thinking');
      });
      for(const group of manifest.content_scripts.filter(g=>g.matches.includes(new URL(url).origin+'/*'))){
        for(const file of group.css||[])await page.addStyleTag({path:path.join(root,file)});
        for(const file of group.js)await page.addScriptTag({path:path.join(root,file)});
      }
      assert.deepEqual(errors,[]);
      await page.evaluate(()=>flip(true));
      await page.waitForFunction(()=>portrait.querySelector('figure').hasAttribute('data-scene'));
      assert.equal(await page.evaluate(()=>portrait.querySelectorAll('button').length),url.includes('chatgpt.com')?2:0);
      assert.equal(await page.evaluate(()=>busy()),false);
      await testPlacement(page);
      if(url.includes('tibco.fr')){
        await page.evaluate(()=>{
          document.querySelector('#chat').innerHTML='<div><span></span><span></span><span></span></div>';
          for(const dot of document.querySelectorAll('#chat span')){
            dot.style='display:inline-block;width:8px;height:8px';
            dot.animate([{opacity:0},{opacity:1}],{duration:500,iterations:Infinity});
          }
        });
        await page.waitForFunction(()=>busy());
        await page.evaluate(()=>document.querySelector('#chat').replaceChildren());
        await page.waitForFunction(()=>!busy());
        await page.fill('textarea','QA');
        await page.click('#sendBtn');
        await page.waitForFunction(()=>busy());
        await page.evaluate(()=>document.querySelector('#chat').innerHTML='<div class="typing-dots">...</div>');
        await page.waitForTimeout(500);
        await page.evaluate(()=>document.querySelector('#chat').replaceChildren());
        await page.waitForTimeout(400);
        assert.ok(await page.evaluate(()=>busy()));
        await page.evaluate(()=>document.querySelector('#chat').innerHTML='<span data-run-status="in_progress">...</span>');
        await page.waitForTimeout(1600);
        assert.ok(await page.evaluate(()=>busy()));
        await page.evaluate(()=>document.querySelector('#chat').innerHTML='<div class="assistant-message">OK</div>');
        await page.waitForFunction(()=>!busy());
        await page.evaluate(()=>document.querySelector('form').innerHTML='<button type="button" aria-label="Stop">X</button>');
        await page.waitForFunction(()=>busy());
        await page.click('button');
        await page.waitForFunction(()=>!busy());
        await page.evaluate(()=>{document.querySelector('form').replaceChildren();history.pushState({},'','/next')});
        await page.waitForTimeout(500);
        assert.equal(await page.locator('aside[data-charlie-owner]').count(),1);
        assert.equal(await page.evaluate(()=>busy()),false);
      }
      await page.evaluate(()=>flip(false));
      assert.equal(await page.locator('aside[data-charlie-owner]').count(),0);
      assert.deepEqual(errors,[]);
      console.log('PASS',url);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
