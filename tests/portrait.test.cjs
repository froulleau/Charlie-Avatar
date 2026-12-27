const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');

const chrome=[process.env.CHARLIE_CHROME,'/usr/bin/google-chrome','/opt/google/chrome/chrome'].find(p=>fs.existsSync(p));
// Exercise the installed content code in a small viewport, including the closed
// shadow root, input listeners, frame loop, caption CSS and packaged images.
test('Chrome maintient la réflexion puis coupe Charlie sur OFF, même en pleine lecture',{skip:!chrome},()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'charlie-small-'));
  try{
    const file=path.join(tmp,'small.html');
    const read=name=>fs.readFileSync(path.resolve(__dirname,'../extension',name));
    const scripts=JSON.parse(read('manifest.json')).content_scripts.find(g=>g.js.includes('avatar.js')).js;
    const bundle=scripts.slice(0,-1).map(f=>read(f).toString()).join('\n;\n');
    const textures=['neutral','lids','gaze','articulation','body'].map(name=>
      '<img hidden id="'+name+'" src="data:image/webp;base64,'+read('assets/'+name+'.webp').toString('base64')+'">').join('');
    fs.writeFileSync(file,`<!doctype html><meta charset="UTF-8"><main>
      <form><textarea id="prompt-textarea">Une question</textarea>
      <button type="button" data-testid="send-button">Envoyer</button></form>
      </main>${textures}<output>waiting</output><script>
      window.onload=async()=>{
        const result=document.querySelector('output');
        try {
          let frame, message, shadow, ms=1000, playing=false, jaw=0, workingNow=false, light=0;
          const performance={now:()=>ms};
          const chrome={runtime:{id:'local',onConnect:{addListener(){}},
            onMessage:{addListener(cb){message=cb}},
            sendMessage:async m=>m.charlie==='tab-mode'?{revision:1,mode:true}:{playing,muted:false}}};
          const requestAnimationFrame=cb=>{frame=cb;return 1};
          const attach=Element.prototype.attachShadow;
          Element.prototype.attachShadow=function(options){shadow=attach.call(this,options);return shadow};
          ${bundle}
          const images=Object.fromEntries(Array.from(document.images,img=>[img.id,img]));
          const key=Object.keys(window).find(k=>/^CharliePerformance[0-9]+$/.test(k));
          const draw=window[key].Avatar.prototype.draw;
          window[key].Avatar.prototype.draw=function(pose,speech,reading,thought,scene){
            jaw=speech.jaw;workingNow=!!thought?.working;light=thought?.strength||0;
            return draw.call(this,pose,speech,reading,thought,scene);
          };
          window[key]={...window[key],binAssets:async()=>images};
          ${read('avatar.js')}
          message({charlie:'apply-tab-mode',state:{revision:2,mode:true}},{id:'local'},()=>{});
          await Promise.resolve();
          const canvas=shadow.querySelector('canvas'), label=shadow.querySelector('small');
          const render=at=>{
            ms=at;frame(ms);
            const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
            let bright=0;
            for(let i=0;i<pixels.length;i+=4) if(pixels[i]<105 && pixels[i+1]>130 && pixels[i+2]>170)bright++;
            return bright/(pixels.length/4);
          };
          const idle=render(1010);
          const icons=Array.from(shadow.querySelectorAll('.controls button'));
          const [top,bottom]=icons.map(b=>b.getBoundingClientRect());
          const face=canvas.getBoundingClientRect();
          const vertical=icons.map(b=>b.dataset.control).join(',')==='meeting,captions' &&
            top.width>=24 && top.left===bottom.left && top.bottom<=bottom.top &&
            top.left>=face.right && bottom.right<=innerWidth && face.width>=90;
          const editor=document.querySelector('textarea');
          editor.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
          const apply=(revision,mode)=>message({charlie:'apply-tab-mode',state:{revision,mode}},{id:'local'},()=>{});
          const has=attr=>shadow.querySelector('figure').hasAttribute(attr);
          const sent=render(2510);
          const caption=label.textContent.includes('Réfléchit')&&label.getBoundingClientRect().width>0;
          window.dispatchEvent(new CustomEvent('charlie-presence-v291-mouth',{detail:JSON.stringify({level:.65,round:.1,spread:.2,formant:.3,hiss:.1})}));
          render(2590);
          const speaking=!has('data-thinking') && label.textContent.includes('Voix');
          render(4900);
          document.querySelector('button').click();
          const click=render(6350);
          render(45000);
          const sustained=has('data-thinking')&&!has('data-reading');
          const article=document.createElement('article');
          article.dataset.turn='assistant';
          article.innerHTML='<div data-message-author-role="assistant" data-message-id="example"><div class="markdown">Réponse terminée</div></div><button data-testid="copy-turn-action-button">Copier</button>';
          document.querySelector('main').append(article);
          apply(2,true);render(47000);
          const done=!has('data-thinking');
          const player=media=>window.dispatchEvent(new CustomEvent('charlie-presence-v291-mouth',
            {detail:JSON.stringify({media})}));
          player(true);
          let opened=false;for(let i=1;i<=16;i++){render(47000+16*i);if(jaw>.05)opened=true}
          player(false);for(let i=1;i<=8;i++)render(47256+16*i);
          const endedRead=opened&&jaw<.005&&!workingNow;
          const submit=document.querySelector('form button');
          submit.click();
          submit.dataset.testid='stop-button';
          apply(2,true);render(50000);
          const despiteHistory=has('data-thinking');
          article.dataset.isThinking='true';
          const user=document.createElement('article');
          user.dataset.turn='user';user.textContent='Une autre question';
          document.querySelector('main').append(user);
          apply(2,true);render(52000);
          const partial=document.createElement('article');
          partial.dataset.turn='assistant';
          partial.innerHTML='<div data-message-author-role="assistant"><p class="markdown">Nouveau texte sans barre d’actions</p></div>';
          document.querySelector('main').append(partial);
          apply(2,true);render(53000);
          submit.dataset.testid='composer-speech-button';
          apply(2,true);render(53200);
          const smooth=has('data-thinking');
          render(53600);
          const returned=!has('data-thinking');
          render(57000);
          const staysOff=!has('data-thinking');
          const orb=document.createElement('button');
          orb.dataset.testid='voice-mode-orb';orb.dataset.voiceState='listening';
          orb.textContent='Audio';document.body.append(orb);
          apply(2,true);render(58000);
          const voiceIdle=!has('data-thinking');
          orb.dataset.voiceState='user-speaking';apply(2,true);render(59000);
          const voiceListen=!has('data-thinking');
          orb.dataset.voiceState='listening';apply(2,true);render(59250);render(60200);
          const voiceWait=has('data-thinking')&&label.textContent.includes('Réfléchit');
          orb.dataset.voiceState='processing';apply(2,true);render(62300);
          const voiceWork=has('data-thinking');
          window.dispatchEvent(new CustomEvent('charlie-presence-v291-mouth',{detail:JSON.stringify({level:.61,round:.1,spread:.2,formant:.3,hiss:.1})}));
          render(62350);
          const voiceTalk=!has('data-thinking')&&label.textContent.includes('Voix');
          orb.dataset.voiceState='listening';apply(2,true);render(65000);
          const voiceQuiet=!has('data-thinking');
          // A real tab can be audible without exposing any waveform. Keep
          // processing visible even after sound starts and inspect the jaw.
          const flush=async()=>{for(let n=0;n<6;n++)await Promise.resolve()};
          await flush();
          orb.dataset.voiceState='processing';apply(2,true);render(66200);
          const tabWait=workingNow&&has('data-thinking');
          await flush();playing=true;render(66600);await flush();
          let maxJaw=0,minJaw=1;
          for(let n=1;n<16;n++){
            render(66600+n*30);maxJaw=Math.max(maxJaw,jaw);minJaw=Math.min(minJaw,jaw);
          }
          const tabTalk=!workingNow&&!has('data-thinking')&&maxJaw-minJaw>.08&&label.textContent.includes('estimé');
          playing=false;await flush();render(67800);await flush();render(69500);
          const noRestart=!workingNow&&!has('data-thinking');
          orb.dataset.voiceState='user-speaking';apply(2,true);render(70000);
          orb.dataset.voiceState='processing';apply(2,true);render(71000);
          const textWait=workingNow;
          partial.querySelector('p').textContent='Voici notre meilleure proposition pour cette réunion.';
          apply(2,true);render(71060);
          const textTalk=!workingNow&&!has('data-thinking')&&label.textContent.includes('Transcription');
          orb.remove();
          // Integrated voice: no localized control label, no Stop, muted input.
          submit.dataset.testid='voice-mode-unmute';
          submit.setAttribute('aria-pressed','true');
          partial.querySelector('p').textContent='Je récupère le dernier chiffre publié.';
          partial.querySelector('div').dataset.transcriptFinal='true';
          const sound=level=>window.dispatchEvent(new CustomEvent('charlie-presence-v291-mouth',
            {detail:JSON.stringify({level,remote:true,round:.1,spread:.2,formant:.3,hiss:.1})}));
          apply(2,true);
          // Keep the mock meter live, just as the browser does between frames.
          for(const at of [71120,71240,71360,71480,71600]){sound(.65);render(at)}
          const preamble=!workingNow&&label.textContent.includes('Voix');
          const lookup=document.createElement('div');
          lookup.innerHTML='<svg width="12" height="12"></svg><span>Searching 7 websites</span>';
          document.querySelector('main').append(lookup,document.createComment('end'));
          const nav=document.createElement('nav');
          nav.innerHTML='<a aria-current="page"><span></span></a><a aria-busy="true">Other</a>';
          document.body.append(nav);
          const thread=nav.querySelector('a');
          thread.href='https://chatgpt.com/c/active-id';
          thread.nextElementSibling.href='https://chatgpt.com/c/other-id';
          const pageAt=id=>({
            location:new URL('https://chatgpt.com/c/'+id),
            querySelector:document.querySelector.bind(document),
            querySelectorAll:document.querySelectorAll.bind(document)
          });
          const testSignals=window.CharlieThinking291.signals;
          const isolated=!testSignals(pageAt('active-id')).threadActive&&testSignals(pageAt('other-id')).threadActive;
          const spinner=thread.querySelector('span');
          spinner.style.display='inline-block';
          const running=spinner.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{iterations:Infinity,duration:900});
          sound(0);apply(2,true);render(71800);
          const noFlash=!workingNow;
          for(const at of [72000,72200,72400,72600,72800,73000,73100]){sound(0);render(at)}
          const searching=has('data-thinking')&&workingNow&&light>.9&&label.textContent.includes('Réfléchit')&&jaw<.03;
          lookup.innerHTML='<svg></svg><span>Listing Current and Data Directories</span>';
          nav.prepend(thread.nextElementSibling);
          document.querySelector('main').prepend(lookup);
          apply(2,true);render(74000);
          const listing=workingNow&&light>.9&&testSignals(pageAt('active-id')).threadActive;
          lookup.replaceChildren();
          apply(2,true);render(74300);
          const noText=workingNow&&light>.9;
          running.cancel();
          lookup.setAttribute('data-tool-status','running');
          lookup.textContent='データ処理';
          apply(2,true);render(75000);
          const toolOnly=workingNow&&light>.9;
          const activity=window.CharlieThinking291.signals(document);
          const stateOnly=activity.toolActive&&!activity.threadActive;
          sound(.85);render(75060);
          const answerTalk=!workingNow&&!has('data-thinking')&&jaw>.03&&label.textContent.includes('Voix');
          lookup.dataset.toolStatus='completed';
          lookup.textContent='Searching 7 websites';
          sound(0);apply(2,true);render(75400);render(77400);
          const searchDone=!workingNow&&!has('data-thinking')&&!has('data-reading');
          const inactive=window.CharlieThinking291.signals(document);
          const noWords=!inactive.toolActive&&!inactive.threadActive;
          lookup.remove();nav.remove();submit.removeAttribute('aria-pressed');
          submit.dataset.testid='send-button';
          render(110000);
          const reading=has('data-reading');
          const scene=()=>shadow.querySelector('figure').dataset.scene;
          render(203000);const specs=scene()==='glasses'&&has('data-reading');
          render(503000);const drowsy=scene()==='doze'&&has('data-asleep');
          for(let d=0;d<6;d++)render(686000+13000*d);
          const asleep=has('data-asleep')&&!has('data-reading')&&scene()==='sleep'&&!workingNow;
          sound(.71);render(751050);
          const awake=!has('data-asleep')&&label.textContent.includes('Voix')&&jaw>.03;
          sound(0);render(753000);
          render(790000);
          const previous=shadow.host;
          apply(3,false);
          editor.value='Une autre question';editor.dispatchEvent(new Event('input',{bubbles:true}));
          editor.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
          apply(2,true);
          frame(810000);
          const off=!previous.isConnected&&!document.querySelector('[data-charlie-owner]')&&document.documentElement.hasAttribute('data-charlie-off');
          ms=811000;apply(4,true);await Promise.resolve();frame(811010);
          const restored=shadow.host.isConnected && shadow.host!==previous && !has('data-reading');
          document.querySelector('button').click();
          frame(813000);
          const working=has('data-thinking');
          const job=document.createElement('article');
          job.dataset.turn='assistant';
          job.innerHTML='<div data-message-author-role="assistant" data-message-id="draft">...</div><span data-execution-status="running"></span><button data-testid="copy-turn-action-button">+</button>';
          document.querySelector('main').append(job);
          const coding=new window.CharlieThinking291.Thinking();
          const runState=()=>testSignals(document,{element:job.firstElementChild});
          let longRun=true;
          for(let second=0;second<1080;second+=3){
            coding.observe(second,{...runState(),voice:false});
            if(!coding.active||!coding.frame(second)?.working)longRun=false;
          }
          job.querySelector('span').dataset.executionStatus='completed';
          coding.observe(1080,{...runState(),voice:false});
          longRun=longRun&&!coding.active;
          // The same old tool status precedes a real final answer in both reports.
          let cleanEnd=true;
          job.prepend(job.querySelector('span'));
          job.querySelector('span').dataset.executionStatus='running';
          for(const [duration,lag] of [[103,15],[165,20]]){
            const engine=new window.CharlieThinking291.Thinking();
            engine.observe(0,{voice:false,question:true,stop:true});
            const snapshot=()=>testSignals(document,{element:job.querySelector('[data-message-id]')});
            engine.observe(duration,{...snapshot(),voice:false,reply:true});
            engine.observe(duration+.40,{...snapshot(),voice:false});
            cleanEnd=cleanEnd&&!engine.active;
            engine.observe(duration+lag,{...snapshot(),voice:false});
            cleanEnd=cleanEnd&&!engine.active;
          }
          apply(5,false);
          const offAgain=!shadow.host.isConnected;
          const checks={cleanEnd,endedRead,longRun,specs,drowsy,asleep,awake,isolated,preamble,noFlash,searching,listing,noText,toolOnly,stateOnly,noWords,answerTalk,searchDone,tabWait,tabTalk,noRestart,textWait,textTalk,voiceIdle,voiceListen,voiceWait,voiceWork,voiceTalk,voiceQuiet,vertical,caption,speaking,sustained,done,despiteHistory,smooth,returned,staysOff,reading,off,restored,working,offAgain,soft:sent<idle+.045&&click<idle+.045};
          result.textContent=Object.values(checks).every(Boolean)?'passed':JSON.stringify({...checks,idle,sent,click});
        }catch(e){result.textContent=String(e.stack||e)}
      };
      </script>`);
    const run=spawnSync(chrome,['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
      '--window-size=540,700','--user-data-dir='+path.join(tmp,'profile'),'--dump-dom',pathToFileURL(file).href],
      {encoding:'utf8',timeout:45000,maxBuffer:2**21});
    assert.equal(run.status,0,run.stderr?.slice(-500));
    assert.equal(run.stdout.match(/<output>([^<]*)<\/output>/)?.[1],'passed');
  }finally{fs.rmSync(tmp,{force:true,recursive:true,maxRetries:3})}
});
