(() => {
  'use strict';
  if(globalThis.CharlieThinking260) return;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const bell=(x,start,duration)=>Math.sin(Math.PI*clamp((x-start)/duration))**2;
  const mix=(a,b,k)=>a+(b-a)*k;
  const TAU=2*Math.PI;

  // Inspect visible controls and message metadata only. An open voice session
  // or a flashing cursor in the composer is not evidence of generation.
  const generating=[
    '[data-testid="stop-button"]','[data-testid="stop-generating-button"]',
    'button[aria-label="Stop generating" i]','button[aria-label="Arrêter la génération" i]',
    'button[aria-label="Stop streaming" i]','button[aria-label="Arrêter la réponse" i]',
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
    }
    get active(){return this.start!==null && this.end===null}
    finish(t,success){
      if(!this.active)return;
      this.end=t;this.success=success;this.revision++;
    }
    speak(t){
      this.spokeAt=t;
      this.blocked=true;
      this.finish(t,true);
    }
    observe(t,{generating=false,listening=false,question=false,reply=false,voice=false,cancel=false}={}){
      if(cancel){
        this.blocked=true;this.hold=0;this.finish(t,false);return;
      }
      if(listening || (voice && question && !reply)){
        this.quietUntil=t+.56;
        this.finish(t,false);
      }
      if(question){
        this.blocked=false;
        this.hold=t+8;
        this.answered=false;
      }
      if(reply) this.answered=true;
      if(this.blocked){
        // A pause between syllables must never restart the same thought.
        if(!generating && t-this.spokeAt>.9)this.blocked=false;
        this.hold=0;return;
      }
      if(listening || t<this.quietUntil || t-this.spokeAt<.45)return;
      if(!this.active){
        if(!generating && (this.hold<=t || reply || this.answered)){
          this.hold=0; return;
        }
        this.start=t;this.end=null;this.success=false;this.confirmed=false;
        this.answered=reply;this.revision++;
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
      if(duration<.18 || (ended && (reduced || exit>=(this.success?1.12:.29))))return null;
      const k=reduced?1:ease((duration-.18)/.56);
      const done=ended&&this.success;
      const strength=k*(1-ease(exit/(done ? .68 : .29)));
      const pulse=done?k*bell(exit,0,1.10):0;
      const s=reduced?1.2:age;
      const second=ease((s-3.1)/1.4);
      const turn=Math.cos((s-1)*.84);
      const scan=.62*turn+.18*Math.sin(s*1.83);
      const glance=mix(-.72,scan,second);
      const tilt=mix(-.081,.067*Math.sin(s*.87),second);
      const up=.22+.093*Math.cos(s*1.15);
      return {
        working:!ended,strength,pulse,s,exit,reduced,settle:k*(1-ease(exit/(done ? .98 : .29))),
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
    const k=f.strength,s=f.s;
    const a=k*(.43+.15*f.breath)+f.pulse*.47;
    glow(c,251,143,271,'0,189,209',a);
    if(f.reduced)return;
    // A few points drift in from the periphery, with a slow fade on both ends.
    for(let i=0;i<16;i++){
      const side=i%2?1:-1;
      const u=(s/(3.8+(i%5)*.49)+i*.38197)%1;
      const fade=bell(u,0,1)*k;
      const x=256+side*(278-168*u+15*Math.cos(i+u*5));
      const y=131+111*Math.sin(5.5*i)-53*Math.sin(Math.PI*u)+28*u;
      c.save();c.globalAlpha=fade;
      glow(c,x,y,14,'70,249,245',.48);
      dot(c,x,y,1.6+i%3*.45,'#dcfff9');
      if(i%3===0){
        c.translate(x,y);c.scale(6,8);c.fillStyle='#edfffe';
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
    c.save();c.translate(258,78);c.scale(1,.54);
    glow(c,0,0,135,'0,92,139',.61);
    glow(c,-13,0,121,'22,243,235',.24+.16*breath);
    c.restore();
    c.save();
    c.lineCap=c.lineJoin='round';
    c.strokeStyle='rgba(0,98,134,.38)';c.lineWidth=3.1;
    for(const route of paths)path(c,route);
    c.strokeStyle='rgba(174,255,255,.82)';c.lineWidth=1.38;
    for(const route of paths)path(c,route);
    nodes.forEach(([x,y],i)=>{
      const intensity=.5+.5*Math.sin(s*2.7+i*2.4);
      glow(c,x,y,11,'0,249,242',.47+intensity*.39);
      dot(c,x,y,3.8+intensity*.8,'#098aa5');
      dot(c,x,y,2.1+intensity,'#c8ffff');
    });
    for(let i=0;i<4;i++){
      const route=paths[i], n=route.length-1, u=(s*.43+i*.253)%1;
      const j=Math.floor(u*n), frac=u*n-j;
      const [x0,y0]=nodes[route[j]], [x1,y1]=nodes[route[j+1]];
      const x=mix(x0,x1,frac),y=mix(y0,y1,frac);
      const fade=bell(u,0,1);
      glow(c,x,y,19,'17,255,235',.88*fade);
      dot(c,x,y,4.2*fade,'#ffffff');
    }
    c.restore();
    c.globalAlpha=1;
    glow(c,259,28,30,'9,255,247',.56*k+.48*p);
    glow(c,259,28,11,'204,255,255',.83*k+.43*p);
    for(const sign of [-1,1]){
      const x=sign===1?393:123;
      c.save();c.translate(x,177);
      glow(c,0,0,59,'0,222,238',.34*k+.46*p);
      c.scale(.38,1);
      c.strokeStyle='#6efff5';c.lineWidth=3.8;
      c.globalAlpha=k*(.57+.32*breath);
      c.beginPath();c.arc(0,0,40,s*1.8,s*1.8+Math.PI*1.34);c.stroke();
      if(p>.001){
        c.globalAlpha=p;c.lineWidth=4;
        c.beginPath();c.arc(0,0,34+32*ease(f.exit/1.1),0,TAU);c.stroke();
        c.globalAlpha=p*.46;c.lineWidth=2;
        c.beginPath();c.arc(0,0,48+38*ease(f.exit/1.1),0,TAU);c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  globalThis.CharlieThinking260=Object.freeze({Thinking,signals,pose,sky,lights});
})();
