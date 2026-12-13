/*
 * Only observe the output that is played by the active ChatGPT conversation.
 * The application keeps its original output connections and owns all of its tracks.
 * The isolated avatar receives numeric articulation features only.
 */
(()=>{
  'use strict';
  const installed=Symbol.for('tibco.charlie.playback.v291');
  if(window[installed])return;
  window[installed]=true;
  window.dispatchEvent(new Event('charlie-presence-end'));
  const FLAG='data-charlie-presence-v291',START='charlie-presence-v291-start',END='charlie-presence-v291-end',METER='charlie-presence-v291-mouth';
  let active=false,ownContext=null,timer=0,originalConnect=null,ceiling=.095,previousTime=0;
  const inputs=new Map(),restorers=[],watched=new Map();
  const cap=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
  // Retain weak references only. The voice connection can be established before
  // ChatGPT renders the plugin chip. Read receiver levels only while Charlie is mounted.
  const calls=new Set(),known=new WeakSet();
  const pc=window.RTCPeerConnection?.prototype;
  const remote=pc&&Object.getOwnPropertyDescriptor(pc,'setRemoteDescription');
  if(remote?.configurable&&typeof remote.value==='function'){
    Object.defineProperty(pc,'setRemoteDescription',{...remote,value:function(...args){
      const result=Reflect.apply(remote.value,this,args);
      if(!known.has(this)){
        known.add(this);calls.add(new WeakRef(this));
        if(calls.size>16)calls.delete(calls.values().next().value);
      }
      return result;
    }});
  }
  // Some receivers have no usable RTP audioLevel extension. Measure only
  // inbound audio energy between two reports, never a microphone or sender.
  let levels=new WeakMap(),measured=false;
  function receivedEnergy(receiver,now){
    if(typeof receiver.getStats!=='function')return 0;
    let state=levels.get(receiver);
    if(!state){
      state={pending:false,next:0,at:-Infinity,level:0};
      levels.set(receiver,state);
    }
    if(!state.pending&&now>=state.next){
      state.pending=true;state.next=now+.08;
      receiver.getStats().then(report=>{
        if(!active||levels.get(receiver)!==state)return;
        for(const row of report.values()){
          if(row.type!=='inbound-rtp'||(row.kind||row.mediaType)!=='audio')continue;
          const dt=row.totalSamplesDuration-state.duration;
          const delta=row.totalAudioEnergy-state.energy;
          const valid=state.id===row.id&&dt>0&&dt<.5&&delta>=0;
          const amplitude=valid?Math.sqrt(delta/dt):row.audioLevel;
          // Do not renew a stale level after the packet counter stalls.
          if(row.packetsReceived!==undefined&&row.packetsReceived===state.packets)continue;
          state.id=row.id;state.packets=row.packetsReceived;
          state.duration=row.totalSamplesDuration;state.energy=row.totalAudioEnergy;
          state.level=Number.isFinite(amplitude)?cap(amplitude):0;
          state.at=performance.now()/1000;
        }
      }).catch(()=>{}).finally(()=>{state.pending=false});
    }
    return now-state.at<.22?state.level:0;
  }
  function remoteLevel(now){
    let rms=-1;
    for(const ref of calls){
      const call=ref.deref();
      if(!call||call.connectionState==='closed'){calls.delete(ref);continue}
      for(const receiver of call.getReceivers()){
        const track=receiver.track;
        if(!track||track.kind!=='audio'||track.readyState!=='live'||track.muted||!track.enabled)continue;
        // A live remote track identifies a voice session even between packets.
        rms=Math.max(0,rms);
        let packetLevel=0;
        try{
          for(const packet of receiver.getSynchronizationSources()){
            const age=now*1000-packet.timestamp;
            if(Number.isFinite(packet.audioLevel)&&age>=-30&&age<180)packetLevel=Math.max(packetLevel,packet.audioLevel);
          }
          rms=Math.max(rms,packetLevel);
        }catch{}
        if(packetLevel<.003){
          try{rms=Math.max(rms,receivedEnergy(receiver,now))}catch{}
        }
      }
    }
    return rms;
  }
  function remove(key){
    const record=inputs.get(key);if(!record)return;inputs.delete(key);
    try{record.node.disconnect(record.analyser)}catch{}
    record.cleanup?.();
  }
  function attach(key,node,output=0,cleanup){
    if(!active||inputs.has(key))return;
    if(inputs.size>=16)remove(inputs.keys().next().value);
    const analyser=node.context.createAnalyser();
    analyser.fftSize=1024;analyser.smoothingTimeConstant=.24;
    try{Reflect.apply(originalConnect||node.connect,node,[analyser,output])}
    catch{cleanup?.();return}
    const record={node,analyser,wave:new Float32Array(1024),db:new Float32Array(512),cleanup};
    inputs.set(key,record);
  }
  function inspect(el){
    if(!active||!(el instanceof HTMLMediaElement)||el.muted||el.volume===0||el.paused)return;
    if(el.tagName==='VIDEO'&&!el.closest('[data-message-author-role="assistant"]'))return;
    if(inputs.has(el))return;
    try{
      const stream=el.srcObject instanceof MediaStream?el.srcObject:el.captureStream?.();
      const track=stream?.getAudioTracks().find(t=>t.enabled&&t.readyState==='live'&&!t.getSettings().deviceId&&!t.getSettings().groupId);
      if(!track)return;
      ownContext??=new AudioContext({latencyHint:'interactive'});
      if(ownContext.state==='suspended')ownContext.resume().catch(()=>{});
      const node=ownContext.createMediaStreamSource(new MediaStream([track]));
      const stop=()=>remove(el);
      track.addEventListener('ended',stop,{once:true});el.addEventListener('pause',stop,{once:true});
      attach(el,node,0,()=>{
        track.removeEventListener('ended',stop);el.removeEventListener('pause',stop);
        try{node.disconnect()}catch{}
      });
    }catch{}
  }
  // A read-aloud player can be detached or disallow captureStream().
  // Track its transport independently of the analyser, never change playback.
  const playingMedia=new Set();
  function transport(el,playing){
    const was=playingMedia.size>0;
    if(playing)playingMedia.add(el);else playingMedia.delete(el);
    if(active && was!==(playingMedia.size>0)){
      window.dispatchEvent(new CustomEvent(METER,{detail:JSON.stringify({media:!was})}));
    }
  }
  function watch(el){
    if(!active||!(el instanceof HTMLMediaElement))return;
    if(el.tagName==='VIDEO'&&!el.closest('[data-message-author-role="assistant"]'))return;
    if(!watched.has(el)){
      if(watched.size>=12){
        const old=[...watched.keys()].find(item=>!playingMedia.has(item))||watched.keys().next().value;
        watched.get(old)();watched.delete(old);
      }
      const update=e=>{
        const stopped=el.paused||el.ended||el.muted||el.volume===0||
          ['pause','ended','waiting','emptied','error','seeking'].includes(e?.type);
        if(stopped){remove(el);transport(el,false);return}
        inspect(el);
        // Live calls have their own remote track and speech state.
        if(!(el.srcObject instanceof MediaStream)&&el.readyState>=2)transport(el,true);
      };
      const events=['playing','pause','ended','waiting','emptied','error','seeking','volumechange'];
      for(const type of events)el.addEventListener(type,update);
      watched.set(el,()=>{
        for(const type of events)el.removeEventListener(type,update);
        remove(el);transport(el,false);
      });
      if(!el.paused&&el.readyState>=3)update();
    }
    inspect(el);
  }
  function patch(proto,name,part,wrap){
    if(!proto)return;
    const desc=Object.getOwnPropertyDescriptor(proto,name);
    if(!desc?.configurable||typeof desc[part]!=='function')return;
    const replacement=wrap(desc[part]);
    try{
      Object.defineProperty(proto,name,{...desc,[part]:replacement});
      restorers.push(()=>{if(Object.getOwnPropertyDescriptor(proto,name)?.[part]===replacement)Object.defineProperty(proto,name,desc)});
    }catch{}
  }
  function sample(){
    if(!active||(document.hidden&&!document.documentElement.hasAttribute('data-charlie-projecting')))return;
    let best=null,amplitude=-1;const now=performance.now()/1000,dt=cap(now-previousTime,0,.1);previousTime=now;
    for(const [key,r] of inputs){
      if(r.node.context.state==='closed'){remove(key);continue}
      if(r.node.context.state!=='running')continue;
      if(key instanceof HTMLMediaElement&&(key.paused||key.muted||key.volume===0)){remove(key);continue}
      r.analyser.getFloatTimeDomainData(r.wave);let sum=0;
      for(let j=0;j<r.wave.length;j++)sum+=r.wave[j]*r.wave[j];
      const rms=Math.sqrt(sum/r.wave.length);
      if(rms>amplitude){amplitude=rms;best=r}
    }
    const incoming=remoteLevel(now);
    if(amplitude<.003){
      if(incoming>=0&&incoming>amplitude){
        ceiling=Math.max(.052,incoming,ceiling*Math.exp(-dt*.65));
        const level=cap((incoming-.0015)/ceiling);
        window.dispatchEvent(new CustomEvent(METER,{detail:JSON.stringify({level,remote:true,round:.12,spread:.24,formant:.34,hiss:0})}));
        return;
      }
    }
    if(!best){
      // A detached Web Audio source can end between two analyser ticks.
      if(measured){
        measured=false;
        window.dispatchEvent(new CustomEvent(METER,{detail:JSON.stringify({level:0,round:0,spread:0,formant:0,hiss:0,drained:true})}));
      }
      return;
    }
    measured=true;
    best.analyser.getFloatFrequencyData(best.db);
    let bass=0,open=0,bright=0,high=0;
    const bin=best.node.context.sampleRate/best.analyser.fftSize;
    for(let i=2;i<best.db.length&&i*bin<6300;i++){
      const hz=i*bin,e=10**(Math.max(-100,best.db[i])*.1);
      if(hz<460)bass+=e;else if(hz<1020)open+=e;else if(hz<3050)bright+=e;else high+=e;
    }
    ceiling=Math.max(.052,amplitude,ceiling*Math.exp(-dt*.65));
    const level=cap((amplitude-.003)/Math.max(.055,ceiling));
    const colour=Math.log10((bright+.000001)/(bass+open+.000001));
    const detail={level,remote:incoming>=0,round:cap((-.36-colour)*.95),spread:cap((colour+.78)*.89),
      formant:cap(open/(bass+open+.000001)),hiss:cap(high/(bass+open+bright+high+.000001)*2.1)};
    window.dispatchEvent(new CustomEvent(METER,{detail:JSON.stringify(detail)}));
  }
  function pagePlaying(e){watch(e.target)}
  function resume(){if(ownContext?.state==='suspended')ownContext.resume().catch(()=>{})}
  function start(){
    if(active||!document.documentElement?.hasAttribute(FLAG))return;
    active=true;previousTime=performance.now()/1000;ceiling=.095;
    originalConnect=window.AudioNode?.prototype.connect;
    // Detached <audio> elements also play remote WebRTC speech. Observe playback, not incoming requests.
    patch(HTMLMediaElement.prototype,'play','value',original=>function(...args){
      const ret=Reflect.apply(original,this,args);if(active)queueMicrotask(()=>watch(this));return ret;
    });
    patch(HTMLMediaElement.prototype,'srcObject','set',original=>function(value){
      const ret=Reflect.apply(original,this,[value]);if(active)queueMicrotask(()=>{remove(this);watch(this)});return ret;
    });
    // Some voices use an audio graph instead of a media element. Tap only a speaker destination.
    patch(window.AudioNode?.prototype,'connect','value',original=>function(...args){
      const result=Reflect.apply(original,this,args);
      if(active&&args[0]===this.context.destination&&this.context instanceof AudioContext&&this.context!==ownContext){
        try{
          const source=this;
          const local=source.mediaStream?.getAudioTracks().some(t=>t.getSettings().deviceId);
          if(!local&&!inputs.has(source)){
            const end=()=>remove(source);source.addEventListener('ended',end,{once:true});
            attach(source,source,Number(args[1])||0,()=>source.removeEventListener('ended',end));
          }
        }catch{}
      }
      return result;
    });
    patch(window.AudioNode?.prototype,'disconnect','value',original=>function(...args){
      const result=Reflect.apply(original,this,args);
      if(inputs.has(this)&&(args.length===0||typeof args[0]==='number'||args[0]===this.context.destination))remove(this);
      return result;
    });
    document.addEventListener('playing',pagePlaying,true);
    window.addEventListener('pointerdown',resume,true);window.addEventListener('keydown',resume,true);
    document.querySelectorAll('audio,video').forEach(watch);timer=setInterval(sample,24);
  }
  function end(){
    active=false;measured=false;levels=new WeakMap();clearInterval(timer);
    document.removeEventListener('playing',pagePlaying,true);window.removeEventListener('pointerdown',resume,true);window.removeEventListener('keydown',resume,true);
    while(restorers.length)restorers.pop()();
    for(const key of [...inputs.keys()])remove(key);
    for(const dispose of watched.values())dispose();watched.clear();playingMedia.clear();
    if(ownContext)ownContext.close().catch(()=>{});ownContext=null;
  }
  window.addEventListener(START,start);window.addEventListener(END,end);
  window.addEventListener('pagehide',end);
  if(document.documentElement?.hasAttribute(FLAG))start();
})();
