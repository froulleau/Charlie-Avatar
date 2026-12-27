(()=>{
'use strict';
if(globalThis.__charlieAvatar291)return;
globalThis.__charlieAvatar291=true;
try{
const {Avatar, Conversation, TabPlayback, Presence, clamp, normalise, makeCanvas, binAssets}=globalThis.CharliePerformance291;
const adapter=globalThis.CharlieSiteAdapter;
const {MeetingHost,transcriptText}=globalThis.CharlieMeeting291||{};
const controls=globalThis.CharlieControls291;
const {Reader}=globalThis.CharlieReading291;
const {Life}=globalThis.CharlieLife291;
const {Thinking,signals,isStop}=globalThis.CharlieThinking291;
// Recognition uses the plugin reference and selection controls exposed by ChatGPT.
const charliePluginId='plugin_1ae09ea9257c8191ab1a6f06124f9887';
const charlieGptId='g-3604fa72a688a2c8c61416cd01faaf6d';
const composer='form,#prompt-textarea,[role="textbox"],[contenteditable="plaintext-only"],[data-testid*="composer" i],[contenteditable="true"]';
const picker='[role="menuitemcheckbox"],[data-radix-menu-content],[role="listbox"],[role="menu"],[role="option"],[role="menuitem"],[cmdk-list],[cmdk-item]';
const conversationTurns='[data-message-author-role],[data-turn],[data-testid^="conversation-turn-"],.user-message-bubble,[data-testid="user-message"],[class*="bg-user-message"]';
const excluded='nav,aside,[role="navigation"],[hidden],[aria-hidden="true"]';
const refs=['data-plugin-id','data-app-id','data-connector-id','data-gpt-id','data-mention-id','data-skill-id','data-tool-id'];
const identities=refs.map(name=>'['+name+']').concat('a[href^="app://"],a[href^="skill://"]','a[href^="/g/"]').join(',');
const names='button,[role="button"],[data-type="mention"],[data-mention],[contenteditable="false"],[data-testid*="chip" i],[data-testid*="plugin" i],[data-testid*="mention" i],[aria-label],[title]';

function charlieLink(path){
  const id=typeof path==='string'&&path.split('/')[2];
  return !!id&&(id===charlieGptId||id.startsWith(charlieGptId+'-'));
}
function charlieIdentity(el){
  const href=el.getAttribute('href')||'';
  return refs.some(key=>[charliePluginId,'app://'+charliePluginId,charlieGptId].includes(el.getAttribute(key)))||
    href.split(/[?#]/)[0].replace(/\/$/,'')==='app://'+charliePluginId||
    href.startsWith('skill://'+charliePluginId+'/')||
    (href.startsWith('/g/')&&charlieLink(href));
}
function charlieLabel(el,allowShort=false){
  const labels=el.nodeType===3 ? [el.textContent] :
    [el.getAttribute('data-label'),el.getAttribute('alt'),el.getAttribute('data-value'),
     el.getAttribute('aria-label'),el.getAttribute('title'),el.textContent];
  return labels.some(raw=>{
    const value=normalise((raw||'').normalize('NFKC')).replace(/[\u200b-\u200d\ufeff]/g,'').replace(/[-_.·‐‑–—]+/g,' ').replace(/\s+/g,' ').trim();
    return /^(?:(?:utiliser|use|ajouter|add|retirer|remove|supprimer)\s+)?@?charlie ia nov(?:embre)? 2026(?:\s*[×✕])?$/.test(value)||
      (allowShort&&/^@?charlie(?: ia)?(?:\s*[×✕])?$/.test(value));
  });
}
// A native mention can also be exposed as plain text in a composer or a sent turn.
const editors='#prompt-textarea,textarea,[contenteditable="true"],[contenteditable="plaintext-only"],[role="textbox"]';
function mentionsCharlie(text){
  const value=String(text||'').normalize('NFKC').replace(/[\u200b-\u200d\ufeff]/g,'');
  return /(?:^|[^\p{L}\p{N}_@])@[ \t]*charlie(?:[-_ ]ia[-_ ]nov(?:embre)?[-_ ]2026)?(?=$|[^\p{L}\p{N}_-])/iu.test(value);
}
// ChatGPT replaces the typed @ with an inline skill name and icon.
// Inspect only the composer or a user bubble, never prose in a reply.
const userBubble='[data-message-author-role="user"],[data-turn="user"],[data-testid="user-message"],.user-message-bubble,[class*="bg-user-message"]';
const skillChip='[data-type*="mention" i],[data-mention],[data-type*="skill" i],[data-testid*="skill" i],[data-testid*="mention" i],[data-testid*="chip" i],[contenteditable="false"],a,button,[role="button"],[role="link"]';
function hasCharlieMention(container){
  if(container.closest(excluded+','+picker+',pre,code'))return false;
  const text=container.value??container.textContent;
  if(mentionsCharlie(text))return true;
  for(const node of container.querySelectorAll(identities)){
    if(!node.closest(excluded+','+picker+',pre,code')&&charlieIdentity(node))return true;
  }
  if(!/charlie/i.test(text) && !container.querySelector('img,[data-label],[aria-label],[title]'))return false;
  for(const node of container.querySelectorAll(skillChip+',span,img')){
    if(node.closest(excluded+','+picker+',pre,code'))continue;
    if(node.matches(skillChip) && (charlieIdentity(node)||charlieLabel(node)))return true;
    if(node.matches('img') && charlieLabel(node))return true;
    if(node.matches('span') && charlieLabel(node) &&
       (node.querySelector('img,svg') || node.previousElementSibling?.matches('img,svg') ||
        node.closest(skillChip) || node.parentElement?.querySelector(':scope > img') || node.matches('[class*="mention" i],[class*="skill" i],[class*="text-link" i],[class*="inline-flex"]')))return true;
  }
  // An unwrapped text node immediately following the icon has no label of its own.
  for(const icon of container.querySelectorAll('img')){
    if(icon.closest(excluded+','+picker+',pre,code'))continue;
    const tail=icon.nextSibling;
    if(tail?.nodeType===3 && charlieLabel(tail))return true;
  }
  return false;
}
function draftMentionsCharlie(){
  return [...document.querySelectorAll(editors)].some(hasCharlieMention);
}
const turnRoutes=new WeakMap();
function pluginEvidence(main){
  if(location.pathname.startsWith('/g/')&&charlieLink(location.pathname))return 'route';
  let selected=false,used=false;
  for(const node of document.querySelectorAll(identities+','+names)){
    if(node.closest(excluded)||node.closest(picker))continue;
    const turn=node.closest(conversationTurns);
    if(turn){
      const tagged=node.matches('[data-type="mention"],[data-mention],[data-testid*="mention" i],[data-testid*="plugin" i]');
      const assistantLink=node.matches('a[href]')&&node.closest('[data-message-author-role="assistant"],[data-turn="assistant"]');
      if(!assistantLink&&node.closest(userBubble)&&main.contains(turn)&&!node.closest('pre,code')&&(charlieIdentity(node)||(tagged&&charlieLabel(node)))){
        if(!turnRoutes.has(node))turnRoutes.set(node,location.pathname);
        if(turnRoutes.get(node)===location.pathname)used=true;
      }
      continue;
    }
    const inComposer=node.closest(composer);
    const inHeader=node.closest('header,[role="banner"]');
    if(!inComposer&&!inHeader)continue;
    const chip=node.matches('[data-type="mention"],[data-mention],[data-testid*="plugin" i],[data-testid*="chip" i],[data-testid*="mention" i]');
    if(charlieIdentity(node)||charlieLabel(node,chip||!!inComposer&&node.matches('button,[role="button"],[contenteditable="false"]')))selected=true;
  }
  if(!used){
    for(const row of main.querySelectorAll(userBubble)){
      if(!hasCharlieMention(row))continue;
      if(!turnRoutes.has(row))turnRoutes.set(row,location.pathname);
      if(turnRoutes.get(row)===location.pathname){used=true;break}
    }
  }
  return used?'turn':(selected||draftMentionsCharlie())?'selection':null;
}
function choseCharlie(target){
  const item=target?.closest?.('[role="option"],[role="menuitem"],[role="menuitemcheckbox"],[cmdk-item],[role="menuitemradio"],button,[data-plugin-id],[data-mention-id],[data-skill-id],[data-app-id],[data-testid*="mention-option" i],[data-testid*="suggestion" i]');
  if(!item||item.closest('nav,[role="navigation"],[hidden],[aria-hidden="true"]')||item.closest(conversationTurns))return false;
  if(item.closest('aside,'+editors)&&!item.closest(picker))return false;
  if(/^(remove|retirer|supprimer|désélectionner)\b/i.test(item.getAttribute('aria-label')||''))return false;
  return charlieIdentity(item)||charlieLabel(item,true)||
    [...item.querySelectorAll(identities+',strong,span,div,img')].some(n=>charlieIdentity(n)||charlieLabel(n,true));
}

// Save relative coordinates per origin. A portrait at either horizontal
// limit keeps the original rail. Anywhere in between it floats over the page.
function portraitDock(host,handle,onMove,onShift){
  const root=document.documentElement,key='charlie-portrait-dock-1';
  let xRatio=1,yRatio=.12,drag=null,stage=null;
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(Number.isFinite(saved?.y)){
      xRatio=Number.isFinite(saved.x)?clamp(saved.x):saved.side==='left'?0:1;
      yRatio=clamp(saved.y);
    }
  }catch{}
  function persist(){
    try{localStorage.setItem(key,JSON.stringify({x:xRatio,y:yRatio}))}catch{}
  }
  function geometry(){
    const width=root.clientWidth||window.innerWidth,height=window.innerHeight;
    const inset=Math.min(10,width*.02);
    const compact=width<700||height<240;
    const toolbar=adapter?0:compact?28:35, gap=adapter?0:compact?4:6;
    const portrait=Math.max(1,Math.min(compact?clamp(width*.14,90,100):clamp(width*.17,124,236),
      height*.52,width-2*inset-toolbar-gap));
    const size=portrait+toolbar+gap;
    return {width,height,size,inset,compact,toolbar,gap,rail:Math.ceil(size+2*inset),
      horizontal:Math.max(0,width-2*inset-size),
      travel:Math.max(0,height-2*inset-Math.max(portrait,compact?53:66))};
  }
  function position(x,y){
    host.style.setProperty('left',Math.round(x)+'px');
    host.style.setProperty('top',Math.round(y)+'px');
  }
  function layout(){
    const g=geometry();
    if(xRatio===0||xRatio===1){
      root.setAttribute('data-charlie-side',xRatio===0?'left':'right');
      root.style.setProperty('--charlie-rail',g.rail+'px');
    }else{
      root.removeAttribute('data-charlie-side');
      root.style.removeProperty('--charlie-rail');
    }
    host.style.setProperty('width',g.size+'px');
    host.style.setProperty('--toolbar',g.toolbar+'px');
    host.style.setProperty('--gap',g.gap+'px');
    host.toggleAttribute('data-compact',g.compact);
    if(!drag)position(g.inset+xRatio*g.horizontal,g.inset+yRatio*g.travel);
  }
  function down(e){
    if(drag||e.button!==0||e.isPrimary===false)return;
    const box=host.getBoundingClientRect();
    onMove();
    drag={px:e.clientX,py:e.clientY,id:e.pointerId,x:e.clientX-box.left,y:e.clientY-box.top};
    try{handle.setPointerCapture(e.pointerId)}catch{drag=null;return}
    handle.setAttribute('data-dragging','');e.preventDefault();
  }
  function move(e,drop=false){
    if(!drag||e.pointerId!==drag.id)return;
    const g=geometry();
    const x=clamp(e.clientX-drag.x,g.inset,g.width-g.size-g.inset);
    const y=clamp(e.clientY-drag.y,g.inset,g.inset+g.travel);
    if(!drop){
      onShift(e.clientX-drag.px,e.clientY-drag.py);
      drag.px=e.clientX;drag.py=e.clientY;
      position(x,y);return;
    }
    if(g.horizontal)xRatio=clamp((x-g.inset)/g.horizontal);
    if(g.travel)yRatio=clamp((y-g.inset)/g.travel);
    cancel();persist();
  }
  function cancel(){
    if(drag){
      const id=drag.id;drag=null;
      if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);
    }
    handle.removeAttribute('data-dragging');layout();
  }
  function keyboard(e){
    if(drag||e.ctrlKey||e.altKey||e.metaKey)return;
    const g=geometry(),step=e.shiftKey?1:16;
    switch(e.key){
      case 'ArrowLeft': xRatio=clamp(xRatio-step/Math.max(1,g.horizontal));break;
      case 'ArrowRight': xRatio=clamp(xRatio+step/Math.max(1,g.horizontal));break;
      case 'ArrowUp': yRatio=clamp(yRatio-step/Math.max(1,g.travel));break;
      case 'ArrowDown': yRatio=clamp(yRatio+step/Math.max(1,g.travel));break;
      case 'Home': xRatio=0;break;
      case 'End': xRatio=1;break;
      default:return;
    }
    onMove();e.preventDefault();e.stopPropagation();layout();persist();
  }
  handle.tabIndex=0;
  handle.title='Glisse Charlie où tu veux. Flèches pour déplacer, Maj + flèches pour affiner.';
  handle.setAttribute('aria-label','Déplacer Charlie. Utilise les flèches du clavier ou fais glisser le portrait.');
  handle.addEventListener('pointerdown',down);
  handle.addEventListener('pointermove',e=>move(e));
  handle.addEventListener('pointerup',e=>move(e,true));
  handle.addEventListener('pointercancel',cancel);
  handle.addEventListener('lostpointercapture',()=>{if(drag)cancel()});
  handle.addEventListener('keydown',keyboard);
  window.addEventListener('resize',cancel);
  layout();
  return {
    get inward(){return xRatio<.5?1:-1},
    get room(){return clamp((parseFloat(host.style.top)-4)/Math.max(1,parseFloat(host.style.width)*.25))},
    attach(parent){
      const next=parent===root||parent===document.body?null:parent;
      if(stage!==next){
        stage?.removeAttribute('data-charlie-stage');stage=next;
        stage?.setAttribute('data-charlie-stage','');
      }
    },
    close(){
      window.removeEventListener('resize',cancel);
      if(drag)cancel();
      stage?.removeAttribute('data-charlie-stage');
      root.removeAttribute('data-charlie-side');root.style.removeProperty('--charlie-rail');
    }
  };
}

(()=>{
  'use strict';
  const FLAG='data-charlie-presence-v291';
  const voiceArea = 'dialog[open],[role="dialog"],[data-speaker],[data-speaker-role],[data-testid*="transcript" i],[data-testid*="caption" i]';
  const roleTests = '[data-testid*="user-transcript" i],[data-testid*="assistant-transcript" i],[data-testid*="transcript-user" i],[data-testid*="transcript-assistant" i],[data-testid*="user-caption" i],[data-testid*="assistant-caption" i],[data-testid*="caption-user" i],[data-testid*="caption-assistant" i]';
  const roles = '[data-message-author-role],[data-author-role],[data-message-role],[data-turn="user"],[data-turn="assistant"],[data-author="user"],[data-author="assistant"],[data-role="user"],[data-role="assistant"],[data-speaker],[data-speaker-role],[data-testid^="conversation-turn-"],[data-testid="user-message"],[data-testid="assistant-message"],' + roleTests;
  const css=`
  :host{all:initial;position:fixed;z-index:2147480000;pointer-events:none;display:grid;grid-template-columns:minmax(0,1fr) var(--toolbar);align-items:center;gap:var(--gap);font:13px/1.35 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif}
  figure{min-width:0;touch-action:none;user-select:none;pointer-events:auto;cursor:grab;margin:0;position:relative;overflow:hidden;border-radius:20px;box-shadow:0 12px 40px #06141b32,0 0 0 1px #ffffff18;background:#142b31}
  figure[data-dragging]{cursor:grabbing}figure:focus-visible{outline:2px solid #65dab5;outline-offset:2px}
  .controls{display:grid;grid-template-columns:minmax(0,1fr);gap:2px;width:100%;padding:2px;box-sizing:border-box;border-radius:20px;border:1px solid #ffffff3d;background:#10292ff0;box-shadow:0 2px 6px #0005;pointer-events:auto}
  .charlie-control{appearance:none;display:grid;place-items:center;min-width:0;height:29px;padding:0;border:0;border-radius:16px;background:transparent;color:#effaf8;cursor:pointer}
  .charlie-control svg{width:18px;height:18px;pointer-events:none;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
  .charlie-control[aria-pressed=true]{color:#102a24;background:#9beacb}
  .charlie-control[aria-disabled=true]{opacity:.47;cursor:default}
  .charlie-control[aria-disabled=false]:hover{box-shadow:inset 0 0 0 1px #baf2dd}
  .charlie-control:focus-visible{outline:2px solid #fff;outline-offset:1px}
  :host([data-compact]) .controls{gap:1px;padding:1px}:host([data-compact]) .charlie-control{height:24px}:host([data-compact]) .charlie-control svg{width:16px;height:16px}
  canvas{display:block;width:100%;height:auto;aspect-ratio:1/1}
  canvas.crown{position:absolute;left:0;bottom:100%;width:calc(100% - var(--toolbar) - var(--gap));height:auto;aspect-ratio:auto;pointer-events:none}
  canvas.crown[hidden]{display:none}
  figure[data-prop] figcaption{opacity:0}
  figcaption{position:absolute;bottom:0;left:0;right:0;display:flex;align-items:center;gap:8px;padding:24px 14px 11px;background:linear-gradient(transparent,#07171bdc);color:#eafaf5;font-weight:600;letter-spacing:.01em}
  figcaption{transition:opacity .15s}figure[data-reading] figcaption,figure[data-asleep] figcaption{opacity:0}
  small{font-size:11px;font-weight:400;color:#d9ebe5;white-space:nowrap}.dot{background:#92efcd;width:6px;height:6px;border-radius:50%}
  @media(max-width:950px){figure{border-radius:12px}figcaption{padding:14px 6px 6px;flex-wrap:wrap;gap:4px}small{white-space:normal}}
  @media(max-width:699px){figcaption{font-size:10px;padding:8px 4px 3px}small,.dot{display:none}}
  figure[data-thinking] figcaption{justify-content:center;bottom:4%;left:50%;right:auto;transform:translateX(-50%);background:#092831da;border:1px solid #89c5cf55;border-radius:20px;padding:3px 8px;gap:4px;box-shadow:0 2px 8px #05162770}
  figure[data-thinking] figcaption span:not(.dot){display:none}
  figure[data-thinking] small{display:block;color:white;font-size:12px;font-weight:650;white-space:nowrap}
  figure[data-thinking] .dot{background:#8ad6cb;box-shadow:none}
  @media(max-width:699px){figure[data-thinking] small{font-size:10px}figure[data-thinking] figcaption{padding:1px 5px}}
  `;
  let host=null,dock=null,canvas,caption,meetingButton=null,captionButton=null,actor,dialogue,renderer,rid=0,revision=0;
  let previousPath=null,source=null,sourceAt=-10,lastT=0,voiceUi=false,lastUi=0;
  let timer=0,threadSeen=false,baseline=true,resize=null,lastUser=null,lastAnswer=null,lastProbe=0;
  const ids=new WeakMap();let nextID=0;
  const time=()=>performance.now()/1000;
  let life=null, reader=null, busy=false, voiceOutput=false,toolActive=false;
  let thinking=new Thinking(), sentRevision=0;
  function sendThought(t){
    if(sentRevision===thinking.revision)return;
    sentRevision=thinking.revision;
    meeting.send({kind:'thought',thought:thinking.snapshot(t)});
  }
  function audible(t){
    activity(t);
    thinking.speak(t);
    busy=false; // Speech owns the idle clock, even across a suspended frame.
    sendThought(t);
  }
  function activity(t=time()){
    if(reader?.active(t))meeting.send({kind:'reader',clock:reader.snapshot(t)});
  }
  function checkBusy(question=false,reply=false,cancel=false,answer=lastAnswer){
    // Visual inference is reserved for captions. Only attributed messages can
    // change the thinking state when the UI exposes no explicit work signal.
    const t=time(),state=adapter ? adapter.signals(t) : signals(document,answer?.attributedRole?answer:null);
    if(adapter && !state.generating && thinking.active)thinking.finish(t,state.complete);
    if(state.voiceProcessing&&!thinking.voiceProcessing)life?.behavior.prepare(t);
    const spoke=voiceOutput;
    voiceOutput=state.output&&!state.listening;
    if(spoke&&!voiceOutput&&!playback.media){
      // Drop the caption estimate at the end of the voice turn. If real
      // samples are still arriving, their last syllables keep priority.
      playback.transport(false);playing=false;
      dialogue?.endCaption();
      if(t-Math.max(sourceAt,directAt)>.15)endPlayback();
    }
    if(state.listening&&!thinking.userSpeaking)dialogue?.close();
    if(state.toolActive&&!toolActive)dialogue?.endCaption();
    toolActive=state.toolActive;
    thinking.observe(t,{...state,question,reply,cancel,voice:voiceUi||state.voiceProcessing||state.listening||voiceOutput});
    if(state.listening||(!voiceUi&&!state.voiceProcessing&&!voiceOutput&&state.ready&&state.complete))dialogue?.endCaption();
    const active=state.listening||thinking.active;
    if(active||busy)activity(t);
    busy=active;
    sendThought(t);
  }
  function fit(){
    if(!canvas)return;
    const size=Math.max(140,Math.min(1450,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,3))));
    if(renderer?.fitWidth&&size<renderer.fitWidth*.87)life?.resize(time());
    if(renderer)renderer.fitWidth=size;
    if(size!==canvas.width||size!==canvas.height){canvas.width=size;canvas.height=size}
  }
  const voiceControls=[
    '[data-voice-state]:not([data-voice-state="off"]):not([data-voice-state="closed"])',
    '[data-testid="voice-mode-dialog"]','[data-testid="voice-mode-orb"]',
    '[data-testid="voice-mode-button"][aria-pressed="true"]',
    '[data-testid="voice-mode-button"][data-state="on"]',
    ...['mute','unmute','stop','end','disconnect','microphone'].map(id=>'[data-testid^="voice-mode-'+id+'"]')
  ].join(',');
  function voiceVisible(){
    if(adapter)return false;
    if(source?.remote===true&&time()-sourceAt<.8)return true;
    return [...document.querySelectorAll(voiceControls)].some(el=>
      !el.closest('[hidden],[inert]')&&el.checkVisibility({checkVisibilityCSS:true}));
  }
  function meter(event){
    if(!host||typeof event.detail!=='string'||event.detail.length>500)return;
    try{
      const data=JSON.parse(event.detail);
      if(typeof data.media==='boolean'){
        playback.transport(data.media);
        playing=false;
        if(!data.media)endPlayback();
        else activity(time());
        return;
      }
      for(const k of ['level','round','spread','formant','hiss'])if(!Number.isFinite(data[k])||data[k]<0||data[k]>1)return;
      source=data;sourceAt=time();playback.sample(sourceAt,data.level);
      if(data.drained&&!playback.media&&!voiceUi&&!(direct?.level>.033&&sourceAt-directAt<.11)){
        playback.transport(false);endPlayback();return;
      }
      if(data.level>.035)audible(sourceAt);
      if(!direct||sourceAt-directAt>.5)meeting.audio(data,sourceAt);
    }catch{}
  }
  const pinKey='charlie-presence-thread-v14:';
  let viewId='',mode=null,modeRevision=-1,readingMode=false,autoPending=false;
  let offDraft=false, pendingSend=null, enabling=false;
  function acceptMode(state){
    if(!state||!Number.isInteger(state.revision)||state.revision<modeRevision)return;
    const changed=modeRevision!==state.revision||mode!==state.mode;
    modeRevision=state.revision;mode=state.mode;
    // Session preference belongs to this tab. A new tab may inherit a copy
    // of the opener's page storage, including a previous version's OFF flag.
    if(mode===false){
      if(changed){offDraft=!adapter&&draftMentionsCharlie();pendingSend=null}
      // Stop before any scan, even if the body is being replaced by ChatGPT.
      document.documentElement.setAttribute('data-charlie-off','');
      if(host||meeting.active)unmount();
      if(adapter)return;
      manualPath=choicePath=null;carryUntil=0;
      try{sessionStorage.removeItem(transferKey)}catch{}
      return;
    }
    offDraft=false;pendingSend=null;
    document.documentElement.removeAttribute('data-charlie-off');
    if(changed)schedule();
  }
  async function loadMode(){
    if(readingMode)return;
    readingMode=true;
    try{acceptMode(await chrome.runtime.sendMessage({charlie:'tab-mode',op:'read'}))}
    catch{}finally{readingMode=false}
  }
  async function enableMode(explicit){
    if(mode===true||(explicit?enabling:mode!==null||autoPending))return;
    if(explicit)enabling=true;else autoPending=true;
    try{acceptMode(await chrome.runtime.sendMessage({charlie:'tab-mode',op:explicit?'enable':'auto',
      revision:modeRevision<0?null:modeRevision}))}
    catch{}finally{if(explicit)enabling=false;else autoPending=false}
  }
  let manualPath=null,choicePath=null,carryUntil=0;
  let explicitNavigation=false,transferPath=null;
  const transferKey='charlie-meeting-transfer-291';
  function saveMeeting(path=meeting.path){
    if (!meeting.active) return;
    try { sessionStorage.setItem(transferKey,JSON.stringify({ticket:meeting.ticket,path,fromEmpty:meeting.fromEmpty})); } catch {}
  }
  function forgetMeeting(ticket){
    try { if(JSON.parse(sessionStorage.getItem(transferKey))?.ticket===ticket)sessionStorage.removeItem(transferKey); } catch {}
  }
  const entryPath=path=>path==='/'||/^\/g\/[^/]+\/?$/.test(path||'');
  function firstThread(from,to){
    return entryPath(from)&&isThread(to)&&!explicitNavigation&&
      (carryUntil>time()||choicePath===from||manualPath===from||meeting.active&&(meeting.canFollowThread||voiceUi||voiceVisible()||meeting.privateUsers.size===0));
  }
  const threadId=path=>/(?:^|\/)c\/([^/]+)\/?$/.exec(path||'')?.[1];
  const isThread=path=>!!threadId(path);
  const sameThread=(a,b)=>!!threadId(a)&&threadId(a)===threadId(b);
  function remember(path){if(!adapter&&isThread(path))try{sessionStorage.setItem(pinKey+path,'1')}catch{}}
  function remembered(path){try{return isThread(path)&&sessionStorage.getItem(pinKey+path)==='1'}catch{return false}}
  function submitted(written=false){
    if(mode===false){
      if(written&&draftMentionsCharlie())invokeCharlie();
      else if(written&&!pendingSend){
        // Some composers expose the chosen skill only in the posted bubble.
        // Match a new turn after this submission, never a restored history.
        pendingSend={before:root().querySelectorAll(userBubble).length,until:time()+5,path:location.pathname};
      }
      return;
    }
    activity();
    if(written && host)checkBusy(true);
    if(draftMentionsCharlie())invokeCharlie();
    explicitNavigation=false;meeting.postedQuestion();
    if(threadSeen||choicePath===location.pathname||pluginEvidence(root())){
      carryUntil=time()+60;remember(location.pathname);
    }
  }
  function invokeCharlie(){
    activity();
    enableMode(true);
    explicitNavigation=false;choicePath=location.pathname;carryUntil=time()+60;
    remember(choicePath);schedule();
  }
  function picked(target){
    if(choseCharlie(target))invokeCharlie();
  }
  if(adapter){
    adapter.listen({active:()=>!!host&&mode===true,activity,submit(){
      life?.heard(time());checkBusy(true);
    },cancel(){checkBusy(false,false,true)}});
  }else{
  document.addEventListener('pointerdown',event=>picked(event.target),true);
  document.addEventListener('click',event=>{
    const target=event.target;
    if(host&&target.closest?.('[data-testid="read-aloud-turn-action-button"],[data-testid="read-aloud-button"]')){
      life?.behavior.prepare(time());
    }
    if(host&&isStop(target)){checkBusy(false,false,true);return}
    const anchor=target.closest?.('a[href]');
    if(anchor && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && anchor.target!=='_blank'){
      const dest=new URL(anchor.href,location.href);
      if(dest.origin===location.origin && dest.pathname!==location.pathname && !sameThread(location.pathname,dest.pathname) &&
          (isThread(dest.pathname)||entryPath(dest.pathname))){explicitNavigation=true;carryUntil=0}
    }
    const send=target.closest?.('button[type="submit"],[data-testid="send-button"]');
    if(send)submitted(send.matches('[data-testid="send-button"]')||hasDraft(send.closest('form')));
    const button=target.closest?.('button');
    if(threadSeen&&button?.matches('[data-testid="voice-mode-button"],[data-testid="composer-speech-button"],[data-testid="start-voice-button"]'))submitted();
    picked(target);
  },true);
  document.addEventListener('input',event=>{
    const editor=event?.target?.closest?.(editors);
    if(editor&&!editor.closest(excluded))activity();
    if(editor){
      const mention=hasCharlieMention(editor);
      if(mention&&!offDraft)invokeCharlie();
      if(mode===false)offDraft=mention;
    }
    schedule();
  },true);
  function hasDraft(form){
    const field=form?.querySelector('#prompt-textarea,textarea,[contenteditable="true"],[contenteditable="plaintext-only"]');
    return !!(field?.value??field?.textContent)?.trim();
  }
  document.addEventListener('submit',e=>submitted(hasDraft(e.target)),true);
  document.addEventListener('keydown',event=>{
    if(!['Enter','Tab'].includes(event.key)||event.isComposing)return;
    const target=event.target;
    const active=target.closest?.('[aria-activedescendant]')?.getAttribute('aria-activedescendant');
    if(active&&choseCharlie(document.getElementById(active)))picked(document.getElementById(active));
    else if(choseCharlie(target))picked(target);
    else if(event.key==='Enter'&&!event.shiftKey&&target.closest?.(composer)){
      const field=target.closest(editors);
      submitted(!!(field?.value??field?.textContent)?.trim()&&!target.closest(picker));
    }
  },true);
  }
  let link=null,linked=false,direct=null,directAt=-10,issue=false;
  function release(){
    const port=link;link=null;linked=false;direct=null;directAt=-10;issue=false;
    try{port?.disconnect()}catch{}
  }
  function connectAudio(){
    if(link&&linked)return Promise.resolve(true);
    release();
    return new Promise(resolve=>{
      const port=chrome.runtime.connect({name:'charlie-tab-meter:'+viewId});link=port;
      const timeout=setTimeout(()=>{if(link===port&&!linked)release();resolve(false)},3000);
      port.onMessage.addListener(m=>{
        if(link!==port)return;
        if(m.type==='ready'){clearTimeout(timeout);linked=true;resolve(true)}
        if(m.type==='sample'){direct=m;directAt=time();playback.sample(directAt,m.level);issue=false;if(m.level>.035)audible(directAt);meeting.audio(m,directAt)}
        if(m.type==='ended'){
          direct=null;directAt=-10;issue=true;
          if(!playback.media&&time()-sourceAt>.15){playback.transport(false);endPlayback()}
        }
      });
      port.onDisconnect.addListener(()=>{
        void chrome.runtime.lastError;
        clearTimeout(timeout);
        if(link===port){link=null;linked=false;direct=null;directAt=-10;issue=true}
        resolve(false);
      });
    });
  }
  chrome.runtime.onMessage.addListener((message,sender,reply)=>{
    if(sender.id!==chrome.runtime.id)return;
    if(adapter && ['meeting-window-closed','resume-meeting'].includes(message?.charlie))return;
    if(message?.charlie==='meeting-window-closed'){
      if(sender.tab)return;
      if(meeting.ticket===message.ticket)meeting.stop();
      forgetMeeting(message.ticket);
      reply({ok:true});return;
    }
    if(message?.charlie==='resume-meeting'){
      if(sender.url?.split('#')[0]!==chrome.runtime.getURL('reunion.html'))return;
      const resume=async()=>{
        if(modeRevision<0)await loadMode();
        if(modeRevision<0 || !document.body)return {retry:true};
        if(previousPath!==location.pathname)scan();
        if(mode===false)return {ended:true};
        if(meeting.active)return meeting.ticket===message.ticket && meeting.path===location.pathname ? {ok:true} : {ended:true};
        const saved=JSON.parse(sessionStorage.getItem(transferKey));
        if(!saved || saved.ticket!==message.ticket || (saved.path!==location.pathname && !sameThread(saved.path,location.pathname)))return {ended:true};
        const base=saved.fromEmpty ? {users:[],answers:[]} : meeting.baseline();
        if(!base)return {retry:true};
        base.fromEmpty=!!saved.fromEmpty;
        meeting.begin(base,saved.ticket,true);
        return {ok:true};
      };
      resume().then(reply,()=>reply({retry:true}));
      return true;
    }
    if(message?.charlie==='ready-291'){reply({ready:true});return}
    if(message?.charlie==='apply-tab-mode'){
      acceptMode(message.state);
      if(mode===false){reply({visible:false,viewId:''});return}
      if(mode){manualPath=location.pathname;remember(manualPath)}
      scan();reply({visible:!!host,viewId});
    }else if(message?.charlie==='port'){
      if(!host||message.viewId!==viewId){reply({ok:false});return}
      connectAudio().then(ok=>reply({ok:ok&&message.viewId===viewId}),()=>reply({ok:false}));return true;
    }else if(message?.charlie==='error'&&host&&message.viewId===viewId){issue=true;reply({ok:true})}
  });
  function container(){
    if(document.fullscreenElement)return document.fullscreenElement;
    // Voice mode can use a native modal in the browser's top layer.
    const modals=[...document.querySelectorAll('dialog[open]')];
    const modal=modals.at(-1);
    if(modal&&voiceVisible())return modal;
    return document.documentElement;
  }
  function attach(){
    const parent=container();
    if(host&&host.parentNode!==parent)parent.append(host);
    dock?.attach(parent);
    document.documentElement.setAttribute(FLAG,'');
  }
  let playback=new TabPlayback();
  let playing=false,muted=false,lastPoll=-10,pollTicket=null,stateAt=-10;
  function endPlayback(){
    source=direct=null;sourceAt=directAt=-10;playing=false;
    dialogue?.endPlayback();
    meeting.send({kind:'playback-end'});
  }
  function refreshPlayback(t){
    if(t-lastPoll<(voiceUi||thinking.active||playing||playback.media ? .12 : .30)||pollTicket!==null)return;
    const ticket=revision;pollTicket=ticket;lastPoll=t;
    chrome.runtime.sendMessage({charlie:'playback-state'}).then(state=>{
      if(revision!==ticket||!state)return;
      stateAt=time();muted=state.muted;playing=playback.update(stateAt,state.playing&&!muted);
      if(playing)activity(stateAt);
    }).catch(()=>{}).finally(()=>{if(pollTicket===ticket)pollTicket=null});
  }
  function loop(ms){
    if(mode!==true||!host||!renderer||!reader)return;
    rid=requestAnimationFrame(loop);if(document.hidden)return;
    const t=ms/1000,dt=clamp(t-lastT,0,.065);lastT=t;
    if(t-lastUi>.75){voiceUi=voiceVisible();lastUi=t;checkBusy()}
    else if((thinking.active&&t>=thinking.hold)||t>=thinking.retryAt)checkBusy();
    refreshPlayback(t);
    const native=direct&&t-directAt<.115;
    const pageAudio=t-sourceAt<(source?.remote ? .15 : .105)?source:null;
    const audio=native&&!(direct.level<=.033&&pageAudio?.level>.033)?direct:pageAudio;
    const fresh=t-stateAt<1.6;
    const silentTab=fresh&&muted;
    const allowFallback=!silentTab&&!thinking.userSpeaking;
    const speech=dialogue.frame(t,dt,silentTab?null:audio,
      allowFallback&&voiceUi&&!toolActive,allowFallback&&(voiceOutput||playback.estimate(fresh&&playing)));
    const pose=actor.frame(t,speech.level,speech.speaking,reduced.matches);
    if(speech.speaking)audible(t);
    else if(busy)activity(t);
    if(meeting.active)reader.active(t);
    const idle=Math.max(0,t-reader.last);
    const showBook=idle<298||reduced.matches;
    if(!showBook)reader.putAway();
    const scene=life.frame(t,{success:thinking.success,idle,reading:showBook?reader.frame(t,reduced.matches):null,
      reduced:reduced.matches,meeting:meeting.active,listen:thinking.userSpeaking,
      side:dock.inward,room:dock.room,talking:speech.speaking,busy:thinking.active});
    const reading=scene.reading;
    const thought=reading?null:thinking.frame(t,reduced.matches);
    const inBook=!!reading&&reading.lift>.08;
    const working=!!thought?.working&&!speech.speaking;
    if(canvas.parentElement.hasAttribute('data-thinking')!==working)canvas.parentElement.toggleAttribute('data-thinking',working);
    if(canvas.parentElement.hasAttribute('data-reading')!==inBook){
      canvas.parentElement.toggleAttribute('data-reading',inBook);
    }
    const figure=canvas.parentElement;
    const prop=!!(scene.kind||scene.season?.action);
    if(figure.hasAttribute('data-prop')!==prop)figure.toggleAttribute('data-prop',prop);
    if(figure.dataset.scene!==scene.state)figure.dataset.scene=scene.state;
    const asleep=scene.state==='sleep'||scene.state==='doze';
    if(figure.hasAttribute('data-asleep')!==asleep){
      figure.toggleAttribute('data-asleep',asleep);
    }
    const description=asleep?'Charlie se repose':inBook?
      (reading.christmas?'Charlie lit « Comment comprendre les humains à Noël »':'Charlie lit « L’humanité pour les nuls »'):
      'Visage animé de Charlie';
    if(canvas.getAttribute('aria-label')!==description)canvas.setAttribute('aria-label',description);
    renderer.draw(pose,speech,reading,thought,scene);
    meeting.articulate(speech,t);
    const label=speech.speaking?(speech.rhythmic?'Parole · rythme estimé':speech.estimated?'Transcription':'Voix reçue'):
      thought?.working?'Réfléchit…':asleep?'Au repos':silentTab?'Onglet en sourdine':native?'Son relié · silence':issue?'Animation automatique':audio?'Son détecté · silence':'Prêt à écouter';
    if(caption.textContent!==label)caption.textContent=label;
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function setMeetingState(state){
    const active=state==='live'||state==='opening'||state==='reconnecting';
    if(reader)reader.active(time());
    const title={idle:'Ouvrir le mode réunion',opening:'Annuler l’ouverture',live:'Arrêter la projection',reconnecting:'Reconnexion en cours · arrêter la projection',failed:'Réessayer d’ouvrir le mode réunion'}[state];
    controls.update(meetingButton,active,true,title);
    refreshCaptions();
  }
  function refreshCaptions(){
    const available=!!meeting.port;
    const title=!available?'Sous-titres · ouvre le mode réunion':meeting.captions?'Masquer le fil de la réunion':'Afficher le fil de la réunion';
    controls.update(captionButton,meeting.captions,available,title);
  }
  const meeting=adapter ? Object.freeze({
    active:false, send(){}, audio(){}, articulate(){}, stop(){}
  }) : new MeetingHost({
    baseline(){
      explicitNavigation=false;scan();
      if(!host)return null;
      const [main, voice] = transcriptSurfaces(currentRows(true), true);
      const surfaces=[main,voice].map(rows=>rows.map(entry=>{const {role,id,text,live}=entry.read();return {role,id,text,live}}).filter(row=>row.text));
      const messages=surfaces.flat();
      return {
        users:messages.filter(row => row.role === 'user'), answers:messages.filter(row => row.role === 'assistant'),
        surfaces, mainRowsAtStart:main.length, voiceRowsAtStart:voice.length,
        emptyThread:!messages.length && !voiceVisible() && isThread(location.pathname) &&
          !!root().querySelector('[aria-busy="true"],[data-testid*="skeleton" i]')
      };
    },
    onState(state){if(state==='opening'||state==='live')saveMeeting();setMeetingState(state)},
    onEnd(ticket,transferring){if(!transferring)forgetMeeting(ticket)},
    onCaptions:refreshCaptions,
    onTick(){
      if(location.pathname!==previousPath){scan();if(!meeting.active)return}
      const t=time();
      voiceUi=voiceVisible();lastUi=t;
      refreshPlayback(t);
      if(timer || t-lastScanAt>3)scan();
      checkBusy();
      const output=!thinking.userSpeaking&&(voiceOutput||playback.estimate(t-stateAt<2&&playing));
      const silenced=t-stateAt<2&&muted;
      if(document.hidden&&output&&!silenced)audible(t);
      meeting.send({kind:'state',listening:thinking.userSpeaking,voice:voiceUi&&!thinking.userSpeaking&&!toolActive,
        playing:output,muted:silenced,clock:reader?.snapshot(t),thought:thinking.snapshot(t)});
    }
  });
  window.navigation?.addEventListener('navigate',e=>{
    if(!meeting.active)return;
    const to=new URL(e.destination.url);
    const same=to.origin===location.origin && (to.pathname===meeting.path || sameThread(meeting.path,to.pathname));
    const promoted=to.origin===location.origin && !e.userInitiated && e.navigationType!=='traverse' &&
      !e.sourceElement?.closest?.('a[href]') && firstThread(meeting.path,to.pathname);
    if(!same&&!promoted){
      explicitNavigation=true;transferPath=null;
    }else{
      explicitNavigation=false;transferPath=!e.destination.sameDocument ? to.pathname : null;
    }
    e.signal?.addEventListener('abort',()=>{transferPath=null;explicitNavigation=false},{once:true});
  });
  window.addEventListener('popstate',()=>{if(meeting.active&&location.pathname!==meeting.path&&!sameThread(meeting.path,location.pathname)&&!firstThread(meeting.path,location.pathname))meeting.stop();schedule()});
  function addControls(shadow){
    const group=document.createElement('div');group.className='controls';
    group.setAttribute('role','group');group.setAttribute('aria-label','Commandes de Charlie');
    meetingButton=controls.button('meeting',()=>meeting.toggle());
    captionButton=controls.button('captions',()=>meeting.setCaptions(!meeting.captions));
    group.append(meetingButton,captionButton);shadow.append(group);
    setMeetingState('idle');voiceUi=voiceVisible();
  }
  function mount(){
    if(host||mode!==true)return;
    thinking=new Thinking();sentRevision=0;
    reader=new Reader(time());life=new Life();
    viewId=crypto.randomUUID();
    const ticket=++revision;actor=new Presence(Math.floor(Math.random()*4294967295));dialogue=new Conversation();
    host=document.createElement('aside');host.setAttribute('aria-label','Avatar de Charlie');host.setAttribute('data-charlie-owner','v291');
    const shadow=host.attachShadow({mode:'closed'});
    const style=new CSSStyleSheet();style.replaceSync(css);shadow.adoptedStyleSheets=[style];
    const figure=document.createElement('figure');canvas=makeCanvas(420,420);canvas.setAttribute('aria-label','Visage animé de Charlie');
    const foot=document.createElement('figcaption'),dot=document.createElement('span'),name=document.createElement('span');
    dot.className='dot';name.textContent='Charlie';caption=document.createElement('small');caption.textContent='Chargement…';
    foot.append(dot,name,caption);figure.append(canvas,foot);shadow.append(figure);if(!adapter)addControls(shadow);dock=portraitDock(host,figure,()=>{activity();life?.drag(time())},(x,y)=>life?.shift(time(),x,y));attach();
    const crown=makeCanvas(1,1);crown.hidden=true;crown.className='crown';crown.setAttribute('aria-hidden','true');
    shadow.append(crown);
    // Only the local portrait sees this event. Never track the page pointer.
    figure.addEventListener('pointermove',e=>{
      if(!life||meeting.active||reduced.matches||e.buttons||e.pointerType==='touch')return;
      const b=figure.getBoundingClientRect();
      if(b.width&&b.height)life.pointer(time(),clamp(2*(e.clientX-b.left)/b.width-1,-1,1),
        clamp(2*(e.clientY-b.top)/b.height-.8,-1,1));
    },{passive:true});
    document.documentElement.setAttribute(FLAG,'');window.addEventListener('charlie-presence-v291-mouth',meter);window.dispatchEvent(new Event('charlie-presence-v291-start'));
    resize=new ResizeObserver(fit);resize.observe(canvas);
    binAssets().then(images=>{
      if(ticket!==revision||!host)return;
      renderer=new Avatar(canvas,images,makeCanvas);renderer.crown=crown;fit();lastT=time();rid=requestAnimationFrame(loop);
    }).catch(()=>{if(ticket===revision&&caption)caption.textContent='Recharge cet onglet pour afficher Charlie.'});
  }
  function unmount(){
    // Invalidate pending textures and audio first. Neither timer nor projector
    // teardown can leave a last frame (including an open book) on screen.
    adapter?.reset();
    ++revision;cancelAnimationFrame(rid);rid=0;
    host?.remove();host=null;
    reader=null;life=null;busy=false;thinking=new Thinking();sentRevision=0;
    lastUser=lastAnswer=null;baseline=true;
    meeting.stop();meetingButton=captionButton=null;
    playback=new TabPlayback();playing=muted=voiceOutput=toolActive=false;lastPoll=stateAt=-10;pollTicket=null;
    viewId='';release();dialogue?.close();resize?.disconnect();
    dock?.close();dock=null;canvas=renderer=dialogue=actor=caption=null;source=null;sourceAt=-10;voiceUi=false;
    document.documentElement.removeAttribute(FLAG);window.removeEventListener('charlie-presence-v291-mouth',meter);
    window.dispatchEvent(new Event('charlie-presence-v291-end'));
  }
  function root(){return document.querySelector('main,[role="main"]')||document.body}
  const inferredRoles=new WeakMap();
  const bubbleClass='.user-message-bubble,[class*="bg-user-message"],[data-testid="user-message"]';
  const skipVoice='nav,header,footer,aside,form,button,textarea,[contenteditable="true"],[role="navigation"],[role="toolbar"],[role="menu"],[role="listbox"],[hidden],[aria-hidden="true"],details,.sr-only';
  const speakerAttrs=['data-message-author-role','data-speaker','data-speaker-role','data-author-role','data-message-role','data-author','data-role','data-turn'];
  function speakerOf(value){
    const word=normalise(value||'');
    if(/^(user|human|you|vous|utilisateur|speaker-user)$/.test(word))return 'user';
    if(/^(assistant|model|agent|bot|ai|chatgpt|charlie|speaker-assistant)$/.test(word))return 'assistant';
    return null;
  }
  function renderedPairRows(surface,omit=null,visual=voiceUi||meeting.active){
    // Integrated Voice can render an unlabelled bubble followed by a streamed paragraph.
    // Use the bubble and its neighbouring reply, never the text of the whole page.
    const userSelector=bubbleClass+', [data-message-author-role="user"], [data-turn="user"]';
    const extra=new Set(), candidates=new Set(surface.querySelectorAll(userSelector));
    if(surface.matches(userSelector))candidates.add(surface);
    if(visual&&surface.getBoundingClientRect&&document.createTreeWalker){
      const bounds=surface.getBoundingClientRect();
      const box=bounds.width?bounds:{left:0,width:window.innerWidth,height:window.innerHeight};
      if(box.width>100){
        const skip=skipVoice+','+roles+','+bubbleClass+',.markdown,[data-is-streaming]';
        const leaves=document.createTreeWalker(surface,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
          acceptNode(node){
            if(node.nodeType===3)return NodeFilter.FILTER_ACCEPT;
            return node===omit || node.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
          }
        });
        const visited=new WeakSet();
        let leaf;
        while((leaf=leaves.nextNode())){
          if(!leaf.nodeValue.trim())continue;
          const parent=leaf.parentElement;
          if(!parent)continue;
          for(let n=parent;n&&n!==surface;n=n.parentElement){
            if(visited.has(n))break;visited.add(n);
            const r=n.getBoundingClientRect();
            if(r.width>box.width*.93||r.height>box.height*.65)break;
            if(r.width<24||r.right<box.left+box.width*.74||r.left<box.left+box.width*.06)continue;
            const style=getComputedStyle(n);
            if(parseFloat(style.borderTopLeftRadius)>=8 && style.backgroundColor!=='transparent' &&
               style.backgroundColor!=='rgba(0, 0, 0, 0)' && style.backgroundColor!==''){
              if(!n.querySelector('.markdown,[data-message-author-role="assistant"],[data-turn="assistant"]'))candidates.add(n);
              break;
            }
          }
        }
      }
    }
    const withBubble=new WeakSet();
    for(const item of candidates)for(let n=item;n && n!==surface && !withBubble.has(n);n=n.parentElement)withBubble.add(n);
    for(const bubble of candidates){
      if(omit?.contains(bubble)||bubble.closest(skipVoice)||bubble.closest('[data-message-author-role="assistant"],[data-turn="assistant"],.markdown')||!bubble.getClientRects().length)continue;
      inferredRoles.set(bubble,'user');extra.add(bubble);
      let found=false;
      for(let branch=bubble;branch&&branch!==surface&&!found;branch=branch.parentElement){
        for(let peer=branch.nextElementSibling;peer;peer=peer.nextElementSibling){
          if(omit&&(peer.contains(omit)||omit.contains(peer))){found=true;break}
          if(peer.matches(skipVoice)||!peer.getClientRects().length)continue;
          if(withBubble.has(peer)){found=true;break}
          const labelled=peer.querySelector(roles);
          if(labelled && roleOf(labelled)){found=true;break}
          if(!transcriptText(peer))continue;
          const own=roleOf(peer);
          if(own==='user'){found=true;break}
          const rich=peer.matches('.markdown,[data-message-content]')?peer:peer.querySelector('.markdown,[data-message-content]');
          if(!rich && !own && peer.querySelector('form,textarea,[contenteditable="true"],nav,header,footer')){found=true;break}
          const reply=rich||peer;
          if(peer.matches('time')||(!rich&&!own&&peer.matches('[role="status"]')))continue;
          if(!own&&!rich&&!visual&&!peer.matches('p')&&!peer.querySelector('p'))continue;
          if(!rich&&!own&&reply.getBoundingClientRect&&bubble.getBoundingClientRect){
            const r=reply.getBoundingClientRect(),q=bubble.getBoundingClientRect();
            if(Number.isFinite(r.bottom)&&r.bottom<q.top-2)continue;
          }
          const visible=transcriptText(reply);
          if(!visible||(/^(?:aujourd.hui|hier|today|yesterday|\d{1,2}:\d{2})\b/i.test(visible)&&visible.length<35))continue;
          inferredRoles.set(reply,'assistant');extra.add(reply);found=true;break;
        }
      }
    }
    return extra;
  }
  function leafTurns(rows){
    const members=new Set(rows), redundant=new Set();
    for(const row of rows){
      const role=roleOf(row);
      if(!role)continue;
      for(let parent=row.parentElement;parent;parent=parent.parentElement){
        if(members.has(parent)&&roleOf(parent)===role)redundant.add(parent);
      }
    }
    return rows.filter(row=>!redundant.has(row));
  }
  function sortedRows(rows) {
    return leafTurns([...new Set(rows)].sort((a,b) => a===b ? 0 : a.compareDocumentPosition(b)&4 ? -1 : 1));
  }
  function messageRows(surface, omit, visual) {
    const rows = [...surface.querySelectorAll(roles)].filter(n => !omit?.contains(n) && !n.closest(skipVoice));
    if (surface.matches(roles) && !surface.closest(skipVoice)) rows.unshift(surface);
    if (!visual) return sortedRows(rows);
    const inferred = renderedPairRows(surface,omit,true);
    const markedUsers=new Set([...inferred].filter(n=>inferredRoles.get(n)==='user'));
    // A reply may be the only message mounted in this surface. A markdown response
    // has its own identity even when the matching user bubble is in a voice overlay.
    const stream='.markdown,[data-is-streaming="true"],[data-testid="assistant-message-content"]';
    for (const node of [...(surface.matches(stream)?[surface]:[]), ...surface.querySelectorAll(stream)]) {
      const owner=node.closest(roles);
      if (omit?.contains(node) || node.closest(skipVoice) || node.closest(bubbleClass) || (owner && roleOf(owner)==='user') ||
          node.closest('[data-message-author-role="user"],[data-turn="user"],[data-speaker="user"]') ||
          !node.getClientRects().length) continue;
      let inUser=false;
      for(let n=node;n && n!==surface;n=n.parentElement)if(markedUsers.has(n)){inUser=true;break}
      if(inUser || node.querySelector(bubbleClass+',[data-message-author-role="user"],[data-turn="user"]'))continue;
      inferredRoles.set(node,'assistant');
      inferred.add(node);
    }
    const cover={user:new Set(),assistant:new Set()}, members=new Set(rows);
    for(const row of rows) {
      const covered=cover[roleOf(row)];
      if(covered)for(let n=row;n && !covered.has(n);n=n.parentElement)covered.add(n);
    }
    for (const node of inferred) {
      const role=inferredRoles.get(node);
      if(cover[role].has(node))continue;
      let inside=false;
      for(let n=node.parentElement;n;n=n.parentElement)if(members.has(n)&&roleOf(n)===role){inside=true;break}
      if(!inside)rows.push(node);
    }
    return sortedRows(rows);
  }
  function currentRows(force=false){
    return messageRows(root(),null,force || meeting.active || voiceUi);
  }
  function roleOf(el){
    for(const attr of speakerAttrs){
      const role=speakerOf(el.getAttribute(attr));if(role)return role;
    }
    const test=el.getAttribute('data-testid');
    if(test==='user-message')return 'user';
    if(test==='assistant-message')return 'assistant';
    if(/caption|transcript/i.test(test||'')){
      const who=(test||'').split(/[^a-z]+/i).map(speakerOf).find(Boolean);
      if(who)return who;
    }
    if(inferredRoles.has(el))return inferredRoles.get(el);
    const by=el.querySelector('[data-message-author-role]')?.getAttribute('data-message-author-role');
    if(by==='user'||by==='assistant')return by;
    const label=normalise(el.getAttribute('aria-label')||el.querySelector('h4,h5,h6,.sr-only')?.textContent||'');
    return /^(vous avez dit|you said|vous\s*[:：]|you\s*[:：])/.test(label)?'user':/^(chatgpt|charlie|assistant)(?: (?:a dit|said)|\s*[:：])/.test(label)?'assistant':null;
  }
  function identifyTurn(node){
    const attributed=node.matches('[data-message-author-role]')?node:node.querySelector('[data-message-author-role]')||node;
    const message = attributed.closest('[data-message-id],[data-utterance-id]');
    const turn = attributed.closest('[data-turn-id],[data-testid^="conversation-turn-"]') || node;
    let id = message?.getAttribute('data-message-id') || message?.getAttribute('data-utterance-id') || turn.getAttribute('data-turn-id');
    const test=turn.getAttribute('data-testid')||'';
    if(!id&&/^conversation-turn-[\\w-]+$/i.test(test))id=test;
    if(!id){if(!ids.has(turn))ids.set(turn,'node-'+(++nextID));id=ids.get(turn)}
    return {id,attributed};
  }
  function readTurn(node,role){
    const {id,attributed}=identifyTurn(node);
    const parts=attributed.querySelectorAll('[data-message-content],.markdown,.whitespace-pre-wrap');
    const roots=[...parts].filter(p=>{
      const parent=p.parentElement?.closest('[data-message-content],.markdown,.whitespace-pre-wrap');
      return !parent||!attributed.contains(parent);
    });
    let text=(roots.length?roots:[attributed]).map(part=>transcriptText(part,role==='assistant')).filter(Boolean).join('\n');
    text=(text||'').replace(/^(?:Vous avez dit|ChatGPT a dit|You said|ChatGPT said)\s*[:：]?\s*/i,'').trim();
    const element=roots.length===1?roots[0]:attributed;
    const live=!!attributed.closest(voiceArea) || !root().contains(attributed);
    const final=!!attributed.closest('[data-is-final="true"],[data-transcript-final="true"]');
    const structure=meeting.active&&role==='assistant'?element.querySelectorAll('table,tr,td,th,h1,h2,h3,h4,li,a[href],[data-testid*="citation" i]').length:0;
    const attributedRole=!!attributed.closest(roles+',[data-utterance-id],[data-message-id]');
    return {role,id,text,live,final,element,structure,attributedRole};
  }
  function transcriptSurfaces(mainNodes, force=false) {
    const main=root(), ordinary=[], voice=[];
    for(const node of mainNodes) (node.closest(voiceArea) ? voice : ordinary).push(node);
    if(main!==document.body && (voiceUi || meeting.active || force)) {
      // ChatGPT sometimes mounts one speaker outside main. Keep the two streams
      // independent even when their DOM order differs from conversational order.
      for(let branch=main;branch && branch!==document.body;branch=branch.parentElement){
        if(!branch.parentElement)break;
        for(const sibling of branch.parentElement.children){
          if(sibling===branch || sibling.matches(skipVoice+',script,style,link,meta,template') ||
              !sibling.getClientRects().length)continue;
          voice.push(...messageRows(sibling,null,true));
        }
      }
    }
    function describe(nodes) {
      return sortedRows(nodes).flatMap(node => {
        const role=roleOf(node);
        if (!role) return [];
        const {id}=identifyTurn(node);
        let value;
        return [{role,id,read:() => value || (value=readTurn(node,role))}];
      });
    }
    return [describe(ordinary),describe(voice)];
  }
  let lastScanAt=-Infinity;
  function scan(){
    lastScanAt=time();
    clearTimeout(timer);timer=0;if(!document.body)return;
    if(modeRevision<0)loadMode();
    if(adapter){
      if(mode!==true)return;
      if(previousPath!==location.pathname){
        previousPath=location.pathname;
        adapter.reset();
        thinking=new Thinking();sentRevision=0;
        if(reader){reader=new Reader(time());life=life.nextConversation()}
      }
      threadSeen=true;
      if(host)attach();else mount();
      checkBusy();
      return;
    }
    if(mode===false){
      const draft=draftMentionsCharlie();
      if(draft&&!offDraft&&document.activeElement?.closest(editors))invokeCharlie();
      offDraft=draft;
      if(pendingSend){
        const {until,before,path}=pendingSend;
        if(time()>until||!(path===location.pathname||firstThread(path,location.pathname)))pendingSend=null;
        else{
          const bubbles=root().querySelectorAll(userBubble);
          if(bubbles.length>before&&hasCharlieMention(bubbles[bubbles.length-1])){
            pendingSend=null;invokeCharlie();
          }
        }
      }
      return;
    }
    const path=location.pathname;
    if(path!==previousPath){
      const continuation=sameThread(previousPath,path)||(!!previousPath&&firstThread(previousPath,path));
      if(continuation){remember(path);if(meeting.active){meeting.postedQuestion();meeting.continueAt(path);saveMeeting()}}
      explicitNavigation=false;
      carryUntil=0;
      if(manualPath!==path)manualPath=null;
      if(choicePath!==path)choicePath=null;
      if(!continuation){
        meeting.stop();
        if(reader){reader=new Reader(time());life=life.nextConversation()}
        thinking=new Thinking();sentRevision=0;
        if(dialogue){dialogue.close();dialogue=new Conversation()}
        lastUser=lastAnswer=null;threadSeen=false;baseline=true;
      }
      previousPath=path;
    }
    // Restore the portrait before inspecting transient controls or transcript nodes.
    if(mode===true){if(host)attach();else mount()}
    const main=root();
    if(host||meeting.active)voiceUi=voiceVisible();
    const nodes=currentRows();
    let u=null,bot=null;
    // Use the last user turn and only an assistant turn newer than it. Never replay a chat history on load.
    for(let i=nodes.length-1;i>=0;i--){
      const n=nodes[i],role=roleOf(n);
      if(role==='user'){u=readTurn(n,role);break}
      if(role==='assistant'&&!bot)bot=readTurn(n,role);
    }
    const evidence=pluginEvidence(main);
    if(evidence==='turn'||evidence==='route')remember(path);
    if(evidence==='selection'){choicePath=path;remember(path)}
    threadSeen=(meeting.active&&meeting.path===path)||!!evidence||remembered(path)||choicePath===path||manualPath===path;
    // Wait for the saved tab preference before acting on an old conversation.
    // The initial read schedules a scan, explicit input remains available.
    if(modeRevision>=0&&mode===null&&threadSeen)enableMode(false);
    if(host && (voiceUi || meeting.active)){
      const surfaces=transcriptSurfaces(nodes);
      if(meeting.active)meeting.capture(surfaces);
      for(const row of surfaces[1].slice(-2)){
        const turn=row.read();
        if(!turn.text)continue;
        if(turn.role==='assistant')bot=turn;
        else u=turn;
      }
    }
    const t=time();
    const userChanged=!!u&&(!lastUser||lastUser.id!==u.id||lastUser.text!==u.text);
    const replyChanged=!!bot&&(!lastAnswer||lastAnswer.id!==bot.id||lastAnswer.text!==bot.text);
    if(host){
      if((userChanged&&u.text)||(replyChanged&&bot.text))activity(t);
      const freshQuestion=!!(userChanged&&u.attributedRole&&u.text&&(!baseline||carryUntil>t||u.live||voiceUi)&&
        (!bot?.text||voiceUi&&(!replyChanged||!baseline&&!bot.final&&t-thinking.spokeAt>.9)));
      // A new assistant transcript can already be the spoken response.
      // It must never start a second thinking cycle on its own.
      if(freshQuestion)life?.heard(t);
      checkBusy(freshQuestion,!!(replyChanged&&bot.attributedRole&&bot.text),false,bot);
    }
    if(dialogue&&(!baseline||voiceUi&&bot?.live&&thinking.active)){
      if(userChanged&&u.text)dialogue.receive('user',u.id,u.text,t);
      if(replyChanged&&bot.text)
        dialogue.receive('assistant',bot.id,bot.text,t,!toolActive&&(voiceUi||!!bot.live));
    }
    if(nodes.length||voiceUi)baseline=false;
    lastUser=u;lastAnswer=bot;
  }
  function schedule(){if(!timer)timer=setTimeout(scan,115)}
  const observer=new MutationObserver(schedule);
  function open(){
    for(const old of document.querySelectorAll('aside[aria-label="Avatar de Charlie"][data-charlie-owner]')){
      if(old===host)continue;
      if(old.parentNode===document.documentElement||old.parentNode?.matches?.('dialog[open],:fullscreen')){
        old.setAttribute('data-charlie-retired','');
        const version=old.getAttribute('data-charlie-owner');
        if(['v18','v20','v21','v22','v23','v24','v241','v250','v260','v261','v262','v263','v264','v265','v266','v267','v268','v269','v2610','v2611','v270','v280','v290'].includes(version)){
          document.documentElement.removeAttribute('data-charlie-presence-'+version);
          window.dispatchEvent(new Event('charlie-presence-'+version+'-end'));
        }
      }
    }
    observer.observe(document,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:[...(adapter?.attributes||[]),...refs,...speakerAttrs,"data-message-id","data-utterance-id","data-turn-id","data-message-status","data-turn-status","data-run-status","data-execution-status","data-tool-status","data-status","data-conversation-id","aria-current","aria-valuenow","data-is-loading","data-type","data-label","data-value","alt","data-transcript-final","data-is-streaming","data-is-thinking","data-voice-state","data-user-speaking","data-assistant-speaking","aria-busy","data-is-final","href","aria-label","aria-selected","title","data-testid","hidden","aria-hidden","aria-pressed","aria-disabled","aria-labelledby","data-state","disabled"]});
    scan();
    // SPA history changes can occur while the DOM root is retained.
    if(!lastProbe)lastProbe=setInterval(()=>{
      if(document.hidden)return;
      // Recover a toolbar update missed during tab navigation or reinjection.
      if(host||mode===false)loadMode();
      if(mode!==false&&(modeRevision<0||location.pathname!==previousPath||!threadSeen||(mode===true&&!host?.isConnected)))schedule();
    },2500);
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)loadMode();
    if(!document.hidden&&dialogue){
      lastT=time();sourceAt=-10;schedule();
    }
  });
  window.addEventListener('pagehide',()=>{
    if(meeting.active && !explicitNavigation){
      saveMeeting(transferPath || meeting.path);
      meeting.stop('idle',true);
    }
    transferPath=null;observer.disconnect();clearTimeout(timer);clearInterval(lastProbe);lastProbe=timer=0;unmount()});
  window.addEventListener('pageshow',e=>{if(e.persisted){baseline=true;loadMode();open()}});
  open();
})();

}catch(e){delete globalThis.__charlieAvatar291;throw e}
})();
