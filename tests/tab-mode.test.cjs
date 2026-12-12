const test = require('node:test');
const assert = require('node:assert/strict');
const state = new Map();
let respond;
global.chrome = {
  runtime: {
    id: 'charlie',
    onMessage: { addListener(fn) { respond = fn; } }
  },
  tabs: { onRemoved: { addListener() {} } },
  action: { async setBadgeText() {}, async setTitle() {} },
  storage: {
    session: {
      async get(key) { return { [key]: structuredClone(state.get(key)) }; },
      async set(values) {
        for (const [key, value] of Object.entries(values)) state.set(key, structuredClone(value));
      }
    }
  }
};
require('../extension/tab-mode.js');

function request(id, op) {
  const sender = { id: 'charlie', frameId: 0, url: 'https://chatgpt.com/', tab: { id } };
  return new Promise(resolve => respond({ charlie: 'tab-mode', op }, sender, resolve));
}

test('ON reste dans son onglet et OFF résiste à une activation automatique', async () => {
  assert.equal((await request(1, 'enable')).mode, true);
  assert.equal((await request(1, 'read')).mode, true);
  assert.equal((await request(2, 'read')).mode, null);
  state.set('charlie.tab.2', { mode: false, revision: 3 });
  assert.equal((await request(2, 'auto')).mode, false);
  assert.deepEqual(await request(2, 'enable'), { mode: true, revision: 4 });
});
