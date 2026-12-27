// Static content scripts cover new pages. Bring existing supported documents online
// on installation, update, startup, or return to an already open tab.
const chatMatch='https://chatgpt.com/*';
const pendingTabs=new Map();
async function ensureAvatar(tab){
  if(!Number.isInteger(tab?.id)||tab.discarded||!charlieSite(tab.url))return false;
  const id=tab.id;
  if(pendingTabs.has(id))return pendingTabs.get(id);
  const job=(async()=>{
    try{
      const answer=await chrome.tabs.sendMessage(id,{charlie:'ready-291'},{frameId:0});
      if(answer?.ready)return true;
    }catch{}
    // Target the same document throughout, even if a navigation occurs mid-install.
    const [frame]=await chrome.scripting.executeScript({target:{tabId:id,frameIds:[0]},func:()=>location.href});
    if(!frame?.documentId)return false;
    const target={tabId:id,documentIds:[frame.documentId]};
    const site=charlieSite(frame.result);
    if(!site||site!==charlieSite(tab.url))return false;
    await chrome.scripting.executeScript({target,world:'MAIN',files:['playback.js']});
    await chrome.scripting.insertCSS({target,files:['layout.css']});
    if(site!==chatMatch){
      const group=chrome.runtime.getManifest().content_scripts.find(c=>c.matches.includes(site)&&c.js.includes('avatar.js'));
      if(!group)return false;
      await chrome.scripting.executeScript({target,world:'ISOLATED',files:group.js});
      return true;
    }
    await chrome.scripting.executeScript({target,world:'ISOLATED',files:["reading.js", "thinking.js", "performance.js", "moments.js", "behavior.js", "seasons.js", "life.js", "meeting-format.js", "meeting-host.js", "controls.js", "avatar.js"]});
    return true;
  })().catch(()=>false).finally(()=>pendingTabs.delete(id));
  pendingTabs.set(id,job);
  return job;
}
async function initializeOpenTabs(){
  const tabs=await chrome.tabs.query({url:chrome.runtime.getManifest().host_permissions});
  await Promise.all(tabs.map(ensureAvatar));
}
chrome.runtime.onInstalled.addListener(initializeOpenTabs);
chrome.runtime.onStartup.addListener(initializeOpenTabs);
chrome.tabs.onActivated.addListener(({tabId})=>chrome.tabs.get(tabId).then(ensureAvatar).catch(()=>{}));
