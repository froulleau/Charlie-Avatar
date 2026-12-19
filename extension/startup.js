// Static content scripts cover new pages. Bring existing ChatGPT documents online
// on installation, update, startup, or return to an already open tab.
const chatMatch='https://chatgpt.com/*';
const pendingTabs=new Map();
async function ensureAvatar(tab){
  if(!Number.isInteger(tab?.id)||tab.discarded||!tab.url?.startsWith('https://chatgpt.com/'))return false;
  const id=tab.id;
  if(pendingTabs.has(id))return pendingTabs.get(id);
  const job=(async()=>{
    try{
      const answer=await chrome.tabs.sendMessage(id,{charlie:'ready-291'},{frameId:0});
      if(answer?.ready)return true;
    }catch{}
    // Target the same document throughout, even if a navigation occurs mid-install.
    const [frame]=await chrome.scripting.executeScript({target:{tabId:id,frameIds:[0]},world:'MAIN',files:['playback.js']});
    if(!frame?.documentId)return false;
    const target={tabId:id,documentIds:[frame.documentId]};
    await chrome.scripting.insertCSS({target,files:['layout.css']});
    await chrome.scripting.executeScript({target,world:'ISOLATED',files:["reading.js", "thinking.js", "performance.js", "moments.js", "behavior.js", "seasons.js", "life.js", "meeting-format.js", "meeting-host.js", "controls.js", "avatar.js"]});
    return true;
  })().catch(()=>false).finally(()=>pendingTabs.delete(id));
  pendingTabs.set(id,job);
  return job;
}
async function initializeOpenTabs(){
  const tabs=await chrome.tabs.query({url:chatMatch});
  await Promise.all(tabs.map(ensureAvatar));
}
chrome.runtime.onInstalled.addListener(initializeOpenTabs);
chrome.runtime.onStartup.addListener(initializeOpenTabs);
chrome.tabs.onActivated.addListener(({tabId})=>chrome.tabs.get(tabId).then(ensureAvatar).catch(()=>{}));
