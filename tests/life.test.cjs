const test=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['reading','thinking','performance','moments','behavior','life'])require('../extension/'+name+'.js');
const {Life,pose,dreams}=global.CharlieLife290;
const {Presence,Conversation}=global.CharliePerformance290;
const {Reader}=global.CharlieReading290;
function timeline(seed=51){
  const director=new Life(seed),reader=new Reader(0);
  return {director,at:(t,input={})=>director.frame(t,{idle:t,reading:reader.frame(t),...input})};
}
test('pauses, lunettes et sommeil respectent les seuils et les six rêves alternent',()=>{
  const {at}=timeline();
  assert.equal(at(9).state,'normal');assert.equal(at(12).state,'look');
  assert.equal(at(29).reading,null);assert.ok(at(32).reading.lift>.9);
  assert.equal(at(115).glasses,0);assert.equal(at(126).glasses,1);
  assert.equal(at(183).kind,'clock');assert.equal(at(302.6).reading,null);
  assert.ok(at(302.7).yawn>.95);assert.ok(at(427).nod>.95);
  assert.equal(at(599).sleep,0);assert.equal(at(603).sleep,1);
  const seen=new Set();
  for(let i=0;i<6;i++){
    const s=at(610+i*13);assert.ok(s.bubble>.9);seen.add(s.dream);
  }
  assert.deepEqual(seen,new Set(dreams));
});
test('les surprises varient et ne se chevauchent pas',()=>{
  const orders=new Set();
  for(let i=0;i<120;i++){
    const {at,director}=timeline(i*717);
    const order=director.events.map(e=>e.name);
    orders.add(order.join());
    assert.equal(new Set(order).size,11);
    const sorted=director.events.slice().sort((a,b)=>a.at-b.at);
    for(let i=1;i<sorted.length;i++)assert.ok(sorted[i-1].at+sorted[i-1].length<sorted[i].at);
    for(const ev of director.events){
      const s=at(ev.at+ev.length/2);
      assert.equal(s.kind,ev.name);assert.equal(s.fx,1);
    }
  }
  assert.ok(orders.size>40);
});
for(const event of ['talking','listen','busy','meeting']){
  test('priorité '+event+' pendant chaque pause et réveil en moins de 700 ms',()=>{
    for(const t of [12,35,60,123,183,281,302,428,610,901]){
      const {at}=timeline();at(t);
      const live=at(t+.02,{[event]:true,idle:0});
      assert.equal(live.reading,null);assert.equal(live.fx,0);assert.equal(live.yawn,0);
      assert.equal(live.bubble,0);assert.equal(live.glasses,0);
      assert.equal(at(t+.71,{[event]:true,idle:0}).rest,0);
    }
  });
}
test('la réunion reste sobre après une heure, la réduction des animations garde le livre seul',()=>{
  const {at}=timeline();
  for(let t=0;t<=3600;t+=5)assert.equal(at(t,{meeting:true}).state,'normal');
  const v=at(4000,{reduced:true});assert.equal(v.state,'book');assert.ok(v.reduced);
});
test('interruption, sourire, inspiration et regard suivent les interactions',()=>{
  const {director,at}=timeline();
  at(0,{talking:true});assert.ok(at(.38,{talking:true}).breath>.99);
  at(.42,{listen:true});assert.ok(at(.84,{listen:true}).interrupt>.99);
  at(1);assert.ok(at(1.8).smile>.99);
  director.pointer(2,.8,-.4);assert.ok(at(2.4).cursor>.95);assert.equal(at(3.2).cursor,0);
  director.drag(4);assert.ok(at(4.45).drag>.99);
  at(5,{busy:true});at(6);assert.ok(at(6.45).flash>.99);
});
test('le bâillement reste local au portrait et ne change jamais la parole',()=>{
  const {at}=timeline(),presence=new Presence(1),score=new Conversation();
  const silent=score.frame(302.5,.04,null,false),before={...silent};
  const out=pose(presence.frame(302.5,0,false,false),silent,at(302.5));
  assert.ok(out.s.jaw>.75);assert.equal(out.s.speaking,false);assert.deepEqual(silent,before);
  const real={...silent,speaking:true,jaw:.23};
  assert.equal(pose(out.a,real,at(302.6,{talking:true})).s,real);
});
test('le livre descend sans retenir la parole puis reste fermé au réveil',()=>{
  const {at}=timeline();
  const start=at(48);
  const a=at(48.01,{idle:0,talking:true}),b=at(48.19,{idle:0,talking:true});
  assert.equal(a.reading,null);assert.equal(start.reading.lift,a.lowering.lift);
  assert.ok(b.lowering.lift<a.lowering.lift);
  assert.equal(at(48.4,{idle:0,talking:true}).lowering,null);
  at(617);assert.equal(at(618,{idle:0}).lowering,null);
});
test('le calendrier suit l’heure locale, y compris les fêtes',()=>{
  const {daily}=global.CharlieMoments290;
  const moment=(h,day=10,m=11,r=0)=>daily(new Date(2026,m,day,h),()=>r);
  assert.equal(moment(2),'moon');assert.equal(moment(8),'coffee');assert.equal(moment(13),'lunch');
  assert.equal(moment(15),'stretch');assert.equal(moment(15,10,11,1),'focus');
  assert.equal(moment(18,11),'shades');assert.equal(moment(10,25),'hat');assert.equal(moment(14,1,3),'fish');
});
test('sortie du cadre au premier repos et interruption par le clavier, la parole ou la réunion',()=>{
  const {at,director}=timeline();
  const v=at(19.5);assert.equal(v.kind,'peek');assert.equal(v.fx,1);
  assert.equal(at(20,{idle:0}).fx,0);
  for(const name of [...global.CharlieMoments290.regular,...global.CharlieMoments290.rare]){
    director.events=[{name,at:15,length:9}];
    assert.equal(at(19).kind,name);
    for(const key of ['listen','busy','meeting','talking','reduced'])assert.ok(!at(20,{[key]:true}).kind);
  }
});
test('les six surprises rares tournent sur le temps visible et ne sont pas rejouées au retour',()=>{
  let director=new Life(25);
  assert.ok(director.nextRare>=7200);
  director.frame(0);director.frame(12000);
  assert.ok(director.visibleTime<1);
  const seen=new Set();
  for(let i=0;i<6;i++){
    director.visibleTime=director.nextRare;
    director=director.nextConversation();
    const s=director.frame(12200+i,{idle:76});
    seen.add(s.kind);
    assert.ok(director.nextRare-director.visibleTime>=7200);
  }
  assert.deepEqual(seen,new Set(global.CharlieMoments290.rare));
});
test('inertie amortie, réduction et absence de surprises pendant le travail',()=>{
  const {director,at}=timeline();director.shift(0,-29,30);director.resize(0);
  assert.ok(at(.01).shoveX<0);assert.ok(at(.8).squeeze>.9);assert.ok(Math.abs(at(2).shoveY)<.01);
  at(8,{busy:true});assert.equal(at(1070,{busy:true}).work,1062);
  assert.equal(at(1071,{talking:true}).work,0);assert.equal(at(1072,{meeting:true}).flash,0);
});
