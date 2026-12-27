// Isolated world. No request interception or conversation storage.
(() => {
  if (globalThis.CharlieSiteAdapter || location.origin !== 'https://ia.tibco.fr') return;
  const editor = 'textarea,[contenteditable="true"],[contenteditable="plaintext-only"],input[type="text"],input:not([type])';
  const chat = '[role="log"],[data-chat],.messages,.chat-messages,#messages,#chat,.conversation,[class*="chat-container"]';
  const stop = [
    '[data-testid="stop-button"]','[data-action="stop"]','#stopBtn','#stop-button','.stop-button',
    'button:has(.lucide-square)','button:has(.lucide-circle-stop)',
    ...['stop','arrêt','interrompre'].flatMap(s=>['aria-label','title'].map(a=>'button['+a+'^="'+s+'" i]'))
  ].join(',');
  const work = [
    '[data-is-streaming="true"]','[data-is-thinking="true"]','[data-is-loading="true"]',
    '[data-status="streaming"]','[data-status="generating"]','[data-state="thinking"]',
    '[data-run-status="in_progress"]','.typing-indicator','.typing-dots','.loading-dots',
    '.thinking-dots','.result-streaming','.message.loading','.message.typing','.assistant.thinking',
    ':is('+chat+',[data-role="assistant"],form)[aria-busy="true"]',
    ':is('+chat+') :is([aria-busy="true"],.spinner,.animate-spin,.typing,[role="progressbar"]:not([aria-valuenow]))'
  ].join(',');
  const answers = '[data-role="assistant"],[data-message-author-role="assistant"],.assistant-message,.message.assistant,.message.bot,.bot-message';
  const visible = el => !el.closest('nav,aside,[hidden],[inert],[aria-hidden="true"]') &&
    el.getClientRects().length>0 && getComputedStyle(el).visibility==='visible';
  const any = selector => Array.from(document.querySelectorAll(selector)).some(visible);
  const scope = field => field.closest('form,.composer,.chat-input,.input-area,footer') || field.parentElement;
  const composer = field => field && !field.closest('nav,aside,[role="search"]') &&
    (field.matches('textarea,[contenteditable]') || field.closest(chat) ||
      scope(field)?.querySelector('button[type="submit"],button:has(svg),[data-action="send"]'));
  const now = () => performance.now()/1000;
  // Some RPA clients render three animated spans without semantic attributes.
  function dots(){
    for(const animation of document.getAnimations()){
      const el=animation.effect?.target;
      const parent=el?.parentElement;
      if(!parent || parent.childElementCount!==3 || animation.playState!=='running' ||
        !el.matches('span,i,div') || !visible(el) || parent.textContent.trim())continue;
      if([...parent.children].every(dot=>{
        const {width,height}=dot.getBoundingClientRect();
        return width>=3 && width<=18 && height>=3 && height<=18 && dot.getAnimations().length;
      }))return true;
    }
    return false;
  }
  const lastReply=()=>Array.from(document.querySelectorAll(answers)).findLast(visible);
  let until, started, seen, cancelled, last, length, fieldSent;
  function reset(){
    until=started=-Infinity;seen=cancelled=false;last=fieldSent=null;length=0;
  }
  reset();
  function signals(t){
    const stopping=any(stop);
    const explicit=stopping||any(work)||dots();
    if(cancelled){
      if(!explicit)cancelled=false;
      return {generating:false,ready:true,complete:false};
    }
    // A changed reply extends a known turn. Opening old history alone never starts one.
    if(explicit || t<until){
      const row=lastReply();
      const n=row?.textContent.length||0;
      const streaming=row && n && (row!==last || n!==length);
      last=row;length=n;
      // A disabled input can bridge successive RPA steps. An empty send button
      // is often disabled even at rest and does not qualify.
      const locked=t-started<120 && fieldSent?.isConnected && fieldSent.matches(':disabled,[readonly],[aria-disabled="true"]');
      if(explicit||streaming||locked){
        seen=true;
        until=t+(stopping ? .45 : 1.15);
      }
    }
    const generating=explicit||t<until;
    const complete=!generating&&seen;
    if(!generating)reset();
    return {generating,stop:stopping,ready:!generating,complete};
  }
  function listen({active,activity,submit,cancel}){
    function send(field){
      if(!composer(field) || !(field.value??field.textContent)?.trim())return;
      const t=now();
      if(t-started<.25)return;
      reset();started=t;until=t+3;
      fieldSent=field;last=lastReply();length=last?.textContent.length||0;
      submit();
    }
    document.addEventListener('input',e=>{
      if(active()&&composer(e.target.closest?.(editor)))activity();
    },true);
    document.addEventListener('keydown',e=>{
      if(active()&&e.key==='Enter'&&!e.isComposing&&!e.repeat&&!e.shiftKey&&!e.altKey)
        send(e.target.closest?.(editor));
    },true);
    document.addEventListener('submit',e=>{
      if(active())send(e.target.querySelector(editor));
    },true);
    document.addEventListener('click',e=>{
      if(!active())return;
      const button=e.target.closest?.('button,[role="button"]');
      if(!button)return;
      if(button.matches(stop)){
        reset();cancelled=true;cancel();return;
      }
      if(button.matches('button[type="submit"],[data-action="send"],[data-testid="send-button"],#sendBtn,.send-button,button:has(.lucide-send),button:has(.lucide-send-horizontal)'))
        send(scope(button)?.querySelector(editor));
      else if(button.querySelector('svg') && scope(button)?.querySelectorAll('button').length===1)
        send(scope(button).querySelector(editor));
    },true);
  }
  globalThis.CharlieSiteAdapter=Object.freeze({signals,listen,reset,attributes:['class','readonly','data-action']});
})();
