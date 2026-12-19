(()=> {
'use strict';
if(globalThis.CharliePerformance291)return;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const follow=(a,b,dt,speed)=>a+(b-a)*(-Math.expm1(-speed*dt));
function pulse(t,start,length){
  const u=(t-start)/length;
  return u<=0||u>=1?0:Math.sin(Math.PI*u)**2;
}

// Pixels are measured in the portrait's native coordinate system. Positive depth moves
// the upper body towards the listener. Poses describe balance, never the meaning of words.
const stances={
  listen:[
    {name:'face',depth:.012},
    {name:'inclinaison gauche',roll:-.067,shift:-3},
    {name:'inclinaison droite',roll:.062,shift:3},
    {name:'écoute rapprochée',depth:.052,pitch:.06},
    {name:'recul léger',depth:-.037,chin:-3},
    {name:'appui à gauche',shift:-11,shoulder:-.032,yaw:.058},
    {name:'appui à droite',shift:10,shoulder:.035,yaw:-.065},
    {name:'buste droit',chin:-5,depth:.019},
    {name:'tête de trois quarts',yaw:.118,roll:-.020},
    {name:'menton abaissé',chin:5,pitch:.07}
  ],
  speak:[
    {name:'prise de parole',depth:.048,chin:-2},
    {name:'adresse frontale',depth:.025},
    {name:'épaule gauche en avant',shoulder:-.046,yaw:-.105,shift:-5},
    {name:'épaule droite en avant',shoulder:.040,yaw:.095,shift:4},
    {name:'tête redressée',chin:-5,roll:.021},
    {name:'inclinaison latérale',roll:-.058,shift:4},
    {name:'recentrage',depth:-.018,chin:2},
    {name:'appui décalé',roll:.046,shift:-8,shoulder:-.028},
    {name:'menton en avant',depth:.053,chin:3,pitch:.055},
    {name:'quart de tour léger',yaw:-.14,depth:.01}
  ]
};
class Presence{
  constructor(seed=7){
    this.seed=seed;this.mode='listen';this.nextPose=0;this.nextBlink=0;this.blink=-20;
    this.last=null;this.lastSound=-20;this.nextGlance=0;this.glance=-20;this.glanceX=0;this.glanceY=0;
    this.accent=-20;this.lastLevel=0;this.lastIndex={};this.bags={listen:[],speak:[]};
    this.pose={};this.target={};this.breathPhase=0;this.gazeX=0;this.gazeY=0;
  }
  random(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  choose(t){
    const group=stances[this.mode],bag=this.bags[this.mode];
    if(!bag.length){
      for(let i=0;i<group.length;i++)bag.push(i);
      for(let i=bag.length-1;i>0;i--){
        const j=Math.floor(this.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];
      }
      if(bag.at(-1)===this.lastIndex[this.mode]){
        [bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]];
      }
    }
    const index=bag.pop();
    this.target=group[index];this.lastIndex[this.mode]=index;
    this.nextPose=t+3.1+this.random()*3.5+(this.mode==='listen'?.85:0);
  }
  frame(t,level,speaking,reduced){
    const dt=this.last===null?0:clamp(t-this.last,0,.07);
    this.last=t;
    if(speaking)this.lastSound=t;
    const mode=t-this.lastSound<.85?'speak':'listen';
    if(mode!==this.mode||t>=this.nextPose){
      if(mode==='speak'&&this.mode!==mode)this.accent=t+.10;
      this.mode=mode;this.choose(t);
    }
    for(const k of ['depth','shift','roll','yaw','chin','shoulder','pitch']){
      this.pose[k]=follow(this.pose[k]||0,this.target[k]||0,dt,2.4);
    }
    if(t>=this.nextBlink){this.blink=t;this.nextBlink=t+2.7+this.random()*3.1}
    if(t>=this.nextGlance){
      this.glance=t+.22;this.glanceX=(this.random()>.5?1:-1)*(.48+this.random()*.43);
      this.glanceY=this.random()>.54?.42:-.25;
      this.nextGlance=t+3.2+this.random()*2.9;
    }
    if(speaking&&level-this.lastLevel>.18&&t-this.accent>1.8)this.accent=t;
    this.lastLevel=follow(this.lastLevel,level,dt,5);
    const attention=pulse(t,this.glance,1.12);
    this.gazeX=follow(this.gazeX,attention*this.glanceX,dt,23);
    this.gazeY=follow(this.gazeY,attention*this.glanceY,dt,22);
    const nod=pulse(t,this.accent,.49)-.33*pulse(t,this.accent+.45,.41);
    this.breathPhase+=dt*(mode==='speak'?1.31:1.04);
    const breath=Math.sin(this.breathPhase),p=this.pose,k=reduced?.10:1;
    const lid=pulse(t,this.blink,.19);
    return {x:k*(p.shift+1.6*this.gazeX),y:k*(p.chin+3.5*nod-1.4*breath),
      yaw:k*(p.yaw+.026*this.gazeX),pitch:k*(p.pitch+.06*nod),roll:k*p.roll,advance:k*p.depth,
      bodyTilt:k*p.shoulder,lift:k*(2.5*breath+.9*nod),expand:k*(.005*breath+p.depth*.27),
      blink:reduced?0:lid,gazeX:k*this.gazeX,gazeY:k*this.gazeY};
  }
}

// Each target specifies duration, aperture, rounding, spreading, lip seal and lip-to-tooth contact.
const targets={
 A:[.107,.84,.04,.16,0,0],E:[.092,.45,.04,.65,0,0],I:[.085,.25,0,.92,0,0],
 O:[.108,.58,.86,0,0,0],U:[.091,.23,1,0,0,0],M:[.070,.015,0,.04,.99,0],
 F:[.077,.095,.03,.35,0,.88],S:[.069,.13,.06,.55,0,.15],
 T:[.060,.24,.05,.22,0,0],REST:[.13,0,0,0,1,0]
};
function phonetics(token){
  if(/^[.,!?;:…]$/.test(token))return [token===','?'comma':'stop'];
  let w=token.toLowerCase().replace(/œ/g,'oe').replace(/[’'-]/g,'');
  if(w.length>2)w=w.replace(/(?:ent$|es?$)/,m=>m==='ent'&&w.length<6?m:'').replace(/([aeiouéèêûon])(?:s|t|d|x)$/,'$1');
  const groups=w.match(/eaux?|euil|oeu|eu|ou|oi|au|ai|ei|an|en|on|in|un|gn|qu|ch|ph|[\p{L}\d]/gu)||[];
  const result=[];
  for(const g of groups){
    let shape='T';
    if(/^(m|b|p)$/.test(g))shape='M';
    else if(/^(f|v|ph)$/.test(g))shape='F';
    else if(/^(ou|u|û|eu|oeu|euil)$/.test(g))shape='U';
    else if(/^(o|ô|on|au|eau|eaux)$/.test(g))shape='O';
    else if(/^(i|î|ï|y)$/.test(g))shape='I';
    else if(/^(a|à|â|an|en|oi)$/.test(g))shape='A';
    else if(/^(e|é|è|ê|ë|ai|ei|in|un)$/.test(g))shape='E';
    else if(/^(s|ss|z|ch|j|ç|x)$/.test(g))shape='S';
    if(result.at(-1)!==shape)result.push(shape);
  }
  return result.length?result:['T'];
}
class SpeechScore{
  constructor(){this.reset()}
  reset(){this.tokens=[];this.index=0;this.offset=0;this.lastAppend=0;this.shape=[0,0,0,1,0];this.lastSound=-100;this.rhythmTime=0}
  set(text,t){
    const words=text.match(/[\p{L}\d]+(?:[’'-][\p{L}\d]+)*|[.,!?;:…]/gu)||[];
    let same=0;
    while(same<this.tokens.length&&same<words.length&&this.tokens[same].word===words[same])same++;
    if(same===this.tokens.length&&same===words.length)return;
    const tail=words.slice(same).map(word=>{
      const phones=phonetics(word).map(x=>{
        if(x==='stop'||x==='comma')return {shape:targets.REST,duration:x==='stop'?.24:.12};
        return {shape:targets[x],duration:targets[x][0]};
      });
      return {word,phones,duration:phones.reduce((s,p)=>s+p.duration,0)+.015};
    });
    this.tokens.splice(same,this.tokens.length-same,...tail);
    if(this.index>same){this.index=same;this.offset=0}
    this.lastAppend=t;
  }
  frame(t,dt,sound,voiceUI,tabPlaying=false){
    const hasAudio=!!sound,level=sound?.level||0;
    if(level>.033){this.lastSound=t}
    const audible=hasAudio&&t-this.lastSound<.085;
    const estimate=!hasAudio&&voiceUI&&this.index<this.tokens.length;
    const rhythmic=tabPlaying&&!hasAudio&&!estimate;
    const run=audible||estimate||rhythmic;
    if(run){
      this.offset+=dt;
      while(this.tokens[this.index]&&this.offset>=this.tokens[this.index].duration){
        this.offset-=this.tokens[this.index].duration;this.index++;
      }
      if(!this.tokens[this.index])this.offset=0;
    }
    const token=this.tokens[this.index];let aim=[0,0,0,1,0];
    if(run&&(token||hasAudio)){
      let blend;
      if(token){
        let at=this.offset,i=0;
        while(i<token.phones.length-1&&at>=token.phones[i].duration)at-=token.phones[i++].duration;
        const ph=token.phones[i],next=token.phones[i+1]?.shape||this.tokens[this.index+1]?.phones[0].shape||targets.REST;
        const mix=ease((at/ph.duration-.55)/.50)*.68;
        blend=ph.shape.slice(1).map((v,n)=>v+(next[n+1]-v)*mix);
      }
      if(hasAudio){
        // The spectral colour of a deep voice is not by itself a rounded vowel.
        const energy=clamp((level-.014)/.87);
        const aperture=clamp(Math.pow(energy,.80)*(.70+.20*sound.formant)*(1-.42*sound.hiss));
        aim=blend?[clamp((aperture*.50+blend[0]*Math.sqrt(level)*.55)*(1-.83*blend[3])*(1-.55*blend[4])),
          clamp(.85*blend[1]+.15*sound.round),clamp(.65*blend[2]+.35*sound.spread),blend[3]*.87,blend[4]*.81]
         :[aperture,.38*sound.round,.57*sound.spread,clamp((.10-level)*8),sound.hiss*.48];
      }else aim=blend;
    }
    if(rhythmic){
      // No audio samples or words are exposed. A soft syllabic motion follows
      // the browser's sound indicator and is explicitly labelled as estimated.
      this.rhythmTime+=dt;
      const phase=this.rhythmTime;
      const syllable=(1-Math.cos(phase*24+1.6*Math.sin(phase*3.1)))/2;
      const phrase=.58+.42*Math.cos(phase*2.7);
      aim=[.04+.56*syllable*phrase,.07,.17,.48*(1-syllable),0];
    }else this.rhythmTime=0;
    for(let i=0;i<5;i++){
      const target=aim[i];const speed=!run?52:i===0?(target>this.shape[i]?22:28):i===3?36:20;
      this.shape[i]=follow(this.shape[i],target,dt,speed);
    }
    return {jaw:this.shape[0],round:this.shape[1],spread:this.shape[2],seal:this.shape[3],bite:this.shape[4],speaking:run,
            rhythmic,estimated:estimate||rhythmic,level:hasAudio?level:this.shape[0],index:this.index};
  }
}

// A single high-resolution material is resampled at the final display density.
// The upper and lower edges move independently. Teeth occupy their own strip inside the aperture.
class Articulation{
  constructor(image,makeCanvas){
    const source=makeCanvas(image.width,image.height);
    const sc=source.getContext('2d',{willReadFrequently:true});sc.drawImage(image,0,0);
    this.texture=sc.getImageData(0,0,image.width,image.height).data;
    this.width=image.width;this.height=image.height;this.canvas=makeCanvas(1,1);
    this.ctx=this.canvas.getContext('2d');this.key='';this.buffer=null;
  }
  draw(ctx,s,scale){
    const centre=260,mean=275;
    // Keep the commissures anchored. Rounded vowels are distinguished primarily
    // by their opening, with only a small lateral change that preserves the lip line.
    const active=clamp(s.jaw*5);
    const half=43.2*(1+.053*s.spread*active-.037*s.round*active);
    const skew=1.7*(s.asymmetry||0);
    const ly=mean-(4+skew)*(s.smile||0),ry=mean+.35*active-(5.5-skew)*(s.smile||0);
    const upperMid=279.5-2.0*s.jaw+.75*s.bite-.9*(s.press||0);
    const gap=.25+19.5*s.jaw*(1-.82*s.seal)*(1-.31*s.bite);
    const lipThickness=6.1+.63*s.seal-.25*s.bite+1.35*(s.press||0);
    // Work in a tight box; edges of the patch are below visible alpha.
    const x0=centre-half*1.35,x1=centre+half*1.35;
    const y0=Math.min(ly,ry,upperMid)-22,y1=Math.max(ly,ry,upperMid+gap)+23;
    const density=clamp(scale,.85,3.8);
    const w=clamp(Math.ceil((x1-x0)*density),64,600),h=clamp(Math.ceil((y1-y0)*density),36,330);
    // Capacity changes only when the viewport changes, never with each syllable.
    const allocW=Math.ceil(160*density),allocH=Math.ceil(105*density);
    if(!this.buffer||this.canvas.width!==allocW||this.canvas.height!==allocH){
      this.canvas.width=allocW;this.canvas.height=allocH;
      this.buffer=this.ctx.createImageData(allocW,allocH);this.key='';
    }
    const px=Math.min(w,allocW),py=Math.min(h,allocH);
    const key=[px,py,half,ly,ry,upperMid,gap,lipThickness,s.bite].map(x=>Math.round(x*48)).join('/');
    if(this.key!==key){
      this.key=key;
      const out=this.buffer.data,source=this.texture,tw=this.width;
      const stepX=(x1-x0)/px,stepY=(y1-y0)/py;
      for(let x=0;x<px;x++){
        const u=(x0+(x+.5)*stepX-centre)/half,abs=Math.abs(u),arc=Math.max(0,1-u*u);
        const bell=Math.pow(arc,.79),line=(ly+ry)*.5+(ry-ly)*clamp(u,-1,1)*.5;
        const top=line+(upperMid-mean)*bell,lower=top+gap*bell;
        // Source coordinates are measured on Charlie's actual lip and tooth outlines.
        const sx=clamp(345+209*u,0,tw-2);
        const ix=Math.floor(sx),fx=sx-ix;
        const sourceTop=157-28*Math.pow(arc,1.3);
        const sourceBase=157+121*Math.pow(arc,.84);
        const dstGap=lower-top,srcGap=sourceBase-sourceTop;
        const toothSrc=Math.min(38*arc,srcGap*.55);
        const toothDst=Math.min(dstGap*(.30+.24*s.bite),toothSrc/5.7);
        const edgeX=ease((1.33-abs)/.26);
        for(let y=0;y<py;y++){
          const worldY=y0+(y+.5)*stepY;
          const i=4*(y*allocW+x);
          let sy,opacity=edgeX;
          if(worldY<=top){
            const d=worldY-top;sy=sourceTop-1.6+d*lipThickness;
            opacity*=ease((d+21)/7.6);
          }else if(worldY>=lower){
            const d=worldY-lower;sy=sourceBase+2.6+d*(5.6+s.bite*1.3);
            opacity*=ease((22-d)/8.5);
          }else{
            const d=worldY-top;
            if(d<=toothDst)sy=sourceTop+d/Math.max(.001,toothDst)*toothSrc;
            else sy=sourceTop+toothSrc+(d-toothDst)/Math.max(.001,dstGap-toothDst)*(srcGap-toothSrc);
          }
          if(opacity<.003){out[i+3]=0;continue}
          sy=clamp(sy,0,this.height-2);const iy=Math.floor(sy),fy=sy-iy;
          const j=4*(iy*tw+ix),j2=j+4*tw;
          const w00=(1-fx)*(1-fy),w01=fx*(1-fy),w10=(1-fx)*fy,w11=fx*fy;
          for(let c=0;c<3;c++)out[i+c]=source[j+c]*w00+source[j+4+c]*w01+source[j2+c]*w10+source[j2+4+c]*w11;
          out[i+3]=opacity*255;
        }
      }
      this.ctx.putImageData(this.buffer,0,0,0,0,px,py);
    }
    ctx.drawImage(this.canvas,0,0,px,py,x0,y0,x1-x0,y1-y0);
  }
}
function portraitRig(a,rise=0){
  const zoom=1+.28*clamp(rise);
  const shoulders=509-clamp(a.lift*.46,-3,5);
  // A nod can hide part of the neck. Never uncover more neck when looking up.
  const tuck=clamp(a.y+.19*a.lift,0,94);
  const chin=shoulders-163+78*(1-1/zoom)+tuck;
  return {zoom,shoulders,chin};
}
class Avatar{
  constructor(canvas,images,makeCanvas){
    this.canvas=canvas;this.images=images;this.ctx=canvas.getContext('2d',{alpha:false});
    this.makeCanvas=makeCanvas;
    this.mouth=new Articulation(images.articulation,makeCanvas);
  }
  draw(a,s,r=null,f=null,scene=null){
    const life=globalThis.CharlieLife291;
    const reading=globalThis.CharlieReading291;
    const thinking=globalThis.CharlieThinking291;
    if(r)f=null;
    const expression=scene?.behavior;
    if(f&&expression)f=globalThis.CharlieBehavior291.eyes(f,expression);
    if(f){
      a=thinking.pose(a,f);
      if(!s.speaking)s={...s,smile:f.smile};
    }
    if(r){
      this.book??=new reading.Book(this.makeCanvas);
      a=reading.pose(a,r);
      if(!s.speaking)s={...s,smile:r.smile*r.focus};
    }
    if(scene)({a,s}=life.pose(a,s,scene));
    const w=this.canvas.width,h=this.canvas.height,scale=h/551;
    const effects=globalThis.CharlieMoments291;
    const rise=scene?.kind==='peek'?scene.fx*scene.room:0;
    const extra=rise&&this.crown?Math.ceil(h*.34):0;
    // Render one continuous image, splitting the transparent overhang only at
    // presentation. No additional hit target, resize or page layout changes.
    if(this.crown)this.crown.hidden=!extra;
    if(extra&&(!this.stage||this.stage.width!==w||this.stage.height!==h+extra)){
      this.stage=this.makeCanvas(w,h+extra);
      this.crown.width=w;this.crown.height=extra;
    }
    const c=extra?this.stage.getContext('2d'):this.ctx;
    if(extra){c.clearRect(0,0,w,h+extra);c.save();c.translate(0,extra)}
    const double=scene?.kind==='double'?scene.fx:0;
    if(double&&(!this.twin||this.twin.width!==w||this.twin.height!==h))this.twin=this.makeCanvas(w,h);
    if(double){
      const ctx=this.twin.getContext('2d');ctx.clearRect(0,0,w,h);
      this.drawPerson(ctx,a,s,r,f,scene,scale,w,h,life,reading,thinking,0);
    }
    if(this.lastWidth!==w||this.lastHeight!==h){
      this.lastWidth=w;this.lastHeight=h;
      this.bg=c.createRadialGradient(w*.52,h*.43,0,w*.5,h*.45,w*.72);
      this.bg.addColorStop(0,'#2a454c');this.bg.addColorStop(.59,'#142a31');this.bg.addColorStop(1,'#0a1a22');
    }
    c.fillStyle=this.bg;c.fillRect(0,0,w,h);
    if(scene&&!scene.reduced){
      c.save();c.translate(w/2-256*scale,h-504*scale);c.scale(scale,scale);
      effects.behind(c,scene);c.restore();
    }
    if(double){
      const size=1-.36*double;
      for(const d of [-1,1]){
        c.save();c.translate(w*(.5+.205*d*double),h);
        if(d>0)c.globalAlpha=double;
        c.scale(-d*size,size);
        c.drawImage(this.twin,-w/2,-h);c.restore();
      }
    }else this.drawPerson(c,a,s,r,f,scene,scale,w,h,life,reading,thinking,rise);
    if(extra){
      c.restore();
      const top=this.crown.getContext('2d');
      top.clearRect(0,0,w,extra);top.drawImage(this.stage,0,0);
      this.ctx.drawImage(this.stage,0,-extra);
    }
  }
  drawLids(c,blink,r){
    if(blink<=.01)return;
    const n=Math.round(clamp(blink)*15);
    c.globalAlpha=r?ease((blink-.20*r.focus)/.32):ease(blink/.24);
    c.drawImage(this.images.lids,n%4*197,Math.floor(n/4)*81,197,81,157,129,197,81);
    c.globalAlpha=1;
  }
  drawPerson(c,a,s,r,f,scene,scale,w,h,life,reading,thinking,rise){
    c.save();c.translate(w/2-256*scale,h-504*scale);c.scale(scale,scale);
    if(r)this.book.light(c,r);
    // Approach the viewer with one uniform projection for the entire bust.
    // The collar and chin travel together, even when the head clears the frame.
    const rig=portraitRig(a,rise);
    c.save();
    c.translate(256,509);c.scale(rig.zoom,rig.zoom);c.translate(-256,-509);
    c.save();c.translate(256+a.x*.52,rig.shoulders);c.rotate(a.bodyTilt);
    c.scale(1.12+a.expand,1.04);c.drawImage(this.images.body,-256,-248,512,253);
    if(scene)life.collar(c,scene);
    c.restore();
    // One transform from the original textures to the display. No strip seams, no small intermediate head canvas.
    c.save();c.translate(258+a.x+a.yaw*30,rig.chin);
    c.rotate(a.roll);c.transform((1+a.advance)*Math.cos(a.yaw*.82),a.pitch*.057,-a.yaw*.041,1+a.advance+a.pitch*.035,0,0);
    c.translate(-258,-346);
    // At rest use the entire face. When the jaw opens, overlap the two
    // clipped regions so a tilted head never shows an antialiasing seam.
    c.save();
    if(s.jaw>.001){
      c.save();c.beginPath();c.rect(95,0,325,230);c.clip();c.drawImage(this.images.neutral,102,2);c.restore();
      c.beginPath();c.rect(95,226,325,148);c.clip();
      c.translate(0,227);c.scale(1,1+s.jaw*.040);c.translate(0,-227);
    }
    c.drawImage(this.images.neutral,102,2);
    this.mouth.draw(c,s,scale*rig.zoom*(1+a.advance));c.restore();
    const b=scene?.behavior;
    const expression=r?null:f||(b?globalThis.CharlieBehavior291.eyes(null,b):null);
    const glance=Math.max(Math.abs(a.gazeX),Math.abs(a.gazeY));
    if(!expression&&glance>.025){
      const ix=Math.abs(a.gazeX)<.18?1:a.gazeX<0?0:2;
      const iy=Math.abs(a.gazeY)<.18?1:a.gazeY<0?0:2;
      c.globalAlpha=clamp(glance*.86);
      c.drawImage(this.images.gaze,ix*179,iy*48,179,48,169,153,179,48);c.globalAlpha=1;
    }
    if(r)reading.eyes(c,this.images.neutral,r);
    if(expression){
      const eyes=expression;
      // Blend the whole eye as one layer. Fading the white and the iris
      // separately would wash out the pupils at both ends of the transition.
      if(eyes.focus>=1)reading.eyes(c,this.images.neutral,eyes);
      else if(eyes.focus>0){
        this.eyeLayer??=this.makeCanvas(420,180);
        const layer=this.eyeLayer.getContext('2d');
        layer.clearRect(0,0,420,180);
        layer.save();layer.scale(2,2);layer.translate(-154,-118);
        reading.eyes(layer,this.images.neutral,{...eyes,focus:1});
        layer.restore();
        c.save();c.globalAlpha=eyes.focus;c.drawImage(this.eyeLayer,154,118,210,90);c.restore();
      }
      if(f)thinking.lights(c,f,scene?.season?.gold);
    }
    const seasonalEyes=globalThis.CharlieSeasons294?.eyes(scene?.season);
    if(seasonalEyes)reading.eyes(c,this.images.neutral,seasonalEyes);
    if(scene?.kind==='dust'){
      reading.eyes(c,this.images.neutral,{focus:scene.fx,gaze:1,down:.69,thought:0,smile:0,up:0,frown:0,cross:true});
    }
    if(b?.left||b?.right){
      for(const right of [false,true]){
        c.save();c.beginPath();c.rect(right?258:154,128,104,84);c.clip();
        this.drawLids(c,Math.max(a.blink,right?b.right:b.left),r);c.restore();
      }
    }else if(a.blink>.01)this.drawLids(c,a.blink,r);
    if(b?.puff>.01&&!s.speaking){
      // A small change in cheek highlights, no change to the face contour.
      c.save();c.globalAlpha=.16*b.puff;
      for(const x of [190,324]){
        const light=c.createRadialGradient(x,247,0,x,247,31);
        light.addColorStop(0,'#defaff');light.addColorStop(1,'#defaff00');
        c.fillStyle=light;c.fillRect(x-31,216,62,62);
      }
      c.restore();
    }
    if(scene)life.face(c,scene);
    if(scene?.season)globalThis.CharlieSeasons294.head(c,scene.season);
    c.restore();c.restore();
    if(r)this.book.draw(c,r);
    else if(scene?.lowering&&this.book)this.book.draw(c,scene.lowering);
    if(scene)life.foreground(c,scene);
    if(scene?.season)globalThis.CharlieSeasons294.front(c,scene.season);
    c.restore();
  }
}

const normalise=s=>s.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
// The tab's audible flag can outlast the actual sound by several seconds.
// Once we have measured a burst, do not replay its tail as estimated speech.
// Re-arm on a new burst or a prolonged loss of usable samples. The original
// audio measurements always reach the mouth, including during this interval.
class TabPlayback{
  constructor(){this.lastLevel=-Infinity;this.media=false;this.ended=false;this.measured=false;this.lastSample=-Infinity}
  transport(playing){
    this.media=playing;this.ended=!playing;this.measured=false;
    this.lastLevel=-Infinity;
  }
  sample(t,level){
    this.lastSample=t;
    if(level>.033){this.lastLevel=t;this.measured=true;this.ended=false}
  }
  // An explicit player event outranks the lagging browser speaker icon.
  // Never synthesize a second ending while the measured player pauses.
  estimate(playing){
    return !this.ended && (this.media ? !this.measured : playing);
  }
  update(t,playing){
    if(!playing){
      this.ended=false;
      if(!this.media)this.measured=false;
      this.lastLevel=-Infinity;
      return false;
    }
    return !this.ended&&t-this.lastLevel>=3&&!(this.measured&&t-this.lastSample<.18);
  }
}

class Conversation{
  constructor(){
    this.score=new SpeechScore();
    this.lastReal=-Infinity;
    this.close();
  }
  receive(role,id,text,t,voice=true){
    if(role==='user'){this.close();return}
    if(this.answerId!==id){
      // A server-assigned message ID can arrive *after* the audio. Keep
      // evidence of actual playback for this turn through that change of ID.
      const measured=this.hadVoice&&t-this.lastReal<3;
      const played=this.hadPlayback&&t-this.lastPlaying<3;
      this.close();this.changed=t;
      this.hadVoice=measured;this.hadPlayback=played;
    }
    this.answerId=id;this.voiceText=voice;this.score.set(text,t);
  }
  frame(t,dt,input,voiceUI,tabPlaying=false){
    // Speech detection must not depend on the thinking animation. The tab
    // can be audible even when a capture stream delivers only zeroes.
    if(input?.level>.033){this.lastReal=t;this.hadVoice=true}
    const recent=t-this.lastReal<(input?1.2:.85);
    const estimate=tabPlaying&&!recent;
    if(tabPlaying){this.hadPlayback=true;this.lastPlaying=t}
    const captions=voiceUI&&this.voiceText&&!this.hadVoice&&!this.hadPlayback;
    const stale=captions&&!recent&&t-this.changed>.45;
    return this.score.frame(t,dt,estimate||stale?null:input,captions||estimate,estimate);
  }
  endPlayback(){
    this.endCaption();this.hadPlayback=true;
    this.score.lastSound=this.lastReal=this.lastPlaying=-Infinity;
    this.score.rhythmTime=0;
    this.score.index=this.score.tokens.length;this.score.offset=0;
  }
  endCaption(){this.voiceText=false}
  close(){
    this.score.reset();this.answerId=null;this.changed=0;
    this.hadVoice=false;this.hadPlayback=false;this.voiceText=false;
  }
}


  const sourceNames=['neutral','body','lids','gaze','articulation'];
  let assetPromise=null;
  const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  function binAssets(){
    if(!assetPromise){
      assetPromise=Promise.all(sourceNames.map(async name=>{
        const url=chrome.runtime.getURL('assets/'+name+'.webp');
        const result=await fetch(url);if(!result.ok)throw Error('Asset '+name);
        return [name,await createImageBitmap(await result.blob())];
      })).then(Object.fromEntries).catch(e=>{assetPromise=null;throw e});
    }
    return assetPromise;
  }

globalThis.CharliePerformance291=Object.freeze({portraitRig,Avatar,Conversation,TabPlayback,Presence,clamp,normalise,makeCanvas,binAssets});
})();
