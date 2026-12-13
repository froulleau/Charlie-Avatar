const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
for(const part of ['reading','thinking','performance','moments','behavior','life'])require('../extension/'+part+'.js');
const {Thinking}=CharlieThinking291;
const {Conversation,TabPlayback}=CharliePerformance291;
const {Reader}=CharlieReading291;
const {Life}=CharlieLife291;
const work={voice:false,stop:true,generating:true,task:true,executingNow:true};
const stale={...work,stop:false,ready:true,complete:true,finalSurface:true};
for(const [duration,lag] of [[103,10],[103,15],[165,20],[1080,25]]){
  test('retour après '+duration+' s, ancien outil actif '+lag+' s, deux portraits',()=>{
    const t=new Thinking(),screen=new Thinking();
    t.observe(0,{...work,question:true});
    for(let i=1;i<duration;i++){
      t.observe(i,i%100>=85?{voice:false}:work);
      assert.equal(t.active,true);
    }
    t.observe(duration,{...stale,reply:true});
    assert.ok(t.active&&t.retryAt-duration<.5);
    t.observe(duration+.38,stale);
    assert.equal(t.active,false);
    for(const delta of [.4,1,2,lag,lag+1]){
      const now=duration+delta;
      t.observe(now,delta===1?{voice:false}:stale);
      screen.sync(now+30,t.snapshot(now));
      assert.ok(!t.active&&!screen.active);
      if(delta>=2)assert.equal(t.frame(now),null);
    }
    t.observe(duration+lag+2,{...work,question:true});
    assert.ok(t.active);
  });
}
test('nouveau contenu, reprise du calcul et annulation pendant la confirmation',()=>{
  const t=new Thinking();
  t.observe(0,work);
  t.observe(103,stale);
  t.observe(103.3,{...stale,reply:true});
  t.observe(103.4,stale);assert.ok(t.active);
  t.observe(103.5,work);
  t.observe(120,{...stale,subsequentWork:true,finalSurface:false});
  assert.ok(t.active);
  t.observe(125,{...stale,cancel:true});
  assert.ok(!t.active);
  t.observe(126,stale);assert.ok(!t.active);
});
test('le vocal garde la priorité pendant un calcul et sa sortie termine la réflexion',()=>{
  const t=new Thinking();
  t.observe(0,{...stale,voice:true});
  t.observe(1,{...stale,voice:true});assert.ok(t.active);
  t.speak(2);assert.ok(!t.active);
  t.observe(4,{...stale,voice:true});assert.ok(t.active);
  t.observe(8,{voice:false,ready:true});assert.ok(!t.active);
});
const sample=level=>({level,spread:.3,formant:.52,round:.14,hiss:.03});
for(const fps of [30,60,120])for(const measured of [true,false]){
  test('lecture au haut-parleur '+fps+' Hz, son mesuré '+measured+', pause et reprise',()=>{
    const meter=new TabPlayback(),voice=new Conversation();
    const dt=1/fps;
    for(let n=0;n<3;n++){
      const origin=n*10;
      meter.transport(true);
      for(let i=0;i<fps;i++){
        const t=origin+i*dt;
        if(measured)meter.sample(t,.63);
        const s=voice.frame(t,dt,measured?sample(.63):null,false,meter.estimate(meter.update(t,true)));
        assert.ok(s.speaking);
      }
      meter.transport(false);voice.endPlayback();
      for(let i=1;i<=5*fps;i++){
        const t=origin+1+i*dt;
        const s=voice.frame(t,dt,null,false,meter.estimate(meter.update(t,true)));
        assert.ok(!s.speaking);
        if(i*dt>=.1)assert.ok(s.jaw<.006);
      }
    }
  });
}
test('des mesures silencieuses empêchent une seconde lecture estimée',()=>{
  const tab=new TabPlayback();
  tab.sample(0,.6);
  for(let i=1;i<=300;i++){
    tab.sample(i*.03,0);assert.ok(!tab.update(i*.03,true));
  }
  tab.update(10,false);assert.ok(tab.update(11,true));
});
test('les derniers mots du texte vocal ne redémarrent pas la bouche après la fin audio',()=>{
  const c=new Conversation();
  c.receive('assistant',1,'Une longue réponse à lire en entier.',0,true);
  c.frame(.2,.03,sample(.6),true);
  c.endPlayback();
  c.receive('assistant',1,'Une longue réponse à lire en entier. Fin.',.25,true);
  assert.equal(c.frame(.26,.03,null,true).speaking,false);
  c.receive('user',2,'Encore',1);
  assert.ok(c.frame(1.05,.03,sample(.37),true).speaking);
});
test('lecteurs détachés sans capture, attente, chevauchement, arrêt et désactivation',async()=>{
  const window=new EventTarget(),document=new EventTarget();
  class CustomEvent extends Event{constructor(name,o){super(name);this.detail=o.detail}}
  class HTMLMediaElement extends EventTarget{
    constructor(){super();Object.assign(this,{paused:true,readyState:4,volume:1})}
    play(){this.paused=false;return Promise.resolve()}
  }
  document.querySelectorAll=()=>[];document.documentElement={hasAttribute:()=>true};
  const events=[];
  window.addEventListener('charlie-presence-v291-mouth',e=>events.push(JSON.parse(e.detail).media));
  const original=HTMLMediaElement.prototype.play;
  vm.runInNewContext(fs.readFileSync(require.resolve('../extension/playback.js'),'utf8'),
    {window,document,HTMLMediaElement,MediaStream:class{},CustomEvent,Event,queueMicrotask,performance,setInterval:()=>1,clearInterval(){}});
  const a=new HTMLMediaElement(),b=new HTMLMediaElement();
  await a.play();a.dispatchEvent(new Event('playing'));
  a.dispatchEvent(new Event('waiting'));a.dispatchEvent(new Event('playing'));
  await b.play();a.paused=true;a.dispatchEvent(new Event('pause'));
  assert.deepEqual(events,[true,false,true]);
  b.ended=true;b.dispatchEvent(new Event('ended'));
  assert.deepEqual(events,[true,false,true,false]);
  window.dispatchEvent(new Event('charlie-presence-v291-end'));
  assert.equal(HTMLMediaElement.prototype.play,original);
  await a.play();a.dispatchEvent(new Event('playing'));assert.equal(events.length,4);
});
test('progression de la concentration, expiration et contact visuel sans déformer le cou',()=>{
  const l=new Life(287);
  for(const [t,phase] of [[0,'curiosity'],[10,'focus'],[30,'shift'],[60,'review'],[724,'review']]){
    const v=l.frame(t,{busy:true});assert.equal(v.behavior.stage,phase);assert.ok(!v.kind);
  }
  l.frame(725,{talking:true});l.frame(726,{talking:true});
  const b=l.frame(726.7,{}).behavior;
  assert.ok(b.attention>.9&&b.smile>0&&Math.abs(b.asymmetry)>.2);
  assert.ok(Number.isFinite(b.expand));
  assert.ok(l.frame(394+730,{idle:394}).sag>.7);
});
test('après la mise en sommeil du livre, reprise à la dernière page vue',()=>{
  const r=new Reader(0);
  const old=r.frame(294);
  r.putAway();r.active(750);
  const next=r.frame(781.15);
  assert.equal(old.page,next.page);assert.equal(old.line,next.line);
});
