const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
for(const file of ['reading','thinking','performance','moments','behavior','seasons','life'])require('../extension/'+file+'.js');
const {Life,pose}=CharlieLife291;
const {theme,frame}=CharlieSeasons294;
const day=(m,d,y=2026)=>new Date(y,m-1,d,23,59,59);
const xmas=day(12,24);
const model=(i=15)=>{
  const life=new Life(i),reader=new CharlieReading291.Reader(0);
  return (t,opts={})=>life.frame(t,{idle:t,reading:reader.frame(t,false),wall:xmas,...opts});
};
test('Chargement identique sur un nouvel onglet et une page déjà ouverte',()=>{
  const group=require('../extension/manifest.json').content_scripts.find(c=>c.js.includes('life.js'));
  const injected=fs.readFileSync(__dirname+'/../extension/startup.js','utf8').match(/ISOLATED',files:(\[.*?\])/);
  assert.deepEqual(JSON.parse(injected[1]),group.js);
  assert.ok(group.js.includes('seasons.js')&&group.js.indexOf('seasons.js')<group.js.indexOf('life.js'));
});
test('Calendrier local, années bissextiles et réveillon à cheval sur deux années',()=>{
  for(const year of [2026,2027,2028]){
    const counts={};
    for(let d=new Date(year,0,1,12);d.getFullYear()===year;d.setDate(d.getDate()+1)){
      const name=theme(d);
      if(name)counts[name]=(counts[name]||0)+1;
    }
    assert.deepEqual(counts,{christmas:26,newyear:3,spring:42,summer:62,halloween:7});
  }
  for(const [m,d,name] of [[11,30,null],[12,1,'christmas'],[12,26,'christmas'],[12,27,null],[12,31,'newyear'],[1,1,'newyear'],[1,2,'newyear'],[1,3,null]])assert.equal(theme(day(m,d)),name);
});
test('La couverture change à minuit sans changer de page ni redémarrer',()=>{
  const life=new Life(0),reader=new CharlieReading291.Reader(0),reading=reader.frame(35);
  const a=life.frame(35,{idle:35,wall:day(12,26),reading});
  const b=life.frame(35.1,{idle:35,wall:day(12,27),reading});
  assert.equal(a.reading.christmas,true);assert.equal(b.reading.christmas,false);
  assert.equal(b.season,null);assert.equal(a.reading.elapsed,b.reading.elapsed);
  assert.equal(reading.christmas,undefined);
});
test('Sept scènes, livre à 30 s, reprise de lecture après chaque accessoire',()=>{
  const tick=model();
  assert.ok(tick(1.7).season.lights>.99);
  for(const [t,name] of [[4,'hat'],[12,'flake'],[26,'gift'],[44,'cocoa'],[63,'watch']]){
    const v=tick(t);assert.equal(v.season.action,name);assert.equal(v.season.show,1);
    if(t<30)assert.equal(v.reading,null);
    else assert.equal(v.reading.lift,0);
  }
  const read=model();
  assert.equal(read(29.99).reading,null);
  for(const t of [33,48.8,67.8]){
    const v=read(t);assert.ok(v.reading.lift>.9&&v.reading.christmas);assert.ok(!v.season.action);
  }
});
test('Les trois premières surprises tournent et ne se superposent jamais aux gestes habituels',()=>{
  for(let seed=0;seed<12;seed++){
    const tick=model(seed);
    for(const action of ['hat','flake','gift']){
      assert.equal(tick(5).season.action,action);
      for(let t=5;t<69;t+=.075){
        const v=tick(t);
        if(v.season?.action)assert.equal(v.kind,'');
      }
      tick(70,{idle:0,talking:true});
    }
  }
});
test('Chaque interruption donne la priorité à la voix, à la réunion et à la réduction de mouvement',()=>{
  for(const t of [4,12,27,34,44,63]){
    for(const key of ['talking','listen','meeting','reduced','busy']){
      const tick=model();tick(t);
      const v=tick(t+.01,{[key]:true});
      assert.ok(!v.season?.action&&!v.season?.lights&&!v.lowering?.christmas);
      assert.ok(!v.reading?.christmas);
      if(key==='busy')assert.equal(v.season.gold,true);
      else assert.equal(v.season,null);
    }
  }
});
test('Réflexion de douze minutes, puis priorité à la parole et au retour au calme',()=>{
  const tick=model();
  for(let t=0;t<=720;t++){
    const v=tick(t,{busy:true});assert.equal(v.season.gold,true);
    assert.ok(!v.season.action&&!v.reading&&!v.sleep);
  }
  assert.equal(tick(721,{busy:true,talking:true}).season,null);
  assert.equal(tick(722,{idle:0}).season.action,undefined);
  assert.equal(frame(xmas,1,0,{meeting:true,busy:true}),null);
});
test('L’articulation en conversation est inchangée et les poses restent finies',()=>{
  const tick=model(),p=new CharliePerformance291.Presence(2),s=new CharliePerformance291.Conversation();
  for(let i=0;i<1800;i++){
    const t=i/25,scene=tick(t),base=p.frame(t,0,false,false);
    const voice=s.frame(t,.04,null,false),out=pose(base,voice,scene);
    for(const key of ['x','y','roll','yaw','pitch','advance','gazeX','gazeY','blink'])assert.ok(Number.isFinite(out.a[key]),key);
    const active={...voice,speaking:true,jaw:.34,round:.18};
    if(scene.season)assert.equal(CharlieSeasons294.pose({a:base,s:active},scene.season).s,active);
  }
});
test('Les autres fêtes changent les écouteurs seuls et laissent les accessoires de Noël rangés',()=>{
  for(const wall of [day(1,1),day(3,24),day(7,14),day(10,31)]){
    const tick=model();
    for(const t of [5,13,26,34,44,63]){
      const v=tick(t,{wall});assert.ok(v.season.lights&&!v.season.action&&!v.reading?.christmas);
    }
  }
  assert.equal(model()(625).season.lights,0);
});

test('2.9.5 souffle calme reste lisible dans le portrait composé avec ou sans bonnet',()=>{
  function sample(name,wall){
    const l=new Life(0);
    l.frame(0,{idle:0,wall});
    l.behavior.gesture={name,side:1,start:1,duration:5,amplitude:1,fade:.16,tilt:1,bias:0};
    l.behavior.next=10;
    const t=4.2;
    const scene=l.frame(t,{idle:t,wall});
    assert.equal(scene.behavior.name,name);
    const actor=new CharliePerformance291.Presence(2);
    const dialogue=new CharliePerformance291.Conversation();
    const out=pose(actor.frame(t,0,false,false),dialogue.frame(t,.05,null,false),scene);
    const talking=l.frame(t+.02,{idle:0,talking:true,wall});
    assert.equal(talking.season,null);assert.notEqual(talking.behavior.name,'slowExhale');
    return {scene,out};
  }
  for(const date of [new Date(2026,11,26,9),new Date(2026,11,27,9)]){
    const a=sample('slowExhale',date),base=sample('none',date);
    if(date.getDate()===26)assert.equal(a.scene.season.action,'hat');
    else assert.equal(a.scene.season,null);
    assert.ok(a.out.a.lift<base.out.a.lift-3);
    assert.ok(a.out.a.advance<base.out.a.advance-.015);
    assert.ok(a.out.a.pitch>base.out.a.pitch+.025);
  }
});
