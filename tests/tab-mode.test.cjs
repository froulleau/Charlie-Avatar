const test = require('node:test');
const assert = require('node:assert/strict');
const state = new Map();
let respond;
const badges=new Map();
const titles=new Map();
const manifest=require('../extension/manifest.json');
global.chrome = {
  runtime: {
    id: 'charlie',
    getManifest: () => manifest,
    onMessage: { addListener(fn) { respond = fn; } }
  },
  tabs: { onRemoved: { addListener() {} } },
  action: { async setBadgeText({tabId,text}) {badges.set(tabId,text)}, async setTitle({tabId,title}) { titles.set(tabId,title); } },
  storage: {
    session: {
      async get(key) { return { [key]: structuredClone(state.get(key)) }; },
      async set(values) {
        for (const [key, value] of Object.entries(values)) state.set(key, structuredClone(value));
      }
    }
  }
};
require('../extension/sites.js');
const source = require('node:fs').readFileSync(require.resolve('../extension/tab-mode.js'),'utf8');
const tabMode = require('node:vm').runInThisContext('(()=>{' + source + '\nreturn tabMode;})()');

function request(id, op, revision) {
  const sender = { id: 'charlie', frameId: 0, url: 'https://chatgpt.com/', tab: { id } };
  return new Promise(resolve => respond({ charlie: 'tab-mode', op, revision }, sender, resolve));
}

test('ON reste dans son onglet et OFF résiste à une activation automatique', async () => {
  assert.equal((await request(1, 'enable')).mode, true);
  assert.equal((await request(1, 'read')).mode, true);
  assert.equal((await request(2, 'read')).mode, null);
  state.set('charlie.tab.2', { mode: false, revision: 3 });
  assert.equal((await request(2, 'auto')).mode, false);
  assert.deepEqual(await request(2, 'enable', 3), { mode: true, revision: 4 });
  assert.equal(badges.get(2),'ON');
  await Promise.all([tabMode(2,'flip'), request(2,'enable',4), request(2,'auto')]);
  assert.deepEqual(await request(2,'read'), {mode:false,revision:5});
  assert.equal(badges.get(2),'OFF');
  assert.equal(badges.get(1),'ON');
});

test('un nouvel appel explicite réactive OFF une seule fois dans le bon onglet',async()=>{
  state.set('charlie.tab.3',{mode:false,revision:8});
  state.set('charlie.tab.4',{mode:false,revision:5});
  await Promise.all([request(3,'enable',8),request(3,'enable',8),request(3,'auto')]);
  assert.deepEqual(await request(3,'read'),{mode:true,revision:9});
  assert.deepEqual(await request(4,'read'),{mode:false,revision:5});
  assert.equal(badges.get(3),'ON');
  assert.equal(badges.get(4),'OFF');
});

test('Infobulle de Chrome dans les trois états et après actualisation de la version', async t => {
  const id = 80;
  await request(id,'read');
  assert.equal(titles.get(id), 'Charlie ' + manifest.version + ' · en attente de @Charlie ou d’un clic');
  await tabMode(id,'flip');
  assert.equal(titles.get(id), 'Charlie ' + manifest.version + ' · ON dans cet onglet');
  await tabMode(id,'flip');
  assert.equal(titles.get(id), 'Charlie ' + manifest.version + ' · OFF par clic sur l’icône');
  t.mock.method(chrome.runtime,'getManifest',() => ({...manifest,version:'7.15.42'}));
  await request(id,'read');
  assert.equal(titles.get(id), 'Charlie 7.15.42 · OFF par clic sur l’icône');
  assert.equal(badges.get(id),'OFF');
});
