// The badge in the browser's tab strip supplies an audible/muted state without
// opening a capture stream. Only answer the mounted portrait in its own tab.
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.charlie!=='playback-state'||sender.id!==chrome.runtime.id||
     sender.frameId!==0||!sender.url?.startsWith('https://chatgpt.com/')||
     !Number.isInteger(sender.tab?.id))return;
  chrome.tabs.get(sender.tab.id).then(tab=>reply({
    playing:!!tab.audible&&!tab.mutedInfo?.muted,muted:!!tab.mutedInfo?.muted
  }),()=>reply({playing:false,muted:false}));
  return true;
});
