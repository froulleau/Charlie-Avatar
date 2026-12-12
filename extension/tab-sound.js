// The browser authorizes one tab. Its document owns the port and its audio lifetime.
const clients=new Map();
function stop(client){
  client.epoch++;
  clearInterval(client.timer);
  if(client.stream){
    for(const track of client.stream.getTracks()){track.onended=null;track.stop()}
    client.stream=null;
  }
  if(client.ctx){client.ctx.close().catch(()=>{});client.ctx=null}
}
chrome.runtime.onConnect.addListener(port=>{
  if(!port.name.startsWith('charlie-tab-meter:')||port.sender?.frameId!==0||!port.sender?.url?.startsWith('https://chatgpt.com/'))return;
  const id=port.sender.tab.id;
  const old=clients.get(id);if(old){stop(old);old.port.disconnect()}
  const client={id,port,viewId:port.name.slice('charlie-tab-meter:'.length),epoch:0,timer:null,stream:null,ctx:null};
  clients.set(id,client);
  port.onDisconnect.addListener(()=>{stop(client);if(clients.get(id)===client)clients.delete(id)});
  port.postMessage({type:'ready'});
});
async function start(client,token){
  const epoch=client.epoch;
  const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:token}}});
  if(epoch!==client.epoch||clients.get(client.id)!==client){
    stream.getTracks().forEach(t=>t.stop());throw Error('Conversation fermée');
  }
  client.stream=stream;
  try{
    const ctx=new AudioContext({latencyHint:'interactive'});client.ctx=ctx;
    const source=ctx.createMediaStreamSource(stream),analyser=ctx.createAnalyser();
    analyser.fftSize=1024;analyser.smoothingTimeConstant=.24;
    source.connect(analyser);
    source.connect(ctx.destination); // tabCapture redirects tab audio; forward it to the speakers once.
    await Promise.race([ctx.resume(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Audio suspendu')),2500))]);
    if(epoch!==client.epoch||ctx.state!=='running')throw Error('Flux interrompu');
    const wave=new Float32Array(1024),db=new Float32Array(512);
    const cap=(n)=>Math.min(1,Math.max(0,n));let ceiling=.075;
    client.timer=setInterval(()=>{
      analyser.getFloatTimeDomainData(wave);analyser.getFloatFrequencyData(db);
      let energy=0,bass=0,mid=0,bright=0,air=0;
      for(const v of wave)energy+=v*v;
      const rms=Math.sqrt(energy/wave.length);ceiling=Math.max(.038,rms,ceiling*.985);
      const hz=ctx.sampleRate/1024;
      for(let i=2;i<db.length&&i*hz<6500;i++){
        const e=10**(Math.max(-100,db[i])*.1),f=i*hz;
        if(f<460)bass+=e;else if(f<1050)mid+=e;else if(f<3300)bright+=e;else air+=e;
      }
      const colour=Math.log10((bright+1e-8)/(bass+mid+1e-8));
      try{client.port.postMessage({type:'sample',level:cap((rms-.0014)/ceiling),round:cap(-.35-colour),spread:cap(.8+colour),
        formant:cap(mid/(bass+mid+1e-8)),hiss:cap(2*air/(bass+mid+bright+air+1e-8))})}catch{stop(client)}
    },30);
    stream.getAudioTracks()[0].onended=()=>{stop(client);try{client.port.postMessage({type:'ended'})}catch{}};
  }catch(e){stop(client);throw e}
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||sender.tab||m?.target!=='charlie-audio')return;
  const client=clients.get(m.id);
  if(!client||client.viewId!==m.viewId||m.request!=='start'){reply({ok:false});return}
  start(client,m.token).then(()=>reply({ok:true}),e=>reply({ok:false,error:String(e.message)}));
  return true;
});
