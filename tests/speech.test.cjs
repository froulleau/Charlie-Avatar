const test=require('node:test');
const assert=require('node:assert/strict');
require('../extension/performance.js');
const {Conversation}=global[Object.keys(global).find(key=>/^CharliePerformance\d+$/.test(key))];

const sample=level=>({level,spread:.3,formant:.5,round:.13,hiss:.08});

test('la lecture de l’onglet anime la mâchoire sans mesure ou avec un flux muet',()=>{
  for(const input of [null,sample(0)]){
    const d=new Conversation();
    const movements=[];
    for(let i=0;i<60;i++){
      const s=d.frame(i/60,1/60,input,true,true);
      assert.ok(s.speaking&&s.rhythmic);
      movements.push(s.jaw);
    }
    assert.ok(Math.max(...movements)-Math.min(...movements)>.25);
    assert.equal(d.frame(1,.03,input,true,false).speaking,false);
  }
});

test('les mesures réelles remplacent les estimations dès la première syllabe',()=>{
  const d=new Conversation();
  assert.ok(d.frame(1,.04,null,true,true).estimated);
  const real=d.frame(1.05,.05,sample(.6),true,true);
  assert.ok(real.speaking&&!real.estimated&&real.jaw>.1);
  assert.equal(d.frame(1.35,.03,sample(0),true,true).speaking,false);
  assert.ok(d.frame(3,.03,sample(0),true,true).rhythmic);
});

test('les mots d’une réponse vocale prennent le relais, jamais un ancien échange écrit',()=>{
  const d=new Conversation();
  d.receive('assistant',1,'Ancienne réponse écrite',0,false);
  assert.equal(d.frame(1,.03,null,true).speaking,false);
  d.receive('user',2,'Ma demande',2);
  d.receive('assistant',3,'Une nouvelle réponse à la question',3,true);
  assert.equal(d.frame(3.1,.03,sample(0),true).speaking,false);
  assert.ok(d.frame(3.5,.03,sample(0),true).speaking);
  d.receive('user',4,'Je reprends la parole',4);
  assert.equal(d.frame(4,.03,null,true).speaking,false);
});

test('la transcription ne rejoue pas la réponse après le son et respecte la sourdine',()=>{
  const d=new Conversation();
  d.receive('assistant',1,'Voici un premier point sur le projet',0);
  assert.equal(d.frame(0,.03,null,false,false).speaking,false);
  assert.ok(d.frame(.1,.03,null,true,true).speaking);
  d.receive('assistant',1,'Voici un premier point sur le projet et la suite',1);
  assert.equal(d.frame(1,.03,null,true,false).speaking,false);
});

test('la fin mesurée de la parole prime sur le témoin sonore qui tarde à disparaître',()=>{
  const {TabPlayback}=global[Object.keys(global).find(key=>/^CharliePerformance\d+$/.test(key))];
  const meter=new TabPlayback();
  assert.ok(meter.update(0,true));
  meter.sample(.1,.45);
  for(const t of [.2,.7,1.4,1.9,2.4,2.8]){
    meter.sample(t,0);
    assert.equal(meter.update(t,true),false);
  }
  assert.equal(meter.update(2.9,false),false);
  assert.ok(meter.update(3,true));
  meter.sample(4,.3);
  assert.equal(meter.update(5,true),false);
  assert.ok(meter.update(8,true));
});

test('une transcription identifiée après la dernière syllabe ne rejoue pas le son',()=>{
  const d=new Conversation();
  d.receive('user',1,'Question',0);
  assert.ok(d.frame(1,.03,sample(.5),true).speaking);
  d.receive('assistant',2,'Une réponse tardive dans le fil',1.14);
  for(const t of [1.4,2.4,3.8])assert.equal(d.frame(t,.03,sample(0),true).speaking,false);
  d.receive('user',3,'Suite',4);
  d.receive('assistant',4,'Nouvelle réponse',4.2);
  assert.ok(d.frame(5,.03,sample(0),true).speaking);
});
