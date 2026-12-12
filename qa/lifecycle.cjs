'use strict';
// Run the unmodified unpacked ZIP in a fresh profile. No real account, output
// device, microphone permission, ChatGPT traffic or extension test backdoor.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const extension=path.resolve(process.argv[2]);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const id='plugin_1ae09ea9257c8191ab1a6f06124f9887';
const fixture=`<!doctype html><meta charset="utf-8"><title>QA</title>
<nav><a href="/c/qa" id="current">A</a><a href="/c/qa-other" id="other">B</a></nav>
<main><section id="chat"></section>
<form><div id="prompt-textarea" contenteditable="true" style="min-height:50px"></div>
<button type="button" id="mode" data-testid="voice-mode-unmute">◌</button></form></main>`;
const pass=message=>console.log('PASS',message);
async function until(get,test,label,timeout=6500){
  const limit=Date.now()+timeout;
  let value;
  do{
    value=await get();
    if(test(value))return value;
    await wait(120);
  }while(Date.now()<limit);
  throw new Error(label+' '+JSON.stringify(value));
}
async function run(){
  const context=await chromium.launchPersistentContext('',{
    channel:'chromium',headless:process.platform==='win32',viewport:{width:1360,height:840},serviceWorkers:'allow',
    // The isolated macOS runner cannot resolve its own multicast .local
    // candidates. Only the two in-process peers see the addresses. This
    // profile has no real pages, ICE servers, device access or remote calls.
    args:[...(process.platform==='darwin'?['--disable-features=WebRtcHideLocalIpsWithMdns']:[]),
      '--use-fake-device-for-media-stream','--allow-loopback-in-peer-connection','--disable-extensions-except='+extension,'--load-extension='+extension,
      '--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling',
      '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']
  });
  const errors=[];
  context.on('weberror',e=>errors.push(String(e.error())));
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.protocol==='chrome-extension:')return route.continue();
    if(url.origin==='https://chatgpt.com'&&route.request().isNavigationRequest())
      return route.fulfill({contentType:'text/html; charset=utf-8',body:fixture});
    return route.abort();
  });
  try{
    const sw=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:15000});
    const p=context.pages()[0]||await context.newPage();
    await p.goto('https://chatgpt.com/c/qa');
    const tabId=await sw.evaluate(async()=> (await chrome.tabs.query({url:'https://chatgpt.com/*'}))[0].id);
    // Exercise the toolbar's storage and messaging path without a hardware
    // click. This cannot grant tabCapture and does not simulate that grant.
    const flip=()=>sw.evaluate(async id=>{
      const state=await tabMode(id,'flip');
      await chrome.tabs.sendMessage(id,{charlie:'apply-tab-mode',state},{frameId:0});
      return chrome.action.getBadgeText({tabId:id});
    },tabId);
    const inspect=(control='')=>sw.evaluate(async ({tabId,control})=>{
      const [entry]=await chrome.scripting.executeScript({target:{tabId},args:[control],func:(control)=>{
        const hosts=document.querySelectorAll('aside[data-charlie-owner]:not([data-charlie-retired])');
        const root=hosts.length?chrome.dom.openOrClosedShadowRoot(hosts[0]):null;
        const fig=root?.querySelector('figure');
        if(control==='peek'){
          const crown=root.querySelector('.crown');
          if(crown.hidden)return {peek:false};
          const pixels=crown.getContext('2d').getImageData(0,0,crown.width,crown.height).data;
          const rect=crown.getBoundingClientRect();
          let count=0;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]>80)count++;
          return {peek:count>crown.width*crown.height*.06,
            transparent:getComputedStyle(crown).pointerEvents==='none',
            aligned:Math.abs(rect.bottom-fig.getBoundingClientRect().top)<1};
        }
        if(control)root.querySelector('[data-control="'+control+'"]').click();
        return {count:hosts.length,off:document.documentElement.hasAttribute('data-charlie-off'),
          thinking:!!fig?.hasAttribute('data-thinking'),book:!!fig?.hasAttribute('data-reading'),
          label:root?.querySelector('small')?.textContent,
          controls:root?.querySelectorAll('[data-control]').length};
      }});
      return {...entry.result,audible:(await chrome.tabs.get(tabId)).audible,badge:await chrome.action.getBadgeText({tabId})};
    },{tabId,control});
    const expect=(fn,name,ms)=>until(()=>inspect(),fn,name,ms);
    const live=s=>s.count===1&&s.badge==='ON'&&s.controls===2&&!!s.label&&!/Chargement|Recharge/.test(s.label);
    const off=s=>s.count===0&&s.badge==='OFF'&&s.off;
    const speaking=s=>live(s)&&!s.thinking&&!s.book&&s.label==='Voix reçue';
    const thinking=s=>live(s)&&s.thinking&&!s.book;
    const idle=s=>live(s)&&!s.thinking&&!s.book&&!/Voix|Parole|Transcription/.test(s.label);
    const chip=async()=>p.evaluate(id=>{
      const edit=document.getElementById('prompt-textarea');
      const span=document.createElement('span');
      span.dataset.skillId=id;span.contentEditable='false';span.textContent='研究';
      edit.replaceChildren(span);
      edit.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));
    },id);
    const tone=volume=>p.evaluate(v=>{window.gain.gain.value=v},volume);
    const turn=(key,role,text)=>p.evaluate(({key,role,text})=>{
      let el=document.getElementById(key);
      if(!el){
        const art=document.createElement('article');
        art.dataset.turn=role;
        el=document.createElement('div');el.dataset.messageAuthorRole=role;el.dataset.messageId=key;
        el.id=key;art.append(el);document.getElementById('chat').append(art);
      }
      el.textContent=text;
    },{key,role,text});
    await wait(600);
    assert.equal((await inspect()).count,0);
    assert.equal(await flip(),'ON');await expect(live,'ON');
    assert.equal(await flip(),'OFF');await expect(off,'OFF');
    await p.reload();await expect(off,'OFF persisted');
    await chip();await expect(live,'skill ID without @');
    await p.reload();await expect(live,'ON persisted');
    pass('ON/OFF, reload, explicit skill without @, unique portrait');
    const view=await until(()=>inspect('peek'),s=>s.peek,'overhang pixels',24500);
    assert.ok(view.transparent&&view.aligned,'overhang intercepts clicks or is detached');
    pass('peek rendered outside the frame, aligned and pointer-transparent');
    for(const side of ['left','right']){
      const box=await p.locator('[data-charlie-owner]').boundingBox();
      await p.mouse.move(box.x+box.width*.4,box.y+box.height*.5);
      await p.mouse.down();
      await p.mouse.move(side==='left'?90:1260,400,{steps:10});
      await p.mouse.up();
      await until(()=>p.locator('html').getAttribute('data-charlie-side'),v=>v===side,'drag '+side);
    }
    await p.evaluate(()=>{
      history.replaceState({},'','/');
      document.getElementById('chat').replaceChildren();
    });
    await wait(850);
    await p.evaluate(()=>history.pushState({},'','/c/qa'));
    await turn('u0','user','Q0');
    await turn('a0','assistant','A0');
    await wait(3300);
    assert.ok(live(await inspect()),'first new thread');
    await p.reload();await expect(live,'reload after first thread');
    pass('drag across both sides, first exchange, URL change and reload');
    const second=await context.newPage();
    await second.goto('https://chatgpt.com/c/qa-other');
    await wait(1000);
    assert.equal(await second.locator('[data-charlie-owner]').count(),0);
    await second.close();await p.bringToFront();
    await p.evaluate(()=>{
      document.querySelector('#other').setAttribute('aria-busy','true');
      document.querySelector('#chat').textContent='Searching 7 websites • Listing Current and Data Directories';
      const ctx=new AudioContext(),osc=ctx.createOscillator();
      window.gain=ctx.createGain();gain.gain.value=0;osc.connect(gain);gain.connect(ctx.destination);
      osc.start();window.sound=ctx;return ctx.resume();
    });
    await wait(1500);assert.ok(idle(await inspect()));
    pass('other tab, other conversation spinner, decoy text and silent output');
    for(const [index,lang,mute,k] of [[1,'fr',true,'rotate'],[2,'ar',false,'tool'],[3,'ja',true,'progress'],[4,'en',false,'busy']]){
      await p.evaluate(({lang,mute})=>{
        document.documentElement.lang=lang;
        document.documentElement.dir=lang==='ar'?'rtl':'ltr';
        document.querySelector('#mode').dataset.testid=mute?'voice-mode-unmute':'voice-mode-mute';
      },{lang,mute});
      await turn('u'+index,'user','Q'+index);
      await tone(.12);await expect(speaking,'preamble '+k);
      await p.evaluate(k=>{
        const link=document.querySelector('#current'),b=document.createElement('span');
        b.id='work';b.style.cssText='display:inline-block;width:18px;height:18px';link.append(b);
        if(k==='rotate')b.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{iterations:Infinity,duration:900});
        if(k==='tool'){b.dataset.toolStatus='running';document.querySelector('#chat').append(b)}
        if(k==='progress')b.setAttribute('role','progressbar');
        if(k==='busy')b.setAttribute('aria-busy','true');
        if(k==='tool'||k==='progress')document.body.append(document.querySelector('nav'));
      },k);
      await wait(900);assert.ok(speaking(await inspect()),'audio priority');
      await tone(0);await expect(thinking,'silent work '+k);
      const trace=[];
      for(let n=0;n<12;n++){
        await wait(240);
        const point=await inspect();
        trace.push([point.label,point.audible,point.thinking]);
      }
      assert.ok(trace.every(row=>row[2]),'sustained work '+JSON.stringify(trace));
      await tone(.12);await expect(speaking,'voice resumes '+k);
      await p.evaluate(()=>document.querySelector('#work').remove());
      await turn('a'+index,'assistant','A'+index);
      await tone(0);await expect(idle,'end '+k);
      for(let n=0;n<12;n++){
        await wait(240);
        const quiet=await inspect();
        assert.ok(idle(quiet),'no rebound '+k+' '+JSON.stringify(quiet));
      }
      pass('voice '+lang+' muted='+mute+' signal='+k+' speech → work → speech → idle');
    }
    await p.evaluate(async()=>{
      await window.sound.close();
      document.querySelector('#mode').dataset.testid='stop-button';
    });
    await expect(thinking,'text mode');
    await p.locator('#mode').click();
    await p.evaluate(()=>document.querySelector('#mode').dataset.testid='send-button');
    await expect(idle,'cancel');
    pass('voice exit, generation, cancel');
    await turn('u-code','user','Q');
    await turn('a-code','assistant','…');
    await p.evaluate(()=>{
      const a=document.getElementById('a-code');
      const job=document.createElement('span');job.dataset.executionStatus='running';
      const copy=document.createElement('button');copy.dataset.testid='copy-turn-action-button';
      a.parentElement.append(job,copy);
    });
    await expect(thinking,'coding with available composer');
    await wait(3400);
    assert.ok(thinking(await inspect()),'intermediate text prematurely ended coding');
    await p.evaluate(()=>document.querySelector('[data-execution-status]').dataset.executionStatus='completed');
    await expect(idle,'coding done');
    pass('text execution, intermediate footer, stop on completion');
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.setViewportSize({width:822,height:705});
    // A residual spinner on a finished turn must *not* restart the avatar.
    await p.evaluate(()=>document.querySelector('#current').setAttribute('aria-busy','true'));
    await wait(1200);
    assert.ok(idle(await inspect()),'reduced motion reopened a completed answer');
    // Start the next exchange with its own question.
    await turn('u-reduced','user','Q reduced');
    await expect(thinking,'reduced');
    await wait(2700);assert.ok(thinking(await inspect()),'reduced work not sustained');
    await p.evaluate(()=>document.querySelector('#current').removeAttribute('aria-busy'));
    await expect(idle,'returned');
    pass('reduced motion, resize, end of processing');
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.locator('#prompt-textarea').fill('x');
    const start=Date.now();
    await expect(s=>live(s)&&s.book&&!s.thinking,'book after 30s',36000);
    assert.ok(Date.now()-start>=29000,'book too early');
    await p.locator('#prompt-textarea').fill('xx');
    await expect(idle,'book closed');
    pass('real idle timer, silent book, wake on input');
    const [pop]=await Promise.all([context.waitForEvent('page',{timeout:10000}),inspect('meeting')]);
    await pop.waitForURL(/reunion\.html/);
    await pop.waitForFunction(()=>document.body.dataset.view==='waiting');
    await inspect('captions');
    await pop.locator('#subtitles').waitFor({state:'visible',timeout:6000});
    for(const fragment of ['Salut','Salut mon','Salut mon grand','Salut mon grand']){
      await turn('u5','user',fragment);await wait(300);
    }
    await turn('a5','assistant','Bonjour à tous.');
    await pop.waitForFunction(()=>document.querySelector('#answer').textContent.includes('Bonjour à tous.'));
    const lines=pop.locator('#transcript .caption-line:visible p');
    await until(()=>lines.allTextContents(),v=>v.length===2&&v[1]==='Bonjour à tous.','captions');
    assert.deepEqual(await lines.allTextContents(),['Salut mon grand','Bonjour à tous.']);
    assert.ok((await pop.locator('#question').textContent()).includes('Salut mon grand'));
    await pop.locator('[data-control=captions]').click();
    await pop.locator('#subtitles').waitFor({state:'hidden',timeout:6000});
    pass('meeting window, no history, partial captions, reply, CC on/off');
    // First settle the preceding synthetic turn. Its text arrived without
    // a final marker, so the normal handoff grace period may still be running.
    await expect(idle,'settle previous answer');
    await p.evaluate(()=>{
      document.querySelector('#mode').dataset.testid='voice-mode-unmute';
    });
    await wait(900);
    await expect(idle,'voice baseline');
    // Only change one thing: a tool from a previous assistant reply returns.
    await p.evaluate(()=>{
      const indicator=document.createElement('span');
      indicator.dataset.toolStatus='running';
      document.querySelector('#a4').parentElement.append(indicator);
    });
    for(let i=0;i<8;i++){
      await wait(250);
      const state=await inspect();
      assert.ok(idle(state),'old tool belongs to a different answer '+JSON.stringify(state));
    }
    await p.evaluate(()=>document.querySelector('#current').setAttribute('aria-busy','true'));
    await expect(thinking,'active conversation during voice');
    await pop.waitForFunction(()=>document.querySelector('#activity').textContent.includes('réfléchit'),null,{timeout:6000});
    await p.evaluate(()=>{
      document.querySelector('#mode').dataset.testid='stop-button';
    });
    await turn('u6','user','Q6');
    await turn('a6','assistant','A6');
    await p.evaluate(()=>{
      const copy=document.createElement('button');
      copy.dataset.testid='copy-turn-action-button';
      document.querySelector('#a6').parentElement.append(copy);
      document.querySelector('#mode').dataset.testid='voice-mode-button';
    });
    await expect(idle,'finished answer despite stale progress');
    await pop.waitForFunction(()=>document.querySelector('#activity').textContent==='Prêt'&&
      document.querySelector('#answer').textContent.includes('A6'),null,{timeout:6000});
    for(let i=0;i<10;i++){
      await wait(300);
      assert.ok(idle(await inspect()),'stale marker restarted portrait');
      assert.equal(await pop.locator('#activity').textContent(),'Prêt');
    }
    await p.evaluate(()=>{
      document.querySelector('#current').removeAttribute('aria-busy');
      document.querySelector('#mode').dataset.testid='stop-button';
    });
    await turn('u7','user','Q7');
    await expect(thinking,'next question still works');
    await p.evaluate(()=>document.querySelector('#mode').dataset.testid='send-button');
    await turn('a7','assistant','A7');
    await expect(idle,'return after next question');
    pass('voice research → finished text reply, old tool and busy thread, both portraits, next turn');
    await flip();await expect(off,'off during meeting');
    await until(async()=>pop.isClosed()||pop.evaluate(()=>document.body.dataset.view==='ended').catch(()=>pop.isClosed()),Boolean,'meeting ended');
    await p.bringToFront();await chip();await expect(live,'new choice');
    await p.evaluate(()=>{history.pushState({},'','/c/new');document.querySelector('#chat').replaceChildren()});
    await wait(3000);assert.ok(idle(await inspect()));
    await p.evaluate(()=>document.querySelector('#current').href='/c/new');
    for(let i=0;i<5;i++){
      await flip();await expect(off,'off '+i);
      await flip();await expect(live,'on '+i);
    }
    await flip();await wait(31000);assert.ok(off(await inspect()));
    pass('meeting ends on OFF, skill, navigation, 5 toggles, no reading on OFF');
    await flip();await expect(live,'RTC portrait');
    // Keep the receiver live through a silent search. No dials to external
    // signalling services, no microphone, only the received stream plays in the test browser.
    await p.evaluate(async()=>{

      document.querySelector('#mode').dataset.testid='voice-mode-unmute';
      const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain();
      const dest=ctx.createMediaStreamDestination();
      osc.connect(gain);gain.connect(dest);
      osc.frequency.value=560;gain.gain.value=.18;osc.start();
      const a=new RTCPeerConnection({iceServers:[]}),b=new RTCPeerConnection({iceServers:[]});
      window.gain=gain;window.sound=ctx;window.localCall=[a,b];
      // Forward each local ICE event after both peers have descriptions.
      // No STUN/TURN server, no user media, never log any candidate addresses.
      const counts=window.iceCounts=[0,0];
      const candidates=[[],[]];
      for(const [i,sender] of [a,b].entries()){
        const receiver=i? a:b;
        sender.onicecandidate=event=>{
          if(!event.candidate)return;
          counts[i]++;
          if(receiver.remoteDescription)receiver.addIceCandidate(event.candidate);
          else candidates[i].push(event.candidate);
        };
      }
      async function exchange(sender,receiver,sdp){
        await sender.setLocalDescription(sdp);
        await receiver.setRemoteDescription(sdp);
        for(const candidate of candidates[sender===a?0:1])await receiver.addIceCandidate(candidate);
      }
      const output=window.remoteAudio=new Audio();
      document.body.append(output);
      b.ontrack=e=>{output.srcObject=new MediaStream([e.track]);};
      a.addTrack(dest.stream.getAudioTracks()[0],dest.stream);
      await ctx.resume();
      await exchange(a,b,await a.createOffer());
      await exchange(b,a,await b.createAnswer());
      await Promise.race([output.play(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('play timeout '+b.connectionState)),10000))]);
    });
    const incoming=()=>p.evaluate(async()=>{
      const peer=window.localCall[1];
      const stats=[...(await peer.getStats()).values()].find(x=>x.type==='inbound-rtp'&&x.kind==='audio');
      return {state:peer.connectionState,ice:peer.iceConnectionState,gathering:peer.iceGatheringState,counts:window.iceCounts,packets:stats?.packetsReceived,energy:stats?.totalAudioEnergy};
    });
    await until(incoming,s=>s.state==='connected'&&s.packets>5&&s.energy>0,'no inbound audio',10000);
    await expect(speaking,'WebRTC output',10000);
    await p.evaluate(()=>document.querySelector('#current').setAttribute('aria-busy','true'));
    await tone(0);await expect(thinking,'WebRTC processing');
    await wait(3200);assert.ok(thinking(await inspect()),'silent RTC track');
    assert.equal((await incoming()).state,'connected');
    await tone(.18);await expect(speaking,'WebRTC resumes');
    await p.evaluate(()=>{
      document.querySelector('#current').removeAttribute('aria-busy');
      window.remoteAudio.pause();window.remoteAudio.srcObject=null;window.remoteAudio.remove();
      window.localCall.forEach(peer=>peer.close());
    });
    await expect(idle,'WebRTC close');
    pass('loopback WebRTC, live silent track, processing and answer');
    await p.evaluate(()=>window.sound.close());
    await flip();await expect(off,'OFF after WebRTC');
    assert.deepEqual(errors,[]);
    pass('no uncaught page errors');
  }finally{await context.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
