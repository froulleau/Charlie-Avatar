(() => {
  'use strict';
  if(globalThis.CharlieThinking291) return;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const bell=(x,start,duration)=>Math.sin(Math.PI*clamp((x-start)/duration))**2;
  const mix=(a,b,k)=>a+(b-a)*k;
  const TAU=2*Math.PI;

  // Only application state, accessibility states and active browser animations.
  // No localized labels, rendered message content or screen geometry.
  const stopSelector=[
    '[data-testid="stop-button"]','[data-testid="stop-generating-button"]',
    '[data-testid="stop-generating"]','[data-testid="stop-streaming-button"]',
    '[data-action="stop-generating"]','[data-testid="composer-stop-button"]',
    '[data-testid="stop-response-button"]','[data-testid="stop-generating-response-button"]'
  ].join(',');
  function isStop(target){return !!target.closest?.(stopSelector)}
  const generating=[
    '[data-turn="assistant"][aria-busy="true"]','[data-turn="assistant"] [aria-busy="true"]',
    '[data-message-author-role="assistant"] [data-state="thinking"]',
    '[data-turn="assistant"] .result-streaming','[data-testid="reasoning-indicator"]',
    '[data-testid="thinking-block"][data-state="loading"]',
    '[data-message-author-role="assistant"] .result-streaming',
    '[data-turn="assistant"] [data-state="streaming"]',
    '[data-turn="assistant"] [data-state="thinking"]',
    '[data-is-streaming="true"]','[data-is-thinking="true"]',
    '[data-testid="thinking-indicator"]','[data-message-author-role="assistant"][aria-busy="true"]'
  ].join(',');
  const processing=[
    '[data-testid="voice-thinking"]','[data-testid="voice-processing"]',
    '[data-voice-state="thinking"]','[data-voice-state="processing"]',
    '[data-testid*="voice" i]:is([data-state="thinking"],[data-state="processing"])'
  ].join(',');
  const output=[
    '[data-voice-state="speaking"]','[data-voice-state="assistant-speaking"]',
    '[data-testid="voice-assistant-speaking"]','[data-assistant-speaking="true"]',
    '[data-testid*="voice" i]:is([data-state="assistant-speaking"],[data-state="speaking"])'
  ].join(',');
  const listening=[
    '[data-user-speaking="true"]','[data-testid="voice-user-speaking"]',
    '[data-voice-state="user-speaking"]','[data-testid*="voice" i][data-state="user-speaking"]'
  ].join(',');
  const readySelector=[
    '[data-testid="send-button"]','[data-testid="composer-speech-button"]',
    '[data-testid="composer-voice-button"]','[data-testid="voice-mode-start-button"]',
    '[data-testid="voice-mode-button"]','[data-testid="start-voice-button"]',
    '#composer-submit-button:not([disabled])'
  ].join(',');
  const completed=[
    '[data-is-final="true"]','[data-transcript-final="true"]','[data-state="complete"]',
    '[data-message-status="finished_successfully"]','[data-turn-status="completed"]',
    '[data-turn-status="finished"]','[data-message-status="finished"]'
  ].join(',');
  const actions=[
    '[data-testid="copy-message-button"]','[data-testid="read-aloud-turn-action-button"]',
    '[data-testid="share-turn-action-button"]','[data-testid="copy-turn-action-button"]','[data-testid="good-response-turn-action-button"]',
    '[data-testid="bad-response-turn-action-button"]','[data-testid="regenerate-turn-action-button"]'
  ].join(',');
  const turnSelector='[data-testid^="conversation-turn-"],[data-turn],article';
  const excluded='[hidden],[inert],[data-charlie-retired],pre,code,template';
  const user='[data-turn="user"],[data-message-author-role="user"],[data-speaker="user"]';
  const tool='[data-tool-id],[data-tool-call-id],[data-tool-status],[data-message-author-role="tool"],[data-testid*="tool-call"],[data-testid*="tool-activity"]';
  const progress='[role="progressbar"],progress:not([value]),[data-testid="loading-spinner"],[data-testid="spinner"],[data-is-loading="true"]';
  const running='[aria-busy="true"],[data-state="running"],[data-state="loading"],[data-status="running"],[data-status="in_progress"],[data-tool-status="running"],[data-tool-status="in_progress"],[data-tool-status="pending"]';
  const done='[data-state="complete"],[data-status="completed"],[data-tool-status="completed"],[data-tool-status="failed"],[data-tool-status="cancelled"]';
  function shown(node){
    return !node.closest(excluded)&&node.checkVisibility({checkVisibilityCSS:true});
  }
  function inProgress(node){
    if(node.matches('[role="progressbar"][aria-valuenow]')&&
       +node.getAttribute('aria-valuenow')>=+(node.getAttribute('aria-valuemax')||100))return false;
    return shown(node)&&!node.closest(done);
  }
  function cycling(animation,thread=false){
    // CSS, SVG and Web Animations can drive the same loading indicator.
    const effect=animation.effect;
    if(animation.playState!=='running'||!effect?.getKeyframes||effect.getTiming().iterations!==Infinity)return false;
    const target=effect.target;
    if(!target?.closest||!shown(target))return false;
    return effect.getKeyframes().some(frame=>
      frame.rotate!==undefined||frame.strokeDashoffset!==undefined||
      /rotate|matrix/.test(frame.transform||'')||
      (!thread&&(frame.backgroundPosition!==undefined||frame.backgroundPositionX!==undefined||
        frame.maskPosition!==undefined||frame.webkitMaskPosition!==undefined)));
  }
  const route=path=>path?.match(/\/c\/([\w-]+)(?:\/|$)/)?.[1];
  function threadWorking(doc){
    const id=route(doc.location?.pathname);
    const selector=id?'a[href*="/c/'+id+'"],[data-conversation-id="'+id+'"]':
      'nav [aria-current="page"],aside [aria-current="page"]';
    for(const node of doc.querySelectorAll(selector)){
      if(node.closest('main [data-message-author-role],article,pre,code')||!shown(node))continue;
      if(id&&node.getAttribute('data-conversation-id')!==id&&
          (node.origin!==doc.location.origin||route(node.pathname)!==id))continue;
      const row=node.closest('[data-conversation-id],li,[role="listitem"],[data-testid^="history-item-"]')||node;
      if(row!==node&&row.querySelectorAll('a[href*="/c/"]').length>1)continue;
      if(row.matches(running+', [data-is-streaming="true"]')||[...row.querySelectorAll(progress+','+running+',[data-is-streaming="true"],animateTransform[type="rotate"]')].some(inProgress))return true;
      if(row.getAnimations({subtree:true}).some(a=>cycling(a,true)))return true;
    }
    return false;
  }
  function toolWorking(doc,turn){
    const scope=doc.querySelector('main,[role="main"]')||doc.body;
    if(!scope)return false;
    if(scope.matches('[aria-busy="true"]')&&shown(scope))return true;
    const skip='nav,aside,form,textarea,[contenteditable="true"],'+user+','+done+','+excluded;
    const relevant=node=>{
      if(!node?.closest||node.closest(skip))return false;
      const owner=node.closest(turnSelector);
      // A previous assistant turn may retain its tool row indefinitely.
      // Keep standalone tool surfaces, but never borrow another reply's status.
      if(!owner||owner===turn||owner.contains(turn)||turn?.contains(owner))return true;
      const assistant='[data-turn="assistant"],[data-message-author-role="assistant"]';
      if(owner.matches(assistant)||owner.querySelector(assistant))return false;
      return !!node.closest(tool)&&!owner.matches(completed)&&!owner.querySelector(actions);
    };
    for(const node of scope.querySelectorAll(progress+','+running)){
      if(!relevant(node)||!inProgress(node))continue;
      if(node.matches(progress)||node.closest(tool+',[role="status"]'))return true;
    }
    // Some tools expose only an animated progress mask, without ARIA metadata.
    for(const motion of scope.getAnimations({subtree:true})){
      const node=motion.effect?.target;
      if(!relevant(node)||!cycling(motion))continue;
      if(node.closest(tool+',[role="status"],[aria-live="polite"]'))return true;
      if(node.closest('[data-voice-state],[data-testid*="voice"],[data-testid*="orb"],.markdown,button svg'))continue;
      if(motion.effect.getKeyframes().some(frame=>frame.backgroundPosition!==undefined||
          frame.backgroundPositionX!==undefined||frame.maskPosition!==undefined||frame.webkitMaskPosition!==undefined))return true;
    }
    return false;
  }
  // An intermediate answer can have a copy button even while code runs.
  // Only accept explicit execution markers belonging to the current exchange.
  const execution=[
    'data-turn-status','data-message-status','data-tool-status','data-execution-status','data-run-status'
  ].flatMap(key=>['running','in_progress','streaming','generating','executing','pending']
    .map(value=>'['+key+'="'+value+'"]')).join(',');
  function executionState(doc,turn,element){
    const state={executingNow:false,subsequentWork:false};
    const scope=doc.querySelector('main,[role="main"]')||doc.body;
    if(!scope)return state;
    const nodes=scope.querySelectorAll(execution);
    if(!nodes.length)return state;
    const question=[...scope.querySelectorAll(user)].filter(shown).at(-1);
    for(const node of nodes){
      if(node.closest('nav,aside,form,[aria-hidden="true"],'+user+','+done+',[data-turn-status="finished"],[data-turn-status="completed"]')||!shown(node))continue;
      if(question&&!(question.compareDocumentPosition(node)&4)&&!node.contains(question))continue;
      const owner=node.closest(turnSelector);
      if(owner&&turn&&owner!==turn&&!turn.contains(node)&&!owner.contains(turn)&&
         !(turn.compareDocumentPosition(node)&4))continue;
      if(!owner&&!node.matches('[data-turn-status]')&&!node.closest(tool+',[data-run-status],[data-execution-status],[data-message-author-role="assistant"]'))continue;
      state.executingNow=true;
      // A new execution after a preamble is not a stale marker on the answer.
      if(element&&!node.contains(element)&&!element.contains(node)&&
         (element.compareDocumentPosition(node)&4)&&!node.closest(completed)){
        state.subsequentWork=true;
        break;
      }
    }
    return state;
  }
  function signals(doc,answer=null){
    const element=answer?.element?.isConnected?answer.element:null;
    const turn=element && (element.closest('[data-testid^="conversation-turn-"],article') ||
      element.closest('[data-turn],[data-message-author-role]') || element);
    // A final answer can share its article with completed tool steps. Only
    // use controls belonging to the answer, never a copy button in a code block.
    const footer=turn&&[...turn.querySelectorAll(actions)].some(node=>
      !node.closest('pre,code,nav,aside,[aria-hidden="true"],'+tool)&&shown(node));
    const finalAnswer=!!(turn&&(answer.final||turn.matches(completed)||element.closest(completed)));
    const complete=!!(finalAnswer||footer||element?.querySelector('[data-is-final="true"],[data-transcript-final="true"]'));
    function visible(selector){
      for(const node of doc.querySelectorAll(selector)){
        if(node.closest('nav,aside,[aria-hidden="true"]')||!shown(node))continue;
        if(selector===stopSelector&&(node.disabled||node.getAttribute('aria-disabled')==='true'))continue;
        if(selector===readySelector&&isStop(node))continue;
        if(selector===generating||selector===processing){
          if(node.closest(user))continue;
          const owner=node.closest(turnSelector)||node.closest('[data-message-author-role]');
          if(owner&&!turn?.contains(node)&&!owner.contains(turn))continue;
        }
        return true;
      }
      return false;
    }
    const stop=visible(stopSelector);
    const ready=!stop&&(visible(readySelector)||
      (complete&&visible('#prompt-textarea:is([contenteditable="true"],textarea):not([disabled]):not([readonly]):not([aria-disabled="true"])')));
    const voiceProcessing=visible(processing);
    const toolActive=toolWorking(doc,turn);
    const threadActive=threadWorking(doc);
    const {executingNow,subsequentWork}=executionState(doc,turn,element);
    const task=executingNow||toolActive||threadActive;
    const finalSurface=!!(complete&&ready&&!voiceProcessing&&!subsequentWork&&
      (finalAnswer||(footer&&!threadActive&&!element.closest('[data-is-streaming="true"],.result-streaming'))));
    return {stop,ready,complete,finalSurface,subsequentWork,executingNow,task,toolActive,threadActive,voiceProcessing,output:visible(output),listening:visible(listening),
      generating:stop||task||voiceProcessing||(!complete&&visible(generating))};
  }

  // A single clock in the ChatGPT tab drives both views. The projector
  // receives relative times, never chat text or microphone data, for this effect.
  class Thinking {
    constructor(){
      this.start=null;this.end=null;this.success=false;this.revision=0;
      this.answered=false;this.blocked=false;this.hold=0;this.resumable=false;
      this.quietUntil=0;this.spokeAt=-Infinity;
      this.userSpeaking=false;this.vocal=false;this.voiceProcessing=false;
      this.task=false;this.cancelledTask=false;this.previousFooter=false;
      this.conflictAt=null;this.handedBack=false;
      this.retryAt=Infinity;
      this.sawStop=false;this.sawProgress=false;this.wasBusy=false;this.settled=false;
      this.idleSince=null;
    }
    get active(){return this.start!==null && this.end===null}
    finish(t,success){
      this.hold=0;this.retryAt=Infinity;
      if(!this.active)return;
      this.end=t;this.success=success;this.revision++;
    }
    speak(t){
      this.userSpeaking=false;
      this.spokeAt=t;
      this.blocked=true;
      this.resumable=false;
      this.finish(t,true);
      if(this.task)this.retryAt=t+.55;
    }
    startAnswer(t){
      this.start=t;this.end=null;this.success=false;
      this.revision++;
    }
    observe(t,{finalSurface=false,subsequentWork=false,executingNow=false,generating=false,task=false,listening=false,question=false,reply=false,voice,voiceProcessing=false,cancel=false,complete=false,stop=false,ready=false}={}){
      this.retryAt=Infinity;
      // A submit event can precede insertion of the new user message.
      // Ignore the old answer's footer until it leaves or a new answer arrives.
      if(question)this.previousFooter=complete&&!reply;
      if(reply||!complete||cancel)this.previousFooter=false;
      if(!task||question)this.cancelledTask=false;
      if(cancel&&task)this.cancelledTask=true;
      this.task=task&&!this.cancelledTask&&!listening;
      const ended=voice && this.userSpeaking && !listening;
      const processingStarted=voiceProcessing && !this.voiceProcessing;
      this.voiceProcessing=voiceProcessing;
      this.userSpeaking=!!(voice && listening && !cancel);
      if(voice===false && this.vocal && !stop && !question && !generating && !cancel && (this.active||this.hold>0)){
        this.quietUntil=0;this.resumable=false;
        this.finish(t,false);return;
      }
      if(voice && listening && !cancel){
        // No microphone access. Wait for the UI to report the end of the
        // user's turn, even if the transcript is late or never appears.
        this.finish(t,false);this.settled=false;this.resumable=false;
        this.retryAt=t+.15;
        return;
      }
      if(stop || voiceProcessing)generating=true;
      if(ended || (processingStarted && !this.active && t-this.spokeAt>.9))question=true;
      if(voice && generating)ready=false;
      if(question || stop)this.settled=false;
      if(cancel){
        this.blocked=true;this.spokeAt=-Infinity;this.resumable=false;this.finish(t,false);return;
      }
      // A stale task must not restart the same finished answer. A new
      // request, a genuinely new tool step or a live call can take over.
      const returnedText=voice===false&&!question&&!stop&&!voiceProcessing&&!this.previousFooter;
      if(!returnedText||subsequentWork||(!complete&&generating&&(!ready||reply)))this.handedBack=false;
      if(this.handedBack&&!this.active){
        this.task=false;this.conflictAt=null;
        return;
      }
      // When the last article still says "running", confirm that the final
      // controls and answer are stable across frames before trusting them.
      const conflict=returnedText&&complete&&ready&&executingNow&&finalSurface;
      if(!conflict||reply)this.conflictAt=null;
      if(conflict){
        this.conflictAt??=t;
        if(t<this.conflictAt+.36){
          this.retryAt=this.conflictAt+.36;
          if(!this.active){this.task=false;return}
        }
      }
      // In text mode, a finished reply and a ready composer are a handoff.
      // Check this before the task branch can renew its hold on every frame.
      // During a call the composer can remain available through a tool run.
      if(returnedText && complete && ready && (!executingNow || (conflict&&t>=this.conflictAt+.36))){
        this.handedBack=true;this.conflictAt=null;
        this.task=false;this.settled=true;this.resumable=false;
        this.blocked=false;this.quietUntil=0;this.idleSince=null;
        this.finish(t,true);return;
      }
      // A spoken preamble is not the final answer. Active work is stronger
      // evidence than the footer of that preamble or the always-ready composer.
      if(this.cancelledTask)return;
      if(this.task){
        if(t-this.spokeAt<.55){this.retryAt=this.spokeAt+.55;return}
        this.blocked=this.settled=this.resumable=false;
        this.quietUntil=0;this.idleSince=null;
        if(!this.active){
          this.vocal=!!voice||Number.isFinite(this.spokeAt);
          this.answered=false;this.sawStop=false;
          this.startAnswer(t);
        }
        this.sawProgress=true;this.wasBusy=true;this.hold=t+120;
        return;
      }
      // A stale progress widget must not re-open a completed turn.
      if(this.settled && !this.active){
        if(!generating)this.settled=false;
        if(!this.resumable || !(reply || (generating && !ready && !complete)))return;
        this.settled=false;
      }
      // A late correction to a spoken question must not restart its fade.
      if(voice && question && this.active && this.vocal && !this.answered)question=false;
      if((listening || (voice && question && !reply)) && !generating){
        this.quietUntil=t+(ended ? .18 : .28);
        if(this.active)this.finish(t,false);
      }
      if(question){
        this.vocal=!!voice;
        this.blocked=false;
        this.resumable=false;
        this.sawStop=this.sawProgress=this.wasBusy=false;this.idleSince=null;
        this.hold=t+120;
        this.answered=false;
      }
      if(this.blocked){
        // Wait out real speech, but allow a continuing task after a short sound.
        if(!generating && t-this.spokeAt>.9)this.blocked=false;
        else if(stop && Number.isFinite(this.spokeAt) && t-this.spokeAt>3)this.blocked=false;
        else return;
      }
      if(generating || (!listening && reply))this.quietUntil=0;
      if((listening && !generating) || t<this.quietUntil || t-this.spokeAt<.25){
        if(this.hold>t || generating)this.retryAt=Math.max(t+.1,this.quietUntil,this.spokeAt+.25);
        return;
      }
      if(!this.active){
        if(!generating && this.hold<=t && !(reply&&this.resumable))return;
        this.vocal=!!voice;
        this.startAnswer(t);
        this.sawStop=this.sawProgress=this.wasBusy=false;this.idleSince=null;
        this.settled=false;
        this.answered=false;this.resumable=false;
      }
      if(reply)this.answered=true;
      if(stop)this.sawStop=true;
      if(generating)this.sawProgress=true;
      if(generating&&!ready)this.wasBusy=true;
      if(generating || reply)this.hold=t+120;
      if(!generating && complete && this.answered){
        this.settled=true;
        this.finish(t,true);return;
      }

      // Confirm a handoff for a few frames. Text updates or Stop returning
      // cancel this deadline. Do not rely on a fixed duration for a task.
      const returned=ready && (this.wasBusy || this.answered);
      const lostProgress=!generating && this.sawProgress;
      if(stop || (generating && !returned)){
        this.idleSince=null;return;
      }
      if(returned || lostProgress || this.answered){
        if(reply || this.idleSince===null)this.idleSince=t;
        // Let a long text job replace its intermediate tool panels. A ready
        // composer, actual completion or explicit cancellation still wins.
        const betweenSteps=voice===false&&!ready&&!complete&&!generating&&
          this.sawProgress&&t-this.start>=30;
        const grace=betweenSteps ? 24 : returned ? (this.sawStop ? .45 : .72) : (this.sawStop ? 1.6 : 2.5);
        const deadline=this.idleSince+grace;
        if(t<deadline){this.retryAt=deadline;return}
        this.settled=true;
        this.resumable=true;
        this.finish(t,true);return;
      }
      if(t>=this.hold){
        this.resumable=true;
        this.finish(t,false);
      }
    }
    snapshot(t){
      if(this.start===null || (this.end!==null && t-this.end>1.6))return null;
      return {elapsed:t-this.start,ended:this.end===null?null:t-this.end,success:this.success,vocal:this.vocal};
    }
    sync(t,state){
      this.start=state?t-state.elapsed:null;
      this.end=state&&state.ended!==null?t-state.ended:null;
      this.success=!!state?.success;
      this.vocal=!!state?.vocal;
    }
    frame(t,reduced=false){
      if(this.start===null)return null;
      const age=Math.max(0,t-this.start);
      const ended=this.end!==null;
      const exit=ended?Math.max(0,t-this.end):0;
      const duration=ended?this.end-this.start:age;
      const fade=this.vocal ? .32 : 1.45;
      if(ended && (reduced || exit>=fade))return null;
      // Freeze the entry envelope at completion. A short answer therefore
      // fades from its actual brightness instead of triggering a late flash.
      // Short vocal waits need a quicker ramp, with the same peak brightness.
      const rise=clamp(duration/.72);
      const k=reduced?1:this.vocal?rise**3*(10+rise*(6*rise-15)):ease(duration/1.35);
      const strength=k*(1-ease(exit/fade));
      const pulse=ended&&this.success&&!this.vocal?k*bell(exit,0,1.35):0;
      const s=reduced?1.2:age;
      const second=ease((s-3.1)/2.4);
      const scan=.59*Math.cos((s-1)*.66)+.12*Math.sin(s*1.63);
      const glance=mix(-.57,scan,second);
      const tilt=mix(-.054,.058*Math.sin(s*.76),second);
      const up=.16+.073*Math.cos(s*1.15);
      return {
        working:!ended,strength,pulse,s,exit,reduced,settle:strength,
        gaze:glance*strength,up,tilt,breath:.5+.5*Math.cos(s*1.42),
        smile:.19*strength+.62*pulse,focus:strength,
        thought:.22*strength+.23*pulse,down:-up*strength,frown:0
      };
    }
  }

  function pose(a,f){
    const k=f.strength, p=f.pulse;
    const target={x:f.gaze*7,y:-4-4*f.up+f.breath*2,
      roll:f.tilt,yaw:f.gaze*.14,pitch:-.07,advance:-.032+.018*f.breath,
      bodyTilt:.012*f.gaze,lift:2*f.breath,expand:.004*f.breath,gazeX:0,gazeY:0};
    const out={...a};
    for(const key in target)out[key]=mix(a[key],target[key],k);
    out.y+=p*4;out.advance+=p*.024;
    out.roll*=1-p;out.gazeX*=1-p;out.gazeY*=1-p;
    return out;
  }

  function glow(c,x,y,r,color,alpha){
    if(alpha<.005)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+color+','+alpha+')');
    g.addColorStop(.45,'rgba('+color+','+alpha*.42+')');
    g.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function dot(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  // Curves follow the porcelain shell. Each glow moves in local head
  // coordinates, from the temple towards the centre of the forehead.
  const filaments=[
    [151,125, 172,96, 182,52, 237,39],
    [160,91, 187,51, 222,115, 264,83],
    [181,116, 204,89, 217,98, 250,57],
    [196,59, 224,54, 222,77, 259,81],
    [365,126, 337,98, 342,69, 283,42],
    [348,86, 319,52, 306,113, 254,87],
    [329,118, 307,89, 292,103, 269,58],
    [310,58, 285,59, 295,78, 259,81]
  ];
  function lights(c,f,gold=false){
    const b=f.behavior;
    const varying=!!b&&!f.reduced;
    const phaseTime=varying?b.lightPhase:f.s;
    const k=f.strength*(varying ? .90+.075*Math.cos(phaseTime*1.52) : 1);
    if(k<.002)return;
    c.save();
    c.globalAlpha=k;
    c.save();c.translate(257,80);c.scale(1,.49);
    glow(c,0,0,131,gold?'165,85,13':'4,113,157',.41);
    glow(c,0,0,101,gold?'255,192,82':'76,224,222',.12+.05*f.breath);
    c.restore();
    c.lineCap='round';
    filaments.forEach(([x,y,a,b,d,e,u,v],i)=>{
      const phase=(phaseTime/(3.8+(i%3)*.65)+i*.38197)%1;
      const balance=varying?.84+.16*Math.sin(phaseTime*.92)*(x<258?-1:1):1;
      c.globalAlpha=k*balance;
      const inv=1-phase;
      const px=inv**3*x+3*inv**2*phase*a+3*inv*phase**2*d+phase**3*u;
      const py=inv**3*y+3*inv**2*phase*b+3*inv*phase**2*e+phase**3*v;
      const fade=bell(phase,0,1);
      const light=c.createRadialGradient(px,py,0,px,py,42);
      light.addColorStop(0,gold?'#fffef2':'#eeffff');
      light.addColorStop(.4,gold?'#ffdb71':'#7bfaf5');
      light.addColorStop(1,gold?'#ffc95bdd':'#93ecebc0');
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(a,b,d,e,u,v);
      c.strokeStyle=gold?'rgba(144,70,0,.39)':'rgba(0,104,144,.29)';c.lineWidth=3.8;c.stroke();
      c.strokeStyle=light;c.lineWidth=1.85;c.stroke();
      glow(c,px,py,17,gold?'255,185,51':'12,233,238',.57*fade);
      dot(c,px,py,2.4*fade,gold?'#fffedd':'#e3fffc');
    });
    c.globalAlpha=k;
    if(varying){
      const power=(.53+.47*Math.cos(phaseTime*2.35))*(1-.79*b.deep);
      // The moving reflection is clipped to the two recessed ear rings.
      for(const x of [120,394]){
        c.save();c.translate(x,176);c.scale(.34,1);c.rotate(phaseTime*.89);
        c.strokeStyle='rgba(104,250,247,'+(.24+.52*power)+')';c.lineWidth=5;
        c.beginPath();c.arc(0,0,45,0,1.44);c.stroke();c.restore();
      }
      glow(c,258,29,17,gold?'255,188,65':'94,239,252',power*.58);
    }
    glow(c,258,28,21,gold?'255,195,96':'82,236,237',.24+.14*f.breath);
    c.restore();
  }
  globalThis.CharlieThinking291=Object.freeze({Thinking,signals,pose,lights,isStop});
})();
