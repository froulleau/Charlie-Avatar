const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');

const chrome=[process.env.CHARLIE_CHROME,'/usr/bin/google-chrome','/opt/google/chrome/chrome'].find(p=>fs.existsSync(p));
test('Chrome active Charlie par choix @ ou pastille utilisateur, y compris après OFF',{skip:!chrome},()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'charlie-mention-'));
  try{
    const read=name=>fs.readFileSync(path.resolve(__dirname,'../extension',name),'utf8');
    const scripts=JSON.parse(read('manifest.json')).content_scripts.find(g=>g.js.includes('avatar.js')).js;
    const bundle=scripts.slice(0,-1).map(read).join('\n;\n');
    const cases=['mouse','keyboard','chip','sent','inline','identity','off','offMouse','offKeyboard','offTyped','offSent','offHistory','offOther','negative'];
    const file=path.join(tmp,'index.html');
    fs.writeFileSync(file,'<!doctype html><meta charset="utf-8">'+cases.map(k=>
      '<output id="'+k+'">waiting</output><iframe src="example.html?'+k+'"></iframe>').join(''));
    fs.writeFileSync(path.join(tmp,'example.html'),`<!doctype html><meta charset="utf-8">
      <main>
        <article data-turn="assistant"><span data-type="mention">Charlie-IA Nov 2026</span></article>
        <article data-turn="user">Parlons de Charlie-IA Nov 2026 sans la sélectionner.</article>
        <form><div id="prompt-textarea" contenteditable="true">salut </div></form>
      </main>
      <div role="listbox"><div id="option" role="option"><img alt=""><div>Charlie-IA Nov 2026</div><small>Compétence</small></div></div>
      <script>
      window.onload=async()=>{
        const kind=location.search.slice(1);
        const result=parent.document.getElementById(kind);
        try{
          const editor=document.querySelector('#prompt-textarea'),option=document.querySelector('#option');
          sessionStorage.setItem('charlie-presence-hidden-v16','1');
          let mode=kind.startsWith('off')?false:null,rev=0,requests=0;
          if(kind==='offHistory')document.querySelector('[data-turn="user"]').textContent='@Charlie ancienne question';
          const jobs=[];
          const setTimeout=fn=>jobs.push(fn);
          const chrome={runtime:{id:'local',onConnect:{addListener(){}},onMessage:{addListener(){}},
            sendMessage:async m=>{
              if(m.charlie!=='tab-mode')return {};
              if(m.op!=='read'){
                requests++;
                if(mode===null||m.op==='enable'&&m.revision===rev&&mode===false){mode=true;rev++}
              }
              return {mode,revision:rev};
            }}};
          ${bundle}
          const key=Object.keys(window).find(k=>/^CharliePerformance[0-9]+$/.test(k));
          window[key]={...window[key],binAssets:()=>new Promise(()=>{})};
          ${read('avatar.js')}
          const flush=async()=>{for(let i=0;i<10;i++){await Promise.resolve();jobs.shift()?.()}};
          await flush();
          if(requests)throw Error('activation avant sélection');
          if(kind==='mouse'||kind==='offMouse')option.querySelector('img').click();
          if(kind==='keyboard'||kind==='offKeyboard'){
            editor.setAttribute('aria-activedescendant','option');
            editor.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
          }
          if(kind==='offTyped'||kind==='offOther'){
            editor.textContent=kind==='offTyped'?'Salut @ Charlie !':'Un mail à service@charlie.fr ou @CharliePlus';
            editor.dispatchEvent(new Event('input',{bubbles:true}));
          }
          if(kind==='offSent'){
            editor.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
            const row=document.createElement('div');row.className='user-message-bubble';
            row.innerHTML='Message <span data-skill-id="plugin_1ae09ea9257c8191ab1a6f06124f9887">Assistant</span>';
            document.querySelector('main').append(row);
          }
          if(kind==='chip'||kind==='off'){
            editor.innerHTML='salut <span data-type="skill"><img alt="">Charlie‑IA Nov 2026</span>';
            editor.dispatchEvent(new Event('input',{bubbles:true}));
          }
          if(kind==='sent'||kind==='inline'||kind==='identity'){
            const row=document.createElement('div');row.className='user-message-bubble';
            row.innerHTML=kind==='sent'?'sakut <span><img alt=""><span>Charlie-IA Nov 2026</span></span>':
              kind==='inline'?'sakut <img alt="">Charlie-IA Nov 2026':
              'salut <span data-skill-id="plugin_1ae09ea9257c8191ab1a6f06124f9887">Assistant</span>';
            document.querySelector('main').append(row);
          }
          await flush();
          const expected=!['offHistory','offOther','negative'].includes(kind);
          const count=document.querySelectorAll('aside[data-charlie-owner]').length;
          result.textContent=(count===Number(expected)&&!!requests===expected&&(!expected||mode===true&&!document.documentElement.hasAttribute('data-charlie-off')))?'passed':JSON.stringify({count,requests,mode});
        }catch(e){result.textContent=String(e.stack||e)}
      };
      </script>`);
    const run=spawnSync(chrome,['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
      '--allow-file-access-from-files','--user-data-dir='+path.join(tmp,'profile'),'--dump-dom',pathToFileURL(file).href],
      {encoding:'utf8',timeout:45000,maxBuffer:2**21});
    assert.equal(run.status,0,run.stderr?.slice(-500));
    for(const k of cases)assert.ok(run.stdout.includes('<output id="'+k+'">passed</output>'),run.stdout.slice(0,1800));
  }finally{fs.rmSync(tmp,{force:true,recursive:true,maxRetries:3})}
});
