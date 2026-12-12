const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');

const chrome=['/usr/bin/google-chrome','/opt/google/chrome/chrome'].find(p=>fs.existsSync(p));
// Exercise the installed content code in a small viewport, including the closed
// shadow root, input listeners, frame loop, caption CSS and packaged images.
test('Chrome affiche le halo dès Entrée et au clic, sans attendre le bouton Stop',{skip:!chrome},()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'charlie-small-'));
  try{
    const file=path.join(tmp,'small.html');
    const read=name=>fs.readFileSync(path.resolve(__dirname,'../extension',name));
    const scripts=JSON.parse(read('manifest.json')).content_scripts.find(g=>g.js.includes('avatar.js')).js;
    const bundle=scripts.slice(0,-1).map(f=>read(f).toString()).join('\n;\n');
    const textures=['neutral','lids','gaze','articulation','body'].map(name=>
      '<img hidden id="'+name+'" src="data:image/webp;base64,'+read('assets/'+name+'.webp').toString('base64')+'">').join('');
    fs.writeFileSync(file,`<!doctype html><meta charset="UTF-8"><main>
      <form><textarea id="prompt-textarea">Une question</textarea>
      <button type="button" data-testid="send-button">Envoyer</button></form>
      </main>${textures}<output>waiting</output><script>
      window.onload=async()=>{
        const result=document.querySelector('output');
        try {
          let frame, message, shadow, ms=1000;
          const performance={now:()=>ms};
          const chrome={runtime:{id:'local',onConnect:{addListener(){}},
            onMessage:{addListener(cb){message=cb}},
            sendMessage:async m=>m.charlie==='tab-mode'?{revision:1,mode:true}:{playing:false,muted:false}}};
          const requestAnimationFrame=cb=>{frame=cb;return 1};
          const attach=Element.prototype.attachShadow;
          Element.prototype.attachShadow=function(options){shadow=attach.call(this,options);return shadow};
          ${bundle}
          const images=Object.fromEntries(Array.from(document.images,img=>[img.id,img]));
          const key=Object.keys(window).find(k=>/^CharliePerformance[0-9]+$/.test(k));
          window[key]={...window[key],binAssets:async()=>images};
          ${read('avatar.js')}
          message({charlie:'apply-tab-mode',state:{revision:2,mode:true}},{id:'local'},()=>{});
          await Promise.resolve();
          const canvas=shadow.querySelector('canvas'), label=shadow.querySelector('small');
          const render=at=>{
            ms=at;frame(ms);
            const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
            let bright=0;
            for(let i=0;i<pixels.length;i+=4) if(pixels[i]<105 && pixels[i+1]>130 && pixels[i+2]>170)bright++;
            return bright/(pixels.length/4);
          };
          const idle=render(1010);
          const editor=document.querySelector('textarea');
          editor.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
          const sent=render(1430);
          const caption=label.textContent.includes('Réfléchit')&&label.getBoundingClientRect().width>0;
          window.dispatchEvent(new CustomEvent('charlie-presence-v261-mouth',{detail:JSON.stringify({level:.65,round:.1,spread:.2,formant:.3,hiss:.1})}));
          const response=render(1510);
          const speaking=!shadow.querySelector('figure').hasAttribute('data-thinking');
          const back=render(3700);
          document.querySelector('button').click();
          const click=render(4100);
          const pass=caption&&speaking&&sent>idle+.07&&response>idle+.07&&back<idle+.03&&click>idle+.07;
          result.textContent=pass?'passed':JSON.stringify({caption,speaking,idle,sent,response,back,click});
        }catch(e){result.textContent=String(e.stack||e)}
      };
      </script>`);
    const run=spawnSync(chrome,['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
      '--window-size=540,700','--user-data-dir='+path.join(tmp,'profile'),'--dump-dom',pathToFileURL(file).href],
      {encoding:'utf8',timeout:25000,maxBuffer:2**21});
    assert.equal(run.status,0,run.stderr?.slice(-500));
    assert.equal(run.stdout.match(/<output>([^<]*)<\/output>/)?.[1],'passed');
  }finally{fs.rmSync(tmp,{force:true,recursive:true,maxRetries:3})}
});
