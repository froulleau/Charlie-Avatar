importScripts('tab-activity.js','startup.js','meeting-window.js','tab-mode.js');
let opening;
async function ensureAudioPage(){
  if(!opening)opening=(async()=>{
    const url=chrome.runtime.getURL('audio.html');
    if(!(await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[url]})).length){
      await chrome.offscreen.createDocument({url:'audio.html',reasons:['USER_MEDIA'],justification:'Mesurer le son autorisé de l’onglet ChatGPT pour synchroniser la bouche de Charlie.'});
    }
  })().finally(()=>{opening=null});
  return opening;
}
chrome.action.onClicked.addListener(async tab=>{
  const id=tab.id;
  if(!Number.isInteger(id)||!tab.url?.startsWith('https://chatgpt.com/'))return;
  // Resolve a click once in the worker. A retry or a new document receives
  // the same absolute preference, never a second toggle.
  const preference=await tabMode(id,'flip');
  const message={charlie:'apply-tab-mode',state:preference};
  let state;
  try{state=await chrome.tabs.sendMessage(id,message,{frameId:0})}
  catch{
    if(!await ensureAvatar(tab))return;
    try{state=await chrome.tabs.sendMessage(id,message,{frameId:0})}catch{return}
  }
  if(!preference.mode||!state?.visible)return;
  // Visibility changes immediately. Audio setup belongs to this particular mounting.
  const viewId=state.viewId;
  try{
    await ensureAudioPage();
    const ready=await chrome.tabs.sendMessage(id,{charlie:'port',viewId},{frameId:0});
    if(!ready?.ok)return;
    const token=await chrome.tabCapture.getMediaStreamId({targetTabId:id});
    const result=await chrome.runtime.sendMessage({target:'charlie-audio',request:'start',id,viewId,token});
    if(!result?.ok)throw Error('capture');
  }catch{
    await chrome.tabs.sendMessage(id,{charlie:'error',viewId},{frameId:0}).catch(()=>{});
  }
});
