const test=require('node:test');
const assert=require('node:assert/strict');
require('../extension/reading.js');
require('../extension/thinking.js');
require('../extension/performance.js');
const engine=name=>global[Object.keys(global).find(key=>key.startsWith('Charlie'+name))];
const {Thinking}=engine('Thinking');
const {Reader}=engine('Reading');
const {Conversation}=engine('Performance');

// For each audio path, cross presentation preferences, recovery after a
// suspended source, status of the preamble and how the work ends.
for(const audio of ['samples','audible','silent-capture'])
for(const reduced of [false,true])
for(const gap of [0,320])
for(const complete of [false,true])
for(const exit of ['answer','cancel','return']){
  test([audio,reduced?'reduced':'animated','gap='+gap,'final='+complete,exit].join(' / '),()=>{
    const source=new Thinking(),screen=new Thinking(),reader=new Reader(0);
    const voice=new Conversation();
    const signals={voice:true,task:true,generating:true,complete,ready:true};
    function project(t){
      screen.sync(t+17,source.snapshot(t));
      const a=source.frame(t,reduced),b=screen.frame(t+17,reduced);
      assert.equal(a?.working,b?.working);
      assert.ok(Math.abs((a?.strength||0)-(b?.strength||0))<1e-6);
      return a;
    }
    function say(start){
      let min=1,max=0;
      for(let i=0;i<60;i++){
        const t=start+i/60;
        const level=audio==='samples'?.5+.33*Math.sin(i/3):0;
        const sample=audio==='audible'?null:{level,spread:.3,formant:.5,round:.13,hiss:.08};
        const frame=voice.frame(t,1/60,sample,true,audio!=='samples');
        assert.ok(frame.speaking);
        min=Math.min(min,frame.jaw);max=Math.max(max,frame.jaw);
        reader.active(t);source.speak(t);
        source.observe(t+.001,signals);
        assert.ok(!project(t+.001)?.working);
        assert.equal(reader.frame(t,reduced),null);
      }
      assert.ok(max-min>.2);
    }
    source.observe(0,{voice:true,question:true});
    source.observe(.5,signals);
    say(1);
    source.observe(2.2,signals);
    assert.ok(!project(2.2)?.working);
    for(const t of [2.7,4.5,6+gap]){
      source.observe(t,signals);
      reader.active(t);
      assert.equal(reader.frame(t,reduced),null);
      assert.ok(project(t).working);
    }
    const now=7+gap;
    if(exit==='answer')say(now);
    if(exit==='cancel'){
      source.observe(now,{...signals,cancel:true});
      source.observe(now+1,signals);
      assert.ok(!project(now+1)?.working);
    }
    source.observe(now+1.1,{voice:true,ready:true});
    source.observe(now+4,{voice:true,ready:true});
    assert.equal(project(now+6),null);
    reader.active(now+6);
    assert.equal(reader.frame(now+35.9,reduced),null);
    assert.ok(reader.frame(now+38,reduced).lift>.9);
    reader.active(now+39);
    assert.equal(reader.frame(now+40,reduced),null);
  });
}
