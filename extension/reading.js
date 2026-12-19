(() => {
  'use strict';
  if (globalThis.CharlieReading291) return;
  const delay = 30, rise = 1.15, drop = .42;
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => (x=clamp(x), x*x*(3-2*x));
  const mix = (a,b,t) => a+(b-a)*t;
  const wave = (t,start,d) => Math.sin(Math.PI*clamp((t-start)/d))**2;
  const TAU = Math.PI*2;
  // Pauses, double takes and page lengths vary. A glance up is followed by
  // a short regression to the last word, then a quick return to the left margin.
  const spreads = [
    {duration:10, lines:6, beat:3.1, mood:'curious'},
    {duration:12, lines:7, beat:5.7, mood:'pleased'},
    {duration:9, lines:5, beat:2.4, mood:'puzzled'},
    {duration:11, lines:6, beat:6.4, mood:'look'},
  ];
  const cycle = spreads.reduce((n,s)=>n+s.duration,0);
  function script(elapsed) {
    let t = elapsed % cycle, page = 0;
    while (page < spreads.length-1 && t >= spreads[page].duration) t -= spreads[page++].duration;
    const {duration,lines,beat,mood} = spreads[page];
    const pause = 1.55, reading = duration - 1.25;
    const clock = t - pause*ease((t-beat)/pause);
    const line = Math.min(lines-.001, Math.max(0,clock/(reading-pause))*lines);
    const u = line%1, half = Math.ceil(lines/2), second = line>=half;
    const side = second ? -1 : 1; // The reader's left page is on the viewer's right.
    const seek = u*.32 + .17*ease(u/.08) + .18*ease((u-.24)/.08)
      + .16*ease((u-.48)/.08) + .17*ease((u-.69)/.09);
    const last = line>=lines-1;
    const next = Math.floor(line)+1>=half ? -.04 : .88;
    const eye = mix(side*.46+.42-seek*.86, next, last?0:ease((u-.86)/.14));
    const turn = clamp((t-reading)/1.20), flip = Math.sin(turn*Math.PI);
    const thought = wave(t,beat-.1,pause+.4);
    const up = (mood==='look'||mood==='curious') ?
      ease((t-beat)/.36)*(1-ease((t-beat-.99)/.42)) : 0;
    const smile = (mood==='pleased'||mood==='look') ? wave(t,beat-.1,2.4) : .20*thought;
    const frown = mood==='puzzled' ? thought : 0;
    const gaze = mix(eye+.29*wave(t,beat+.6,.75),.88,ease(turn*1.6));
    const phase=elapsed*TAU/cycle;
    const tilt = Math.cos(phase*8);
    const depth=second?(line-half)/(lines-half):line/half;
    return {
      page, line:Math.floor(line), turn, flip, up, smile, frown, thought,
      gaze:mix(gaze,0,up), down:(.71+.25*depth*(1-ease(turn)))*(1-up),
      angle:mix(Math.tanh((half-line)*2),1,ease(turn))* (1-up),
      roll:.024*tilt+.098*thought*(page%2?-1:1)-.045*flip,
      nod:3*Math.sin(phase*9)+4*wave(t,beat+1.1,.8),
      blink:Math.max(wave(t,reading+.38,.21),wave(t,beat+1.13,.185)),
      sway:Math.sin(phase*7), breath:Math.sin(phase*11),
    };
  }

  // The host sends only a clock and a bookmark to the projector. All times
  // are monotonic seconds, expressed relative to the receiving window.
  class Reader {
    constructor(t) {
      this.last=t; this.bookmark=0; this.exit=null; this.displayed=false;
    }
    remember(elapsed) {
      this.bookmark=elapsed%cycle;
      const position=script(this.bookmark);
      if(position.turn>0)this.bookmark=(this.bookmark+(1-position.turn)*1.20+.05)%cycle;
    }
    putAway() {
      // Save the last page actually seen, even when dozing for several minutes.
      if(this.displayed&&this.lastPage!==undefined)this.remember(this.lastPage);
      this.displayed=false;
    }
    active(t) {
      if (t<this.last) return false;
      const age=Math.min(268,t-this.last-delay);
      // After tab suspension the idle clock may have advanced by minutes
      // without a single book frame. Never animate closing an unseen book.
      if (age>=0 && this.displayed) {
        this.exit={at:t,age,mark:this.bookmark};
        this.remember(this.bookmark+Math.max(0,age-rise));
      }
      this.displayed=false;
      this.last=t;
      return age>=0;
    }
    snapshot(t) {
      return {idle:Math.max(0,t-this.last),mark:this.bookmark};
    }
    sync(t,state) {
      if (!state || !Number.isFinite(state.idle) || !Number.isFinite(state.mark)) return;
      const last=t-state.idle;
      if (Math.abs(last-this.last)>.045 || state.mark!==this.bookmark) {
        if (state.idle<delay) this.active(t);
        this.last=last;
        this.bookmark=state.mark;
      }
    }
    frame(t,reduced=false) {
      let age=t-this.last-delay, mark=this.bookmark, out=0;
      if (age<0) {
        if (!this.exit || reduced || t-this.exit.at>=drop) return null;
        out=clamp((t-this.exit.at)/drop);
        age=this.exit.age; mark=this.exit.mark;
      }
      const lift=reduced?1:ease(age/rise)*(1-ease(out));
      this.displayed=age>=0 && !out && t-this.last>=delay && lift>0;
      const elapsed=reduced ? .46 : mark+Math.max(0,age-rise);
      if(this.displayed&&!reduced)this.lastPage=elapsed;
      const pose=script(elapsed);
      if(!reduced&&mark>0){
        // Reacquire the line after an interruption with a small backward glance.
        const find=wave(age,.53,1.08);
        pose.gaze=clamp((pose.gaze+.22*find+1)/2)*2-1;
        pose.down-=.09*find;
      }
      const settle=reduced?0:wave(age,.73,.77);
      return {...pose,elapsed,lift,out,settle,reduced,
        focus:reduced?1:ease(age/.77)*(1-ease(out*1.6)),
        open:reduced?1:ease((age-.17)/.94)*(1-ease(out)*.56)};
    }
  }

  function pose(a,r) {
    const k=r.focus, lean=r.angle;
    const target={
      x:lean*5+r.sway*2, y:-34+5*r.down-9*r.up+r.nod,
      yaw:lean*.14+r.gaze*.044, pitch:.29*r.down, roll:r.roll+.027*lean,
      advance:-.092+.021*r.frown, bodyTilt:.027*lean+.011*r.breath,
      lift:6+2*r.breath, expand:.012, gazeX:0, gazeY:0,
    };
    const result={...a};
    for (const key in target) result[key]=mix(a[key],target[key],k);
    result.blink=r.reduced?0:Math.max(a.blink,r.blink*k);
    return result;
  }

  // Separate iris, corneal reflection and upper eyelid, clipped to each
  // original socket. Lids follow vertical saccades without blending two pupils.
  function eyes(c,neutral,r) {
    const k=r.focus;
    if (k<=0) return;
    c.save(); c.globalAlpha=k;
    for (const right of [false,true]) {
      const x=right?312:206, sign=right?-1:1;
      const b=r.behavior;
      const brow=(right?2.4:5.8)*r.thought*(r.frown?-.67:1)+1.2*r.up+
        (b?(right?b.browR:b.browL):0);
      c.save(); c.translate(x,177); c.scale(sign,1);
      const lid=Math.max(-.55,8.5*r.down+2.6*r.frown+1.4*r.smile-1.6*r.up+(b?.lid||0));
      const socket=new Path2D('M-25 0 C-14 -18 13 -21 27 9 Q22 10 16 10 C-2 15 -18 15 -25 0Z');
      c.save(); c.clip(socket);
      const white=c.createRadialGradient(2,1,1,1,2,26);
      white.addColorStop(0,'#e1eaf2');white.addColorStop(.68,right?'#bac5d2':'#9badc1');white.addColorStop(1,'#344256');
      c.fillStyle=white;c.fillRect(-28,-20,58,40);
      c.save();c.translate(r.gaze*7.1*(r.cross?1:sign)+1.2, r.down*9.5-1.3);
      if(b)c.scale(b.iris,b.iris);
      c.beginPath();c.arc(0,0,12.25,0,TAU);c.clip();
      c.scale(sign,1);
      c.drawImage(neutral,x-102-12.5,160.5,25,25,-12.5,-12.5,25,25);
      if(r.strength){
        const reflection=c.createLinearGradient(0,-10,0,12);
        reflection.addColorStop(0,'#52e9ff00');
        reflection.addColorStop(.58,'#52e9ff09');
        reflection.addColorStop(1,'#29ffff99');
        c.fillStyle=reflection;
        c.globalAlpha=k*r.strength;
        c.fillRect(-13,-12,26,25);
      }
      c.restore();
      const shadow=c.createLinearGradient(0,-14+lid,0,7+lid);
      shadow.addColorStop(0,'#040c1bea');shadow.addColorStop(.58,'#0e1e341a');shadow.addColorStop(1,'#0e1e3400');
      c.fillStyle=shadow;c.fillRect(-28,-20,58,40);
      c.restore();
      c.beginPath();c.moveTo(-26,0);c.bezierCurveTo(-15,-19,12,-24,27,9);
      c.bezierCurveTo(13,-18+lid*1.2,-11,-19+lid*1.6,-26,0);
      const metal=c.createLinearGradient(0,-17,0,lid-8);
      metal.addColorStop(0,'#303a4b');metal.addColorStop(.62,right?'#aab0bc':'#708093');metal.addColorStop(1,'#172334');
      c.fillStyle=metal;c.fill();
      c.beginPath();c.moveTo(-28,-1);c.bezierCurveTo(-11,-19+lid*1.6,13,-18+lid*1.2,26,8.5);
      c.strokeStyle='#051120';c.lineWidth=2.3;c.stroke();
      c.restore();
      if (Math.abs(brow)>.02) {
        // Stretch the two surfaces around the brow with a shared edge.
        // The socket stays fixed while the inner brow rises.
        const start=right?278:173;
        c.save();c.beginPath();c.ellipse(start+35,142,36,23,0,0,TAU);c.clip();
        c.drawImage(neutral,start-102,116,70,23,start,118,70,23-brow);
        c.drawImage(neutral,start-102,139,70,21,start,141-brow,70,21+brow);
        c.restore();
      }
    }
    c.restore();
  }

  const ink='#0b192c',gold='#ffd337',ivory='#fff9ea';
  function grad(c,x,y,x1,y1,stops) {
    const g=c.createLinearGradient(x,y,x1,y1);
    stops.forEach(([at,col])=>g.addColorStop(at,col));return g;
  }
  function star(c,x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    c.fillStyle=ivory;
    c.fill(new Path2D('M0 -1 Q.09 -.08 .8 0 Q.09 .08 0 1 Q-.09 .08 -.8 0 Q-.09 -.08 0 -1'));
    c.restore();
  }
  function cover(makeCanvas,front,christmas=false) {
    const surface=makeCanvas(840,800),c=surface.getContext('2d');
    c.scale(4,4);
    c.fillStyle=grad(c,0,0,208,198,[[0,'#ffb300'],[.46,'#ffda36'],[1,'#ef9b0a']]);
    c.fillRect(0,0,210,200);
    c.fillStyle=ink;c.fillRect(0,13,210,170);
    if(christmas){
      c.fillStyle=grad(c,0,0,200,200,[[0,'#08392f'],[.5,'#096855'],[1,'#042621']]);
      c.fillRect(0,0,210,200);
      c.strokeStyle='#ffe2a1';c.lineWidth=1.8;c.strokeRect(7,7,196,186);
      c.strokeStyle='#e3ba69';c.lineWidth=.6;c.strokeRect(11,11,188,178);
      for(const x of [19,191])for(const y of [19,181])star(c,x,y,5);
      if(front){
        c.textAlign='center';
        for(const [text,y,size] of [['COMMENT',41,20],['comprendre',78,31],['les humains',111,30],['à Noël',163,48]]){
          c.font='bold '+size+'px Georgia, serif';
          c.fillStyle=size===30||size===31?'#fff9e8':'#ffdc89';
          c.fillText(text,105,y,174);
        }
        star(c,105,179,6);
      }else{
        c.save();c.translate(106,45);star(c,0,-12,12);
        for(let i=0;i<4;i++){
          const w=22+13*i,y=24*i;
          c.fillStyle=i%2?'#aedaac':'#f6d483';
          c.beginPath();c.moveTo(0,y-6);c.lineTo(w,y+33);c.lineTo(-w,y+33);c.fill();
        }
        c.fillStyle='#ffda87';c.fillRect(-6,105,12,16);
        for(let i=0;i<10;i++)star(c,Math.sin(i*2.7)*(9+i*4),10+i*10,3);
        c.restore();
      }
    }else if(front){
      c.save();c.translate(106,102);c.rotate(-.048);
      c.fillStyle=gold;c.fillRect(-111,-14,222,77);
      const title=(text,y,size,width,color)=>{
        c.font='900 '+size+'px Arial, sans-serif';
        c.save();c.scale(width/c.measureText(text).width,1);
        c.textAlign='center';c.fillStyle=color;c.strokeStyle=color;c.lineWidth=size*.028;
        c.strokeText(text,0,y);c.fillText(text,0,y);c.restore();
      };
      title('L’humanité',-27,39,188,ivory);
      title('pour les',10,26,112,ink);
      title('nuls',55,63,146,ink);
      star(c,0,-71,9);star(c,-19,-68,3);star(c,19,-68,3);
      c.restore();
    }else{
      c.save();c.translate(103,94);c.rotate(-.28);
      c.lineWidth=1.6;c.strokeStyle=gold;
      for(const size of [51,31,12]){
        c.beginPath();c.ellipse(0,0,size,51,0,0,TAU);c.stroke();
      }
      for(const d of [-27,0,27]){
        c.beginPath();c.moveTo(-Math.sqrt(2601-d*d),d);c.quadraticCurveTo(0,d+13,Math.sqrt(2601-d*d),d);c.stroke();
      }
      c.lineWidth=2;c.strokeStyle=ivory;
      c.beginPath();c.ellipse(0,0,81,18,-.21,0,TAU);c.stroke();
      c.fillStyle=gold;c.beginPath();c.arc(-70,6,6,0,TAU);c.fill();
      for(const [x,y,s] of [[-60,-44,7],[59,39,8],[42,-50,4],[-44,51,3],[67,-33,3],[-38,-61,3]])star(c,x,y,s);
      c.restore();
      c.fillStyle=ivory;c.fillRect(14,154,47,19);
      c.fillStyle=ink;for(let i=0;i<41;i+=3)c.fillRect(17+i,157,i%5>1?2:1,12);
    }
    c.fillStyle=grad(c,front?0:210,0,front?210:0,0,[[0,'#0008'],[.038,'#0000'],[.055,'#0004'],[.082,'#fff2'],[.135,'#fff0'],[.82,'#fff1'],[.975,'#0001'],[.993,'#fff5'],[1,'#0006']]);
    c.fillRect(0,0,210,200);
    c.strokeStyle='#ffed9a';c.lineWidth=1.3;c.strokeRect(1,1,208,198);
    return surface;
  }

  class Book {
    constructor(makeCanvas) {
      this.makeCanvas=makeCanvas;
      this.front=cover(makeCanvas,true);
      this.back=cover(makeCanvas,false);
    }
    light(c,r) {
      c.save();c.globalAlpha=r.lift;
      const light=c.createRadialGradient(215,346,10,228,341,390);
      light.addColorStop(0,'#ffb84b99');light.addColorStop(.64,'#f398342b');light.addColorStop(1,'#ffac4900');
      c.fillStyle=light;c.fillRect(-21,-47,554,552);
      for(let i=0;i<17;i++){
        const time=(i*.572+r.elapsed*(.05+.007*(i%4)))%1;
        const x=(i%2?439:58)+42*Math.sin(i*42+time*2.7);
        c.globalAlpha=r.lift*wave(time,0,1)*.72;
        star(c,x,345-365*time,1.9+(i%4)*1.3);
      }
      c.restore();
    }
    draw(c,r) {
      if(r.christmas&&!this.holiday){
        this.holiday={front:cover(this.makeCanvas,true,true),back:cover(this.makeCanvas,false,true)};
      }
      const jacket=r.christmas?this.holiday:this;
      const open=r.open, lean=r.angle;
      const cy=307+303*(1-r.lift)-6*r.settle+5*r.up-4*r.flip+2*r.breath;
      c.save();c.translate(256+8*r.sway+lean*5,cy);
      c.rotate(.018*r.sway+.026*lean+.037*r.flip-.14*(1-r.lift));
      const size=.93+.07*r.lift;
      c.scale(size,size);
      // Soft reflected light from the pages, then the shadow of the binding.
      const glow=c.createRadialGradient(0,-12,4,0,-12,167);
      glow.addColorStop(0,'#ffce7542');glow.addColorStop(1,'#ffca6c00');
      c.fillStyle=glow;c.fillRect(-170,-180,340,270);
      const width=69+133*open, height=188, slope=32+9*open;
      const left=width-lean*11, right=width+lean*11;
      // The free edge travels along an arc. A moving crease makes the
      // paper bow as it falls on the opposite stack.
      if(r.turn>0&&r.turn<1){
        const p=ease(r.turn), a=p*Math.PI;
        const x=-Math.cos(a)*(width-3), z=Math.sin(a);
        const y=-slope-12-63*z;
        const paper=grad(c,x,y,0,0,[[0,'#fffef3'],[.42,'#eadcbd'],[.73,'#fffdf0'],[1,'#8e7757']]);
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(x*.38+74*z,-62*z-31,x*.85+38*z,y+19,x,y);
        c.lineTo(x-25*z,y+height);c.lineTo(0,height);c.closePath();
        c.fillStyle=paper;c.fill();c.strokeStyle='#cbb68f';c.lineWidth=1.5;c.stroke();
        c.save();c.clip();c.lineWidth=1.2;c.strokeStyle='#7569515e';
        for(let i=0;i<14;i++){
          const dy=14+i*6;
          c.beginPath();c.moveTo(0,dy);c.bezierCurveTo(x*.38+74*z,dy-62*z-31,x*.85+38*z,y+dy+19,x-5,y+dy);c.stroke();
        }
        c.restore();
      }
      for(const sign of [-1,1]){
        const w=sign===1?right:left;
        c.save();c.scale(sign,1);
        c.translate(5,0);
        const edge=-slope+sign*lean*4;
        const pages=grad(c,0,0,w,0,[[0,'#756349'],[.17,'#e1cda8'],[.63,'#fffdf0'],[1,'#c7ae83']]);
        c.fillStyle=pages;
        for(let i=6;i>=0;i--){
          const offset=2.7*i+Math.sin(i*.65)*2;
          c.beginPath();c.moveTo(-7,1);
          c.bezierCurveTo(w*.25,-32-offset,w*.7,edge-12-offset,w-i*1.6-2,edge-1-offset*.68);
          c.lineTo(w-2,edge+height-5);c.lineTo(-6,height-6);c.closePath();
          c.fill();c.strokeStyle='#ae96688a';c.lineWidth=.8;c.stroke();
        }
        c.transform(w/210,edge/210,0,height/200,0,0);
        if(sign===-1){c.translate(210,0);c.scale(-1,1)}
        c.drawImage(sign===1?jacket.front:jacket.back,0,0,210,200);
        const sheen=grad(c,0,0,210,0,[[0,'#e2f1ff00'],[.72,'#e2f1ff2e'],[1,'#e2f1ff00']]);
        c.globalAlpha=.35+.26*sign*lean+.23*r.flip;
        c.fillStyle=sheen;c.fillRect(0,0,210,200);
        c.restore();
      }
      c.fillStyle=grad(c,-7,0,7,0,[[0,'#8b5208'],[.28,'#ffbc17'],[.55,'#ffef9f'],[1,'#a45a06']]);
      c.beginPath();c.roundRect(-7,-2,14,height+3,4);c.fill();
      // Red woven ribbon laid over the back cover.
      c.save();c.translate(-left*.78,-slope*.78-13);
      c.rotate(.022*r.breath-.03*r.flip);
      c.fillStyle='#16091560';c.fillRect(1,1,16,63);
      c.fillStyle=grad(c,-2,0,13,57,[[0,'#9b1328'],[.25,'#ff5949'],[1,'#c31637']]);
      c.fill(new Path2D('M-3 0 Q4 -4 13 0 L13 68 5 59 -3 68Z'));
      c.restore();
      c.restore();
    }
  }
  globalThis.CharlieReading291=Object.freeze({Reader,Book,eyes,pose});
})();
