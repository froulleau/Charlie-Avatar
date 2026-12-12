const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let tick,now=0,packets=1,energy=0,duration=0,read=0,enabled=true,levels=[];
class E extends Event{constructor(type,options){super(type);this.detail=options.detail}}
class Peer{
  setRemoteDescription(){}
  getReceivers(){return [receiver]}
}
const receiver={track:{kind:'audio',readyState:'live',enabled:true,muted:false},
  getSynchronizationSources(){return []},
  async getStats(){
    read++;
    return new Map([[0,{id:'a',kind:'audio',type:'outbound-rtp',audioLevel:1}],[1,{id:'b',kind:'audio',type:'inbound-rtp',totalSamplesDuration:duration,totalAudioEnergy:energy,packetsReceived:packets}]]);
  }};
const window=new EventTarget();
window.RTCPeerConnection=Peer;
const document=new EventTarget();
document.documentElement={hasAttribute(){return enabled}};
document.querySelectorAll=()=>[];
const ctx={window,document,HTMLMediaElement:class{},CustomEvent:E,Event,performance:{now:()=>now},setInterval:fn=>{tick=fn;return 1},clearInterval(){tick=null}};
const file=fs.readFileSync('extension/playback.js','utf8');
vm.runInNewContext(file,ctx);
const base=file.match(/charlie-presence-v\d+/)[0];
window.addEventListener(base+'-mouth',e=>levels.push(JSON.parse(e.detail).level));
const peer=new Peer();
peer.setRemoteDescription();
async function step(ms){now+=ms;tick();await new Promise(r=>setImmediate(r));}
(async()=>{
  await step(100);await step(10);assert.equal(levels.at(-1),0);
  packets++;energy+=.004;duration+=.1;
  await step(100);await step(10);assert.ok(levels.at(-1)>.75);
  await step(300);assert.equal(levels.at(-1),0);
  packets++;duration+=.1;
  await step(100);await step(10);assert.equal(levels.at(-1),0);
  packets++;duration+=.1;energy+=.01;
  await step(100);await step(10);assert.ok(levels.at(-1)>.75);
  const old=read;
  peer.connectionState='closed';await step(120);assert.equal(read,old);
  enabled=false;window.dispatchEvent(new Event(base+'-end'));assert.equal(tick,null);
  console.log('PASS incoming-only RTP fallback, stalled packet expiry, silence, restart, peer closed, OFF');
})().catch(err=>{console.error(err);process.exitCode=1});
