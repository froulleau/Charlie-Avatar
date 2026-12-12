(() => {
  'use strict';
  if (globalThis.CharlieControls262) return;

  const icons = {
    meeting: ['M3 4h18M5 5v11h14V5M12 16v5m-4 0 4-3 4 3', 'M3 4h18M5 5v11h14V5M12 16v5m-4 0 4-3 4 3M10 8h4v4h-4z'],
    mic: ['M9 10V6a3 3 0 0 1 6 0v4a3 3 0 0 1-6 0zM5.5 10a6.5 6.5 0 0 0 13 0M12 16.5V21m-3 0h6',
      'M9 5a3 3 0 0 1 6 .8v4.4M9 9v1a3 3 0 0 0 4.8 2.4M5.5 10a6.5 6.5 0 0 0 10.9 4.8M18.5 10c0 .9-.16 1.65-.45 2.3M12 16.5V21m-3 0h6M3 3l18 18'],
    captions: ['M4.5 5h15A2.5 2.5 0 0 1 22 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5v-9A2.5 2.5 0 0 1 4.5 5zM10 10a2.7 2.7 0 1 0 0 4m8-4a2.7 2.7 0 1 0 0 4']
  };
  const labels = {meeting: 'Mode réunion', mic: 'Micro en sourdine', captions: 'Sous-titres'};
  function button(kind, click) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'charlie-control';
    element.setAttribute('data-control', kind);
    element.setAttribute('aria-label', labels[kind]);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.append(document.createElementNS(ns, 'path'));
    element.append(svg);
    element.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (element.getAttribute('aria-disabled') !== 'true') click();
    });
    update(element, false, false, labels[kind]);
    return element;
  }
  function update(element, pressed, available, title) {
    if (!element) return;
    const attr = (node, name, value) => {
      if (node.getAttribute(name) !== value) node.setAttribute(name, value);
    };
    const drawings = icons[element.getAttribute('data-control')];
    attr(element, 'aria-pressed', pressed===null?'mixed':String(pressed));
    attr(element, 'aria-disabled', String(!available));
    attr(element, 'title', title);
    const uncertain=element.getAttribute('data-control')==='mic' && pressed===null;
    const symbol=uncertain?'M8 9V6a3 3 0 0 1 6 0v3M5 10a6 6 0 0 0 8 6m-2 0v5m-3 0h6M16 10c0-3 6-3 6 0 0 2-3 2-3 5m0 3v.2':(pressed&&drawings[1])||drawings[0];
    attr(element.querySelector('path'), 'd', symbol);
  }

  function words(value) {
    return String(value || '').replace(/([a-z])([A-Z])/g,'$1 $2').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function micAction(text, explicitControl) {
    if (!text || /dictation|dictee|dictate|saisie vocale|speaker|haut parleur|volume|camera|video|permission|autoriser/.test(text)) return null;
    const mic = /\b(mic|micro|microphone)\b/.test(text);
    if (!mic && !explicitControl) return null;
    if (/\b(unmute|reactiver|retablir|rouvrir|demuter|unmuting)\b/.test(text)) return true;
    if (/\b(?:micro(?:phone)?|mic)(?: is| est)? (?:muted|off|coupe|ferme|desactive|muet|en sourdine)\b/.test(text)) return true;
    if (/\b(mute|muter|couper|desactiver|fermer)\b|\ben sourdine\b/.test(text)) return false;
    if (/\b(activer|ouvrir|enable)\b|\bturn (?:on |.*? on\b)|\bswitch (?:on |.*? on\b)/.test(text)) return true;
    if (/\b(disable)\b|\bturn (?:off |.*? off\b)|\bswitch (?:off |.*? off\b)/.test(text)) return false;
    if (/\b(?:micro(?:phone)?|mic)(?: is| est)? (?:unmuted|on|ouvert|active)\b/.test(text)) return false;
    return null;
  }

  // Operate ChatGPT's existing voice control. A composer dictation button also
  // looks like a microphone, so neither its icon nor its position identifies it.
  function findMicrophone(voiceActive) {
    let best=null, bestRank=-1;
    for(const control of document.querySelectorAll('button,[role="button"]')){
      if(control.disabled||control.getAttribute('aria-disabled')==='true'||
         control.closest('nav,[role="navigation"],aside[data-charlie-owner],[hidden],[inert],[aria-hidden="true"],[data-message-author-role],[data-turn]'))continue;
      const attr=name=>control.getAttribute(name)||'';
      const test=words(attr('data-testid'));
      const references=name=>attr(name).split(/\s+/).filter(Boolean).map(id=>document.getElementById(id)?.textContent||'').join(' ');
      const labels=[attr('aria-label'),references('aria-labelledby'),attr('title'),attr('data-tooltip'),references('aria-describedby'),control.textContent].map(words);
      if(/dictat|dictee|saisie vocale|start voice|voice mode start|demarrer le mode vocal|speaker|haut parleur|volume|camera|permission/.test([test,...labels].join(' ')))continue;
      const svg=control.querySelector('svg'),use=svg?.querySelector('use');
      const glyph=words([svg?.getAttribute('class'),svg?.getAttribute('data-icon'),svg?.getAttribute('aria-label'),svg?.querySelector('title')?.textContent,
        use?.getAttribute('href'),use?.getAttribute('xlink:href')].filter(Boolean).join(' '));
      const nextToExit=[control.previousElementSibling,control.nextElementSibling].some(el=>{
        if(!el)return false;
        const button=el.matches('button,[role="button"]')?el:el.querySelector('button,[role="button"]');
        if(!button)return false;
        const name=words([button.getAttribute('data-testid'),button.getAttribute('aria-label'),button.getAttribute('title')].join(' '));
        return /(?:end|leave|exit|quit|quitter|terminer|arreter).{0,30}(?:voice|vocal|conversation)|voice.{0,12}(?:end|disconnect|stop)/.test(name);
      });
      const soundToggle=nextToExit&&labels.some(l=>/^(?:activer|reactiver|retablir|couper|desactiver) le son|^(?:mettre en|quitter le mode) sourdine/.test(l));
      const micGlyph=/\b(mic|microphone|micro)\b/.test(glyph);
      const nativeMute=/\bvoice\b.*\b(mute|unmute|mic|microphone)\b/.test(test);
      const inVoice=!!control.closest('[data-testid*="voice-mode" i],[data-testid*="voice-conversation" i]');
      if(!nativeMute&&!inVoice&&!nextToExit&&!voiceActive)continue;
      if(!control.getClientRects().length||getComputedStyle(control).visibility==='hidden')continue;
      const micLabel=labels.some(label=>/\b(microphone|mic|micro)\b/.test(label)||/^(unmute|mute)$/.test(label));
      const micId=/\b(microphone|mic|unmute|mute)\b/.test(test);
      if(!nativeMute&&!micLabel&&!micId&&!micGlyph&&!soundToggle)continue;
      let muted=null;
      for(const key of ['data-microphone-muted','data-mic-muted','data-muted']){
        if(['true','false'].includes(attr(key))){muted=attr(key)==='true';break}
      }
      const pressed=attr('aria-pressed');
      const muteSwitch=nativeMute||/\bmute\b/.test(test)||labels.some(l=>/^(?:mute(?: (?:the |my )?(?:mic|microphone))?|(?:couper|desactiver) (?:le|mon) micro(?:phone)?)$/.test(l));
      if(muted===null && muteSwitch && ['true','false'].includes(pressed) && !labels.some(l=>/^(?:unmute|reactiver)\b/.test(l)))muted=pressed==='true';
      const offGlyph=micGlyph&&/\b(off|muted|slash|slashed|disabled)\b/.test(glyph);
      if(muted===null&&offGlyph)muted=true;
      for(const label of labels){
        if(muted!==null)break;
        if(/(?:quitter|retirer|desactiver|lever).*(?:sourdine|mode muet)/.test(label)){muted=true;break}
        if(/(?:activer|mettre).*(?:sourdine|mode muet)/.test(label)){muted=false;break}
        muted=micAction(label,soundToggle||nativeMute||micId||micGlyph||/^(mute|unmute)$/.test(label));
      }
      if(muted===null&&muteSwitch&&['on','off'].includes(attr('data-state')))muted=attr('data-state')==='on';
      if(muted===null&&nativeMute&&/\bunmute\b/.test(test))muted=true;
      if(muted===null&&micGlyph)muted=/\b(off|muted|slash|slashed|disabled)\b/.test(glyph);
      const rank=(nextToExit?16:0)+(inVoice?8:0)+(nativeMute?6:0)+(micId?3:0)+(micGlyph?2:0)+(muted!==null?1:0);
      if(rank>bestRank){best={control,muted};bestRank=rank}
    }
    return best;
  }
  globalThis.CharlieControls262 = Object.freeze({button, update, findMicrophone});
})();
