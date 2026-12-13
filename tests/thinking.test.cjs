const test=require('node:test');
const assert=require('node:assert/strict');
require('../extension/reading.js');
require('../extension/thinking.js');
require('../extension/performance.js');
const {Thinking,pose}=global.CharlieThinking291;
const {Presence,Conversation}=global.CharliePerformance291;
const {Reader}=global.CharlieReading291;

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
  assert.ok(t.frame(82.4).strength>0 && t.frame(82.4).strength<.02);
  t.observe(83,{generating:true});
  assert.equal(t.frame(83.8).strength,1);
  assert.equal(t.frame(84).working,true);
  t.observe(84.2,{listening:true});
  assert.equal(t.frame(85.7),null);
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
  t.observe(120.3,{complete:true});
  assert.ok(t.frame(120.975).pulse>.9);
  assert.equal(t.frame(121.8),null);
  assert.ok(reader.frame(151));
});

test('la prise de parole déclenche un seul fondu, sans redémarrage entre les syllabes',()=>{
  const t=new Thinking();
  t.observe(0,{generating:true});
  t.speak(2);t.speak(2.24);
  assert.ok(t.frame(2.675).pulse>.99);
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
  assert.equal(t.frame(3.5),null);
  t.observe(4,{question:true});
  t.observe(124.1);
  assert.equal(t.frame(125.7),null);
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

test('la réduction des animations garde une lumière stable et supprime le mouvement final',()=>{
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
  t.observe(36,{complete:true});
  assert.ok(t.frame(36.675).pulse>.95);
});

test('une réponse en 60 ms ne crée aucun flash tardif',()=>{
  const t=new Thinking();
  t.observe(1,{question:true});
  t.speak(1.06);
  const flash=t.frame(1.30);
  assert.equal(flash.working,false);
  assert.ok(flash.strength<.01);
  assert.equal(t.frame(2.6),null);
});

test('la voix peut démarrer avant la fin du délai de stabilisation de la transcription',()=>{
  const t=new Thinking();
  t.observe(1,{voice:true,question:true});
  assert.equal(t.frame(1.13),null);
  t.speak(1.15);
  assert.equal(t.frame(1.5),null);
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

test('une longue recherche reste animée malgré les pauses et la fin provisoire du texte',()=>{
  const t=new Thinking();
  t.observe(0,{question:true,complete:true});
  t.observe(95);
  assert.equal(t.start,0);
  t.observe(98,{generating:true,reply:true,complete:true});
  t.observe(119);
  assert.equal(t.active,true);
  for(let i=120;i<=620;i++){
    t.observe(i,{generating:true,complete:true});
    assert.equal(t.active,true);
    assert.equal(t.start,0);
  }
  t.observe(621,{complete:true});
  assert.equal(t.active,false);
  assert.equal(t.end,621);
});

test('la réponse reprend après une perte prolongée de tous les indices',()=>{
  const t=new Thinking();
  t.observe(0,{question:true});
  t.observe(121);
  assert.equal(t.active,false);
  t.observe(125,{reply:true});
  assert.ok(t.active);
  t.observe(140,{complete:true});
  assert.equal(t.end,140);
  t.observe(141,{reply:true});
  assert.equal(t.active,false);
});

test('les filets apparaissent et disparaissent progressivement, sans rebond',()=>{
  const t=new Thinking();
  t.observe(0,{generating:true});
  let previous=0;
  for(let i=0;i<100;i++){
    const current=t.frame(i/60).strength;
    assert.ok(current>=previous && current-previous<.02);
    previous=current;
  }
  assert.equal(previous,1);
  t.observe(2,{reply:true,complete:true});
  for(let i=0;i<100;i++){
    const current=t.frame(2+i/60)?.strength||0;
    assert.ok(current<=previous && previous-current<.02);
    previous=current;
  }
  assert.equal(previous,0);
});

test('Stop remplacé par Envoyer finit le travail sans texte ni barre de copie',()=>{
  const t=new Thinking(),meeting=new Thinking();
  t.observe(0,{question:true,ready:true,complete:true});
  t.observe(1,{stop:true});
  t.observe(80,{stop:true});
  t.observe(81,{ready:true});
  assert.equal(t.active,true);
  assert.ok(t.retryAt<=81.5);
  t.observe(81.5,{ready:true});
  assert.equal(t.active,false);
  meeting.sync(500,t.snapshot(81.5));
  assert.equal(meeting.frame(500).working,false);
  assert.equal(meeting.frame(502),null);
  assert.equal(t.frame(83),null);
});

test('la réapparition de Stop ou des mots annule un retour provisoire à la saisie',()=>{
  const t=new Thinking();
  t.observe(0,{stop:true,question:true});
  t.observe(21,{ready:true});
  t.observe(21.3,{stop:true});
  t.observe(55,{stop:true,reply:true,complete:true});
  assert.equal(t.start,0);
  assert.equal(t.active,true);
  t.observe(56,{ready:true,reply:true});
  t.observe(56.4,{ready:true,reply:true});
  t.observe(56.7,{ready:true});
  assert.equal(t.active,true);
  t.observe(57,{ready:true});
  assert.equal(t.end,57);
});

test('un témoin de chargement résiduel ne rallume pas Charlie après le retour du mode vocal',()=>{
  const t=new Thinking();
  t.observe(0,{stop:true,question:true});
  t.observe(15,{ready:true,generating:true,reply:true});
  for(let n=16;n<90;n++){
    t.observe(n,{ready:true,generating:true});
    assert.equal(t.active,false);
  }
  t.observe(90,{ready:true,question:true});
  assert.equal(t.active,true);
  assert.equal(t.start,90);
});

test('un texte stabilisé sans métadonnées termine le fondu puis accepte une reprise',()=>{
  const t=new Thinking();
  t.observe(0,{question:true});
  t.observe(1,{reply:true});
  t.observe(3,{reply:true});
  t.observe(5);
  assert.ok(t.active);
  t.observe(5.6);
  assert.equal(t.active,false);
  t.observe(7,{reply:true});
  assert.ok(t.active);
  t.observe(7.5,{complete:true});
  assert.equal(t.active,false);
});

test('sans bouton Stop ni texte, une transition du travail vers la saisie suffit',()=>{
  const t=new Thinking();
  t.observe(0,{question:true});
  t.observe(15,{generating:true});
  t.observe(16,{ready:true,generating:true});
  t.observe(17.2,{ready:true,generating:true});
  assert.equal(t.active,false);
});

test('vocal sans transcription, fin de parole puis reprise et voix de Charlie',()=>{
  const t=new Thinking(),meeting=new Thinking();
  t.observe(0,{voice:true,ready:true});
  t.observe(42,{voice:true,ready:true});
  assert.equal(t.frame(42),null);
  t.observe(43,{voice:true,listening:true});
  t.observe(46,{voice:true,listening:true,question:true});
  assert.equal(t.active,false);
  t.observe(47,{voice:true,ready:true,complete:true});
  assert.equal(t.active,false);
  t.observe(47.2,{voice:true,ready:true,complete:true});
  assert.equal(t.active,true);
  t.observe(47.5,{voice:true,question:true});
  assert.equal(t.start,47.2);
  assert.ok(t.frame(47.6).strength>.5);
  meeting.sync(200,t.snapshot(47.6));
  assert.ok(Math.abs(meeting.frame(200).strength-t.frame(47.6).strength)<1e-10);
  t.observe(48,{voice:true,listening:true});
  assert.equal(t.active,false);
  t.observe(50,{voice:true});
  t.observe(50.2,{voice:true});
  assert.equal(t.active,true);
  t.speak(51);
  t.observe(51.5,{voice:true,reply:true});
  t.observe(53,{voice:true});
  assert.equal(t.frame(53),null);
});

test('la barre vocale et les réponses précédentes ne masquent pas un traitement en cours',()=>{
  const t=new Thinking();
  t.speak(1);
  const processing={voice:true,ready:true,complete:true,voiceProcessing:true};
  t.observe(3,processing);
  t.observe(5,{...processing,reply:true});
  t.observe(15,processing);
  assert.ok(t.active);
  assert.equal(t.start,3);
  t.speak(16);
  t.observe(16.1,processing);
  t.observe(21,processing);
  assert.equal(t.frame(21),null);
});

test('une fin de session ou une réponse immédiate annule la réflexion en attente',()=>{
  for(const action of ['close','speak','cancel']){
    const t=new Thinking();
    t.observe(1,{voice:true,listening:true});
    t.observe(4,{voice:true});
    if(action==='speak')t.speak(4.05);
    else t.observe(4.05,{voice:action!=='close',cancel:action==='cancel'});
    t.observe(4.3,{voice:action!=='close'});
    assert.equal(t.frame(5),null);
  }
});

test('un simple silence entre deux phrases de Charlie ne rallume rien',()=>{
  const t=new Thinking();
  t.observe(1,{voice:true,question:true});
  t.observe(1.3,{voice:true});
  assert.equal(t.active,true);
  t.speak(2);
  for(let n=21;n<70;n++)t.observe(n/10,{voice:true,ready:true,reply:true});
  assert.equal(t.frame(7),null);
  t.speak(7);
  t.observe(10,{voice:true,question:true});
  t.observe(10.3,{voice:true});
  assert.ok(t.active);
  t.observe(11,{voice:false});
  assert.equal(t.frame(13),null);
});

test('en vocal, la lumière disparaît rapidement au premier mouvement de parole, y compris en réunion',()=>{
  const t=new Thinking(),meeting=new Thinking();
  t.observe(0,{voice:true,voiceProcessing:true});
  assert.equal(t.frame(1).strength,1);
  t.speak(2);
  meeting.sync(20,t.snapshot(2));
  for(const [clock,at] of [[t,2],[meeting,20]]){
    assert.equal(clock.frame(at).working,false);
    assert.ok(clock.frame(at+.16).strength>.4&&clock.frame(at+.16).strength<.6);
    assert.equal(clock.frame(at+.35),null);
  }
  t.observe(3,{voice:true,voiceProcessing:true,reply:true});
  assert.equal(t.frame(3.1),null);
});

test('recherche web en vocal après une annonce, micro coupé et réponse précédente terminée',()=>{
  const t=new Thinking(),meeting=new Thinking();
  const search={voice:true,task:true,ready:true,complete:true};
  t.observe(0,{voice:true,question:true});
  t.speak(1);
  t.observe(1.05,search);
  assert.equal(t.active,false);
  assert.equal(t.retryAt,1.55);
  t.speak(1.3);
  t.observe(1.7,search);
  assert.equal(t.active,false);
  t.observe(1.9,search);
  assert.equal(t.active,true);
  for(const s of [2.4,8,90,300]){
    t.observe(s,search);
    assert.equal(t.start,1.9);
    meeting.sync(s+8,t.snapshot(s));
    assert.equal(meeting.frame(s+8).working,true);
  }
  t.speak(301);
  assert.equal(t.active,false);
  t.observe(301.1,{voice:true,complete:true,ready:true});
  t.observe(305,{voice:true,complete:true,ready:true});
  assert.equal(t.frame(305),null);
});

test('fin, annulation et nouvelle question pendant une recherche',()=>{
  for(const stop of [{cancel:true,task:true},{listening:true,task:true},{ready:true}]){
    const t=new Thinking();
    t.speak(0);
    t.observe(1,{voice:true,task:true});
    t.observe(2,{voice:true,...stop});
    t.observe(4,{voice:true,...stop,cancel:false});
    assert.equal(t.active,false);
  }
});

test('aucune lecture des phrases, libellés traduits ou coordonnées pour la réflexion',()=>{
  const src=require('node:fs').readFileSync(require.resolve('../extension/thinking.js'),'utf8');
  assert.doesNotMatch(src,/innerText|textContent|nodeValue|aria-label|getBoundingClientRect|getClientRects|elementFromPoint|workLabel/);
});

test('la parole garde la priorité pendant une tâche active quelle que soit sa durée',()=>{
  const t=new Thinking();
  const task={voice:true,ready:true,complete:true,task:true,generating:true};
  t.observe(0,task);
  for(let i=1;i<200;i++){
    const s=i/10;
    t.speak(s);
    t.observe(s+.08,task);
    assert.equal(t.active,false);
  }
  t.observe(21,task);
  assert.equal(t.active,true);
  t.observe(24,{voice:true,ready:true});
  t.observe(26,{voice:true,ready:true});
  assert.equal(t.active,false);
});

test('après la recherche, la réponse terminée coupe les deux portraits malgré une activité résiduelle',()=>{
  const t=new Thinking(),meeting=new Thinking();
  const stale={task:true,generating:true,ready:true,complete:true};
  t.observe(0,{question:true,voice:true});
  t.speak(1);
  t.observe(3,{...stale,voice:true});
  t.observe(64,{...stale,voice:true});
  assert.equal(t.active,true);
  t.observe(65,{voice:false,question:true,stop:true,task:true});
  assert.ok(t.active);
  t.observe(66,{...stale,voice:false,reply:true});
  for(const s of [66.1,68,72,100,210]){
    t.observe(s,{...stale,voice:false});
    meeting.sync(s+10,t.snapshot(s));
    assert.equal(t.active,false);
    assert.equal(meeting.active,false);
    if(s>=68)assert.equal(t.frame(s),null);
  }
  t.observe(211,{question:true,stop:true,voice:false});
  assert.ok(t.active);
});

test('la fin de transcription vocale et les actions précédentes ne bloquent pas le prochain calcul',()=>{
  const t=new Thinking();
  const state={complete:true,ready:true,task:true,generating:true};
  t.observe(0,{...state,voice:true});
  t.observe(15,{...state,voice:true});
  assert.ok(t.active);
  t.observe(16,{...state,voice:false,stop:true});
  assert.ok(t.active);
  t.observe(17,{...state,voice:false});
  assert.equal(t.active,false);
  t.observe(18,{...state,voice:false,question:true});
  assert.ok(t.active);
});

test('un nouvel envoi reste en attente si le pied de la réponse précédente est encore affiché',()=>{
  const t=new Thinking();
  const old={voice:false,ready:true,complete:true};
  t.observe(0,{...old,question:true});
  t.observe(2,old);
  assert.ok(t.active);
  t.observe(3,{...old,task:true,reply:true});
  assert.equal(t.active,false);
});

test('codage texte 18 minutes, sorties intermédiaires, changement de panneau et fin réelle',()=>{
  const t=new Thinking(),meeting=new Thinking();
  t.observe(0,{question:true,voice:false,stop:true});
  for(let second=1;second<1080;second++){
    const gap=second%120>=105;
    const work={voice:false,task:true,executingNow:true,ready:true,complete:true,generating:true};
    t.observe(second,gap?{voice:false}:work);
    meeting.sync(second+19,t.snapshot(second));
    assert.equal(t.start,0);
    assert.ok(t.active&&meeting.active&&t.frame(second).strength>.8||second===1);
  }
  t.observe(1080,{voice:false,ready:true,complete:true,task:true});
  assert.equal(t.active,false);
  assert.equal(t.frame(1082),null);
});
test('retour du calcul après perte des indicateurs, annulation immédiate',()=>{
  const t=new Thinking();
  t.observe(0,{voice:false,stop:true});
  t.observe(100,{voice:false});t.observe(125,{voice:false});
  assert.equal(t.active,false);
  t.observe(130,{voice:false,generating:true});assert.ok(t.active);
  t.observe(131,{voice:false,task:true,cancel:true});assert.ok(!t.active);
});
