(() => {
  'use strict';
  if(globalThis.CharlieThinking262) return;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const bell=(x,start,duration)=>Math.sin(Math.PI*clamp((x-start)/duration))**2;
  const mix=(a,b,k)=>a+(b-a)*k;
  const TAU=2*Math.PI;

  // Inspect visible controls and message metadata only. An open voice session
  // or a flashing cursor in the composer is not evidence of generation.
  const stopSelector=[
    '[data-testid="stop-button"]','[data-testid="stop-generating-button"]',
    '[data-testid="stop-generating"]','[data-testid="stop-streaming-button"]',
    '#composer-submit-button[aria-label^="Stop" i]','#composer-submit-button[aria-label^="Arrêter" i]',
    'form button[aria-label="Stop" i]','form button[aria-label="Arrêter" i]',
    'button[aria-label="Stop generating" i]','button[aria-label="Arrêter la génération" i]',
    'button[aria-label="Stop streaming" i]','button[aria-label="Arrêter la réponse" i]'
  ].join(',');
  function isStop(target){
    const button=target.closest?.(stopSelector);
    return !!button&&!/voice|vocal|micro|dictée|dictat|lecture|read aloud|playback/i.test(button.getAttribute('aria-label')||'');
  }
  const generating=[
    stopSelector,
    '[data-turn="assistant"][aria-busy="true"]','[data-turn="assistant"] [aria-busy="true"]',
    '[data-message-author-role="assistant"] [data-state="thinking"]',
    '[data-turn="assistant"] .result-streaming','[data-testid="reasoning-indicator"]',
    '[data-testid="thinking-block"][data-state="loading"]',
    '[data-message-author-role="assistant"] .result-streaming',
    '[data-turn="assistant"] [data-state="streaming"]',
    '[data-turn="assistant"] [data-state="thinking"]',
    '[data-is-streaming="true"]','[data-is-thinking="true"]',
    '[data-testid="thinking-indicator"]','[data-testid="voice-thinking"]',
    '[data-message-author-role="assistant"][aria-busy="true"]'
  ].join(',');
  const listening='[data-user-speaking="true"],[data-testid="voice-user-speaking"]';
  function signals(doc,answer=null){
    function visible(selector) {
      for(const node of doc.querySelectorAll(selector)){
        if(node.closest('nav,aside,pre,code,[hidden],[aria-hidden="true"],[data-charlie-retired]'))continue;
        if(selector===generating && node.matches(stopSelector) && !isStop(node))continue;
        if(selector===generating && node.closest('[data-turn="user"],[data-message-author-role="user"],[data-speaker="user"]'))continue;
        if(node.getClientRects().length && getComputedStyle(node).visibility!=='hidden')return true;
      }
      return false;
    }
    // Only the latest reply may supply a completion signal. The previous
    // answer's copy button often remains visible throughout the next request.
    const element=answer?.element;
    const turn=element?.isConnected && (element.closest('[data-turn="assistant"],[data-testid^="conversation-turn-"],article')||element);
    const complete=!!(turn && answer.text && (answer.final ||
      turn.matches('[data-state="complete"],[data-message-status="finished_successfully"]') ||
      turn.querySelector('[data-testid="copy-turn-action-button"],[data-testid="good-response-turn-action-button"],[data-testid="bad-response-turn-action-button"],[data-is-final="true"]')));
    return {generating:visible(generating),listening:visible(listening),complete};
  }

  // A single clock in the ChatGPT tab drives both views. The projector
  // receives relative times, never chat text or microphone data, for this effect.
  class Thinking {
    constructor(){
      this.start=null;this.end=null;this.success=false;this.revision=0;
      this.answered=false;this.blocked=false;this.hold=0;this.resumable=false;
      this.quietUntil=0;this.spokeAt=-Infinity;
      this.retryAt=Infinity;
    }
    get active(){return this.start!==null && this.end===null}
    finish(t,success){
      this.hold=0;this.retryAt=Infinity;
      if(!this.active)return;
      this.end=t;this.success=success;this.revision++;
    }
    speak(t){
      this.spokeAt=t;
      this.blocked=true;
      this.resumable=false;
      this.finish(t,true);
    }
    startAnswer(t){
      this.start=t;this.end=null;this.success=false;
      this.revision++;
    }
    observe(t,{generating=false,listening=false,question=false,reply=false,voice=false,cancel=false,complete=false}={}){
      this.retryAt=Infinity;
      if(cancel){
        this.blocked=true;this.spokeAt=-Infinity;this.resumable=false;this.finish(t,false);return;
      }
      if((listening || (voice && question && !reply)) && !generating){
        this.quietUntil=t+.28;
        if(this.active)this.finish(t,false);
      }
      if(question){
        this.blocked=false;
        this.resumable=false;
        this.hold=t+120;
        this.answered=false;
      }
      if(this.blocked){
        // Wait out real speech, but allow a continuing task after a short sound.
        if(!generating && t-this.spokeAt>.9)this.blocked=false;
        else if(generating && Number.isFinite(this.spokeAt) && t-this.spokeAt>3)this.blocked=false;
        else return;
      }
      if(generating || (!listening && reply))this.quietUntil=0;
      if((listening && !generating) || t<this.quietUntil || t-this.spokeAt<.25){
        if(this.hold>t || generating)this.retryAt=Math.max(t+.1,this.quietUntil,this.spokeAt+.25);
        return;
      }
      if(!this.active){
        if(!generating && this.hold<=t && !(reply&&this.resumable))return;
        this.startAnswer(t);
        this.answered=false;this.resumable=false;
      }
      if(reply)this.answered=true;
      // Generation always wins over a transient footer or a pause between
      // tools. Deadlines are only a fallback if ChatGPT exposes no end marker.
      if(generating || reply)this.hold=t+(this.answered?30:120);
      if(!generating && complete && this.answered){
        this.finish(t,true);return;
      }
      if(!generating && t>=this.hold){
        this.resumable=true;
        this.finish(t,this.answered);
      }
    }
    snapshot(t){
      if(this.start===null || (this.end!==null && t-this.end>1.6))return null;
      return {elapsed:t-this.start,ended:this.end===null?null:t-this.end,success:this.success};
    }
    sync(t,state){
      this.start=state?t-state.elapsed:null;
      this.end=state&&state.ended!==null?t-state.ended:null;
      this.success=!!state?.success;
    }
    frame(t,reduced=false){
      if(this.start===null)return null;
      const age=Math.max(0,t-this.start);
      const ended=this.end!==null;
      const exit=ended?Math.max(0,t-this.end):0;
      const duration=ended?this.end-this.start:age;
      if(ended && (reduced || exit>=1.45))return null;
      // Freeze the entry envelope at completion. A short answer therefore
      // fades from its actual brightness instead of triggering a late flash.
      const k=reduced?1:ease(duration/1.35);
      const strength=k*(1-ease(exit/1.45));
      const pulse=ended&&this.success?k*bell(exit,0,1.35):0;
      const s=reduced?1.2:age;
      const second=ease((s-3.1)/2.4);
      const scan=.59*Math.cos((s-1)*.66)+.12*Math.sin(s*1.63);
      const glance=mix(-.57,scan,second);
      const tilt=mix(-.054,.058*Math.sin(s*.76),second);
      const up=.16+.073*Math.cos(s*1.15);
      return {
        working:!ended,strength,pulse,s,exit,reduced,settle:strength,
        gaze:glance*strength,up,tilt,breath:.5+.5*Math.cos(s*1.42),
        smile:.19*strength+.62*pulse,focus:strength,
        thought:.22*strength+.23*pulse,down:-up*strength,frown:0
      };
    }
  }

  function pose(a,f){
    const k=f.strength, p=f.pulse;
    const target={x:f.gaze*7,y:-4-4*f.up+f.breath*2,
      roll:f.tilt,yaw:f.gaze*.14,pitch:-.07,advance:-.032+.018*f.breath,
      bodyTilt:.012*f.gaze,lift:2*f.breath,expand:.004*f.breath,gazeX:0,gazeY:0};
    const out={...a};
    for(const key in target)out[key]=mix(a[key],target[key],k);
    out.y+=p*4;out.advance+=p*.024;
    out.roll*=1-p;out.gazeX*=1-p;out.gazeY*=1-p;
    return out;
  }

  function glow(c,x,y,r,color,alpha){
    if(alpha<.005)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+color+','+alpha+')');
    g.addColorStop(.45,'rgba('+color+','+alpha*.42+')');
    g.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function dot(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  // Curves follow the porcelain shell. Each glow moves in local head
  // coordinates, from the temple towards the centre of the forehead.
  const filaments=[
    [151,125, 172,96, 182,52, 237,39],
    [160,91, 187,51, 222,115, 264,83],
    [181,116, 204,89, 217,98, 250,57],
    [196,59, 224,54, 222,77, 259,81],
    [365,126, 337,98, 342,69, 283,42],
    [348,86, 319,52, 306,113, 254,87],
    [329,118, 307,89, 292,103, 269,58],
    [310,58, 285,59, 295,78, 259,81]
  ];
  function lights(c,f){
    const k=f.strength;
    if(k<.002)return;
    c.save();
    c.globalAlpha=k;
    c.save();c.translate(257,80);c.scale(1,.49);
    glow(c,0,0,131,'4,113,157',.41);
    glow(c,0,0,101,'76,224,222',.12+.05*f.breath);
    c.restore();
    c.lineCap='round';
    filaments.forEach(([x,y,a,b,d,e,u,v],i)=>{
      const phase=(f.s/(3.8+(i%3)*.65)+i*.38197)%1;
      const inv=1-phase;
      const px=inv**3*x+3*inv**2*phase*a+3*inv*phase**2*d+phase**3*u;
      const py=inv**3*y+3*inv**2*phase*b+3*inv*phase**2*e+phase**3*v;
      const fade=bell(phase,0,1);
      const light=c.createRadialGradient(px,py,0,px,py,42);
      light.addColorStop(0,'#eeffff');
      light.addColorStop(.4,'#7bfaf5');
      light.addColorStop(1,'#93ecebc0');
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(a,b,d,e,u,v);
      c.strokeStyle='rgba(0,104,144,.29)';c.lineWidth=3.8;c.stroke();
      c.strokeStyle=light;c.lineWidth=1.85;c.stroke();
      glow(c,px,py,17,'12,233,238',.57*fade);
      dot(c,px,py,2.4*fade,'#e3fffc');
    });
    glow(c,258,28,21,'82,236,237',.24+.14*f.breath);
    c.restore();
  }
  globalThis.CharlieThinking262=Object.freeze({Thinking,signals,pose,lights,isStop});
})();
