/* Charlie · Calendar and seasonal choreography. All times are sampled by Life.
   Local civil dates, no network, storage, timer or change to audio capture. */
(() => {
'use strict';
if(globalThis.CharlieSeasons294)return;
const pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos;
const ramp=(x,a,b)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
const pulse=(u,a,b,d)=>ramp(u,a,a+d)*(1-ramp(u,b-d,b));
const calendar=[
  ['christmas',1201,1226],['newyear',1231,102],['spring',320,430],
  ['summer',701,831],['halloween',1025,1031]
];
function theme(date){
  const day=100*(date.getMonth()+1)+date.getDate();
  return calendar.find(([,a,b])=>a<=b?day>=a&&day<=b:day>=a||day<=b)?.[0]||null;
}
// Open intervals between existing poses. Later breaks rotate the first three
// so someone who is typing frequently also gets to see the other surprises.
const windows=[[2,7.8],[8.2,15.7],[24,29.9],[39,48.6],[58.5,67.5]];
const first=['hat','flake','gift'];
function frame(date,t,age,{meeting,reduced,busy,talking,listen,cycle=0}={}){
  if(meeting||reduced||talking||listen)return null;
  const name=theme(date);
  if(!name)return null;
  const gold=name==='christmas'||name==='newyear';
  if(busy)return gold?{name,gold,lights:0}:null;
  const lights=pulse(age,.1,391,1.3);
  const scene={name,t,gold,lights,christmas:name==='christmas'};
  if(!scene.christmas||age<2||age>=67.5)return scene;
  const i=windows.findIndex(([a,b])=>age>=a&&age<b);
  if(i<0)return scene;
  const [a,b]=windows[i],u=(age-a)/(b-a);
  const action=i<3?first[(cycle+i)%3]:i===3?'cocoa':'watch';
  const k=pulse(u,0,1,.15);
  const angle=(date.getMinutes()+date.getSeconds()/60)/60;
  return {...scene,action,u,k,show:pulse(u,.055,.945,.18),
    sip:pulse(u,.42,.805,.15),blow:pulse(u,.21,.48,.08),
    slip:pulse(u,.24,.68,.095),shake:sin(49*u)*pulse(u,.24,.75,.115),
    hour:tau*((date.getHours()%12)+angle)/12,minute:angle*tau,second:tau*date.getSeconds()/60};
}
function pose({a,s},v){
  if(!v.action||s.speaking)return {a,s};
  const {action,u,k,slip,sip,blow,shake}=v;
  a={...a};s={...s};
  const target=(key,value)=>{a[key]+=(value-a[key])*k};
  target('gazeX',0);target('gazeY',.7);
  switch(action){
    case 'hat':{
      const snap=pulse(u,.51,.73,.085);
      target('gazeY',-.85);target('gazeX',.72*slip);
      a.roll+=k*(-.115*slip+.19*snap);
      a.blink=Math.max(a.blink,pulse(u,.555,.65,.045));
      a.y+=k*(17+9*slip-10*snap);
      a.advance-=.04*k;
      break;
    }
    case 'flake':
      target('roll',.085*sin(u*6));target('yaw',0);
      a.blink=Math.max(a.blink,pulse(u,.708,.82,.05));
      break;
    case 'gift':
      target('gazeX',-.47+.16*shake);a.roll+=k*(.12-.06*shake);
      a.lift+=k*3*shake;a.y+=k*6;
      break;
    case 'cocoa':
      target('x',0);target('yaw',0);target('y',8-7*sip);target('advance',0);
      target('roll',-.028*sip);target('pitch',.07-.14*sip);
      a.blink=Math.max(a.blink,.95*pulse(u,.54,.75,.075));
      s={...s,jaw:.13*blow,round:.42*blow,seal:1-blow,spread:0,bite:0};
      break;
    case 'watch':{
      const glance=pulse(u,.36,.53,.065)+pulse(u,.75,.93,.08);
      target('gazeX',.9*(1-glance));target('gazeY',.8-1.08*glance);
      target('yaw',.17*(1-glance));a.roll-=k*.1;
      a.y+=k*(7*(1-glance)+2*sin(u*39));break;
    }
  }
  s.smile=Math.max(s.smile||0,(action==='cocoa'?pulse(u,.775,1,.09):k)*.73);
  return {a,s};
}
function path(c,d,color,width){
  const p=new Path2D(d);
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(p)}
  else{c.fillStyle=color;c.fill(p)}
}
function grad(c,x,y,w,h,...colors){
  const g=c.createLinearGradient(x,y,w,h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function oval(c,x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
}
function halo(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  oval(c,x,y,r,r,g);
}
function star(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r);
  path(c,'M0 -1Q.1 -.12 .77 0Q.1 .12 0 1Q-.1 .12 -.77 0Q-.1 -.12 0 -1',color);c.restore();
}
const ivory='#fff6df',gold='#ffd77e';
function trim(c,v){
  if(!v.lights)return;
  for(const sign of [-1,1]){
    c.save();c.translate(257+sign*125,176);c.scale(sign,1);
    c.globalAlpha=v.lights;
    if(v.christmas){
      for(let j=0;j<7;j++){
        const angle=(j-3)*.51,x=13*cos(angle),y=42*sin(angle);
        const hue=[gold,'#ff5667','#60ffd2'][j%3];
        const twinkle=.5+.5*cos(v.t*2.35+j*1.6+sign);
        c.globalAlpha=v.lights*(.54+.46*twinkle);
        halo(c,x,y,9+5*twinkle,hue);oval(c,x,y,3.8,4.2,hue);oval(c,x-1,y-1,1.7,2,ivory);
      }
    }else{
      c.translate(5,-35+3*sin(v.t*1.6));c.rotate(.15*sin(v.t*1.45));
      if(v.name==='spring'){
        for(let i=0;i<5;i++){c.rotate(tau/5);oval(c,0,-8,5.5,8,'#ffb8d5')}
        oval(c,0,0,4,4,gold);
      }else if(v.name==='halloween'){
        halo(c,0,0,24,'#ff8b25');path(c,'M0 -8Q-4 -14 3 -16','#89dd98',3);
        for(const x of [-6,6,0])oval(c,x,0,7,10,x?'#eb6225':'#ffb034');
        path(c,'M-9 -1l4 -5 3 6ZM9 -1l-4 -5 -3 6ZM-7 3Q0 11 7 3Q0 5 -7 3','#622632');
      }else if(v.name==='summer'){
        c.rotate(v.t*.45);halo(c,0,0,24,gold);
        for(let i=0;i<9;i++){c.rotate(tau/9);oval(c,0,-13,1.5,3.3,gold)}
        oval(c,0,0,8,8,'#ffbd42');
      }else{
        halo(c,0,0,20,gold);star(c,0,0,14+4*sin(3*v.t),ivory);
        star(c,12,-11,5,gold);star(c,-9,12,4,gold);
      }
    }
    c.restore();
  }
}
function hat(c,v){
  const {u,show,slip}=v;
  c.save();c.translate(257,80-218*(1-show)+18*slip);
  c.rotate(-.07+.14*slip+.04*sin(8*u));
  const fabric=grad(c,-108,-16,112,-50,'#690f28','#eb2245','#f43950','#a30e32','#6e102a');
  path(c,'M-126 -12C-115 -96 -33 -130 44 -109Q138 -84 162 25Q96 -38 93 -33L116 -6Z',fabric);
  c.save();
  c.clip(new Path2D('M-126 -12C-115 -96 -33 -130 44 -109Q138 -84 162 25Q96 -38 93 -33L116 -6Z'));
  c.lineWidth=1.5;c.strokeStyle='#ffae9b33';
  for(let i=-135;i<=128;i+=7){
    c.beginPath();c.moveTo(i,-30);c.quadraticCurveTo(i*.73,-78,i*.29+41,-121);c.stroke();
  }
  c.restore();
  path(c,'M-104 -37Q-54 -99 48 -96Q-42 -84 -104 -37','#ff9e8555');
  path(c,'M-30 -27Q42 -67 64 -89Q54 -52 -30 -27M86 -26Q108 -49 97 -68Q117 -44 86 -26','#730c2a77');
  c.save();c.translate(90,-67);c.rotate(.115*sin(u*14)+.13*slip);
  path(c,'M-47 -40Q58 -35 74 105Q29 36 2 47Z',grad(c,30,-32,7,82,'#eb2747','#b9113a','#6b112a'));
  c.translate(72,101);c.shadowBlur=6;c.shadowColor='#21081a62';
  oval(c,0,0,30,30,'#fef4ef');c.shadowBlur=0;
  for(let j=0;j<20;j++)oval(c,26*cos(j*2.4),25*sin(j*2.4),5,6,j%2?'#fff9ec':'#eee7e7');
  halo(c,3,11,25,'#b3b0c386');c.restore();
  const band='M-137 6Q-145 -33 -121 -43Q-15 -85 118 -44Q137 -39 135 3Q133 18 115 13Q0 -24 -116 15Q-134 21 -137 6Z';
  c.shadowBlur=9;c.shadowOffsetY=6;c.shadowColor='#30112855';
  path(c,band,grad(c,-125,0,126,0,'#bfbbc7','#fff6f1','#fffdf4','#f0e9ed','#bcb7c2'));
  c.shadowBlur=0;c.shadowOffsetY=0;
  c.save();c.clip(new Path2D(band));
  for(let i=-135;i<=135;i+=5){
    c.fillStyle=i%2?'#fff9eb47':'#9080911a';c.fillRect(i,-80,2,112);
  }
  c.restore();c.translate(-79,-24);c.rotate(-.2);
  path(c,'M0 0Q-25 0 -29 -18Q-2 -21 0 0M0 0Q4 -25 26 -20Q25 2 0 0','#096151');
  for(const [x,y] of [[-7,1],[7,1],[1,-7]]){
    oval(c,x,y,6,6,'#c81339');oval(c,x-2,y-2,2,2,ivory);
  }
  c.restore();
}
function flake(c,v){
  const {u}=v,fall=ramp(u,.05,.46),melt=1-ramp(u,.68,.805);
  if(!melt)return;
  c.save();c.translate(257+(1-fall)*(82+45*sin(19*u)),225-(1-fall)*289);
  c.rotate(fall*3.1);const size=melt*(1.38-.56*fall);c.scale(size,size);
  halo(c,0,0,37,'#75eaff');c.lineCap='round';
  for(let i=0;i<6;i++){
    c.rotate(pi/3);path(c,'M0 0V-18M-5 -14L0 -9L5 -14','#5084aa',3.7);
    path(c,'M0 0V-18M-5 -14L0 -9L5 -14','#f7ffff',2.45);
  }
  star(c,0,0,7,ivory);c.restore();
}
function head(c,v){
  if(!v)return;
  trim(c,v);
  if(v.action==='hat')hat(c,v);
  if(v.action==='flake')flake(c,v);
}
function eyes(v){
  if(!v?.action)return null;
  const cross=v.action==='flake',land=ramp(v.u,.06,.465);
  if(cross)return {focus:pulse(v.u,.05,.85,.105),gaze:land>.86?.78*ramp(land,.86,1):(.84+.13*sin(v.u*19))*(1-ramp(land,.45,.86)),
    cross:land>.86,down:-.78+1.55*land,thought:.48,up:.27,frown:0,smile:.1};
  if(v.action==='gift'||v.action==='hat'){
    const gift=v.action==='gift';
    return {focus:v.k,gaze:gift?-.42+.18*v.shake:.67*v.slip,down:gift?.95:-.69,
      thought:gift?.42:v.slip,up:gift?0:.65,frown:0,smile:.2};
  }
  if(v.action==='cocoa'||v.action==='watch'){
    const glance=v.action==='watch'?pulse(v.u,.36,.53,.065)+pulse(v.u,.75,.93,.08):0;
    return {focus:v.k,gaze:v.action==='watch'?.95*(1-glance):0,down:.72-.86*glance,
      thought:glance*.6,up:0,frown:0,smile:.15};
  }
  return null;
}
function gift(c,v){
  const {show,shake,u}=v;
  c.translate(223+18*shake+9*sin(7*u),648-239*show-6*shake*shake);
  c.rotate(-.08+.14*shake+.09*sin(u*8));
  const box=grad(c,-97,0,96,0,'#024539','#0f8b70','#046751','#013e3b');
  const silk=grad(c,-26,0,24,0,'#9b0a32','#ed2446','#ff5361','#b60b2e','#75091f');
  c.shadowBlur=19;c.shadowColor='#080a1955';
  path(c,'M-94 -54H94V75H-94Z',box);c.shadowBlur=0;
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)star(c,-78+38*i,-19+36*j+(i%2)*9,6,gold);
  c.fillStyle=silk;c.fillRect(-21,-47,42,122);
  c.fillStyle='#06152970';c.fillRect(-94,-40,188,10);
  c.fillStyle=box;c.fillRect(-101,-76,202,37);
  c.fillStyle=silk;c.fillRect(-24,-76,48,37);
  c.fillStyle=gold;c.fillRect(-101,-75,202,3);c.fillRect(-101,-44,202,2);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    const ribbon=grad(c,9,-65,54,-138,'#880526','#e31544','#ff6671','#be002c');
    path(c,'M-1 -77C35 -159 108 -126 72 -91Q52 -68 -1 -77',ribbon);
    path(c,'M11 -81Q76 -129 71 -106Q66 -83 11 -81','#7f1028');
    path(c,'M0 -80Q23 -81 68 -66L56 -55L57 -43Z',ribbon);c.restore();
  }
  oval(c,0,-80,18,14,silk);star(c,0,-82,8,ivory);
  star(c,83,-74,8+5*sin(16*u),ivory);
}
function cocoa(c,v){
  const {u,show,sip,blow}=v;
  c.translate(231+25*sip,590-232*show-82*sip);
  c.rotate(-.045+.08*sip);
  c.save();
  c.lineCap='round';
  for(let j=0;j<3;j++){
    c.beginPath();
    for(let i=0;i<=30;i++){
      const p=i/30;
      c.lineTo((j-1)*25+7*sin(10*p-27*u+2*j)-blow*p*58,-5-p*(60+j*15));
    }
    c.globalAlpha=show*(1-sip)*.77;
    c.lineWidth=5+j;c.strokeStyle=grad(c,0,0,0,-80,'#fffaefad','#fffdf477','#fffded00');c.stroke();
  }
  c.restore();
  const glaze=grad(c,-85,0,93,0,'#620922','#bc1236','#ec3543','#bd0e34','#580e28');
  path(c,'M67 18C154 -13 129 88 64 84','#77162d',24);
  path(c,'M72 12C151 -12 125 82 66 78','#f3404b',11);
  const height=1-.21*sip;c.scale(1,height);
  c.shadowBlur=15;c.shadowColor='#10021d51';
  path(c,'M-87 0H87L77 102Q72 130 0 130Q-72 130 -77 102Z',glaze);
  c.shadowBlur=0;
  path(c,'M-74 21L-66 89','#ffffff50',5);
  path(c,'M-76 99Q0 123 76 99',gold,3);
  oval(c,0,0,87,18,ivory);oval(c,0,2,81,14,'#5b2a1e');oval(c,0,4,73,11,'#8e4830');
  for(const [x,y] of [[-39,0],[-13,-4],[7,4]]){oval(c,x,y,10,7,'#ffd9b7');oval(c,x,y-3,10,6,ivory)}
  c.translate(0,66);c.lineCap='round';
  for(let i=0;i<6;i++){c.rotate(pi/3);path(c,'M0 0V-30M-8 -25L0 -16L8 -25',ivory,4)}
  for(const x of [-46,46])star(c,x,-5,9,gold);
}
function watch(c,v){
  const {show,u}=v;
  c.translate(365+9*sin(u*12),632-226*show+4*sin(39*u));
  c.rotate(.06+.13*sin(11*u));
  for(let i=0;i<17;i++){
    c.save();c.translate(-3*i-42*sin(i*.135),-68+i*13);c.rotate(.42);
    c.beginPath();c.ellipse(0,0,i%2?3:6,10,0,0,tau);c.lineWidth=3;c.strokeStyle=gold;c.stroke();c.restore();
  }
  const rim=grad(c,-55,-63,54,60,'#a16220','#fff3bd','#d18c26','#fff6c1','#895219');
  oval(c,0,-79,14,15,rim);oval(c,0,-79,9,10,'#34414e');
  c.fillStyle=rim;c.fillRect(-10,-78,20,16);
  c.shadowBlur=12;c.shadowColor='#09102680';
  oval(c,0,0,70,70,rim);c.shadowBlur=0;
  oval(c,0,0,61,61,'#785126');oval(c,0,0,58,58,'#fff4d8');
  for(let i=0;i<60;i++){
    c.rotate(tau/60);c.fillStyle='#523732';
    c.fillRect(i%5?-1:-2,-54,i%5?2:4,i%5?3:9);
  }
  c.lineCap='round';
  for(const [angle,len,width,color] of [[v.hour,30,6,'#1c3441'],[v.minute,42,4,'#1c3441'],[v.second,46,2,'#d51a35']]){
    c.save();c.rotate(angle);path(c,'M0 7V-'+len,color,width);c.restore();
  }
  oval(c,0,0,6,6,rim);star(c,-41,-50,8+5*sin(15*u),ivory);
}
const props={gift,cocoa,watch};
function front(c,v){
  const draw=props[v?.action];if(!draw||v.show<.001)return;
  c.save();c.globalAlpha=v.show;draw(c,v);c.restore();
}
globalThis.CharlieSeasons294=Object.freeze({theme,frame,pose,eyes,head,front});
})();
