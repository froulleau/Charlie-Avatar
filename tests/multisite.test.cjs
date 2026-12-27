const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const manifest=require('../extension/manifest.json');
const read=name=>fs.readFileSync(require.resolve('../extension/'+name),'utf8');
const chat='https://chatgpt.com/*', tibco='https://ia.tibco.fr/*';
const group=site=>manifest.content_scripts.find(g=>g.matches.includes(site)&&g.js.includes('avatar.js'));
test('Permissions HTTPS exactes et séparation de la réunion',()=>{
  const context=vm.createContext({chrome:{runtime:{getManifest:()=>manifest}}});
  vm.runInContext(read('sites.js'),context);
  assert.deepEqual(manifest.host_permissions,[chat,tibco]);
  assert.deepEqual(manifest.web_accessible_resources[0].matches,[chat,tibco]);
  for(const url of ['https://ia.tibco.fr/finance-rpa/','https://ia.tibco.fr/tibco'])assert.equal(context.charlieSite(url),tibco);
  for(const url of ['http://ia.tibco.fr/','https://ia.tibco.fr.example.org/','https://other.tibco.fr/','https://chatgpt.com@evil.example/'])assert.equal(context.charlieSite(url),null);
  for(const name of ['meeting-format.js','meeting-host.js','controls.js']){
    assert.ok(group(chat).js.includes(name));assert.ok(!group(tibco).js.includes(name));
  }
  assert.ok(group(tibco).js.includes('tibco.js'));
  assert.ok(!group(chat).js.includes('tibco.js'));
});
test('Refus de projection depuis Tibco, même avec un ticket bien formé',()=>{
  let listener;
  const chrome={runtime:{id:'qa',onMessage:{addListener:f=>listener=f}},windows:{onRemoved:{addListener(){}}}};
  vm.runInNewContext(read('meeting-window.js'),{chrome});
  assert.equal(listener({charlie:'open-meeting',ticket:'a'.repeat(36)},
    {id:'qa',tab:{id:42},documentId:'doc',frameId:0,url:'https://ia.tibco.fr/tibco'},()=>{}),undefined);
});
for(const site of [chat,tibco])test('Réinjection et navigation concurrente '+site,async()=>{
  const event={addListener(){}},injected=[];
  const tab={id:1,url:site.slice(0,-1)};
  let url=tab.url;
  const chrome={runtime:{getManifest:()=>manifest,onInstalled:event,onStartup:event},
    tabs:{onActivated:event,sendMessage:async()=>null},scripting:{
      executeScript:async o=>{if(o.func)return [{documentId:'doc',result:url}];injected.push(o.files)},
      insertCSS:async()=>{}
    }};
  const context=vm.createContext({chrome});
  vm.runInContext(read('sites.js')+read('startup.js'),context);
  assert.equal(await context.ensureAvatar(tab),true);
  assert.deepEqual(Array.from(injected[1]),group(site).js);
  url='https://example.org/';
  assert.equal(await context.ensureAvatar(tab),false);
  assert.equal(injected.length,2);
});

test('audio.html sans getManifest accepte les deux origines et refuse les autres',()=>{
  let connect;
  const messages=[];
  const chrome={runtime:{onConnect:{addListener:fn=>connect=fn},onMessage:{addListener(){}}}};
  const context=vm.createContext({chrome});
  assert.match(read('audio.html'),/sites\.js[\s\S]*tab-sound\.js/);
  vm.runInContext(read('sites.js')+read('tab-sound.js'),context);
  function open(url,id,frameId=0){
    connect({name:'charlie-tab-meter:qa',sender:{url,tab:{id},frameId},
      onDisconnect:{addListener(){}},postMessage:m=>messages.push([id,m.type])});
  }
  open('https://ia.tibco.fr.evil.example/',1);
  open('https://ia.tibco.fr/',2,1);
  open('https://example.org/',3);
  open(undefined,4);
  for(const [index,pattern] of manifest.host_permissions.entries()){
    const url=pattern.slice(0,-1)+'test';
    assert.equal(context.charlieSite(url),pattern);
    open(url,index+5);
  }
  assert.deepEqual(messages,[[5,'ready'],[6,'ready']]);
});
