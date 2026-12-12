(() => {
  'use strict';
  const api = globalThis.CharlieMeeting2610;
  if (api.MeetingHost) return;

  function words(text) {
    const value=(text || '').toLocaleLowerCase('fr').normalize('NFC');
    return value.replace(/[^\p{L}\p{N}]+/gu,' ').trim() || ( /\p{Extended_Pictographic}/u.test(value) ? value.trim() : '');
  }
  function related(a, b) {
    return Boolean(a && b && (a.startsWith(b) || b.startsWith(a)));
  }
  function revisedDraft(left, right) {
    // Speech recognition can change a word as well as append one.
    const a=left.split(' '), b=right.split(' '), n=Math.min(a.length,b.length);
    let prefix=0, suffix=0;
    while (prefix<n && a[prefix]===b[prefix]) prefix++;
    while (suffix<n-prefix && a[a.length-1-suffix]===b[b.length-1-suffix]) suffix++;
    return prefix>0 && prefix+suffix>=2 && (prefix+suffix)*3>=Math.max(a.length,b.length)*2;
  }
  function canonical(row) {
    return !row.live && !row.id.startsWith('node-');
  }
  function transcript(old, incoming, authoritative, alreadyCanonical) {
    if (!old || old === incoming.text) return incoming.text;
    const a = words(old), b = words(incoming.text);
    if (!b) return old;
    // A replay of an earlier interim result can arrive even after the full sentence.
    if (a !== b && a.startsWith(b) && !(authoritative && incoming.final)) return old;
    if (!authoritative && alreadyCanonical && !b.startsWith(a)) return old;
    if (a === b && !authoritative && (alreadyCanonical || old.length >= incoming.text.length)) return old;
    return incoming.text;
  }

  class MeetingHost {
    constructor({baseline, onState, onTick, onCaptions = () => {}, onEnd = () => {}}) {
      this.baseline = baseline;
      this.onState = onState;
      this.onTick = onTick;
      this.onCaptions = onCaptions;
      this.onEnd = onEnd;
      this.captions = false;
      this.ticket = null;
      this.port = null;
      chrome.runtime.onConnect.addListener(port => this.connect(port));
    }
    get active() { return Boolean(this.ticket); }
    async toggle() {
      if (this.active) { this.stop(); return; }
      const baseline = this.baseline();
      if (!baseline) return;
      const ticket = crypto.randomUUID();
      this.begin(baseline, ticket);
      try {
        const reply = await chrome.runtime.sendMessage({charlie: 'open-meeting', ticket});
        if (!reply?.ok && this.ticket === ticket && !this.port) this.stop('failed');
      } catch {
        if (this.ticket === ticket && !this.port) this.stop('failed');
      }
    }
    begin(baseline, ticket, recovering = false) {
      this.path = location.pathname;
      this.recovering = recovering;
      this.initialRows = recovering ? (baseline.surfaces || []) : null;
      this.fromEmpty = baseline.fromEmpty ?? (!baseline.emptyThread && !baseline.users.length && !baseline.answers.length);
      this.privateUsers = new Map(baseline.users.map(row => [row.id, words(row.text)]));
      this.privateAnswers = new Map(baseline.answers.map(row => [row.id, words(row.text)]));
      this.privateWords = new Set([...this.privateUsers.values()].filter(Boolean));
      this.privateReplies = new Set([...this.privateAnswers.values()].filter(Boolean));
      this.emptySurface = [!baseline.mainRowsAtStart, !baseline.voiceRowsAtStart];
      this.firstLoad = Boolean(baseline.emptyThread);
      this.canFollowThread = false;
      this.turns = [];
      this.turnIds = new Map();
      this.replyIds = new Map();
      this.surfaceTurns = [null,null];
      this.assistantOnly = [null,null];
      this.pendingReply = null;
      this.awaitBoundary = recovering && !this.fromEmpty && !baseline.users.length && !baseline.answers.length;
      this.currentTurn = null;
      this.lastAudio = this.lastArticulation = -Infinity;
      this.ticket = ticket;
      this.onState('opening');
    }
    connect(port) {
      if (!port.name.startsWith('charlie-projector:')) return;
      const source = port.sender;
      if (!this.ticket || this.path !== location.pathname || port.name !== 'charlie-projector:' + this.ticket ||
          source?.id !== chrome.runtime.id || source.url?.split('#')[0] !== chrome.runtime.getURL('reunion.html')) {
        port.disconnect();
        return;
      }
      const previous=this.port;
      this.port=port;
      if (previous && previous!==port) { try { previous.disconnect(); } catch {} }
      port.onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        this.detached(port);
      });
      port.onMessage.addListener(message => {
        if (this.port !== port) return;
        if (message?.kind === 'restore' && this.recovering) this.restore(message);
        if (message?.kind === 'tick') this.onTick();
        if (message?.kind === 'set-captions' && typeof message.enabled === 'boolean') this.setCaptions(message.enabled);
      });
      document.documentElement.setAttribute('data-charlie-projecting', '');
      this.onState('live');
      this.send({kind:'hello', restore:this.recovering, captions:this.captions});
      if (!this.recovering) this.replay();
    }
    replay() {
      this.snapshot();
      this.send({kind:'captions',enabled:this.captions});
      for (const turn of this.turns) this.publishTurn(turn);
    }
    detached(port) {
      if (!port || port!==this.port) return;
      this.port=null;
      this.onState('reconnecting');
      // Keep the host, transcript and caption setting while the projector rebinds.
      // Closing the actual window or terminating the meeting explicitly calls stop().
    }
    restore(message) {
      const history=Array.isArray(message.turns) ? message.turns : [];
      for (const row of history) {
        if (row.number!==this.turns.length+1 || typeof row.user!=='string' || typeof row.assistant!=='string') break;
        const turn={number:row.number,user:row.user,assistant:row.assistant,canonicalId:row.questionKey || null,
          replyKey:row.replyKey || null,replyCanonical:Boolean(row.replyKey),structure:0,answer:null};
        if (turn.canonicalId) this.turnIds.set(turn.canonicalId,turn);
        if (turn.replyKey) this.replyIds.set(turn.replyKey,turn);
        this.turns.push(turn);
      }
      this.currentTurn=this.turns.at(-1) || null;
      if (this.currentTurn?.assistant) {
        const view=message.view;
        this.currentTurn.answer=view?.questionId===String(this.currentTurn.number) && view.answer ||
          api.extractAnswer(this.currentTurn.user,null,this.currentTurn.assistant);
      }
      this.releasePublicRows(this.initialRows || []);
      this.initialRows=null;
      this.recovering=false;
      this.firstLoad=this.firstLoad && !this.currentTurn;
      this.captions=Boolean(message.captions);
      this.onCaptions(this.captions);
      this.replay();
      this.onTick();
    }
    releasePublicRows(surfaces) {
      // When the source was reloaded mid-thread, everything before the last
      // confirmed public turn in each surface is still private.
      for (const [index,rows] of surfaces.entries()) {
        const start=rows.findLastIndex(row=>row.role==='user' && (this.turnIds.has(row.id) ||
          this.turns.some(t=>(!t.canonicalId || !canonical(row)) && words(t.user)===words(row.text))));
        for (const [i,row] of rows.entries()) {
          const user=row.role==='user', owners=user ? this.turnIds : this.replyIds;
          if ((start>=0 && i>=start) || owners.has(row.id)) {
            (user ? this.privateUsers : this.privateAnswers).delete(row.id);
            if (i===start && !owners.has(row.id)) {
              const known=this.turns.findLast(t=>words(t.user)===words(row.text));
              if(known)owners.set(row.id,known);
            }
          }
        }
        if(start>=0)this.emptySurface[index]=true;
      }
      this.privateWords=new Set([...this.privateUsers.values()].filter(Boolean));
      this.privateReplies=new Set([...this.privateAnswers.values()].filter(Boolean));
    }
    stop(status = 'idle', transferring = false) {
      if (!this.ticket) return;
      const port = this.port, ticket=this.ticket;
      this.port = this.ticket = null;
      this.initialRows=this.pendingReply=this.assistantOnly=null;
      if (port) {
        try { if (!transferring) port.postMessage({kind: 'end'}); port.disconnect(); } catch {}
      }
      document.documentElement.removeAttribute('data-charlie-projecting');
      this.captions = false;
      this.currentTurn = this.turns = this.turnIds = this.replyIds = this.surfaceTurns = null;
      this.privateUsers = this.privateAnswers = this.privateWords = this.privateReplies = null;
      this.onCaptions(false);
      this.onEnd(ticket,transferring);
      this.onState(status);
    }
    setCaptions(enabled) {
      if (!this.port || this.path !== location.pathname || this.captions === enabled) return;
      this.captions = enabled;
      this.onCaptions(enabled);
      this.send({kind:'captions', enabled});
    }
    publishTurn(turn) {
      // The window retains public turns in memory even while their display is hidden.
      this.send({kind:'caption-turn', number:turn.number, user:turn.user, assistant:turn.assistant,
        questionKey:turn.canonicalId, replyKey:turn.replyKey || null});
    }
    postedQuestion() {
      if (this.active) { this.firstLoad = false; this.canFollowThread = true; }
    }
    continueAt(path) {
      if (!this.active) return;
      if (!this.canFollowThread) { this.stop(); return; }
      this.path = path;
      this.canFollowThread = false;
    }
    send(message) {
      if (!this.port || this.path !== location.pathname) return;
      const port=this.port;
      try { port.postMessage(message); } catch { this.detached(port); try { port.disconnect(); } catch {} }
    }
    snapshot() {
      const turn = this.currentTurn;
      this.send({kind: 'view', question: turn?.user || '', questionId: turn ? String(turn.number) : '', answer: turn?.answer || null});
    }
    audio(sample, t) {
      if (!this.port || t - this.lastAudio < 0.045) return;
      this.lastAudio = t;
      this.send({kind: 'audio', level: sample.level, round: sample.round, spread: sample.spread,
        formant: sample.formant, hiss: sample.hiss});
    }
    articulate(speech, t) {
      if (!this.port || t - this.lastArticulation < .045) return;
      this.lastArticulation = t;
      this.send({kind: 'articulation', jaw: speech.jaw, round: speech.round, spread: speech.spread,
        seal: speech.seal, bite: speech.bite, level: speech.level, speaking: speech.speaking});
    }
    rememberPrivate(row) {
      const user = row.role === 'user';
      const text = words(row.text);
      (user ? this.privateUsers : this.privateAnswers).set(row.id, text);
      if (text) (user ? this.privateWords : this.privateReplies).add(text);
    }
    tail(rows, surface) {
      // Work back to the last public or pre-meeting question. Skip older chat history.
      for (let i = rows.length - 1; i >= 0; i--) {
        const row = rows[i];
        if (row.role === 'user' && (this.turnIds.has(row.id) || this.privateUsers.has(row.id))) return rows.slice(i);
      }
      if (!this.privateUsers.size || this.emptySurface[surface] || !rows.some(row => row.role === 'user')) return rows;
      // A remount may replace every DOM identity in one surface.
      for (let i = rows.length - 1; i >= 0; i--) {
        if (rows[i].role !== 'user') continue;
        const row = rows[i].read(), text = words(row.text);
        if (this.privateWords.has(text)) { this.rememberPrivate(row); return rows.slice(i); }
        if (this.turns.some(turn => related(words(turn.user), text))) return rows.slice(i);
      }
      return [];
    }
    question(row, after, seenPrivate, priorSlot, replaced, dirty) {
      const text = words(row.text), stable = canonical(row);
      let turn = this.turnIds.get(row.id);
      if (this.privateUsers.has(row.id)) {
        const prior = this.privateUsers.get(row.id);
        if (stable || !prior || related(prior, text)) return null;
        // A live caption slot may have been used for the last private exchange.
        this.privateUsers.delete(row.id);
      }
      if (!turn && !seenPrivate && !after && this.privateWords.has(text) &&
          !this.turns.some(t => words(t.user)===text)) {
        this.rememberPrivate(row);
        return null;
      }
      if (turn && (turn.number <= after || (!stable && turn.assistant && !related(words(turn.user), text)))) turn = null;
      if (!turn) {
        const matches = t => {
          if (!t || t.number<=after || (stable && t.canonicalId && t.canonicalId!==row.id)) return false;
          const previous=words(t.user);
          return related(previous,text) ||
            (replaced && !t.canonicalId && !t.assistant && revisedDraft(previous,text));
        };
        // One surface may still be replaying a previous question while the other has advanced.
        if (matches(priorSlot)) turn=priorSlot;
        else if (matches(this.currentTurn)) turn=this.currentTurn;
        else if (stable) turn=this.turns.find(t => !t.canonicalId && matches(t));
      }
      if (!turn) {
        turn = {number:this.turns.length + 1, user:'', assistant:'', canonicalId:null,
          replyCanonical:false, structure:0, answer:null};
        this.turns.push(turn);
        this.currentTurn = turn;
      }
      const updated = transcript(turn.user, row, stable, Boolean(turn.canonicalId));
      if (updated !== turn.user) { turn.user = updated; dirty.add(turn); }
      if (stable && turn.canonicalId!==row.id) { turn.canonicalId=row.id; dirty.add(turn); }
      this.turnIds.set(row.id, turn);
      this.canFollowThread = true;
      return turn;
    }
    answer(turn, row, paired, dirty) {
      const text = words(row.text), stable = canonical(row);
      const oldOwner = this.replyIds.get(row.id);
      if (!turn || !text) return;
      if (this.privateAnswers.has(row.id)) {
        const old = this.privateAnswers.get(row.id);
        if (stable || !old || related(old,text)) return;
        this.privateAnswers.delete(row.id);
      }
      if (!paired && !oldOwner && this.privateReplies.has(text)) return;
      if (oldOwner && oldOwner !== turn) {
        // The same reply can be visible in both surfaces after the next question.
        if (stable || oldOwner.number > turn.number || related(words(oldOwner.assistant), text)) return;
      }
      const updated = transcript(turn.assistant, row, stable, turn.replyCanonical);
      this.replyIds.set(row.id, turn);
      if (updated !== row.text) return;
      const structure = row.structure || 0;
      const richer = structure > turn.structure || (stable && !turn.replyCanonical);
      if (updated !== turn.assistant || richer || !turn.answer) {
        const formatted = api.extractAnswer(turn.user, row.element, updated);
        if (!formatted) return;
        turn.assistant = updated;
        turn.answer = formatted;
        turn.structure = structure;
        dirty.add(turn);
      }
      if (stable) { turn.replyCanonical=true; turn.replyKey=row.id; }
    }
    capture(surfaces) {
      if (!this.ticket || this.recovering || this.path !== location.pathname) return;
      if (this.awaitBoundary) {
        const loaded=surfaces.map(rows=>rows.map(entry=>entry.read()).filter(row=>row.text));
        for(const rows of loaded)for(const row of rows)this.rememberPrivate(row);
        if(!loaded.some(rows=>rows.some(row=>row.role==='user')))return;
        this.emptySurface=loaded.map(rows=>!rows.length);
        this.releasePublicRows(loaded);
        this.awaitBoundary=this.firstLoad=false;
      }
      if (this.firstLoad) {
        for (const rows of surfaces) for (const row of rows) this.rememberPrivate(row.read());
        if (surfaces.some(rows => rows.some(row => row.role === 'user'))) this.firstLoad = false;
        return;
      }
      const replies = [], dirty = new Set();
      const previous = this.currentTurn;
      // Reconcile both sets of questions first. Voice and the main thread often update independently.
      for (const [surface, all] of surfaces.entries()) {
        const rows = this.tail(all, surface);
        let turn = null, after = 0, privateQuestion = false, privateAnswered = false;
        const hasUser=rows.some(row=>row.role==='user');
        const priorSpeaker=this.assistantOnly[surface];
        let seenPrivate = false, sawQuestion = false;
        for (const entry of rows) {
          const row = entry.read();
          if (!row.text) continue;
          if (row.role === 'user') {
            if (!sawQuestion && priorSpeaker && !canonical(row) && this.surfaceTurns[surface]===priorSpeaker) {
              const last=words(priorSpeaker.user), next=words(row.text);
              if(last===next || !last.startsWith(next))after=priorSpeaker.number;
            }
            this.assistantOnly[surface]=null;
            turn = this.question(row, after, seenPrivate, this.surfaceTurns[surface], !sawQuestion, dirty);
            this.surfaceTurns[surface] = turn;
            sawQuestion = true;
            privateQuestion = !turn;
            seenPrivate ||= privateQuestion;
            privateAnswered = false;
          } else if (privateQuestion && (!privateAnswered || this.privateAnswers.has(row.id))) {
            this.rememberPrivate(row);
            privateAnswered = true;
          } else {
            // A leading assistant row before another user belongs to the previous exchange.
            const leading = !sawQuestion && hasUser;
            replies.push({turn:turn || (leading ? previous : null), row, paired:Boolean(turn), leading, surface, hasUser});
            if (turn) after = turn.number;
          }
        }
      }
      for (const {turn, row, paired, leading, surface, hasUser} of replies) {
        const owner = this.replyIds.get(row.id);
        const reusable = owner && !canonical(row) && this.currentTurn && owner !== this.currentTurn &&
          !related(words(owner.assistant), words(row.text));
        let target = turn || (reusable ? null : owner);
        if (!target && !leading) {
          // A detached final transcript can be a new DOM copy of an earlier reply.
          // An explicit question/reply pair always wins over a text match.
          const text=words(row.text);
          target=this.turns.findLast(t => t.assistant && words(t.assistant)===text &&
            !(canonical(row) && t.replyKey && t.replyKey!==row.id)) || this.currentTurn;
        }
        if (target) {
          this.answer(target,row,paired,dirty);
          if (!hasUser && target.assistant) this.assistantOnly[surface]=target;
        } else if (this.fromEmpty && !leading && !this.turns.length) {
          this.pendingReply=row;
        } else this.rememberPrivate(row);
      }
      if (this.pendingReply && this.currentTurn) {
        if(this.turns.length===1 && !this.currentTurn.assistant)this.answer(this.currentTurn,this.pendingReply,false,dirty);
        this.pendingReply=null;
      }
      for (const turn of dirty) this.publishTurn(turn);
      if (dirty.has(this.currentTurn)) this.snapshot();
    }
  }
  api.MeetingHost = MeetingHost;
})();
