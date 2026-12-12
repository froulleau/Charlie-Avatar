// Track only the source tab and ticket. The conversation travels directly between the two pages.
const projectorWindowKey = id => 'charlie.projector.window.' + id;
async function projectionClosed(windowId) {
  const key=projectorWindowKey(windowId);
  const record=(await chrome.storage.session.get(key))[key];
  if (!record) return;
  await chrome.storage.session.remove(key);
  await chrome.tabs.sendMessage(record.tab,{charlie:'meeting-window-closed',ticket:record.ticket},{frameId:0}).catch(()=>{});
}
chrome.windows.onRemoved.addListener(id=>{projectionClosed(id).catch(()=>{})});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.charlie !== 'open-meeting' || sender.id !== chrome.runtime.id ||
      sender.frameId !== 0 || !Number.isInteger(sender.tab?.id) || !sender.documentId ||
      !sender.url?.startsWith('https://chatgpt.com/') || !/^[a-f0-9-]{36}$/i.test(message.ticket)) return;
  const url = new URL(chrome.runtime.getURL('reunion.html'));
  const tab=sender.tab.id, ticket=message.ticket;
  url.hash = new URLSearchParams({tab:String(tab),doc:sender.documentId,ticket});
  (async()=>{
    const popup=await chrome.windows.create({url:url.href,type:'popup',width:1180,height:760,focused:true});
    await chrome.storage.session.set({[projectorWindowKey(popup.id)]:{tab,ticket}});
    // A window can be closed between create() and the storage write.
    try { await chrome.windows.get(popup.id); } catch { await projectionClosed(popup.id); return {ok:false}; }
    return {ok:true};
  })().then(reply,()=>reply({ok:false}));
  return true;
});
