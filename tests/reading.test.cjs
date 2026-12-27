const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
require('../extension/reading.js');
require('../extension/performance.js');
const {Reader,pose} = global.CharlieReading291;
const {Presence,Conversation} = global.CharliePerformance291;

test('le livre attend 30 secondes complètes après la dernière activité', () => {
  const r = new Reader(8);
  assert.equal(r.frame(37.99), null);
  r.active(37.99);
  assert.equal(r.frame(67.98), null);
  assert.ok(r.frame(68));
  assert.equal(r.frame(69.2).lift,1);
  assert.ok(r.active(70));
  r.active(70.2);
  assert.ok(r.frame(70.21).lift < .55);
  assert.equal(r.frame(70.43),null);
  assert.equal(r.frame(100.18),null);
  assert.ok(r.frame(100.21));
});

test('la lecture reste silencieuse et les yeux parcourent les deux pages', () => {
  const r=new Reader(0), actor=new Presence(), dialogue=new Conversation();
  const lines=new Set(), pages=new Set(), moods=new Set();
  for(let i=0;i<60*90;i++) {
    const t=30+i/60, f=r.frame(t), a=pose(actor.frame(t,0,false,false),f);
    const s=dialogue.frame(t,1/60,null,true);
    assert.ok(!s.speaking && s.jaw===0);
    assert.ok(Object.values(a).every(Number.isFinite));
    pages.add(f.page); lines.add(f.line);
    for(const k of ['up','frown','smile','flip','blink','gaze']) if(f[k]>.7) moods.add(k);
    if(f.gaze<-.7)moods.add('left');
  }
  assert.equal(pages.size,4); assert.equal(lines.size,7); assert.equal(moods.size,7);
});

test('la projection suit la même ligne et se resynchronise après une interruption', () => {
  const host=new Reader(0), screen=new Reader(250);
  const mark=host.frame(36.8);
  screen.sync(250,host.snapshot(36.8));
  assert.equal(screen.frame(250).line,mark.line);
  host.active(36.8);screen.sync(250,host.snapshot(36.8));
  assert.equal(screen.frame(250.5),null);
  assert.equal(host.frame(68).line,mark.line);
  screen.sync(300,host.snapshot(68));
  assert.equal(screen.frame(300).line,mark.line);
  assert.equal(screen.frame(300).page,mark.page);
});

test('interrompre une page en mouvement reprend sur la page suivante',()=>{
  const r=new Reader(0);
  assert.ok(r.frame(40.44).flip>.9);
  r.active(40.44);
  assert.equal(r.frame(72).page,1);
  assert.equal(r.frame(72).turn,0);
});

test('la réduction des animations garde le livre immobile',()=>{
  const r=new Reader(0);
  assert.deepEqual(r.frame(31,true),r.frame(104,true));
  r.active(104);
  assert.equal(r.frame(104,true),null);
});

test('le moteur est chargé au démarrage, à la réinjection et en réunion',()=>{
  const read=file=>fs.readFileSync(path.resolve(__dirname,'../extension',file),'utf8');
  const scripts=JSON.parse(read('manifest.json')).content_scripts[1].js;
  assert.deepEqual(scripts.slice(0,3),['reading.js','thinking.js','performance.js']);
  const startup=read('startup.js');
  const injected=JSON.parse(startup.match(/world:'ISOLATED',files:(\[.*?\])/)[1]);
  assert.deepEqual(injected,scripts);
  assert.match(read('reunion.html'),/reading\.js[\s\S]+thinking\.js[\s\S]+performance\.js[\s\S]+reunion\.js/);
});

// GitHub's Ubuntu runners have Chrome. Render actual packaged textures without
// a network request or a signed-in ChatGPT account.
const chrome=[process.env.CHARLIE_CHROME,'/usr/bin/google-chrome','/opt/google/chrome/chrome'].find(p=>fs.existsSync(p));
test('Chrome reconnaît la génération et dessine la lecture puis la réflexion', {skip:!chrome},()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'charlie-render-'));
  try {
    const extension=path.resolve(__dirname,'../extension');
    const file=path.join(tmp,'portrait.html');
    const names=['neutral','lids','gaze','articulation','body'];
    const images=names.map(n=>{
      const source=fs.readFileSync(path.join(extension,'assets',n+'.webp')).toString('base64');
      return '<img id="'+n+'" src="data:image/webp;base64,'+source+'">';
    }).join('');
    fs.writeFileSync(file,`<!doctype html><base href="${pathToFileURL(extension).href}/">
      <script src="reading.js"></script><script src="thinking.js"></script><script src="performance.js"></script>
      ${images}<output id="result">waiting</output>
      <script>
      window.onload=()=>{
        try {
          const {Presence,Conversation,Avatar,makeCanvas}=CharliePerformance291;
          const images=Object.fromEntries(Array.from(document.images,img=>[img.id,img]));
          const canvas=makeCanvas(300,300), renderer=new Avatar(canvas,images,makeCanvas);
          const actor=new Presence(4), reader=new CharlieReading291.Reader(0), dialogue=new Conversation();
          function yellow(t){
            renderer.draw(actor.frame(t,0,false,false),dialogue.frame(t,.03,null,false),reader.frame(t));
            const pixels=canvas.getContext('2d').getImageData(0,0,300,300).data;
            let n=0;
            for(let i=0;i<pixels.length;i+=4) if(pixels[i]>200 && pixels[i+1]>125 && pixels[i+2]<100)n++;
            return n;
          }
          const before=yellow(29.9), open=yellow(32), page=yellow(40.5);
          reader.active(41);
          const after=yellow(42);
          const {Thinking,signals}=CharlieThinking291;
          const thought=new Thinking(), stop=document.createElement('button');
          stop.dataset.testid='stop-button';
          stop.textContent='Stop';
          document.body.append(stop);
          const pending=signals(document);
          thought.observe(43,pending);
          const light=thought.frame(45);
          renderer.draw(actor.frame(45,0,false,false),dialogue.frame(45,.03,null,false),null,light);
          const data=canvas.getContext('2d').getImageData(80,30,140,80).data;
          let cyan=0;
          for(let i=0;i<data.length;i+=4) if(data[i]<130 && data[i+1]>175 && data[i+2]>188)cyan++;
          stop.hidden=true;
          const hidden=signals(document);
          stop.hidden=false;stop.dataset.testid='voice-user-speaking';
          const user=signals(document);
          const historic=document.createElement('article');
          historic.dataset.turn='assistant';
          historic.innerHTML='<span data-testid="reasoning-indicator">Ancienne recherche</span>';
          document.body.append(historic);
          const latest=document.createElement('article');
          latest.dataset.turn='assistant';
          latest.innerHTML='<div data-message-author-role="assistant"><p>Terminé</p></div>';
          document.body.append(latest);
          const answer={element:latest.querySelector('p'),text:'Terminé'};
          const ignored=!signals(document,answer).generating;
          latest.querySelector('div').dataset.messageStatus='finished_successfully';
          latest.setAttribute('aria-busy','true');
          const final=signals(document,answer);
          const ok=ignored && final.complete && !final.generating && pending.generating && !hidden.generating && user.listening && !user.generating && cyan>140 && cyan<1400;
          document.querySelector('output').textContent=ok && before<100 && open>1000 && page>1000 && after<100 ? 'passed' : [before,open,page,after,cyan,ok].join(',');
        } catch(e) { document.querySelector('output').textContent=String(e); }
      };
      </script>`);
    const run=spawnSync(chrome,['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
      '--user-data-dir='+path.join(tmp,'profile'),'--dump-dom',pathToFileURL(file).href],{encoding:'utf8',timeout:25000});
    assert.equal(run.status,0,run.stderr?.slice(-500));
    assert.equal(run.stdout.match(/<output id="result">([^<]+)<\/output>/)?.[1],'passed');
  } finally { fs.rmSync(tmp,{force:true,recursive:true,maxRetries:3}); }
});

test('une suspension de l’onglet pendant le travail ne fait pas surgir le livre',()=>{
  const reader=new Reader(0);
  assert.equal(reader.frame(5),null);
  reader.active(75);
  assert.equal(reader.frame(75),null);
  assert.equal(reader.snapshot(75).mark,0);
  assert.equal(reader.frame(104.9),null);
  assert.equal(reader.frame(107).lift,1);
});
