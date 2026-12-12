(() => {
  'use strict';
  if(globalThis.CharlieThinking261) return;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const bell=(x,start,duration)=>Math.sin(Math.PI*clamp((x-start)/duration))**2;
  const mix=(a,b,k)=>a+(b-a)*k;
  const TAU=2*Math.PI;

  // Inspect visible controls and message metadata only. An open voice session
  // or a flashing cursor in the composer is not evidence of generation.
  const stopSelector=[
    '[data-testid="stop-button"]','[data-testid="stop-generating-button"]',
    'button[aria-label="Stop generating" i]','button[aria-label="Arrêter la génération" i]',
    'button[aria-label="Stop streaming" i]','button[aria-label="Arrêter la réponse" i]'
  ].join(',');
  const generating=[
    stopSelector,'[data-testid="stop-generating"]','[data-testid="stop-streaming-button"]',
    '[data-message-author-role="assistant"] .result-streaming',
    '[data-turn="assistant"] [data-state="streaming"]',
    '[data-turn="assistant"] [data-state="thinking"]',
    '[data-is-streaming="true"]','[data-is-thinking="true"]',
    '[data-testid="thinking-indicator"]','[data-testid="voice-thinking"]',
    '[data-message-author-role="assistant"][aria-busy="true"]'
  ].join(',');
  const listening='[data-user-speaking="true"],[data-testid="voice-user-speaking"]';
  function signals(doc){
    function visible(selector) {
      for(const node of doc.querySelectorAll(selector)){
        if(node.closest('nav,aside,pre,code,[hidden],[aria-hidden="true"],[data-charlie-retired]'))continue;
        if(selector===generating && node.closest('[data-turn="user"],[data-message-author-role="user"],[data-speaker="user"]'))continue;
        if(node.getClientRects().length && getComputedStyle(node).visibility!=='hidden')return true;
      }
      return false;
    }
    return {generating:visible(generating),listening:visible(listening)};
  }

  // A single clock in the ChatGPT tab drives both views. The projector
  // receives relative times, never chat text or microphone data, for this effect.
  class Thinking {
    constructor(){
      this.start=null;this.end=null;this.success=false;this.revision=0;
      this.answered=false;this.confirmed=false;this.blocked=false;this.hold=0;
      this.quietUntil=0;this.spokeAt=-Infinity;
      this.retryAt=Infinity;
    }
    get active(){return this.start!==null && this.end===null}
    finish(t,success){
      if(!this.active)return;
      this.end=t;this.success=success;this.revision++;
    }
    speak(t){
      // Voice can arrive faster than the user transcript settles.
      if(!this.active && this.hold>t && !this.blocked)this.startAnswer(t);
      this.spokeAt=t;
      this.blocked=true;
      this.retryAt=Infinity;
      this.hold=0;
      this.finish(t,true);
    }
    startAnswer(t){
      this.start=t;this.end=null;this.success=false;this.confirmed=false;
      this.answered=false;this.revision++;
    }
    observe(t,{generating=false,listening=false,question=false,reply=false,voice=false,cancel=false}={}){
      if(cancel){
        this.blocked=true;this.hold=0;this.retryAt=Infinity;this.finish(t,false);return;
      }
      if(listening || (voice && question && !reply)){
        this.quietUntil=t+.28;
        this.finish(t,false);
      }
      if(question){
        this.blocked=false;
        this.hold=t+8;
        this.answered=false;
      }
      if(reply) this.answered=true;
      this.retryAt=Infinity;
      if(this.blocked){
        // A pause between syllables must never restart the same thought.
        if(!generating && t-this.spokeAt>.9)this.blocked=false;
        this.hold=0;return;
      }
      const ready=Math.max(this.quietUntil,this.spokeAt+.25);
      if(!listening && (reply || generating))this.quietUntil=0;
      if(listening || t<this.quietUntil || t-this.spokeAt<.25){
        if(this.hold>t || generating)this.retryAt=ready;
        return;
      }
      if(!this.active){
        if(!generating && this.hold<=t){
          this.hold=0; return;
        }
        const answered=this.answered && this.hold>t;
        this.startAnswer(t);
        this.answered=answered||reply;
        if(this.answered&&!generating){
          this.hold=0;this.finish(t,true);return;
        }
      }
      if(generating){
        this.confirmed=true;
        this.hold=t+.32;
      }else if(reply){
        this.hold=t+(this.confirmed ? .32 : .65);
      }
      if(t>=this.hold) this.finish(t,this.answered);
    }
    snapshot(t){
      if(this.start===null || (this.end!==null && t-this.end>1.2))return null;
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
      if(ended && (reduced || exit>=(this.success?1.12:.29)))return null;
      const done=ended&&this.success;
      // Keep the light visible on fast responses. Never hold the mouth or
      // delay the real answer to make the animation last longer.
      const k=reduced?1:ease((done?age:duration)/.27);
      const strength=k*(1-ease((exit-(done ? .24 : 0))/(done ? .82 : .29)));
      const pulse=done?k*bell(exit,0,1.10):0;
      const s=reduced?1.2:age;
      const second=ease((s-3.1)/1.4);
      const turn=Math.cos((s-1)*.84);
      const scan=.62*turn+.18*Math.sin(s*1.83);
      const glance=mix(-.72,scan,second);
      const tilt=mix(-.107,.097*Math.sin(s*.97),second);
      const up=.22+.093*Math.cos(s*1.15);
      return {
        working:!ended,strength,pulse,s,exit,reduced,settle:(reduced?1:ease(age/.44))*(1-ease(exit/(done ? 1.1 : .29))),
        gaze:glance*strength,up,tilt,breath:.5+.5*Math.cos(s*1.92),
        smile:.26*strength+1.33*pulse,
        focus:Math.max(strength,pulse),
        thought:.32*strength+.54*pulse,down:-up*strength,
        frown:0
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
  function sky(c,f){
    const k=f.strength,s=f.s, p=f.pulse;
    const a=clamp(k+.65*p);
    c.save();c.globalAlpha=a;
    const sky=c.createRadialGradient(256,165,90,256,175,365);
    sky.addColorStop(0,'#2bf7dc');sky.addColorStop(.31,'#03b3ce');
    sky.addColorStop(.63,'#114a91');sky.addColorStop(1,'#0c1935');
    c.fillStyle=sky;c.fillRect(-21,-145,554,660);
    // Two soft arcs frame the face, so the state is legible even when the
    // toolbar covers the top of a very small portrait.
    c.lineCap='round';
    for(let i=0;i<2;i++){
      const radius=202+i*36+7*f.breath+16*p;
      const angle=(i?-.72:1.04)*s+i*1.9;
      const point=u=>[256+radius*Math.cos(u),178+radius*.93*Math.sin(u)];
      const arc=(start,len,width,colour)=>{
        c.strokeStyle=colour;c.lineWidth=width;c.beginPath();
        c.ellipse(256,178,radius,radius*.93,0,start,start+len);c.stroke();
      };
      arc(0,TAU,i?2:3,'#9bffff5c');
      for(const angleEnd of [angle,angle+Math.PI]){
        const [x,y]=point(angleEnd);
        const dir=i?1:-1;
        const [x1,y1]=point(angleEnd+dir*1.55);
        const trail=c.createLinearGradient(x1,y1,x,y);
        trail.addColorStop(0,'#30faff00');trail.addColorStop(.65,'#71fff7b0');trail.addColorStop(1,'#fff');
        arc(angleEnd+(i?0:-1.55),1.55,i?4.4:6.4,trail);
        glow(c,x,y,32,'149,255,255',.9);
        dot(c,x,y,i?5:7,'#fff');
      }
    }
    c.restore();
    if(f.reduced)return;
    // A few points drift in from the periphery, with a slow fade on both ends.
    for(let i=0;i<16;i++){
      const side=i%2?1:-1;
      const u=(s/(3.8+(i%5)*.49)+i*.38197)%1;
      const fade=bell(u,0,1)*k;
      const x=256+side*(278-168*u+15*Math.cos(i+u*5));
      const y=131+111*Math.sin(5.5*i)-53*Math.sin(Math.PI*u)+28*u;
      c.save();c.globalAlpha=fade;
      glow(c,x,y,20,'70,249,245',.77);
      dot(c,x,y,2.4+i%3*.56,'#dcfff9');
      if(i%3===0){
        c.translate(x,y);c.scale(10,14);c.fillStyle='#edfffe';
        c.fill(new Path2D('M0 -1 Q.06 -.06 1 0 Q.06 .06 0 1 Q-.06 .06 -1 0 Q-.06 -.06 0 -1'));
      }
      c.restore();
    }
  }
  // Coordinates follow the ceramic faceplate, not the canvas. Paths travel
  // from both ear pieces through the temples and meet at the crown sensor.
  const nodes=[
    [147,135],[164,100],[178,71],[203,49],[228,29],[259,28],
    [283,38],[311,52],[335,77],[355,99],[369,132],
    [186,114],[206,87],[240,72],[266,94],[296,81],[323,112],
    [223,117],[289,119],[258,57],[152,78],[350,68]
  ];
  const paths=[
    [0,1,2,3,4,5],[10,9,8,7,6,5],[0,11,12,13,19,5],
    [10,16,15,14,13,19,5],[20,1,11,17,14,18,16,9,21],
    [2,12,3,13,4],[8,15,7,19,6],[12,17],[15,18]
  ];
  function path(c,route){
    c.beginPath();c.moveTo(...nodes[route[0]]);
    for(const n of route.slice(1))c.lineTo(...nodes[n]);
    c.stroke();
  }
  function lights(c,f){
    const {strength:k,pulse:p,s,breath}=f;
    c.save();
    c.globalAlpha=k;
    // Curved edge of the white shell. The face and the brows stay clear.
    c.save();c.translate(258,77);c.scale(1,.54);
    glow(c,0,0,144,'0,75,159',.98);
    glow(c,-13,0,121,'0,185,225',.56+.21*breath);
    c.restore();
    c.save();
    c.lineCap=c.lineJoin='round';
    c.strokeStyle='rgba(0,76,144,.72)';c.lineWidth=6.9;
    for(const route of paths)path(c,route);
    c.strokeStyle='#94fffc';c.lineWidth=3.35;
    for(const route of paths)path(c,route);
    nodes.forEach(([x,y],i)=>{
      const intensity=.5+.5*Math.sin(s*2.7+i*2.4);
      glow(c,x,y,21,'0,249,242',.6+intensity*.39);
      dot(c,x,y,6.1+intensity*1.1,'#00779e');
      dot(c,x,y,3.8+intensity*1.45,'#e1ffff');
    });
    for(let i=0;i<4;i++){
      const route=paths[i], n=route.length-1, u=(s*.43+i*.253)%1;
      const j=Math.floor(u*n), frac=u*n-j;
      const [x0,y0]=nodes[route[j]], [x1,y1]=nodes[route[j+1]];
      const x=mix(x0,x1,frac),y=mix(y0,y1,frac);
      const fade=bell(u,0,1);
      glow(c,x,y,32,'17,255,235',.99*fade);
      dot(c,x,y,8.7*fade,'#ffffff');
    }
    c.restore();
    c.globalAlpha=1;
    glow(c,259,28,30,'9,255,247',.56*k+.48*p);
    glow(c,259,28,11,'204,255,255',.83*k+.43*p);
    for(const sign of [-1,1]){
      const x=sign===1?393:123;
      c.save();c.translate(x,177);
      glow(c,0,0,77,'0,238,245',.61*k+.37*p);
      c.scale(.38,1);
      c.strokeStyle='#a5fff6';c.lineWidth=7.6;
      c.globalAlpha=k*(.78+.22*breath);
      c.beginPath();c.arc(0,0,40,s*1.8,s*1.8+Math.PI*1.34);c.stroke();
      if(p>.001){
        c.globalAlpha=p;c.lineWidth=7.5;
        c.beginPath();c.arc(0,0,34+32*ease(f.exit/1.1),0,TAU);c.stroke();
        c.globalAlpha=p*.73;c.lineWidth=4;
        c.beginPath();c.arc(0,0,48+38*ease(f.exit/1.1),0,TAU);c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  globalThis.CharlieThinking261=Object.freeze({Thinking,signals,pose,sky,lights,stopSelector});
})();
