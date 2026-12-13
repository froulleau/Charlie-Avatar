(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const question = byId('question'), label = byId('label'), answer = byId('answer'), sources = byId('sources');
  const activity = byId('activity'), lamp = byId('lamp'), canvas = byId('portrait'), fullscreen = byId('fullscreen');
  const {Avatar, Conversation, Presence, binAssets, makeCanvas, clamp} = globalThis.CharliePerformance291;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const actor = new Presence(Math.floor(Math.random() * 4294967295));
  const dialogue = new Conversation();
  const life = new globalThis.CharlieLife291.Life();
  let listening=false;
  let renderer = null, port = null, tick = 0, closed = false, connected = false;
  let portraitImages=null, portraitFrame=0;
  let articulation = null, articulationAt = -10;
  const shape = {jaw:0,round:0,spread:0,seal:1,bite:0,level:0,speaking:false};
  let sample = null, sampleAt = -10, stateAt = -10, lastFrame = 0;
  let voice = false, playing = false, muted = false, lastQuestion = null, lastSpeechText = '';
  const now = () => performance.now() / 1000;
  const reader = new globalThis.CharlieReading291.Reader(now());
  const thinking = new globalThis.CharlieThinking291.Thinking();

  const controls = globalThis.CharlieControls291;
  const panel = byId('subtitles'), transcript = byId('transcript'), noLines = byId('caption-empty');
  const turnLines = new Map(), history = new Map();
  let latestView=null, retryTimer=0, retryDelay=250, lastContact=0;
  let showingCaptions = false, firstCaptionFrame = 0, followTail = true;
  const cc = controls.button('captions', () => {
    if (connected) send({kind:'set-captions',enabled:!showingCaptions});
  });
  byId('display-controls').prepend(cc);
  function paintCC() {
    controls.update(cc, showingCaptions, connected && !closed,
      showingCaptions ? 'Masquer le fil de la réunion' : 'Afficher le fil de la réunion');
  }
  function showCaptions(enabled) {
    if (showingCaptions===enabled) { paintCC(); return; }
    showingCaptions = enabled;
    document.body.toggleAttribute('data-subtitles', enabled);
    panel.hidden = !enabled;
    if (firstCaptionFrame) { cancelAnimationFrame(firstCaptionFrame); firstCaptionFrame = 0; }
    transcript.replaceChildren(noLines); noLines.hidden = false;
    turnLines.clear(); followTail = true;
    if (enabled) for (const turn of history.values()) writeCaption(turn);
    paintCC();
  }
  transcript.addEventListener('scroll', () => {
    followTail = transcript.scrollHeight - transcript.clientHeight - transcript.scrollTop < 36;
  });
  function captionLine(role, speaker) {
    const row = el('div', '', 'caption-line');
    row.setAttribute('data-speaker', role);
    const text = el('p');
    row.append(el('strong', speaker), text);
    return {row, text};
  }
  function writeCaption(turn) {
    if (!showingCaptions) return;
    let entry = turnLines.get(turn.number);
    if (!entry) {
      entry = {user:captionLine('user', 'Vous'), assistant:captionLine('assistant', 'Charlie')};
      turnLines.set(turn.number, entry);
      transcript.append(entry.user.row, entry.assistant.row);
    }
    noLines.hidden = true;
    if (entry.user.text.textContent !== turn.user) entry.user.text.textContent = turn.user;
    if (entry.assistant.text.textContent !== turn.assistant) entry.assistant.text.textContent = turn.assistant;
    entry.assistant.row.hidden = !turn.assistant;
    if (followTail && !firstCaptionFrame) {
      firstCaptionFrame = requestAnimationFrame(() => {
        firstCaptionFrame = 0;
        if (showingCaptions && followTail) transcript.scrollTop = transcript.scrollHeight;
      });
    }
  }
  paintCC();

  function status(text, active) {
    if (activity.textContent !== text) activity.textContent = text;
    if (lamp.hasAttribute('data-active') !== active) lamp.toggleAttribute('data-active', active);
  }
  function fit() {
    const size = Math.max(100, Math.min(1150, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2))));
    if (canvas.width !== size) canvas.width = canvas.height = size;
  }
  function animate(ms) {
    portraitFrame=0;
    if (closed || !renderer) return;
    portraitFrame=requestAnimationFrame(animate);
    if (document.hidden) return;
    const t = ms / 1000, dt = clamp(t - lastFrame, 0, .065);
    lastFrame = t;
    const fresh = t - stateAt < 2;
    const sound = t - sampleAt < .14 ? sample : null;
    const silenced = fresh && muted;
    const fallback = dialogue.frame(t, dt, silenced ? null : sound,
      !silenced && fresh && voice, !silenced && fresh && playing);
    const target = !silenced && t - articulationAt < .13 ? articulation : fallback;
    // Interpolate compact mouth measurements at the projector's own refresh rate.
    const blend = -Math.expm1(-dt * (target.speaking ? 31 : 55));
    for (const key of ['jaw','round','spread','seal','bite','level']) shape[key] += (target[key] - shape[key]) * blend;
    shape.speaking = target.speaking;
    const speech = shape;
    // While the source tab is hidden it can stop sending animation frames.
    // End the local thought on speech even if its last snapshot is still active.
    if (speech.speaking && thinking.active) thinking.speak(t);
    if (speech.speaking || thinking.active || !connected) reader.active(t);
    const scene=life.frame(t,{success:thinking.success,meeting:true,busy:connected&&thinking.active,listen:fresh&&listening,
      talking:speech.speaking,reduced:motion.matches});
    const thought=connected?thinking.frame(t,motion.matches):null;
    try { renderer.draw(actor.frame(t, speech.level, speech.speaking, motion.matches), speech, null, thought, scene); }
    catch { pausePortrait(); return; }
    if (connected) status(speech.speaking ? 'Charlie répond' : thought?.working ? 'Charlie réfléchit…' : silenced ? 'Son coupé' : fresh && voice ? 'À l’écoute' : 'Prêt', speech.speaking || !!thought?.working || (fresh && voice));
  }
  function pausePortrait() {
    cancelAnimationFrame(portraitFrame); portraitFrame=0; renderer=null;
    byId('still').hidden=false;
  }
  function startPortrait() {
    if (closed || renderer || !portraitImages) return;
    try {
      renderer=new Avatar(canvas,portraitImages,makeCanvas);
      fit(); lastFrame=now(); byId('still').hidden=true;
      portraitFrame=requestAnimationFrame(animate);
    } catch { pausePortrait(); }
  }
  canvas.addEventListener('contextlost',e=>{ e.preventDefault(); pausePortrait(); });
  canvas.addEventListener('contextrestored',startPortrait);
  binAssets().then(images=>{ if(!closed){portraitImages=images;startPortrait()} }).catch(pausePortrait);
  new ResizeObserver(fit).observe(canvas);

  function renderTable(block) {
    const wrap = el('div', '', 'table-wrap'), table = el('table');
    if (block.caption) table.append(el('caption', block.caption));
    const body = el('tbody');
    for (const cells of block.rows) {
      const row = el('tr');
      for (const cell of cells) {
        const node = el(cell.header ? 'th' : 'td', cell.text);
        node.colSpan = cell.cols; node.rowSpan = cell.rows;
        row.append(node);
      }
      body.append(row);
    }
    table.append(body);
    wrap.append(table);
    return wrap;
  }
  function appendBlocks(parent, blocks) {
    let list = null;
    for (const block of blocks || []) {
      if (block.kind === 'item') {
        if (!list) { list = el('ul'); parent.append(list); }
        list.append(el('li', block.text));
      } else {
        list = null;
        parent.append(block.kind === 'table' ? renderTable(block) : el(block.kind === 'heading' ? 'h2' : 'p', block.text));
      }
    }
  }
  function render(message) {
    const data = message.answer;
    const isNew = lastQuestion !== message.questionId;
    document.body.dataset.view = data?.type || 'waiting';
    if (isNew) {
      if(message.question)life.heard(now());
      dialogue.receive('user', message.questionId, message.question, now());
      lastQuestion = message.questionId; lastSpeechText = '';
      if (showingCaptions) document.querySelector('main').scrollTop = 0;
      else window.scrollTo(0, 0);
    }
    label.textContent = data?.type === 'minutes' ? 'Relevé de décisions · à valider' : message.question ? 'Question en cours' : 'Mode réunion';
    question.textContent = message.question || 'Quelle est votre première question ?';
    const fragment = document.createDocumentFragment();
    if (!message.question) fragment.append(el('p', 'Posez-la à Charlie dans l’onglet ChatGPT.', 'wait'));
    else if (!data) fragment.append(el('p', 'En attente de la réponse de Charlie…', 'wait'));
    else if (data.type === 'cards') {
      appendBlocks(fragment, data.before);
      const cards = el('div', '', 'cards');
      for (const v of data.cards) {
        const card = el('div', '', 'card');
        card.append(el('span', v.year, 'year'), el('strong', v.value, v.value.length > 27 ? 'value long' : 'value'));
        cards.append(card);
      }
      fragment.append(cards);
      appendBlocks(fragment, data.after);
    } else appendBlocks(fragment, data.blocks);
    const spoken = data ? [...fragment.childNodes].map(child => child.textContent).join(' ') : '';
    if (spoken && spoken !== lastSpeechText) {
      dialogue.receive('assistant', message.questionId, spoken, now()); lastSpeechText = spoken;
    }
    if (data?.partial) fragment.append(el('p', 'Extrait de la réponse', 'partial'));
    answer.replaceChildren(fragment);
    sources.replaceChildren();
    sources.hidden = !data?.sources?.length;
    if (!sources.hidden) {
      sources.append(el('strong', data.sources.length > 1 ? 'Sources citées' : 'Source citée'));
      for (const source of data.sources) sources.append(el('p', source));
    }
  }
  function finish() {
    if (closed) return;
    closed = true; connected = false; clearInterval(tick); clearTimeout(retryTimer);
    const previous=port; port=null;
    try { previous?.disconnect(); } catch {}
    history.clear(); latestView=null; pausePortrait(); portraitImages=null;
    showCaptions(false);
    dialogue.close(); sample = articulation = null; lastSpeechText = ''; lastQuestion = null;
    document.body.dataset.view = 'ended';
    label.textContent = 'Mode réunion'; question.textContent = 'Projection terminée';
    answer.replaceChildren(el('p', 'Vous pouvez fermer cette fenêtre.', 'wait'));
    sources.replaceChildren(); sources.hidden = true;
    byId('still').hidden = false;
    status('Hors réunion', false);
  }
  function receive(message) {
    if (closed) return;
    lastContact=now();
    if (message.kind==='end') { finish(); return; }
    if (message.kind==='hello') {
      connected=true; retryDelay=250; paintCC(); status('Prêt',false);
      if (message.restore) {
        send({kind:'restore',turns:[...history.values()],view:latestView,captions:showingCaptions});
      } else showCaptions(message.captions);
      return;
    }
    if (!connected) return;
    if (message.kind==='thought' || message.kind==='state') thinking.sync(now(),message.thought);
    if (message.kind==='reader' || message.kind==='state') reader.sync(now(),message.clock);
    if (message.kind==='caption-turn' || message.kind==='view') reader.active(now());
    if (message.kind==='captions') { showCaptions(message.enabled); return; }
    if (message.kind==='caption-turn') {
      history.set(message.number,message); writeCaption(message); return;
    }
    if (message.kind==='view') { latestView=message; render(message); if(!renderer)status('Prêt',false); }
    else if (message.kind === 'playback-end') {
      sample=articulation=null;playing=false;dialogue.endPlayback();
    } else if (message.kind === 'articulation') {
      articulation = message; articulationAt = now();
    } else if (message.kind === 'audio') {
      sample = message; sampleAt = now();
      if (sample.level > .035) reader.active(sampleAt);
    } else if (message.kind === 'state') {
      listening=!!message.listening;
      voice = message.voice; playing = message.playing; muted = message.muted; stateAt = now();
    }
  }
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { fullscreen.blur(); }
  });
  document.addEventListener('fullscreenchange', () => {
    const full = Boolean(document.fullscreenElement);
    const text = full ? 'Quitter le plein écran' : 'Afficher en plein écran';
    fullscreen.setAttribute('aria-label', text); fullscreen.title = text;
    fullscreen.setAttribute('aria-pressed', String(full));
  });
  const params = new URLSearchParams(location.hash.slice(1));
  const tab = Number(params.get('tab')), doc = params.get('doc'), ticket = params.get('ticket');
  if (!Number.isInteger(tab) || !doc || !ticket) { finish(); return; }
  function retry() {
    if (closed || retryTimer) return;
    retryTimer=setTimeout(async()=>{
      retryTimer=0;
      if (closed || port) return;
      let timeout;
      try {
        const source=await chrome.tabs.get(tab);
        if (source.url && !source.url.startsWith('https://chatgpt.com/')) { finish(); return; }
        const ready=await Promise.race([
          chrome.tabs.sendMessage(tab,{charlie:'resume-meeting',ticket},{frameId:0}),
          new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),4000)})
        ]);
        if (closed || port) return;
        if (ready?.ended) { finish(); return; }
        if (ready?.ok) { bind({frameId:0}); return; }
      } catch (error) {
        if (/no tab with id|invalid tab id/i.test(String(error))) { finish(); return; }
      } finally { clearTimeout(timeout); }
      retry();
    },retryDelay);
    retryDelay=Math.min(retryDelay*2,4000);
  }
  function interrupted(link) {
    if (closed || port!==link) return;
    port=null; connected=false; sample=articulation=null; thinking.sync(now(),null);
    try { link?.disconnect(); } catch {}
    paintCC(); status('Reconnexion à ChatGPT…',false);
    retry();
  }
  function send(message) {
    const link=port;
    if (!link || closed) return;
    try { link.postMessage(message); } catch { interrupted(link); }
  }
  function bind(target) {
    if (closed) return;
    let link;
    try {
      link=chrome.tabs.connect(tab,{...target,name:'charlie-projector:'+ticket});
      port=link; lastContact=now();
      link.onMessage.addListener(message=>{if(port===link)receive(message)});
      link.onDisconnect.addListener(()=>{void chrome.runtime.lastError;interrupted(link)});
      send({kind:'tick'});
    } catch { interrupted(port); }
  }
  chrome.tabs.onRemoved.addListener(id=>{if(id===tab)finish()});
  bind({documentId:doc});
  tick=setInterval(()=>{
    if(!port || closed)return;
    if(now()-lastContact>12)interrupted(port); else send({kind:'tick'});
  },650);
  window.addEventListener('pagehide',finish);
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
})();
