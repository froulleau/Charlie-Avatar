(() => {
'use strict';
if(globalThis.CharlieMoments280)return;
const regular=['butterfly','clean','document','battery','heart','collar','dust','fly','sneeze',
  'glitch','fog','coffee','crossword','chess','aquarium','behind','cube','edge','tap','nose','peek'];
const rare=['visitor','star','hair','blue','volume','double'];
const daily=(date,random)=>{
  const h=date.getHours(),d=date.getDate(),m=date.getMonth()+1;
  if(m===12&&(d===24||d===25))return 'hat';
  if(m===4&&d===1)return 'fish';
  if(date.getDay()===5&&h>=17&&h<22)return 'shades';
  if(h<6||h>=22)return 'moon';
  if(h<12)return 'coffee';
  if(h<14)return 'lunch';
  return random()<.5?'stretch':'focus';
};
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>(x=clamp(x),x*x*(3-2*x));
const wave=(x,start,duration)=>sin(Math.PI*clamp((x-start)/duration))**2;
const windowed=(x,a,b,d)=>ease((x-a)/d)*ease((b-x)/d);
const teal='#59f4dc',ice='#edffff',navy='#0a2233',gold='#ffca75';
const path=(c,p,color,w=0)=>{
  const shape=new Path2D(p);
  if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke(shape)}
  else{c.fillStyle=color;c.fill(shape)}
};
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function box(c,x,y,w,h,r,border,color){
  c.beginPath();c.roundRect(x,y,w,h,r);
  c.fillStyle=color;c.fill();
  if(border){c.strokeStyle=border;c.lineWidth=3;c.stroke()}
}
function light(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');dot(c,x,y,r,g);
}
function star(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  path(c,'M-1 0Q0 -.12 0 -1Q.1 0 1 0Q0 .1 0 1Q-.1 0 -1 0',ice);c.restore();
}
function lettering(c,text,x,y,size,color){
  c.font='bold '+size+'px Arial, sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(text,x,y);
}
const flyX=u=>245+175*sin(u*13),flyY=u=>139+97*cos(u*18);
const sneeze=u=>wave(u,.445,.11);
const sip=u=>windowed(u,.16,.84,.24);
const hit=u=>wave(u,.29,.07)+wave(u,.42,.07);
function act(a,s,v){
  const {kind:k,u,fx:f,t,side:d,work}=v;
  a.x-=19*v.shoveX;a.y-=14*v.shoveY;a.roll+=.11*v.shoveX;
  a.lift+=16*v.squeeze;a.advance-=.095*v.squeeze;a.pitch+=.15*v.squeeze;
  if(work>0){
    const scan=windowed(work%16,3,9,1.3);
    a.yaw+=.15*scan;a.roll+=.05*scan;
    a.pitch-=.065*wave(work%16,9,5);
  }
  if(v.night&&!k&&v.age<7)a.blink=Math.max(a.blink,.55*wave(v.age,1.3,1.5));
  if(!f)return {a,s};
  function gaze(x,y){
    a.gazeX+=(x-a.gazeX)*f;a.gazeY+=(y-a.gazeY)*f;
    a.yaw+=(x*.16-a.yaw)*f;
  }
  function smile(){if(!s.speaking)s={...s,smile:Math.max(s.smile||0,.9*f)}}
  switch(k){
    case 'peek':
      gaze(d*.92,.28+.36*sin(u*18));a.x+=d*32*f;a.roll+=d*.1*f;
      a.advance+=.124*f*v.room;a.pitch+=.075*f;smile();break;
    case 'edge':
      gaze(-d,.22);a.x+=d*89*f;a.roll+=d*.16*f;a.bodyTilt+=d*.08*f;a.y+=19*f;break;
    case 'double':gaze(1,-.05);a.roll+=.056*f;smile();break;
    case 'nose':case 'tap':
      gaze(0,.1);a.roll+=.06*f;a.y+=f*(k==='nose'?93:26);a.advance+=f*(k==='nose'?.43:.1);
      a.y-=hit(u)*7;smile();break;
    case 'behind':gaze(d,.06);a.yaw+=.44*d*f;a.bodyTilt+=.085*d*f;a.x+=35*d*f;a.roll+=.08*d*f;break;
    case 'dust':gaze(0,.65);a.pitch+=.1*f;a.roll+=.062*sin(u*14)*f;break;
    case 'hair':case 'hat':gaze(.35,-1);a.y+=f*(k==='hat'?69:36);a.advance-=.106*f;break;
    case 'sneeze':{
      const k=sneeze(u),b=wave(u,.13,.36);
      gaze(0,0);a.y+=39*k-11*b;a.blink=Math.max(a.blink,k,.7*b);
      a.pitch+=.24*k-.17*b;a.lift+=11*b;a.roll-=.091*k;
      if(!s.speaking)s={...s,jaw:.57*b+.21*k,seal:1-b,round:.18};
      break;
    }
    case 'glitch':case 'blue':gaze(-.7,.32);a.roll+=.14*f*sin(u*10);a.blink=Math.max(a.blink,wave(u,.64,.06));break;
    case 'fly':gaze((flyX(u)-256)/170,(flyY(u)-149)/111);a.roll+=.087*sin(13*u)*f;break;
    case 'visitor':gaze(2*u-1,-.23);a.roll+=.076*f;break;
    case 'star':case 'moon':gaze(-.84,-.88);a.pitch-=.085*f;break;
    case 'coffee':gaze(0,.65);a.blink=Math.max(a.blink,wave(u,.07,.17));a.pitch-=.119*sip(u);a.y-=9*sip(u);a.blink=Math.max(a.blink,wave(u,.4,.21));break;
    case 'stretch':a.expand+=.061*f;a.lift+=19*f;a.roll+=.19*sin(u*tau)*f;a.blink=Math.max(a.blink,.91*f);a.pitch-=.17*f;break;
    case 'fog':gaze(0,.35);a.roll+=.09*f*cos(t*2);break;
    case 'shades':case 'fish':smile();a.roll+=.078*f;break;
    case 'aquarium':case 'crossword':case 'chess':case 'volume':case 'lunch':case 'cube':case 'focus':
      gaze(.55*sin(u*11),.93);a.pitch+=.117*f;a.y-=13*f;a.roll+=.064*sin(u*9)*f;break;
  }
  return {a,s};
}
function behind(c,v){
  if(v.night){
    c.fillStyle='#06132aac';c.fillRect(-20,-48,552,552);
    for(let i=0;i<15;i++)dot(c,15+(i*317)%502,(151*i)%190,1.4,'#afe7fd88');
  }
  const {kind:k,u,fx:f}=v;
  if(!f)return;
  c.save();c.globalAlpha=f;
  if(k==='star'){
    c.translate(-30+625*u,-32+169*u);c.rotate(.27);
    const g=c.createLinearGradient(-177,0,0,0);
    g.addColorStop(0,'#2eaaff00');g.addColorStop(1,ice);
    path(c,'M-177 0L0 -5V5Z',g);light(c,0,0,29,'#80cfffde');star(c,0,0,16);
  }
  if(k==='visitor'){
    c.translate(600*u-44,118+10*sin(15*u));c.rotate(.12*sin(11*u));
    light(c,0,45,33,'#79efffe0');path(c,'M-15 28Q0 91 15 28',teal);
    box(c,-28,-5,56,40,18,navy,ice);
    box(c,-48,-59,96,63,28,ice,'#bcdde6');box(c,-39,-51,78,43,20,null,navy);
    for(const d of [-1,1]){dot(c,17*d,-30,6,teal);dot(c,34*d,15,8,ice)}
    path(c,'M0 -59V-74',ice,3);dot(c,0,-76,6,gold);
  }
  c.restore();
}
function vapor(c,x,y,t,n=3){
  for(let i=0;i<n;i++){
    const p=(t*.46+i/n)%1;
    c.save();c.translate(x+sin(i*21)*13,y-48*p);c.globalAlpha*=sin(p*Math.PI)*.74;
    c.scale(.72+.55*p,.75+p*.6);
    path(c,'M0 0C22 -16 -22 -23 2 -44','#daffffae',4+5*p);c.restore();
  }
}
function mask(c,v){
  const {kind:k,u,fx:f,t,work}=v;
  if(work>0){
    c.save();
    c.globalAlpha=.68*windowed(work%11,0,6,.86);
    for(const x of [205,311]){
      c.save();c.translate(x,176);
      c.beginPath();c.ellipse(0,0,17,10,0,0,tau);c.clip();
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        c.fillStyle=(j+i)%2?teal:ice;
        c.fillRect(-15+i*8,-11+(j*6+work*12+i*3)%24,3+((j+i)%3),2);
      }
      c.restore();
    }
    c.restore();
    if(work>55){
      c.save();c.globalAlpha=.66*windowed((work-55)%90,0,6,1);
      for(const d of [-1,1])vapor(c,258+d*133,117,t);
      c.restore();
    }
  }
  if(v.merge){
    c.save();c.globalAlpha=v.merge;
    for(let i=0;i<3;i++){
      const dx=(i-1)*63*(1-v.merge),y=73+12*cos(i*2+t*3)*(1-v.merge);
      light(c,258+dx,y,24,'#47ebff9c');dot(c,258+dx,y,5,ice);
    }
    c.restore();
  }
  if(!f)return;
  c.save();c.globalAlpha=f;
  if(k==='dust'){
    c.translate(258+55*(1-f),235-169*(1-f));c.rotate(u*14);
    dot(c,0,0,7,'#604633');star(c,-3,-5,6);
    for(let i=0;i<5;i++){c.rotate(tau/5);path(c,'M0 0L4 -11',gold,2.4)}
  }else if(k==='sneeze'){
    c.globalAlpha*=wave(u,.46,.24);
    for(const d of [-1,1])light(c,258+d*131,161,64,'#51ffffcf');
    star(c,258,33,24);
  }else if(k==='hair'){
    path(c,'M256 9Q257 -49 285 -35C308 -20 277 -9 273 -24Q280 -59 303 -54','#071929',9);
    path(c,'M256 9Q257 -49 285 -35C308 -20 277 -9 273 -24Q280 -59 303 -54',gold,4);
  }else if(k==='fog'){
    for(const x of [201,317]){
      c.save();c.globalAlpha*=wave(u,.08,.84);
      light(c,x,183,46,'#efffff');light(c,x-12,182,32,'#efffff');
      for(let j=0;j<10;j++)dot(c,x-27+j*6,174+sin(11*j)*10+u*13,1+j%3,'#ffffffcd');
      c.restore();
    }
  }else if(k==='shades'){
    path(c,'M140 154H377V167H142Z',navy);
    for(const x of [200,317]){
      const g=c.createLinearGradient(0,154,0,212);g.addColorStop(0,'#0b1123');g.addColorStop(.64,'#064861');g.addColorStop(1,'#29e6ec');
      box(c,x-50,151,100,65,21,'#041629',g);
      path(c,'M'+(x-28)+' 187l21 -24m-3 25l19 -23','#98fbff95',5);
    }
  }else if(k==='hat'){
    path(c,'M136 65Q160 -96 310 -93Q416 -96 435 40L357 -5L384 61Z','#ce3546');
    path(c,'M169 23Q217 -74 324 -72','#fa6266',12);
    box(c,128,35,265,54,24,'#cfdeec',ice);dot(c,437,45,31,ice);
  }else if(k==='nose'){
    light(c,258,233,29,'#f1ffffbd');
    path(c,'M241 230q18 -10 32 -1','#eaffff99',3.3);
  }
  c.restore();
}
function cup(c,v){
  const k=sip(v.u);
  c.translate(255+63*(1-k),405-93*k);
  c.rotate(-.08-.12*k);
  vapor(c,-8,-65,v.t);
  path(c,'M48 -37C146 -62 132 28 54 32',ice,17);
  const g=c.createLinearGradient(-74,0,74,0);
  for(const [x,color] of [[0,'#7494ad'],[.27,'#f5fff9'],[.72,'#e1f4fb'],[1,'#6998a7']])g.addColorStop(x,color);
  path(c,'M-79 -59H79L65 47Q64 68 42 69H-42Q-63 68 -66 47Z',g);
  c.beginPath();c.ellipse(0,-59,79,10+6*(1-k),0,0,tau);c.fillStyle='#653a21';c.fill();c.strokeStyle=ice;c.lineWidth=5;c.stroke();
  lettering(c,'I',-21,-4,30,navy);
  path(c,'M11 -4L-4 -19C-10 -31 4 -39 11 -28C22 -40 34 -30 27 -19Z','#ed474c');
  lettering(c,'TIBCO',0,36,32,navy);
}
function fish(c,x,y,size,dir,t){
  c.save();c.translate(x,y);c.scale(size*dir,size);c.rotate(.11*sin(t*4));
  c.save();c.scale(.7+.24*sin(9*t),1);
  path(c,'M-15 0L-62 -24Q-43 0 -62 23Z','#ff9156');c.restore();
  path(c,'M-32 0Q-5 -43 38 0Q0 41 -32 0',gold);
  path(c,'M6 -14Q1 0 7 15',ice,8);dot(c,21,-4,4,navy);c.restore();
}
function tank(c,v){
  const t=v.t;
  box(c,-158,-60,316,132,22,'#95fffc','#07475ce6');
  c.save();c.clip();light(c,0,-66,164,'#38d5e0bb');
  for(let i=0;i<16;i++){
    const x=(i*83)%302-150;
    dot(c,x,71-(i*11+23*t)%136,2+i%4,'#cfffff91');
    path(c,'M'+x+' 80q-13 -21 '+(10*sin(t+i))+' '+(-12-i%4*10),'#60d7a3',6);
  }
  fish(c,100*sin(4*v.u-1.6),-10,.95,1,t);
  fish(c,93*cos(4*v.u),23,.66,-1,t);
  c.restore();
}
function game(c,v){
  const chess=v.kind==='chess';
  const n=chess?8:7,w=chess?21:24;
  c.rotate(-.05);c.scale(1.18,1);
  box(c,-96,-95,192,190,10,teal,navy);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=-84+w*i,y=-84+w*j;
    c.fillStyle=chess?((i+j)%2?'#307287':ice):((j*5+i*3)%11<3&&i!==3&&j!==3?'#1f4158':ice);
    c.fillRect(x,y,w-1,w-1);
    if(!chess&&i===3&&j<7*v.u)lettering(c,'CHARLIE'[j],x+11,y+20,21,navy);
  }
  if(chess){
    const go=ease((v.u-.27)*5),take=ease((v.u-.57)*5);
    for(const [x,y,col] of [[1,1,navy],[6,2,navy],[2,5,gold],[6,6,gold],[4,6-2*go,gold],[3+take,1+2*take,navy]]){
      c.save();c.translate(-73+x*w,-74+y*w);dot(c,0,-7,7,col);
      path(c,'M-10 9L0 -9L10 9Z',col);path(c,'M-9 10H9',col,4);c.restore();
    }
  }else{
    c.translate(0,-77+23*Math.min(6,Math.floor(v.u*7)));
    path(c,'M0 13L35 -36L46 -25Z','#ffac46');path(c,'M0 13L8 1L12 6Z',navy);
  }
}
// Rotate the actual outer slice of a projected 3 × 3 × 3 cube.
function puzzle(c,u){
  const faces=[],spin=ease((u-.24)*3.2)*Math.PI/2,turn=.44+u*.88;
  function project([x,y,z]){
    if(y<-.5)[x,z]=[x*cos(spin)-z*sin(spin),x*sin(spin)+z*cos(spin)];
    const X=x*cos(turn)-z*sin(turn),Z=x*sin(turn)+z*cos(turn);
    return [X*47,(y*.87-Z*.5)*47,Z*.87+y*.5];
  }
  const palette=['#fe6059','#f6f7f6','#49d9aa','#3480f5','#ffdc54','#ff9838'];
  for(let axis=0;axis<3;axis++)for(const d of [-1,1])for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const points=[];
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const p=[0,0,0];p[axis]=1.5*d;p[(axis+1)%3]=i+a*.49;p[(axis+2)%3]=j+b*.49;
      points.push(project(p));
    }
    const depth=points.reduce((s,p)=>s+p[2],0)/4;
    faces.push({depth,points,color:palette[(axis*2+(d>0?1:0)+(i===1?2:0)+(j===-1?1:0))%6]});
  }
  for(const {points,color} of faces.sort((a,b)=>a.depth-b.depth)){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=navy;c.lineWidth=4;c.stroke();
  }
}
function projection(c,f,k,t){
  c.save();c.globalAlpha*=f;
  c.translate(k==='focus'?256:437,k==='focus'?369:135);c.rotate(-.057);
  light(c,0,0,109,'#39ffee75');
  box(c,-60,-70,120,140,12,teal,'#06354fcd');
  for(let i=0;i<5;i++){
    c.fillStyle='#78f1da';c.fillRect(-42+i*18,41,12,-33-22*sin(i+t));
  }
  path(c,'M-43 -17L-23 -41L-4 -25L33 -52L42 -38',ice,4);
  for(let i=0;i<4;i++)dot(c,18*i-26,54,3,gold);
  c.restore();
}
function front(c,v){
  const {kind:k,t,u,fx:f,work}=v;
  if(work)projection(c,windowed(work%16,3,9,1.3),'work',t);
  if(!f)return;
  c.save();c.globalAlpha=f;
  if(k==='fly'){
    c.translate(flyX(u),flyY(u));c.rotate(sin(u*9));
    for(const d of [-1,1]){c.save();c.scale(d,1);c.rotate(.23*sin(t*53));path(c,'M2 0Q6 -27 19 -17Q24 -7 2 0','#c7ffffd4');c.restore()}
    dot(c,0,0,9,'#041020');dot(c,5,0,3,'#9bedd3');
  }
  if(k==='glitch'){
    c.globalAlpha*=.6*(wave(u,.22,.11)+wave(u,.37,.11));
    for(let i=0;i<15;i++){
      const x=93+63*sin(i*9+t*42),y=51+i*19;
      c.fillStyle=i%2?'#4edbec':'#e296fc';c.fillRect(x,y,130+110*cos(i*4+t*19),2+7*(i%2));
    }
  }
  if(k==='tap'){
    for(const start of [.325,.455]){
      const p=clamp((u-start)/.19);
      c.save();c.globalAlpha*=1-p;c.beginPath();c.arc(394,295,4+99*p,0,tau);c.strokeStyle='#cfffff';c.lineWidth=4;c.stroke();c.restore();
    }
    c.save();c.translate(417+(1-f)*187,327-32*hit(u));
    path(c,'M13 44L148 177','#536d85',58);
    path(c,'M13 44L148 177','#d4e4ed',45);
    path(c,'M17 37L119 140',teal,4);
    c.rotate(-.51);const r=1+.22*hit(u);c.scale(r,r);
    box(c,-33,-18,62,107,26,'#567381','#e1eef9');
    box(c,-31,-21,58,50,21,'#7898af',ice);dot(c,-2,7,10,navy);dot(c,-2,7,6,teal);
    c.restore();
  }
  if(k==='coffee')cup(c,v);
  if(k==='moon'){
    c.save();c.translate(65,49);light(c,0,0,74,'#b3ecff70');
    path(c,'M0 -39A40 40 0 1 0 40 14Q-14 17 0 -39',ice);
    star(c,33,-28,8);star(c,54,-8,6);c.restore();
  }
  if(k==='fish')fish(c,256+148*cos(u*tau),337+27*sin(10*u),1.6,sin(u*tau)>0?-1:1,t);
  if(k==='focus')projection(c,1,k,t);
  if(k==='blue'){
    c.save();c.globalAlpha*=windowed(u,.19,.61,.09);
    box(c,72,49,368,280,29,'#80e3fa','#1654b8');
    lettering(c,':)',256,183,88,ice);
    for(let j=0;j<7;j++)dot(c,173+j*28,251,8,j<15*(u-.16)?ice:'#91b8eb');
    c.restore();
  }
  c.translate(256,376+91*(1-f)+3*sin(2*t));
  if(k==='aquarium')tank(c,v);
  if(k==='chess'||k==='crossword')game(c,v);
  if(k==='cube')puzzle(c,u);
  if(k==='lunch'){
    c.rotate(.078*sin(8*u));
    for(let j=0;j<2;j++){
      c.save();c.translate(0,j*54);path(c,'M-115 0L-98 -23Q0 -57 98 -23L115 0Z','#fbd18a');
      path(c,'M-111 2H111','#ff925c',11);path(c,'M-107 14q15 -11 31 0t31 0t31 0t31 0t31 0t31 0t31 0','#9ada67',13);
      c.restore();
    }
    for(let i=-3;i<4;i++)dot(c,i*22,-18-8*cos(i*6),3,ice);
  }
  if(k==='volume'){
    c.rotate(-.07*sin(8*u));box(c,-175,-82,350,175,8,'#ffb330','#ffd044');
    path(c,'M-172 -82Q-66 -104 0 -80Q75 -104 172 -82',ice,7);
    box(c,-163,-49,326,113,0,null,'#132134');path(c,'M0 -80V88','#a76412',5);
    lettering(c,'Comment',-82,-5,25,ice);lettering(c,'supporter',-82,29,25,ice);
    lettering(c,'les humains',80,-6,25,ice);lettering(c,'TOME 2',80,35,28,gold);
  }
  c.restore();
}
globalThis.CharlieMoments280=Object.freeze({regular:Object.freeze(regular),rare:Object.freeze(rare),daily,act,behind,mask,front});
})();
