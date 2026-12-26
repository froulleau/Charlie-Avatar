const test=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['reading','thinking','performance','moments','behavior','life'])require('../extension/'+name+'.js');
const {Behavior,profiles,phaseAt}=CharlieBehavior291;
const {Presence,Conversation,portraitRig}=CharliePerformance291;
const {Life,pose}=CharlieLife291;
const work={busy:true};
test('six tempéraments reproductibles avec une graine, variation entre conversations',()=>{
  const names=new Set();
  for(let n=0;n<150;n++){
    const a=new Life(n),b=new Life(n);
    const frames=[0,1.3,5,21,79].map(t=>a.frame(t,work).behavior);
    assert.deepEqual(frames,[0,1.3,5,21,79].map(t=>b.frame(t,work).behavior));
    assert.equal(new Set(frames.map(x=>x.profile)).size,1);
    names.add(frames[0].profile);
    assert.notEqual(a.nextConversation().behavior.seed,a.behavior.seed);
  }
  assert.equal(names.size,6);assert.deepEqual(names,new Set(profiles.map(x=>x.name)));
});
test('18 minutes de réflexion, gestes distincts, amplitudes bornées, aucun accessoire',()=>{
  const seen=new Set(),variants=new Set();
  for(let seed=0;seed<8;seed++){
    const director=new Life(seed),actor=new Presence(seed),dialogue=new Conversation();
    let previous=null,lastContact=0;
    for(let i=0;i<4321;i++){
      const t=i*.25;
      const frame=director.frame(t,{...work,idle:t});
      const b=frame.behavior,g=director.behavior.gesture;
      assert.equal(b.mode,'work');
      assert.ok(!frame.fx&&!frame.reading&&!frame.kind&&!frame.night&&!frame.sleep&&!frame.bubble);
      if(g!==previous){
        assert.notEqual(g.name,previous?.name);
        assert.ok(phaseAt(t)[1].includes(g.name)||g.name==='contact');
        previous=g;seen.add(g.name);
        variants.add([g.amplitude,g.duration,g.fade,g.side].join('/'));
        if(g.name==='contact')lastContact=t;
      }
      assert.ok(t-lastContact<85);
      const result=pose(actor.frame(t,0,false,false),dialogue.frame(t,.05,null,false),frame);
      assert.ok(Object.values(result.a).every(Number.isFinite));
      assert.ok(Math.abs(result.a.roll)<=.21&&Math.abs(result.a.pitch)<=.23);
      assert.ok(b.down>=-.44&&b.down<=.55);
    }
  }
  assert.ok(variants.size>1000);
  for(const name of ['focus','memory','meditate','contact','explore','insight','compare','check','map','doubt','scan','smirk','weigh'])assert.ok(seen.has(name),name);
});
test('saillie du portrait et levée de tête gardent la distance col-menton fixe',()=>{
  for(let i=0;i<=100;i++)for(const lift of [-4,0,9,24]){
    const rig=portraitRig({y:-36,lift},i/100);
    const collar=rig.shoulders-85;
    assert.ok(Math.abs((collar-rig.chin)*rig.zoom-78)<1e-8);
  }
  const life=new Life(8);
  for(const side of [1,-1]){
    const v=life.frame(20,{idle:20,side});
    const a=new Presence(1).frame(20,0,false,false);
    const {a:peek}=pose(a,{},v);
    assert.equal(v.kind,'peek');assert.equal(peek.advance,a.advance);
    assert.equal(peek.y,a.y);
  }
});
test('les gestes ne modifient jamais la bouche en parole et la voix coupe le travail',()=>{
  const life=new Life(123),actor=new Presence(),dialogue=new Conversation();
  life.frame(0,work);life.frame(390,work);
  for(let i=0;i<120;i++){
    const t=391+i*.03;
    const frame=life.frame(t,{talking:true,busy:true});
    const speech=dialogue.frame(t,.03,{level:.6,round:.18,hiss:.05,spread:.12,formant:.36},true);
    assert.ok(speech.speaking);
    const before={...speech};
    assert.equal(frame.behavior.mode,'talk');
    assert.equal(frame.work,0);
    const out=pose(actor.frame(t,.6,true,false),speech,frame);
    assert.equal(out.s,speech);assert.deepEqual(out.s,before);
  }
  life.frame(395,{listen:true});
  assert.ok(life.frame(395.42,{listen:true}).interrupt>.99);
});
test('mémoire de lecture, réveil, longue réflexion et reprise du regard après la parole',()=>{
  const b=new Behavior(71);
  const at=(t,s={})=>b.frame(t,{work:0,age:0,...s});
  at(0,{reading:true});assert.ok(at(.15,{listen:true}).pitch>.03);
  at(3,{rest:1});assert.ok(at(4,{listen:true}).lid>1);
  at(6,work);at(140,{busy:true,work:134});
  at(141);assert.ok(at(142.2).lift<-2);
  at(148,{talking:true});assert.ok(at(149).attention>.95);
  assert.equal(at(160,{reduced:true}),null);
});
test('réunion sobre et réduction des animations au premier plan',()=>{
  const life=new Life(28);
  for(let t=0;t<1200;t+=.5){
    const v=life.frame(t,{meeting:true,busy:true,idle:t});
    assert.ok(!v.kind&&!v.glasses&&!v.flash);
    assert.ok(['scan','contact','focus','check','ponder'].includes(v.behavior.name));
    assert.ok(v.behavior.weight<=.44);
  }
  assert.equal(life.frame(1201,{busy:true,reduced:true}).behavior,undefined);
});
test('aucun dessin externe en plein travail, y compris au-delà de dix minutes',()=>{
  const life=new Life(88);
  const noPaint=new Proxy({save(){},restore(){}},{get(o,k){if(k in o)return o[k];throw Error('dessin extérieur '+k)}});
  for(const t of [0,1,6,56,60,145,370,610,901]){
    const frame=life.frame(t,{busy:true,idle:t});
    CharlieMoments291.front(noPaint,frame);
    CharlieMoments291.behind(noPaint,frame);
    CharlieMoments291.mask(noPaint,frame);
  }
});

test('La balance marque deux fixations opposées et revient sans résidu propre',()=>{
  function at(u,name,options={}){
    const b=new Behavior(38);
    b.frame(0,{busy:true,work:16,age:0});
    b.gesture={name,side:1,start:1,duration:5,amplitude:1,fade:.16,tilt:1,bias:0};
    b.next=10;
    return b.frame(1+u*5,{busy:true,work:16,age:0,...options});
  }
  for(const [u,direction] of [[.28,1],[.65,-1]]){
    const a=at(u,'weigh'),base=at(u,'none');
    assert.ok(direction*(a.gaze-base.gaze)>.28);
    assert.ok(direction*(a.roll-base.roll)>.045);
    assert.ok(a.pitch>base.pitch);
  }
  for(const u of [0,.9,1]){
    const a=at(u,'weigh'),base=at(u,'none');
    for(const key of ['roll','pitch','x','gaze','down','browL','browR'])assert.equal(a[key],base[key],key);
  }
  assert.equal(at(.28,'weigh',{reduced:true}),null);
});

const newPoses=[
  ['bookmark',{busy:true,work:7},.38,(d,d2)=>d.pitch>.05&&d.down>.24&&d2.pitch>.04&&Math.abs(d2.down)<.04],
  ['nearread',{busy:true,work:20},.46,d=>d.depth>.04&&d.lid>2&&d.iris<-.09],
  ['horizon',{busy:true,work:40},.48,d=>d.pitch<-.06&&d.down<-.24&&d.lift>2.5],
  ['metronome',{busy:true,work:70},.305,(d,d2)=>d.down>.24&&d.pitch===0&&d2.down<-.24],
  ['counterweight',{listen:true},.48,d=>d.tilt>.024&&d.roll<-.04&&d.x>1],
  ['oneBrow',{listen:true},.48,d=>d.browL>2.5&&d.browR<-.3&&d.pitch===0],
  ['shoulderReset',{},.275,(d,d2)=>d.lift>4&&d2.lift<-2&&d2.depth<-.01],
];
const poseKeys=['roll','yaw','pitch','x','lift','tilt','blink','browL','browR','lid','iris','depth','gaze','down','still','seal','puff','swallow'];
const options={work:0,age:0};
function fixture(name,opts){
  const b=new Behavior(38);
  b.frame(0,{...options,...opts});
  b.gesture={name,side:1,start:1,duration:5,amplitude:1,fade:.16,tilt:1,bias:0};
  b.next=10;
  return b;
}
function delta(name,opts,u){
  const at=n=>fixture(n,opts).frame(1+5*u,{...options,...opts});
  const a=at(name),base=at('none');
  return Object.fromEntries(poseKeys.map(key=>[key,a[key]-base[key]]));
}
for(const [name,opts,peak,signature] of newPoses)test(`${name} : signature, sélection, retour et coupure voix`,()=>{
  assert.ok(signature(delta(name,opts,peak),delta(name,opts,.595)),name);
  for(const u of [0,.9,1])assert.ok(Object.values(delta(name,opts,u)).every(x=>x===0),`${name} @ ${u}`);
  const b=fixture(name,opts);
  const t=1+5*peak;
  assert.equal(b.frame(t,{...options,...opts}).name,name);
  const talk=b.frame(t+.02,{...options,...opts,talking:true});
  assert.equal(talk.mode,'talk');assert.notEqual(talk.name,name);
  assert.deepEqual([talk.seal,talk.puff,talk.swallow],[0,0,0]);
  assert.equal(fixture(name,opts).frame(t,{...options,...opts,reduced:true}),null);
  const mode=opts.busy?'work':opts.listen?'listen':'idle';
  let selected=false;
  for(let seed=0;seed<128;seed++){
    const director=new Behavior(seed);
    if(mode==='work')director.sinceContact=Math.max(0,opts.work-20);
    director.select(0,mode,opts.work||0,1,false);
    selected ||= director.gesture.name===name;
    director.select(0,mode,opts.work||0,1,true);
    assert.ok(!newPoses.some(([n])=>director.gesture.name===n));
  }
  assert.ok(selected,name);
});

const weeklyPoses=[
 ['diagonalRead',{busy:true,work:7},.28,.65,(a,b)=>a.gaze>.45&&a.down>.24&&a.yaw>.05&&b.gaze<-.45&&b.down<-.24&&b.pitch<-.03],
 ['recoilThink',{busy:true,work:20},.48,.65,a=>a.depth<-.04&&a.pitch>.04&&a.browL<-1.5&&a.browR<-1.5],
 ['browWave',{busy:true,work:40},.29,.66,(a,b)=>a.browL>2.5&&Math.abs(a.browR)<.1&&b.browR>2.5&&Math.abs(b.browL)<.1&&a.pitch===0],
 ['levelSearch',{busy:true,work:70},.28,.65,(a,b)=>a.yaw>.10&&b.yaw<-.10&&a.gaze<0&&b.gaze>0&&a.x<-2&&b.x>2],
 ['warmWelcome',{listen:true},.48,.65,a=>a.smile>.4&&a.browL>1.5&&a.browR>1.5&&a.pitch===0],
 ['listenTurn',{listen:true},.48,.65,a=>a.yaw>.10&&a.roll>.04&&a.gaze<0],
 ['slowExhale',{},.225,.64,(a,b)=>a.lift>2&&b.lift<-3&&b.blink>.25&&b.depth<-.015],
];
function weeklyDelta(name,opts,u){
  const at=n=>fixture(n,opts).frame(1+5*u,{...options,...opts});
  const a=at(name),base=at('none');
  return Object.fromEntries([...poseKeys,'smile'].map(k=>[k,a[k]-base[k]]));
}
for(const [name,opts,peak,second,signature] of weeklyPoses)test('2.9.5 '+name+' : signature, sélection, retour et voix',()=>{
  assert.ok(signature(weeklyDelta(name,opts,peak),weeklyDelta(name,opts,second)),JSON.stringify([name,weeklyDelta(name,opts,peak),weeklyDelta(name,opts,second)]));
  for(const u of [0,.9,1])assert.ok(Object.values(weeklyDelta(name,opts,u)).every(x=>x===0),name+' @ '+u);
  const model=fixture(name,opts),t=1+5*peak;
  assert.equal(model.frame(t,{...options,...opts}).name,name);
  const talk=model.frame(t+.02,{...options,...opts,talking:true});
  assert.equal(talk.mode,'talk');assert.notEqual(talk.name,name);
  assert.deepEqual([talk.seal,talk.puff,talk.swallow],[0,0,0]);
  assert.equal(fixture(name,opts).frame(t,{...options,...opts,reduced:true}),null);
  const mode=opts.busy?'work':opts.listen?'listen':'idle';
  let selected=false;
  for(let seed=0;seed<256;seed++){
    const director=new Behavior(seed);
    if(mode==='work')director.sinceContact=Math.max(0,opts.work-20);
    director.select(0,mode,opts.work||0,1,false);
    selected ||= director.gesture.name===name;
    director.select(0,mode,opts.work||0,1,true);
    assert.ok(!weeklyPoses.some(([n])=>director.gesture.name===n));
  }
  assert.ok(selected,name);
});
