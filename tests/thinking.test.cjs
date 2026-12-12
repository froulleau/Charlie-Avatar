const test=require('node:test');
const assert=require('node:assert/strict');
require('../extension/reading.js');
require('../extension/thinking.js');
require('../extension/performance.js');
const {Thinking,pose}=global.CharlieThinking261;
const {Presence,Conversation}=global.CharliePerformance261;
const {Reader}=global.CharlieReading261;

test('le silence et l’ouverture du mode vocal ne déclenchent pas une réflexion',()=>{
  const t=new Thinking();
  t.observe(0,{voice:true});
  t.observe(76,{voice:true,reply:true});
  assert.equal(t.frame(77),null);
  t.observe(80,{voice:true,question:true,listening:true});
  t.observe(82,{voice:true,question:true});
  assert.equal(t.frame(82.2),null);
  assert.ok(t.retryAt<=82.3);
  t.observe(82.31,{voice:true,generating:true});
  assert.ok(t.frame(82.4).strength>.2);
  t.observe(83,{generating:true});
  assert.equal(t.frame(83.1).strength,1);
  assert.equal(t.frame(84).working,true);
  t.observe(84.2,{listening:true});
  assert.equal(t.frame(84.6),null);
});

test('une réponse longue garde le livre fermé et Charlie silencieux, même après 30 s',()=>{
  const t=new Thinking(),reader=new Reader(0),actor=new Presence(),dialogue=new Conversation();
  let min=0,max=0;
  for(let i=0;i<1200;i++){
    const s=i/10;
    t.observe(s,{generating:true,reply:i>100,question:i===0});
    if(t.active)reader.active(s);
    assert.equal(reader.frame(s),null);
    const speech=dialogue.frame(s,.1,null,false);
    assert.equal(speech.speaking,false);
    if(i>10){
      const f=t.frame(s);
      assert.ok(Object.values(pose(actor.frame(s,0,false,false),f)).every(Number.isFinite));
      min=Math.min(min,f.gaze);max=Math.max(max,f.gaze);
    }
  }
  assert.ok(min<-.5 && max>.5);
  t.observe(120.3);
  assert.ok(t.frame(120.85).pulse>.9);
  assert.equal(t.frame(121.5),null);
  assert.ok(reader.frame(151));
});

test('la prise de parole déclenche une seule onde, sans redémarrage entre les syllabes',()=>{
  const t=new Thinking();
  t.observe(0,{generating:true});
  t.speak(2);t.speak(2.24);
  assert.ok(t.frame(2.55).pulse>.99);
  t.observe(4,{generating:true,reply:true});
  assert.equal(t.frame(4),null);
  t.observe(5);
  t.observe(6,{question:true});
  assert.ok(t.frame(7).working);
});

test('une annulation et une attente sans réponse ne produisent pas de sourire final',()=>{
  const t=new Thinking();
  t.observe(1,{generating:true,reply:true});
  t.observe(2,{cancel:true});
  t.observe(2.2,{generating:true});
  assert.equal(t.frame(2.2).pulse,0);
  assert.equal(t.frame(3),null);
  t.observe(4,{question:true});
  t.observe(12.1);
  assert.equal(t.frame(12.7),null);
});

test('la reprise de projection restitue le même mouvement, y compris pendant la conclusion',()=>{
  const t=new Thinking(),screen=new Thinking();
  t.observe(1,{generating:true});
  screen.sync(501,t.snapshot(7));
  assert.deepEqual(t.frame(7),screen.frame(501));
  t.speak(8);
  screen.sync(502,t.snapshot(8));
  assert.deepEqual(t.frame(8.5),screen.frame(502.5));
  screen.sync(504,t.snapshot(10));
  assert.equal(screen.frame(504),null);
});

test('la réduction des animations garde une lumière stable et supprime la vague finale',()=>{
  const t=new Thinking();
  t.observe(0,{generating:true});
  assert.deepEqual(t.frame(1,true),t.frame(8,true));
  t.speak(9);
  assert.equal(t.frame(9,true),null);
});

test('les mises à jour successives de la réponse prolongent la réflexion en l’absence du bouton Stop',()=>{
  const t=new Thinking();
  t.observe(1,{question:true});
  for(let i=2;i<35;i+=.3)t.observe(i,{reply:true});
  assert.equal(t.frame(35).working,true);
  t.observe(36);
  assert.ok(t.frame(36.55).pulse>.95);
});

test('une réponse en 60 ms laisse une trace lumineuse sans retarder la voix',()=>{
  const t=new Thinking();
  t.observe(1,{question:true});
  t.speak(1.06);
  const flash=t.frame(1.30);
  assert.equal(flash.working,false);
  assert.ok(flash.strength>.95);
  assert.equal(t.frame(2.2),null);
});

test('la voix peut démarrer avant la fin du délai de stabilisation de la transcription',()=>{
  const t=new Thinking();
  t.observe(1,{voice:true,question:true});
  assert.equal(t.frame(1.13),null);
  t.speak(1.15);
  assert.ok(t.frame(1.5).strength>.9);
  assert.equal(t.active,false);
  t.observe(2,{voice:true,generating:true});
  assert.equal(t.frame(3),null);
});

test('un arrêt manuel pendant la transcription ne laisse aucune onde',()=>{
  const t=new Thinking();
  t.observe(1,{question:true,voice:true});
  t.observe(1.2,{cancel:true});
  t.speak(1.25);
  assert.equal(t.frame(1.5),null);
});
