(() => {
'use strict';
if(globalThis.CharlieLife291)return;
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(x,y,k)=>x+(y-x)*k;
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
const span=(t,a,b,fade)=>ramp(t,a,a+fade)*(1-ramp(t,b-fade,b));
const bell=(t,a,d)=>t<=a||t>=a+d?0:Math.sin(Math.PI*(t-a)/d)**2;
const tau=Math.PI*2;
const moments=globalThis.CharlieMoments291;
const dreams=['sheep','earth','coffee','heart','forest','books'];

// The timeline is sampled by the existing animation frame. No timers run in
// the background and returning from a suspended tab never queues old gestures.
class Life {
  constructor(seed=Math.random()*4294967296){
    this.seed=seed>>>0;
    this.behavior=new globalThis.CharlieBehavior291.Behavior(this.seed);
    this.at=this.heardAt=this.finishAt=this.breathAt=this.interruptAt=this.wakeAt=this.dragAt=this.cursorAt=-1e6;
    this.lastSpeech=-1e6;this.wasTalking=false;this.wasListening=false;this.wasBusy=false;
    this.lean=0;this.night=0;this.wakeFrom=0;this.lastIdle=0;
    this.cursorX=this.cursorY=0;this.book=null;this.lowerAt=null;
    this.shoveAt=this.smallAt=this.workStart=-1e6;
    this.visibleTime=0;this.nextRare=7200+this.random()*3600;
    this.holidayCycle=0;
    this.plan();
  }
  nextConversation(){
    const next=new Life(this.seed);
    next.visibleTime=this.visibleTime;next.nextRare=this.nextRare;
    next.holidayCycle=this.holidayCycle;next.rare=this.rare;next.peeked=this.peeked;
    next.plan();
    return next;
  }
  random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
  plan(){
    // Draw without replacement, so a short break does not always show the same trick.
    const pick=list=>list.splice(Math.floor(this.random()*list.length),1)[0];
    const seen=new Set(this.peeked?[]:['peek']);
    const varied=()=>{
      if(!this.bag?.some(x=>!seen.has(x)))this.bag=[...moments.regular];
      const name=pick(this.bag.filter(x=>!seen.has(x)));
      this.bag.splice(this.bag.indexOf(name),1);seen.add(name);
      return name;
    };
    this.events=[16,68,94,140,207,260,329,393].map((at,i)=>({
      at:at+this.random()*(i?6:1),name:!i&&!this.peeked?'peek':varied(),length:i?9:7
    }));
    this.events.push({at:49,name:'daily',length:9},{at:180,name:'clock',length:7},
      {at:228+this.random()*8,name:'joke',length:5});
    this.offset=Math.floor(this.random()*dreams.length);
  }
  shift(t,dx,dy){
    this.shoveAt=t;this.dx=clamp(dx/60+.5)*2-1;this.dy=clamp(dy/60+.5)*2-1;
  }
  resize(t){this.smallAt=t}
  pointer(t,x,y){this.cursorAt=t;this.cursorX=x;this.cursorY=y}
  drag(t){this.dragAt=t}
  heard(t){if(t-this.heardAt>2)this.heardAt=t}
  frame(t,{idle=0,listen=false,talking=false,busy=false,meeting=false,reduced=false,reading=null,wall=null,side=-1,room=1,success=true}={}){
    const dt=Math.max(0,Math.min(.1,t-this.at));this.at=t;
    if(!meeting&&!reduced)this.visibleTime+=dt;
    if(idle<1&&this.lastIdle>12){this.plan();this.holidayCycle=(this.holidayCycle+1)%3}
    if(busy&&!this.wasBusy)this.workStart=t;
    if(!this.clock||this.clockAt>t||t-this.clockAt>=1||wall){
      this.clock=wall||new Date();this.clockAt=t;
    }
    this.lastIdle=idle;
    if(listen&&!this.wasListening&&t-this.lastSpeech<1.3)this.interruptAt=t;
    if(!listen&&this.wasListening)this.heard(t);
    if(this.wasBusy&&!busy&&success&&!listen&&!meeting)this.finishAt=t;
    if(busy||listen||reduced||meeting)this.finishAt=-1e6;
    if(talking){
      if(!this.wasTalking&&t-this.lastSpeech>1.6)this.breathAt=t;
      this.lastSpeech=t;
    }
    this.wasListening=listen;this.wasTalking=talking;this.wasBusy=busy;
    this.lean=mix(this.lean,listen?1:0,1-Math.exp(-dt*5));
    const quiet=!meeting&&!busy&&!listen&&!talking;
    const age=quiet?idle:0;
    if(reduced){
      this.behavior.frame(t,{reduced});
      this.night=0;this.wakeAt=-1e6;this.book=this.lowerAt=null;
      return {season:null,reading:quiet?reading:null,reduced:true,t,age,state:quiet&&reading?'book':'normal'};
    }
    if(this.night>.02&&age<420){this.wakeAt=t;this.wakeFrom=this.night}
    const doze=ramp(age,420,425);
    const sleep=ramp(age,600,603);
    const cycle=(age-420)%19;
    const nod=doze*(1-sleep)*span(cycle,1.8,14,4);
    const jerk=doze*(1-sleep)*bell(cycle,13.3,1.1);
    this.night=Math.max(sleep,nod,.18*doze);
    const wake=this.wakeFrom*(1-ramp(t-this.wakeAt,0,.68));
    // A brief stoop and recovery before drowsiness, then a soft second
    // opening of the lids after waking. Speech always has priority.
    const sag=quiet?span(age,390,422,5)*bell((age-390)%9,1,6.1):0;
    const stir=quiet?bell((age-390)%9,6.5,.87)*span(age,390,422,5):0;
    const rest=Math.max(sleep,nod*.83,wake);
    const yawn=bell(age,300,5.1)+bell(age,378,4.7);
    const season=globalThis.CharlieSeasons294?.frame(this.clock,t,age,{
      meeting,reduced,busy,talking,listen,cycle:this.holidayCycle
    });
    const look=season?.action?0:span(age,10,15,1.3);
    const event=age>0&&this.events.find(e=>age>=e.at&&age<e.at+e.length);
    if(event&&!event.entered){
      event.entered=true;
      if(event.name==='daily'){
        event.name=moments.daily(this.clock,()=>this.random());
        const duplicate=this.events.find(e=>e!==event&&e.name===event.name);
        if(duplicate)duplicate.name='focus';
      }
      if(event.name==='peek')this.peeked=true;
      else if(this.visibleTime>=this.nextRare&&event.name!=='clock'){
        if(!this.rare?.length)this.rare=[...moments.rare];
        event.name=this.rare.splice(Math.floor(this.random()*this.rare.length),1)[0];
        this.nextRare=this.visibleTime+7200+this.random()*5400;
      }
    }
    const u=event?(age-event.at)/event.length:0;
    const fx=event?span(u,0,1,.21):0;
    const kind=event?.name||'';
    const glasses=span(age,120,296,1.3);
    const cursor=quiet&&!event&&age<295?span(t-this.cursorAt,-.12,.98,.29):0;
    const attention=kind&&!['joke','heart'].includes(kind)?fx:0;
    const lift=1-ramp(age,295,298);
    // A book that was already put down must not pop back into view on wake.
    if(age<30||age>=298||wake>.01)reading=null;
    let lowering=null;
    if(reading){
      const k=lift*(1-attention)*(1-(season?.k||0)),joke=kind==='joke'?fx:0;
      reading={...reading,christmas:!!season?.christmas,lift:reading.lift*k,focus:reading.focus*k,
        gaze:mix(reading.gaze,this.cursorX,cursor),down:mix(reading.down,this.cursorY,cursor),
        open:reading.open*(.58+.42*lift),smile:Math.max(reading.smile,joke),
        nod:reading.nod+joke*2.9*Math.sin(21*u),frown:Math.max(reading.frown,span(age,60,63,.8)*.72)};
      this.book=reading;this.lowerAt=null;
    }else if(this.book){
      // Drop the prop separately from the face. The mouth and thought
      // animation are free to respond immediately, even during the exit.
      this.lowerAt??=t;
      const exit=ramp(t-this.lowerAt,0,.38);
      if(exit>=1||meeting||this.book.lift<.01||(this.book.christmas&&!quiet))this.book=null;
      else lowering={...this.book,lift:this.book.lift*(1-exit),open:this.book.open*(1-.92*ramp(t-this.lowerAt,0,.30))};
    }
    const dreamTime=Math.max(0,age-604);
    const dream=dreams[(this.offset+Math.floor(dreamTime/13))%dreams.length];
    const bubble=sleep*span(dreamTime%13,0,13,1.65);

    const drag=meeting||busy||talking?0:bell(t,this.dragAt,.91);
    const butterfly=kind==='butterfly';
    const bx=74+375*u+32*Math.sin(12*u),by=113+56*Math.sin(8*u)-56*Math.sin(3*u);
    const state=sleep?'sleep':doze?'doze':yawn>.01?'yawn':kind|| (glasses?'glasses':reading?'book':look?'look':'normal');
    const inertia=quiet?Math.exp(-5*(t-this.shoveAt))*Math.cos(11*(t-this.shoveAt)):0;
    const work=busy&&!talking&&!listen?Math.max(0,t-this.workStart):0;
    const behavior=this.behavior.frame(t,{busy,talking,listen,meeting,reduced,age,reading,kind,rest,work,success});
    const hour=this.clock.getHours();
    return {t,age,season,reading,lowering,side,room,work,behavior,quiet,night:quiet&&(hour<6||hour>=22),
      shoveX:(this.dx||0)*inertia,shoveY:(this.dy||0)*inertia,
      squeeze:quiet&&age<10?bell(t,this.smallAt,1.6):0,
      kind,u,fx,glasses,rest,doze,sleep,nod,jerk,yawn,look,wake,state,dream,bubble,dreamTime,
      sag,stir,awakening:this.wakeFrom*bell(t-this.wakeAt,.72,.24),
      lean:this.lean,smile:bell(t,this.heardAt,1.6),interrupt:bell(t,this.interruptAt,.84),
      flash:bell(t,this.finishAt,.89),
      breath:bell(t,this.breathAt,.76),drag,attention,cursor,cx:this.cursorX,cy:this.cursorY,
      butterfly,bx,by};
  }
}
function pose(a,s,v){
  if(v.reduced)return {a,s};
  a={...a};
  const {age,t,lean,rest,doze,look,interrupt,jerk,yawn,fx,u,kind,drag,attention}=v;
  const swivel=look*Math.sin((age-10)*1.28);
  const tease=(kind==='joke'||kind==='heart')?fx:0;
  const glance=v.butterfly?(v.bx-256)/205:kind==='clean'?0:kind==='battery'?-1:1;
  const tilt=kind==='collar'?fx:0;
  const gaze=swivel+v.cursor*v.cx+glance*attention;
  a.x+=5*gaze+3*lean;
  a.roll+=-.059*lean+.05*swivel-.075*interrupt+.083*drag-.045*yawn+.047*tilt;
  a.advance+=.042*lean-.033*drag-.028*yawn;
  a.y+=4*lean-7*interrupt-8*drag-9*yawn+5*tilt;
  a.pitch+=.035*lean-.133*yawn+.133*tilt;
  a.yaw+=.127*gaze;
  a.gazeX=mix(a.gazeX,gaze,Math.max(look,v.cursor,attention,lean));
  a.gazeY=mix(a.gazeY,v.cursor*v.cy+(v.butterfly?(v.by-177)/192:kind==='collar'?1:-.33)*attention,Math.max(look,v.cursor,attention,lean));
  a.lift+=5*v.breath+4.4*yawn+tilt*(6+4*Math.sin(13*u));
  if(tilt){
    a.yaw+=tilt*.115*Math.sin(7*u);
    a.expand+=tilt*.014;
    a.y-=tilt*7;
  }
  a.expand+=.015*v.breath+.012*yawn;
  a.bodyTilt+=.041*tilt*Math.sin(7*u);
  a.blink=Math.max(a.blink,.91*yawn,kind==='clean'?fx:0,.14*tease);
  if(!s.speaking){
    s={...s,smile:Math.max(s.smile||0,.79*v.smile,.39*lean,.6*drag,.97*tease)};
    if(yawn>.001)s={...s,jaw:.86*yawn,round:.45*yawn,bite:0,seal:1-yawn,spread:0};
  }
  if(v.sag||v.stir){
    a.pitch+=.095*v.sag-.052*v.stir;
    a.y+=10*v.sag;a.lift+=3*v.stir;
    a.blink=Math.max(a.blink,.59*v.sag);
  }
  if(v.awakening&&!s.speaking)a.blink=Math.max(a.blink,.72*v.awakening);
  if(rest||doze){
    const breath=Math.sin(t*.79),k=Math.max(rest,doze*.43);
    const target={x:-19,y:52+4*breath,roll:-.178+.012*breath,pitch:.208,yaw:-.081,
      advance:-.084,bodyTilt:-.032,lift:4*breath-2,expand:.01*breath,gazeX:0,gazeY:.55};
    for(const key in target)a[key]=mix(a[key],target[key],k);
    a.y-=jerk*12;a.roll+=jerk*.062;
    a.blink=Math.max(a.blink,ramp(rest,.12,.76),.2*doze);
  }
  ({a,s}=moments.act(a,s,v));
  const base=globalThis.CharlieBehavior291.apply(a,s,v.behavior);
  return v.season?globalThis.CharlieSeasons294.pose(base,v.season):base;
}
const mint='#89f9ed',ice='#e4ffff',gold='#ffd384',navy='#102940';
function line(c,path,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path));
}
function fill(c,path,color){c.fillStyle=color;c.fill(new Path2D(path))}
function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  dot(c,x,y,r,g);
}
function star(c,x,y,size,color){
  c.save();c.translate(x,y);c.scale(size,size);
  fill(c,'M0 -1Q.1 -.1 .8 0Q.1 .1 0 1Q-.1 .1 -.8 0Q-.1 -.1 0 -1',color);c.restore();
}
function heart(c){
  fill(c,'M0 39 C-19 21 -49 5 -37 -20 Q-22 -44 0 -20 Q21 -44 37 -20 C49 5 19 21 0 39','#fa7897');
  line(c,'M-27 -12 Q-23 -22 -15 -19','#fff1db',5);
  line(c,'M-39 4H-10L-5 -7L2 17L10 0H38',ice,3.8);
}
function glasses(c,k,t){
  c.save();c.globalAlpha=k;c.translate(0,19*(1-k));
  const frame='M-47 -18 Q-43 -27 -9 -27 Q27 -28 43 -18 C49 -10 42 17 29 24 C12 33 -21 31 -32 23 Q-46 14 -47 -18Z';
  for(const x of [201,317]){
    c.save();c.translate(x,183);if(x>256)c.scale(-1,1);
    line(c,'M-45 -14 L-67 -24','#0b1c2a',7);
    line(c,'M-45 -15 L-66 -24','#94d0dc',2);
    const g=c.createLinearGradient(-14,-29,14,30);
    g.addColorStop(0,'#1c5e8094');g.addColorStop(.38,'#5fdaff1f');g.addColorStop(1,'#00cbf22c');
    fill(c,frame,g);
    line(c,frame,'#061523',7);line(c,frame,'#7be0dc',2.4);
    c.clip(new Path2D(frame));
    c.translate(9*Math.sin(t*.68),0);
    fill(c,'M-28 -29H-11L-44 24H-63Z M-6 -29H-2L-32 19H-36Z','#ecffff5e');
    c.restore();
  }
  line(c,'M244 172Q259 162 274 172',navy,8);
  line(c,'M244 170Q259 160 274 170',mint,2.1);
  c.restore();
}
function face(c,v){
  if(v.reduced)return;
  c.save();c.lineJoin=c.lineCap='round';
  if(v.glasses||v.kind==='fog')glasses(c,Math.max(v.glasses,v.kind==='fog'?v.fx:0),v.t);
  moments.mask(c,v);
  if(v.flash>.001){
    c.save();c.globalAlpha=v.flash;
    glow(c,258,31,32,'#70fffba4');
    line(c,'M206 87Q253 105 273 71T341 84','#91fff4b8',2.5);
    c.restore();
  }
  if(v.kind==='clean'){
    c.save();c.globalAlpha=v.fx;c.translate(258,32);c.scale(1,.62);
    c.rotate(v.u*tau*2);
    c.strokeStyle=mint;c.lineWidth=4;c.beginPath();c.arc(0,0,26,0,4.7);c.stroke();
    star(c,24,0,11,ice);c.restore();
    const y=141+64*(.5+.5*Math.sin(10*v.u));
    c.save();c.globalAlpha=v.fx;glow(c,253,y,80,'#40efef70');
    line(c,'M174 '+y+'h62M281 '+y+'h62',mint,2);c.restore();
  }
  if(v.kind==='heart'){
    c.save();c.globalAlpha=v.fx;c.translate(258,83);
    const k=.65+.13*Math.sin(24*v.u);c.scale(k,k);heart(c);c.restore();
  }
  if(v.rest>.02){
    c.save();c.globalAlpha=v.rest;
    const pulse=.5+.5*Math.sin(v.t*.79);
    glow(c,258,33,26,'#2cbad6a1');dot(c,258,32,3+1.6*pulse,mint);
    for(const d of [-1,1]){
      c.save();c.translate(258,31);c.scale(d,1);
      const path='M14 4Q38 15 42 41T84 72L97 87';
      line(c,path,'#0c49663d',3);
      c.globalAlpha=v.rest*(.4+.42*pulse);line(c,path,mint,2);
      dot(c,84,72,3.3,ice);c.restore();
    }
    c.restore();
  }
  c.restore();
}
// Small vector vignettes are drawn in the same space as the portrait. Each
// vignette has its own motion and no dependency on a platform emoji font.
function dreamIcon(c,kind,t){
  if(kind==='heart'){
    const k=1+.1*(bell(t%1.6,0,.4)+.6*bell(t%1.6,.41,.42));c.scale(k,k);heart(c);
  }else if(kind==='earth'){
    dot(c,0,0,42,'#3981c9');c.save();c.clip();
    c.translate(82-(t*7%164),0);
    for(const x of [-164,0,164]){
      c.save();c.translate(x,0);
      fill(c,'M-73 -32L-39 -36L-25 -22L-39 -13L-44 1L-50 -4L-61 -8Z M-43 0L-21 7L-29 24L-38 34L-40 19L-48 12Z M-10 -25L8 -34L34 -29L58 -20L39 -4L30 6L20 -10L5 -12L-7 -16Z M-14 -12L4 -11L17 2L8 21L-1 27L-7 11L-18 4Z M34 17L49 10L56 24L41 28Z','#91e8ae');
      c.restore();
    }
    glow(c,-24,-26,58,'#bdfbff88');c.restore();
    c.beginPath();c.arc(0,0,42,0,tau);c.strokeStyle=ice;c.lineWidth=2;c.stroke();line(c,'M-48 16Q-52 35 13 12Q58 -4 47 -17',ice,2);
  }else if(kind==='coffee'){
    line(c,'M26 -7C55 -16 49 15 26 15',gold,7);
    fill(c,'M-32 -11H32Q32 29 12 30H-10Q-31 28 -32 -11',ice);
    c.fillStyle='#9a5c3a';c.beginPath();c.ellipse(0,-11,32,6,0,0,tau);c.fill();
    line(c,'M-41 32Q0 41 41 32',gold,5);
    for(const x of [-14,1,16]){
      c.save();c.translate(x+2*Math.sin(t*2+x),-20);
      line(c,'M0 0C11 -10 -10 -12 1 -24','#fff5dcce',3);c.restore();
    }
  }else if(kind==='forest'){
    dot(c,20,-21,16,gold);
    for(const [x,h,k] of [[-30,55,'#56b2a1'],[29,48,'#9dddbe'],[-4,79,'#55e5bd']]){
      c.save();c.translate(x,34);c.rotate(.038*Math.sin(t*1.6+x));c.scale(h/76,h/76);
      line(c,'M0 1V-27',gold,6);
      fill(c,'M0 -76L-16 -46H-9L-22 -27H-13L-27 -9H27L13 -27H22L9 -46H16Z',k);c.restore();
    }
    line(c,'M-45 33Q-4 40 44 31',ice,3);
  }else if(kind==='books'){
    for(let i=0;i<3;i++){
      c.save();c.translate((i%2)*6-4,24-i*18);c.rotate(i===1?-.065:.025);
      c.fillStyle=[mint,'#fa8896',gold][i];c.beginPath();c.roundRect(-38,-8,76,16,5);c.fill();
      line(c,'M-26 0H35',ice,7);c.restore();
    }
    c.translate(0,-24+3*Math.sin(t*2));
    fill(c,'M0 4Q-18 -16 -37 -14L-43 -30Q-15 -32 0 -7Q19 -31 42 -27L36 -9Q15 -12 0 4',ice);
    line(c,'M0 3L-2 -10',gold,3);
  }else{
    c.translate(0,3-10*Math.abs(Math.sin(t*2.7)));
    for(const x of [-22,13])line(c,'M'+x+' 10l'+(6*Math.cos(t*5+x))+' 21',mint,6);
    for(const [x,y,r] of [[-29,-5,13],[-15,-14,16],[3,-17,13],[15,-6,19],[-6,3,18],[-22,4,14]])dot(c,x,y,r,ice);
    dot(c,28,-7,15,'#193750');dot(c,32,-10,3,mint);
    line(c,'M29 -19L34 -30L43 -34',mint,3);dot(c,44,-35,4,gold);
    line(c,'M-18 8L-11 -3H-18L-6 -19L-10 -8H-2Z','#009eaa',3);
    line(c,'M-50 37H50','#87ebdf88',2);
  }
}
function night(c,v){
  const {t,sleep,rest,bubble}=v;
  c.save();
  c.globalAlpha=rest;c.fillStyle='#071b3d58';c.fillRect(-21,-47,554,552);
  for(let i=0;i<22;i++){
    const x=(i%2?455:45)+37*Math.sin(i*17),y=8+((i*97)%358);
    star(c,x,y,3.7+2.7*Math.sin(t*1.5+i*7),i%4?mint:gold);
  }
  c.translate(0,3*Math.sin(t*1.1));
  for(let i=0;i<3;i++){
    const u=(t/6+i/3)%1;
    c.save();c.translate(107-63*u,133-136*u);c.rotate(-.16+.2*Math.sin(6*u));
    c.globalAlpha=sleep*span(u,0,1,.26);
    c.scale(.48+u*.58,.48+u*.58);line(c,'M-12 -14H12L-12 14H12',ice,5);c.restore();
  }
  if(bubble>.001){
    c.globalAlpha=bubble;
    for(const [x,y,r] of [[316,115,4],[331,100,7],[347,85,11]])dot(c,x,y,r,'#adfff2db');
    c.translate(391,42);const size=.7+.3*bubble;c.scale(size,size);
    glow(c,0,0,103,'#19e4dd75');
    const g=c.createLinearGradient(0,-65,0,65);g.addColorStop(0,'#264e73');g.addColorStop(1,'#10273e');
    const shape='M-48 39 C-94 24 -85 -25 -55 -32 C-47 -65 -13 -73 8 -58 C43 -70 67 -48 66 -25 C94 -8 78 35 53 39 Q35 65 6 55 Q-28 68 -48 39Z';
    fill(c,shape,g);line(c,shape,'#a5fff4',3);
    dreamIcon(c,v.dream,v.dreamTime);
  }
  c.restore();
}
function panel(c,v){
  const {kind,t,u}=v;
  c.save();c.translate(kind==='battery'?66:449,101+6*Math.sin(t*2));
  glow(c,0,0,88,'#19ded45e');
  if(kind==='clock'){
    dot(c,0,0,51,'#0b243cfa');c.strokeStyle=mint;c.lineWidth=3;c.stroke();
    for(let i=0;i<12;i++){
      c.rotate(tau/12);line(c,'M0 -39L0 -44',ice,2.8);
    }
    line(c,'M0 -27V0L20 12',ice,5);c.rotate(tau*u);
    line(c,'M0 5V-37',gold,2.6);dot(c,0,0,4,gold);
  }else if(kind==='document'){
    fill(c,'M-37 -52H18L37 -33V52H-37Z',navy);
    line(c,'M-37 -52H18L37 -33V52H-37Z M17 -52V-31H37',mint,3);
    for(let i=0;i<6;i++)line(c,'M-22 '+(-22+i*11)+'h'+(i%3===0?31:46),ice,3);
    c.translate(0,-40*Math.cos(11*u));glow(c,0,0,39,'#50ffdb94');line(c,'M-44 0H44',mint,4);
  }else{
    c.fillStyle=navy;c.strokeStyle=ice;c.lineWidth=4;c.beginPath();c.roundRect(-43,-23,81,46,8);c.fill();c.stroke();
    line(c,'M46 -8V8',ice,5);
    for(let i=0;i<4;i++){c.fillStyle=u*6>i?mint:'#28565e';c.fillRect(-36+17*i,-16,14,32)}
  }
  c.restore();
}
// The shoulder seam follows the same transform as the shirt.
function collar(c,v){
  const b=v.behavior;
  if(b&&(b.mode==='work'||b.swallow>0)){
    c.save();
    if(b.mode==='work'){
      const phase=b.lightPhase*.52%1;
      c.globalAlpha=(.28+.17*b.breath)*(1-.63*b.deep)*Math.sin(Math.PI*phase);
      glow(c,0,-94-phase*42,13,'#42f2ffdc');
    }
    if(b.swallow>0){
      c.globalAlpha=b.swallow*.46;
      glow(c,0,-121+19*b.swallow,10,'#c7e9fdb6');
    }
    c.restore();
  }
  if(v.kind!=='collar'||!v.fx)return;
  c.save();
  c.globalAlpha=v.fx;
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    const tick=ramp(v.u,d<0?.12:.29,d<0?.61:.79);
    const x=22+57*tick,y=-95-29*tick+6*Math.sin(tick*Math.PI);
    glow(c,x,y,18,'#40f7ff8f');star(c,x,y,8,ice);
    c.restore();
  }
  c.restore();
}
function foreground(c,v){
  if(v.reduced)return;
  c.save();c.lineJoin=c.lineCap='round';
  moments.front(c,v);
  if(v.quiet&&v.rest>.001)night(c,v);
  if(v.fx>0){
    c.globalAlpha=v.fx;
    if(v.butterfly){
      c.translate(v.bx,v.by);c.rotate(.26*Math.cos(v.u*12));glow(c,0,0,62,'#41fce7ab');
      for(const d of [-1,1]){
        c.save();c.scale(d*(.54+.43*Math.cos(v.u*72)),1);
        fill(c,'M1 0C15 -41 60 -34 39 -5Q30 5 12 4Q37 6 29 22C13 34 3 14 1 0',mint);
        line(c,'M3 0L30 -17M3 1L19 17','#1595ad',3);
        dot(c,32,-16,5,ice);dot(c,20,16,4,gold);c.restore();
      }
      line(c,'M-6 -14L0 -6L6 -14M0 -6V14',navy,3);
    }
    if(['clock','battery','document'].includes(v.kind))panel(c,v);
  }
  c.restore();
}
globalThis.CharlieLife291=Object.freeze({Life,pose,face,collar,foreground,dreams:Object.freeze(dreams)});
})();
