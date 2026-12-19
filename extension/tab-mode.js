// The toolbar and all successive ChatGPT documents in one tab share a single
// preference. Session storage in the extension survives worker suspension.
const tabModeJobs = new Map();
function tabMode(id, operation, revision) {
  const key = 'charlie.tab.' + id;
  const previous = tabModeJobs.get(id) || Promise.resolve();
  const job = previous.catch(() => {}).then(async () => {
    if (operation === 'forget') { await chrome.storage.session.remove(key); return; }
    const saved = (await chrome.storage.session.get(key))[key];
    const state = saved || {mode:null, revision:0};
    let next = state.mode;
    if (operation === 'flip') next = !state.mode;
    // A deliberate mention can lift OFF in this tab. An old request queued
    // before a later toolbar click must not overwrite that newer preference.
    if (operation === 'auto' && state.mode === null) next = true;
    if (operation === 'enable' && (revision == null || revision === state.revision)) next = true;
    if (state.mode !== next) {
      state.mode = next;
      state.revision++;
      await chrome.storage.session.set({[key]:state});
    }
    const status = state.mode === null ? 'en attente de @Charlie ou d’un clic'
      : state.mode ? 'ON dans cet onglet' : 'OFF par clic sur l’icône';
    const title = 'Charlie ' + chrome.runtime.getManifest().version + ' · ' + status;
    await Promise.all([
      chrome.action.setBadgeText({tabId:id,text:state.mode===null ? '' : state.mode ? 'ON' : 'OFF'}),
      chrome.action.setTitle({tabId:id,title})
    ]).catch(() => {});
    return state;
  }).finally(() => { if(tabModeJobs.get(id) === job)tabModeJobs.delete(id); });
  tabModeJobs.set(id,job);
  return job;
}
chrome.tabs.onRemoved.addListener(id => { tabMode(id,'forget').catch(() => {}); });
chrome.runtime.onMessage.addListener((message,sender,reply) => {
  if(message?.charlie !== 'tab-mode' || !['read','auto','enable'].includes(message.op) ||
     sender.id !== chrome.runtime.id || sender.frameId !== 0 ||
     !sender.url?.startsWith('https://chatgpt.com/') || !Number.isInteger(sender.tab?.id)) return;
  tabMode(sender.tab.id,message.op,message.revision).then(reply,() => reply(null));
  return true;
});
