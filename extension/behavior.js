(() => {
'use strict';
if(globalThis.CharlieBehavior291)return;
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const smooth=v=>(v=clamp(v),v*v*(3-2*v));
const mix=(a,b,k)=>a+(b-a)*k;
const bell=(v,start,length)=>v<=start||v>=start+length?0:Math.sin(Math.PI*(v-start)/length)**2;
const hold=(u,start,end,fade)=>smooth((u-start)/fade)*smooth((end-u)/fade);
const profiles=[
  {name:'serein',speed:.87,range:.85,warm:.46,favors:['focus','memory','contact']},
  {name:'énergique',speed:1.19,range:1.08,warm:.52,favors:['insight','check','map']},
  {name:'contemplatif',speed:.76,range:.93,warm:.35,favors:['meditate','recall','ponder']},
  {name:'curieux',speed:1.09,range:1.14,warm:.47,favors:['explore','compare','map']},
  {name:'malicieux',speed:1.03,range:1,warm:.72,favors:['doubt','smirk','insight']},
  {name:'studieux',speed:.96,range:.84,warm:.27,favors:['check','focus','scan']}
];
// Pool of admissible actions at each phase, independent of the conversation language.
const phases=[
  [0,['focus','ponder','explore','scan']],
  [5,['explore','focus','doubt','recall','check','compare','bookmark','diagonalRead']],
  [15,['map','scan','check','compare','ponder','doubt','insight','weigh','nearread','recoilThink']],
  [30,['focus','memory','meditate','ponder','recall','contact','scan','horizon','browWave']],
  [60,['focus','map','check','compare','insight','scan','doubt','recall','contact','weigh','metronome','levelSearch']],
  [180,['release','meditate','memory','contact','ponder','check','focus']],
  [300,['map','compare','explore','check','memory','focus','contact','release','recall','insight']],
  [600,['smirk','release','ponder','meditate','contact','focus','check','explore','doubt','map','compare','insight']]
];
const quiet=['settle','doubleBlink','swallow','shoulder','relax','holdYawn','optics','daydream','puff','shoulderReset','slowExhale'];
const listening=['attend','nod','acknowledge','settle','doubleBlink'];
const portraitListening=[...listening,'counterweight','oneBrow','warmWelcome','listenTurn'];
const speaking=['emphasis','address','explain','settle'];
const meetingWork=['focus','scan','check','contact','ponder'];
const phaseAt=age=>phases.findLast(([start])=>age>=start)||phases[0];
class Behavior {
  constructor(seed){
    this.seed=(seed^0x9E3779B9)>>>0;
    this.profile=profiles[Math.floor(this.random()*profiles.length)];
    this.epoch=null;this.mode='';this.recent=[];this.gesture=null;
    this.last=-Infinity;this.next=0;this.prefer=this.random()<.5?-1:1;
    this.lastBook=this.lastSleep=this.lastTalk=this.longEnd=-Infinity;
    this.started=0;this.breathPhase=0;this.neuralPhase=0;
    this.meeting=false;this.lastWork=0;this.sinceContact=0;
    this.phase=this.random()*Math.PI*2;
    this.interval=4.2+this.random()*2.9;
    this.dominant=this.prefer;
    this.inhaleAt=-Infinity;
    this.breathRate=1.1;this.breathSize=1;
  }
  random(){
    let x=this.seed=(this.seed+0x6d2b79f5)>>>0;
    x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);
    return ((x^x>>>14)>>>0)/4294967296;
  }
  prepare(t){
    if(t-this.inhaleAt>1.3)this.inhaleAt=t;
  }
  // Eye contact, small fixations and gestures around a phrase use real time,
  // never syllable counts. They affect the face and shoulders, not the jaw.
  social(b,t,elapsed,work,factor){
    const p=this.profile,phase=this.phase;
    const talk=b.mode==='talk',listen=b.mode==='listen',workMode=b.mode==='work';
    const quiet=b.mode==='idle';
    const strength=clamp(factor);
    const sinceTalk=t-this.lastTalk;
    const release=quiet?bell(sinceTalk,.16,1.08):0;
    const inhale=bell(t,this.inhaleAt,.76);
    const warm=.8+.2*Math.cos((t-this.epoch)/41+phase);
    const side=this.dominant;
    const orient=(x,y,k)=>{
      k=clamp(k*strength);
      b.gaze=mix(b.gaze,x,k);b.down=mix(b.down,y,k);
      b.attention=Math.max(b.attention,k);
    };
    if(workMode){
      const entry=hold(work,0,11,1.65),focus=hold(work,9,32,2.4);
      const shift=hold(work,28,63,4.2);
      const review=smooth((work-59)/4);
      const cycle=(work+phase)%(this.interval*2.7);
      const step=review*bell(cycle,.2,4.5);
      b.stage=work<10?'curiosity':work<30?'focus':work<60?'shift':'review';
      b.roll+=side*strength*(.046*entry-.037*shift+.024*step);
      b.browR+=strength*(2.5*entry-1.6*focus);
      b.browL-=strength*1.35*focus;
      b.lid+=strength*focus*.85;
      b.still=Math.max(b.still,.55*focus*strength);
      b.x+=side*strength*(6.3*shift-4*step);
      b.tilt+=side*strength*(.023*shift-.017*step);
      b.depth+=strength*(.018*focus-.035*step);
      b.pitch+=strength*(.025*shift-.045*step);
      orient(.035*side,-.04,focus*.56+step*.67);
    }
    if(talk||listen){
      const period=this.interval/p.speed;
      const at=elapsed%period;
      const glance=bell(at,period*.46,period*.28);
      const contact=smooth(elapsed/.34);
      orient(side*glance*(listen?.17:.46),-.19*glance,.87*contact);
      b.yaw+=strength*side*.043*glance;
      if(listen){
        const nod=bell(at,period*.22,.57)*contact;
        b.pitch+=strength*(.064*nod+.023*smooth(elapsed/4));
        b.roll+=strength*side*.041*smooth(elapsed/5);
        b.browL+=strength*1.9*nod;
        b.smile+=strength*p.warm*.36*nod;
      }else{
        const start=bell(elapsed,0,.79);
        b.depth+=.014*strength*start;
        b.pitch-=.04*strength*start;
      }
    }
    if(quiet){
      const after=hold(sinceTalk,.05,2.8,.46);
      b.pitch+=.058*strength*release;
      b.lift-=2.2*strength*release;
      b.smile+=strength*warm*p.warm*.81*after;
      b.browR+=1.8*strength*bell(sinceTalk,.3,1.14);
      b.asymmetry=side*.95*after*strength;
      b.blink+=strength*(bell(sinceTalk,1.55,.18)+.78*bell(sinceTalk,1.84,.17));
    }
    // A microsaccade is a quick shift followed by a longer fixation.
    const u=(t-this.epoch+phase)%1.87;
    const fix=hold(u,.12,.87,.105)-.76*hold(u,1.10,1.75,.09);
    const micro=strength*(1-clamp(b.blink))*(1-.74*clamp(b.still));
    b.gaze=clamp(b.gaze+fix*.064*micro*side,-.95,.95);
    b.down=clamp(b.down+fix*.029*micro,-.44,.55);
    b.attention=Math.max(b.attention,.32*micro*smooth((t-this.epoch)/.65));
    b.browL=clamp(b.browL,-3.6,6);b.browR=clamp(b.browR,-3.6,6);
    b.lift+=3.8*inhale*strength;
    b.expand=(.011*inhale+.006*b.breath*this.breathSize)*strength;
    b.blink=clamp(b.blink);
  }
  select(t,mode,age,speed,meeting){
    let pool=mode==='work'?(meeting?meetingWork:phaseAt(age)[1]):
      mode==='listen'?(meeting?listening:portraitListening):mode==='talk'?speaking:quiet;
    if(meeting&&mode==='idle')pool=['settle','doubleBlink','relax'];
    let choices=pool.filter(x=>!this.recent.includes(x));
    if(!choices.length)choices=pool.filter(x=>x!==this.recent.at(-1));
    const weighted=choices.concat(choices.filter(x=>this.profile.favors.includes(x)));
    let name=weighted[Math.floor(this.random()*weighted.length)];
    if(mode==='work'&&age-this.sinceContact>52&&!this.recent.includes('contact'))name='contact';
    if(name==='contact')this.sinceContact=age;
    this.recent.push(name);if(this.recent.length>3)this.recent.shift();
    if(this.random()<.23)this.prefer*=-1;
    const side=this.random()<.61?this.prefer:-this.prefer;
    const duration=(mode==='work'?3.5+this.random()*3.7:
      mode==='listen'?2.2+this.random()*1.7:2.7+this.random()*2.2)/speed;
    const pause=(mode==='idle'?4+this.random()*6:mode==='work'?.18:.65+this.random())/speed;
    this.next=t+duration+pause;
    this.gesture={name,side,start:t,duration,amplitude:.76+this.random()*.32,
      fade:.16+.18*this.random(),tilt:.6+.4*this.random(),bias:this.random()-.5};
  }
  frame(t,{busy,talking,listen,meeting,reduced,age,reading,kind,rest,work,success=true}){
    // Keep a gesture flowing across unvoiced consonants, without ever
    // extending the audio state or the lip movement.
    const phrasing=!listen&&!busy&&!reading&&t-this.lastTalk<.20;
    const mode=talking||phrasing?'talk':listen?'listen':busy?'work':reading?'read':
      rest>.05?'sleep':kind||age>=10?'pause':'idle';
    const dt=clamp(t-this.last,0,.12);this.last=t;
    if(reduced){
      this.mode='';this.gesture=null;this.lastBook=this.lastSleep=this.lastTalk=this.longEnd=-Infinity;
      return null;
    }
    const p=this.profile;
    this.epoch??=t;
    const drift=Math.sin((t-this.epoch)*.018+this.epoch*.12);
    const speed=meeting?.97:p.speed*(1+drift*.092);
    if(mode!==this.mode||meeting!==this.meeting){
      if(this.mode==='listen'&&mode==='work')this.prepare(t);
      if(this.mode==='work'&&this.lastWork>30&&success&&mode!=='listen')this.longEnd=t;
      if(mode==='work'){this.sinceContact=0;this.longEnd=-Infinity;this.neuralPhase=0}
      if(mode==='listen'||meeting)this.longEnd=-Infinity;
      this.next=t+(mode==='idle'?1.6+this.random()*2:0);
      this.gesture=null;this.mode=mode;this.started=t;this.meeting=meeting;
    }
    this.lastWork=work;
    if(mode==='read')this.lastBook=t;
    if(mode==='sleep')this.lastSleep=t;
    if(talking)this.lastTalk=t;
    if(mode==='pause'||mode==='read'||mode==='sleep')return null;
    if(t>=this.next)this.select(t,mode,work,speed,meeting);
    const g=this.gesture;
    const u=g?clamp((t-g.start)/g.duration):0;
    const factor=meeting ? .40 : p.range*(1-.09*drift);
    const k=g?hold(u,0,1,g.fade)*g.amplitude*factor:0;
    const d=g?.side||1;
    const elapsed=t-this.started;
    const b={mode,name:g?.name||'',profile:p.name,weight:k,roll:0,yaw:0,pitch:0,x:0,
      lift:0,tilt:0,blink:0,left:0,right:0,browL:0,browR:0,smile:0,seal:0,
      gaze:0,down:0,attention:0,lid:0,iris:1,depth:0,still:0,swallow:0,puff:0,deep:0};
    const look=(x,y)=>{b.attention=clamp(k);b.gaze=x*d;b.down=clamp(y,-.44,.55)};
    const nod=bell(u,.22,.33)+.48*bell(u,.59,.22);
    const tilt=(g?.tilt||0)*k*d;
    switch(b.name){
      case 'focus':
        look(.09,-.03);b.lid=3*k;b.still=k;b.iris-=.13*k;b.seal=k;b.depth=.024*k;break;
      case 'ponder':
        look(.32,-.83);b.pitch=-.104*k;b.roll=.07*tilt;b.browL=2*k;break;
      case 'explore':
        look(.74,-.39);b.roll=.11*tilt;b.yaw=.1*d*k;b.browL=4.8*k;b.browR=2*k;b.depth=.027*k;break;
      case 'doubt':
        look(.48,.04);b.roll=-.115*tilt;b.browL=(d>0?6:-1.6)*k;b.browR=(d<0?6:-1.6)*k;b.seal=k;break;
      case 'map':case 'scan':case 'check':case 'compare':{
        // Saccades have short travel times and longer fixation points.
        const first=smooth((u-.26-(g.bias*.09))/.11),second=smooth((u-.58)/.11);
        const x=b.name==='scan'?Math.sin(7*u)*.8:
          b.name==='check'?.72-1.11*first+1.11*second:
          b.name==='map'?-.69+.68*first+.69*second:.79-1.58*first+1.58*second;
        look(x,b.name==='map'?.19-.84*first+.71*second:-.26+.18*second);
        b.yaw=x*d*k*.13;b.roll=.044*tilt;b.lid=b.name==='check'?2.8*k:0;
        if(b.name==='check')b.yaw+=.05*k*Math.sin(16*u);
        break;
      }
      case 'weigh':{
        // Two quiet fixations, then return to the center before the next gesture.
        const first=hold(u,.12,.43,.09),second=hold(u,.50,.82,.09);
        const reading=first-second;
        if(first+second===0)break;
        look(.54*reading,.12*(first+second));
        b.roll=.073*tilt*reading;
        b.pitch=.041*k*(first+second);
        b.x=3.2*k*d*reading;
        b.browL=k*(2.5*first-.65*second);
        b.browR=k*(2.5*second-.65*first);
        b.still=.47*k;
        break;
      }
      case 'bookmark':{
        // Mark a point low in the frame, then lift only the eyes.
        const holdPoint=hold(u,.12,.87,.13);
        const eyesLow=hold(u,.12,.51,.12);
        if(!holdPoint)break;
        look(.15*eyesLow,.48*eyesLow);
        b.pitch=.096*k*holdPoint;b.still=.6*k*holdPoint;break;
      }
      case 'nearread':{
        const near=hold(u,.14,.82,.16);
        if(!near)break;
        look(0,.19*near);b.depth=.079*k*near;b.lid=4*k*near;
        b.iris-=.18*k*near;break;
      }
      case 'horizon':{
        const rise=hold(u,.13,.86,.16);
        if(!rise)break;
        look(0,-.42*rise);b.pitch=-.105*k*rise;b.lift=5*k*rise;
        b.browL=b.browR=2.3*k*rise;break;
      }
      case 'metronome':{
        // Two vertical eye beats with the head staying still.
        const first=bell(u,.20,.21),second=bell(u,.49,.21);
        if(first+second===0)break;
        look(0,.39*(first-second));b.still=.67*k*(first+second);break;
      }
      case 'counterweight':{
        const lean=hold(u,.14,.86,.16);
        b.tilt=.057*tilt*lean;b.roll=-.088*tilt*lean;b.x=3*k*d*lean;break;
      }
      case 'oneBrow':{
        const cue=hold(u,.23,.78,.13);
        b.browL=(d>0?5.8:-.9)*k*cue;b.browR=(d<0?5.8:-.9)*k*cue;break;
      }
      case 'shoulderReset':{
        const lift=bell(u,.13,.29),drop=bell(u,.43,.43);
        b.lift=k*(8*lift-5*drop);b.depth=-.024*k*drop;break;
      }
      case 'diagonalRead':{
        // Read a diagonal from the lower side toward the opposite upper side.
        const first=hold(u,.12,.43,.09),second=hold(u,.48,.84,.12);
        if(first+second===0)break;
        look(.66*(first-second),.39*first-.36*second);
        b.yaw=.09*d*k*(first-second);b.pitch=.06*k*(first-second);
        break;
      }
      case 'recoilThink':{
        // A brief retreat from the subject, chin tucked and eyebrows drawn in.
        const cue=hold(u,.13,.86,.18);
        if(!cue)break;
        look(0,.06*cue);b.depth=-.072*k*cue;b.pitch=.069*k*cue;
        b.browL=b.browR=-2.7*k*cue;b.lid=1.3*k*cue;break;
      }
      case 'browWave':{
        // A question passes from one eyebrow to the other, head quiet.
        const a=bell(u,.13,.32),z=bell(u,.49,.34);
        b.browL=5.1*k*(d>0?a:z);b.browR=5.1*k*(d>0?z:a);
        break;
      }
      case 'levelSearch':{
        // One horizontal sweep of the head, keeping the eyes near the center.
        const left=hold(u,.12,.42,.09),right=hold(u,.48,.85,.11);
        if(left+right===0)break;
        look(-.12*(left-right),0);
        b.yaw=.16*k*d*(left-right);b.roll=.021*k*d*(left-right);
        b.x=4.5*k*d*(right-left);break;
      }
      case 'warmWelcome':{
        // A small smile rises with both cheeks/brows, without a nod.
        const cue=hold(u,.13,.84,.17);
        if(!cue)break;
        look(0,0);b.smile=.82*k*cue;b.browL=b.browR=3.1*k*cue;
        b.lid=1.9*k*cue;break;
      }
      case 'listenTurn':{
        // Turn one ear toward the speaker, eyes maintaining near-front contact.
        const cue=hold(u,.13,.86,.16);
        if(!cue)break;
        look(-.14*cue,0);b.yaw=.15*k*d*cue;b.roll=.067*k*d*cue;
        b.tilt=.024*k*d*cue;break;
      }
      case 'slowExhale':{
        // A calm breath: slight rise then a longer, low, eyes-softened release.
        const inbreath=bell(u,.1,.25),out=hold(u,.39,.86,.15);
        b.lift=k*(3.7*inbreath-6.2*out);
        b.pitch=.048*k*out;b.blink=.55*k*out;
        b.depth=-.03*k*out;break;
      }
      case 'memory':case 'meditate':
        b.deep=k;b.blink=hold(u,.18,.84,.13)*Math.min(1,k*1.6);
        b.pitch=-.06*k;b.lift=3*k;b.still=k;look(0,.15);break;
      case 'recall':case 'daydream':
        look(.82,-.7);b.roll=.098*tilt;b.iris+=.09*k;b.still=.63*k;break;
      case 'insight':
        look(.1,-.12);b.still=k;b.browL=b.browR=5*k*bell(u,.21,.56);
        b.pitch=-.076*k;b.smile=.62*k*smooth((u-.38)/.3);b.lift=4*k;break;
      case 'smirk':
        look(0,0);b.browL=4*k;b.smile=.84*k;b.roll=.09*tilt;break;
      case 'release':case 'shoulder':
        b.tilt=.043*tilt*Math.sin(6*u);b.lift=8*k*nod;b.roll=-.085*tilt;
        b.blink=bell(u,.38,.16)*k;break;
      case 'contact':case 'acknowledge':case 'nod':
        look(0,0);b.pitch=.15*k*nod;b.lift=-2*k*nod;b.smile=k*(meeting?.36:p.warm);
        b.still=k;b.browL=2*k;break;
      case 'attend':
        look(.1,.04);b.roll=.098*tilt;b.browR=3*k;b.depth=.034*k;break;
      case 'explain':b.yaw=.108*tilt;b.tilt=.029*tilt;break;
      case 'emphasis':b.pitch=.1*nod*k;b.browL=b.browR=3*k*nod;break;
      case 'address':look(0,0);b.depth=.019*k;b.still=k;break;
      case 'doubleBlink':b.blink=(bell(t-g.start,.81,.19)+bell(t-g.start,1.10,.18))*factor;break;
      case 'optics':b.left=bell(u,.18,.29)*k;b.right=bell(u,.51,.28)*k;b.roll=.04*tilt;break;
      case 'swallow':b.swallow=k*bell(u,.26,.4);b.pitch=-.05*b.swallow;b.seal=k;break;
      case 'holdYawn':b.lid=4*k;b.pitch=-.093*k;b.lift=7*k;b.seal=k;break;
      case 'puff':b.puff=bell(u,.1,.76)*k;b.seal=b.puff;break;
      case 'relax':b.lift=-3*k;b.pitch=.044*k;break;
      case 'settle':b.tilt=.024*tilt;b.x=6*tilt;b.roll=.054*tilt;break;
    }
    // Decay only postural traces. Never keep a sleeping face or a stale mouth.
    const book=meeting?0:1-smooth((t-this.lastBook)/.85);
    const waking=meeting?0:hold(t-this.lastSleep,.1,3.8,.8);
    const release=bell(t,this.longEnd,2.4);
    b.pitch+=.058*book;b.lid+=2.6*waking;b.roll+=.026*waking;
    b.lift-=4*release;b.smile+=.43*release;
    if(mode==='idle'){
      const handoff=hold(t-this.lastTalk,.08,2.45,.42);
      b.attention=Math.max(b.attention,handoff);
      b.gaze*=1-handoff;b.down*=1-handoff;b.still=Math.max(b.still,handoff);
    }
    if(mode==='talk'){
      b.lift+=2.7*bell(elapsed,0,.68);
      b.seal=b.puff=b.swallow=0;
    }
    if(mode==='listen'){
      const start=bell(elapsed,0,.84);
      b.browL+=3.8*start;b.browR+=3*start;
    }
    const pace=mode==='talk'?1.56:mode==='listen'?1.15:mode==='work'?1.02:.96;
    const easeIn=1-Math.exp(-dt*2);
    this.breathRate=mix(this.breathRate,pace*speed*(1-.28*b.deep),easeIn);
    this.breathSize=mix(this.breathSize,1+.48*b.deep+.14*drift,easeIn);
    this.breathPhase+=dt*this.breathRate;
    this.neuralPhase+=dt*speed*(1+.14*k-.24*b.deep);
    b.breath=Math.sin(this.breathPhase);b.lightPhase=this.neuralPhase;
    b.lift+=1.8*factor*b.breath*this.breathSize;
    this.social(b,t,elapsed,work,factor);
    return b;
  }
}
function apply(a,s,b){
  if(!b)return {a,s};
  a.roll=clamp(a.roll*(1-.72*b.still)+b.roll,-.21,.21);
  a.yaw=clamp(a.yaw*(1-.63*b.still)+b.yaw,-.29,.29);
  a.pitch=clamp(a.pitch+b.pitch,-.2,.23);
  a.bodyTilt=clamp(a.bodyTilt+b.tilt,-.075,.075);
  a.advance=clamp(a.advance+b.depth,-.085,.10);
  a.lift+=b.lift;a.x+=b.x;a.expand+=b.expand;
  a.gazeX=mix(a.gazeX,b.gaze,b.attention);a.gazeY=mix(a.gazeY,b.down,b.attention);
  a.blink=clamp(Math.max(a.blink,b.blink));
  if(!s.speaking&&b.mode!=='talk'){
    s={...s,smile:clamp(Math.max(s.smile||0,b.smile)),asymmetry:b.asymmetry||0,press:clamp(b.seal),puff:clamp(b.puff)};
  }
  return {a,s};
}
function eyes(f,b){
  if(!b)return f;
  if(f)return {...f,gaze:mix(f.gaze,b.gaze,b.attention),down:mix(f.down,b.down,b.attention),
    tilt:mix(f.tilt,0,clamp(b.still)),behavior:b};
  if(!b.browL&&!b.browR&&!b.lid&&!b.attention)return null;
  return {gaze:b.gaze,down:b.down,thought:0,up:0,frown:0,smile:0,
    focus:clamp(Math.max(b.attention,Math.abs(b.browL)/4,Math.abs(b.browR)/4,b.lid/3)),behavior:b};
}
globalThis.CharlieBehavior291=Object.freeze({Behavior,profiles,apply,eyes,phaseAt});
})();
