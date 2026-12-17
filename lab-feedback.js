'use strict';
(() => {
 const key='geme-shared-nav-feedback-v1', art=globalThis.labFeedbackArt||{};
 const types=['correct','wrong','timeout','partial','simple','lettering'];
 const labels=['回答正确','回答错误','答题超时','部分答错','简单反馈','花字反馈'];
 const names=Object.fromEntries(types.map((k,i)=>[k,labels[i]]));
 const defaults=()=>({timer:false,duration:60,progress:true,progressStyle:'numeric',progressPosition:'left',text:true,voice:true,currency:false,currencyType:'gem',hint:false,layout:'sheet',variant:'correct',profiles:Object.fromEntries(types.map(k=>[k,{ip:true,reward:['correct','simple','lettering'].includes(k),explain:k!=='timeout',next:true}])),pack:{}});
 let progressObserver=null;
 let cfg=defaults(),draft=defaults(), balance=1000, timer=null, current=null, hud=null, status='',uploadToken=0;

 // Keep the original speech separate from question narration and tap sounds.
 const Engine=window.AudioContext||window.webkitAudioContext;
 let context;
 window.addEventListener('pagehide',()=>{context?.suspend().catch(()=>{});});
 function recordedVoice(path){
  let bytes,buffer,decode;
  function warm(){
   if(!Engine||!window.fetch)return;
   bytes??=fetch(path,{mode:'same-origin'}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  }
  function unlock(event){
   if(!event.isTrusted||!Engine)return;
   try{
    context??=new Engine();
    if(context.state!=='running')context.resume().catch(()=>{});
    warm();
    if(bytes)decode??=bytes.then(data=>data?context.decodeAudioData(data):null).then(b=>buffer=b).catch(()=>null);
   }catch{}
  }
  for(const type of ['keydown','pointerup','click'])document.addEventListener(type,unlock,true);
  function play(rail,valid){
   let cancelled=false,stop=()=>{};
   const allowed=()=>!cancelled&&valid()&&!document.hidden;
   function ended(){if(allowed())rail.dataset.voicePhase='played';}
   function begin(decoded){
    if(!allowed())return;
    if(context?.state==='running'&&decoded){
     try{
      const sample=context.createBufferSource(),gain=context.createGain();
      sample.buffer=decoded;gain.gain.value=.84;sample.connect(gain);gain.connect(context.destination);
      sample.onended=()=>{sample.disconnect();gain.disconnect();ended();};
      sample.start();rail.dataset.voicePhase='playing';stop=()=>{try{sample.stop();}catch{}};return;
     }catch{}
    }
    try{
     const audio=new Audio(path);audio.volume=.84;
     audio.onended=ended;stop=()=>{audio.pause();audio.onended=null;};
     audio.play()?.then(()=>{if(allowed())rail.dataset.voicePhase='playing';else stop();}).catch(()=>{});
    }catch{}
   }
   if(buffer||!decode)begin(buffer);
   else decode.then(begin);
   return ()=>{cancelled=true;stop();};
  }
  return {warm,play};
 }
 const successVoice=recordedVoice('feedback-ip-voice.mp3'),wrongVoice=recordedVoice('feedback-wrong-voice.mp3');
 const currencyNames={gem:'宝石',bean:'学豆',energy:'能量石'};
 const node=(tag,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 const img=(name,cls='')=>{const n=node('img',cls);n.alt='';n.draggable=false;if(art[name])n.src=art[name];return n;};
 const button=(cls,title,fn)=>{const n=node('button',cls,title);n.type='button';n.addEventListener('click',fn);return n;};
 const by=id=>document.getElementById(id);
 const validData=v=>typeof v==='string'&&v.length<1500000&&/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(v);
 function load(){
  const d=defaults();
  try {
   const saved=JSON.parse(localStorage.getItem(key)||'null');if(!saved)return d;
   for(const k of ['timer','progress','text','voice','currency','hint'])if(typeof saved[k]==='boolean')d[k]=saved[k];
   for(const [k,values] of Object.entries({progressStyle:['numeric','treasure'],progressPosition:['left','right'],currencyType:Object.keys(currencyNames),layout:['sheet','dialog'],variant:types}))if(values.includes(saved[k]))d[k]=saved[k];
   if(Number.isInteger(saved.duration)&&saved.duration>0&&saved.duration<=5999)d.duration=saved.duration;
   for(const k of types)for(const f of ['ip','reward','explain','next'])if(typeof saved.profiles?.[k]?.[f]==='boolean')d.profiles[k][f]=saved.profiles[k][f];
   for(const k of types.slice(0,4))if(validData(saved.pack?.[k]))d.pack[k]=saved.pack[k];
  }catch{}
  return d;
 }
 cfg=load();draft=JSON.parse(JSON.stringify(cfg));
 function stopTimer(){if(timer)clearInterval(timer.interval);timer=null;}
 function startTimer(state,expire){
  if(!cfg.timer||timer?.state===state||state.ended||state.guide)return;
  stopTimer();const end=Date.now()+cfg.duration*1000;
  const tick=()=>{
   if(state.ended||state.guide){stopTimer();return;}
   const count=Math.max(0,Math.ceil((end-Date.now())/1000));
   const value=by('stage')?.querySelector('.lf-clock-value');
   if(value)value.textContent=formatCount(count);
   if(count===0){stopTimer();expire();}
  };
  timer={state,end,interval:setInterval(tick,200)};tick();
 }
 const formatCount=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 function syncProgress(progress,state){
  if(state.guide||!cfg.progress||cfg.progressStyle==='treasure')progress.hidden=true;
 }
 function decorate(head,prompt,copy,listen,progress,state,hint,details,hooks){
  hud={args:[head,prompt,copy,listen,progress,state,hint,details,hooks],head,state,hooks};
  progressObserver?.disconnect();progressObserver=null;
  head.querySelectorAll('.lf-nav-left,.lf-nav-right,.lf-nav-progress').forEach(n=>n.remove());
  delete head.dataset.lfProgressPosition;
  for(const prop of ['--lf-progress-center','--lf-progress-width','--lf-progress-reserve'])head.style.removeProperty(prop);
  if(state.guide)return;
  hooks?.progress();
  copy.hidden=!cfg.text;listen.hidden=!cfg.voice;prompt.hidden=!cfg.text&&!cfg.voice;
  if(!cfg.progress)progress.hidden=true;
  const left=node('div','lf-nav-left'),right=node('div','lf-nav-right');
  const rightAligned=cfg.progress&&cfg.progressPosition==='right';
  const progressDock=rightAligned?node('div','lf-nav-progress'):left;
  if(cfg.timer){
   const badge=node('span','lf-pill lf-clock'),count=node('span','lf-clock-value',formatCount(timer?.state===state?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):state.labTimeout?0:state.labRemaining??cfg.duration));
   badge.setAttribute('role','timer');badge.setAttribute('aria-label','倒计时');badge.append(img('d8f0f.svg'),count);left.append(badge);
  }
  if(!details&&!document.body.classList.contains('skin-embed'))details={index:0,total:1,results:state.ended&&state.win?['done']:[],singlePreview:true};
  if(cfg.progress&&cfg.progressStyle==='treasure'&&details){
   progress.hidden=true;
   const dock=node('div','lf-treasure'),track=node('div','lf-treasure-panel'),slots=node('div','lf-treasure-slots');
   if(details.singlePreview)dock.dataset.singlePreview='';
   track.hidden=true;track.id='lf-treasure-panel';track.setAttribute('aria-label','宝箱进度');
   for(let i=0;i<details.total;i++){
    const result=details.results[i],got=result==='correct'||result==='corrected'||result==='done';
    const slot=node('div','lf-treasure-slot');slot.setAttribute('aria-label','第 '+(i+1)+' 题'+(got?'已收集':i===details.index?'当前题':'未收集'));
    slot.append(img('progress-'+(got?'earned':i===details.index?'current':'pending')+'.svg'));
    if(got)slot.append(img('progress-chest.svg','lf-earned'));
    slots.append(slot);
   }
   const toggle=button('lf-chest','',()=>setOpen(track.hidden)), close=button('lf-treasure-close','',()=>{setOpen(false);toggle.focus()});
   toggle.setAttribute('aria-controls',track.id);toggle.setAttribute('aria-label','展开答题进度');toggle.setAttribute('aria-expanded','false');
   close.setAttribute('aria-label','收起答题进度');
   function setOpen(on){track.hidden=!on;toggle.setAttribute('aria-expanded',String(on));toggle.setAttribute('aria-label',(on?'收起':'展开')+'答题进度');dock.classList.toggle('open',on);if(on){const s=slots.children[details.index];if(s)slots.scrollLeft=Math.max(0,s.offsetLeft-slots.clientWidth/2);}}
   toggle.append(img('progress-ring.svg','lf-ring'),img('progress-chest.svg'));close.append(img('progress-collapse.svg'));track.append(slots,close);dock.append(track,toggle);progressDock.append(dock);
  }
  if(cfg.currency){
   const pill=node('span','lf-pill lf-currency');pill.setAttribute('aria-label',currencyNames[cfg.currencyType]);
   pill.append(img('nav-'+cfg.currencyType+'.svg'),node('span','lf-balance',String(balance)));right.append(pill);
  }
  if(cfg.hint){
   const b=button('lf-pill lf-hint','',hint);b.setAttribute('aria-label','解题思路');b.title='解题思路';b.append(img('e3bcd.svg'));right.append(b);
  }
  if(left.children.length)head.append(left);
  if(right.children.length)head.append(right);
  if(rightAligned&&progressDock.children.length)head.append(progressDock);
  head.classList.toggle('lf-has-tools',Boolean(left.children.length||right.children.length||(rightAligned&&progressDock.children.length)));
  if(rightAligned){
   const indicator=progressDock.children.length?progressDock:progress;
   head.dataset.lfProgressPosition='right';
   const position=()=>{
    if(!head.isConnected||indicator.hidden)return;
    const base=head.getBoundingClientRect(),label=(prompt.hidden?head.querySelector('.figma-nav'):prompt)?.getBoundingClientRect();
    if(!base.width||!label)return;
    const scale=base.width/(head.offsetWidth||base.width);
    const width=indicator.getBoundingClientRect().width/scale;
    const center=(label.top+label.height/2-base.top)/scale;
    const flank=right.isConnected?right.getBoundingClientRect():null;
    const reserve=width+(flank&&Math.abs((flank.top+flank.height/2-base.top)/scale-center)<32?flank.width/scale:0);
    head.style.setProperty('--lf-progress-center',center.toFixed(2)+'px');
    head.style.setProperty('--lf-progress-width',width.toFixed(2)+'px');
    head.style.setProperty('--lf-progress-reserve',reserve.toFixed(2)+'px');
   };
   position();
   if(typeof ResizeObserver==='function'){
    progressObserver=new ResizeObserver(position);
    for(const el of [head,prompt,indicator,...(right.isConnected?[right]:[])])progressObserver.observe(el);
   }
  }
 }
 function clear(){
  if(!current)return;
  current.cleanup();current=null;
 }
 function show(stage,args){
  const {outcome,explanation,answers,action,actionText,streak,afterAnswerVoice,timedOut=false,preview=false,repaint=false}=args;
  clear();
  if(timer&&!preview){timer.state.labRemaining=Math.max(0,Math.ceil((timer.end-Date.now())/1000));const value=stage.querySelector('.lf-clock-value');if(value)value.textContent=formatCount(timer.state.labRemaining);stopTimer();}
  const corrected=!preview&&!timedOut&&outcome.tone==='corrected';
  const positive=!timedOut&&['correct','done'].includes(outcome.tone);
  let variant=timedOut?'timeout':positive||corrected?'correct':'wrong';
  const options=preview?draft:cfg;
  if(preview)variant=options.variant;else if(positive&&['simple','lettering'].includes(options.variant))variant=options.variant;
  const ok=preview?['correct','simple','lettering'].includes(variant):positive||corrected;
  if(!preview&&['correct','done','corrected'].includes(outcome.tone)&&!timedOut){
   const slot=stage.querySelector('.lf-treasure[data-single-preview] .lf-treasure-slot');
   if(slot&&!slot.querySelector('.lf-earned')){
    slot.replaceChildren(img('progress-earned.svg'),img('progress-chest.svg','lf-earned'));
    slot.setAttribute('aria-label','第 1 题已收集');
   }
  }
  const title=preview?(variant==='simple'||variant==='lettering'?'回答正确':names[variant]):timedOut?names.timeout:outcome.tone==='corrected'?'订正答对':outcome.tone==='done'?'任务完成':ok?names.correct:names.wrong;
  const p=options.profiles[variant], modalLayout=options.layout, custom=options.pack[variant];
  const showReward=p.reward&&!corrected;
  const film=p.ip&&!custom&&(variant==='wrong'?{
   start:'feedback-wrong-enter.webp',idle:'feedback-wrong-idle.webp',still:'feedback-wrong-still.webp',
   duration:767,voiceDelay:243,voice:wrongVoice
  }:variant==='correct'?{
   start:'feedback-ip-enter.webp',idle:'feedback-ip-idle.webp',still:'feedback-ip-still.webp',
   duration:967,voiceDelay:0,voice:successVoice
  }:null);
  const asset=p.ip&&(custom||(variant==='wrong'?film?.still:(!['simple','lettering'].includes(variant)&&art['feedback-'+variant+'.png'])));
  const wrapper=node('div','lf-wrap'), rail=node('section','lf-result'), bar=node('div','lf-result-bar');
  rail.setAttribute('aria-label','整题反馈');
  rail.dataset.tone=ok?'correct':'incorrect';rail.dataset.status=variant==='simple'&&!p.ip?'correct':variant;
  rail.classList.toggle('has-feedback-ip',Boolean(asset));rail.classList.toggle('has-reward',showReward);
  const lettering=variant==='lettering'&&p.ip;
  rail.classList.toggle('has-lettering',lettering);
  if(lettering){const artNode=img('feedback-lettering.png','lf-feedback-lettering');artNode.alt=title;bar.append(artNode);}
  if(showReward){const reward=node('span','lf-reward'),icon=node('span','lf-reward-art');icon.append(img(options.currencyType==='gem'?'feedback-gem.svg':'nav-'+options.currencyType+'.svg'));reward.dataset.currency=options.currencyType;reward.append(icon,node('span','',ok?'+5':'0'));bar.append(reward);}
  if(!lettering){const name=node('strong','',title);name.setAttribute('role','status');bar.append(name);}
  const openButton=button('lf-explain','',openReview);
  openButton.setAttribute('aria-haspopup','dialog');openButton.append(img('feedback-explain-'+(ok?'good':'bad')+'.svg'),node('span','','解析'));
  const text=String(explanation||'').trim();
  openButton.hidden=!p.explain||!text&&!preview;bar.append(openButton);
  const next=button('lf-next',actionText,advance);
  next.setAttribute('aria-label',actionText);next.append(img('feedback-next.svg'));next.hidden=!p.next;
  rail.append(bar);
  const useVideoIP=Boolean(film);
  let ipTimer=0,voiceTimer=0,voiceStarted=false,voiceCancelled=false,stopVoice=()=>{};
  const voiceEnabled=useVideoIP&&!repaint&&(preview||outcome.tone===variant||corrected);
  function playVoice(){
   if(!voiceEnabled||voiceCancelled||voiceStarted||!rail.isConnected)return;
   clearTimeout(voiceTimer);voiceStarted=true;
   const allowed=()=>rail.isConnected&&!voiceCancelled;
   const play=()=>{if(allowed())stopVoice=film.voice.play(rail,allowed);};
   if(afterAnswerVoice)afterAnswerVoice.then(play);else play();
  }
  function cancelVoice(){voiceCancelled=true;clearTimeout(voiceTimer);stopVoice();}

  if(asset||useVideoIP){
   const character=node('div','lf-celebration'),sprite=img('');
   character.setAttribute('aria-hidden','true');
   character.toggleAttribute('data-custom',Boolean(custom));
   if(useVideoIP){
    character.classList.add('lf-video-ip');
    if(variant==='wrong')character.classList.add('lf-wrong-video');
    const {still,idle}=film,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const defaultPose=()=>{sprite.onerror=null;sprite.onload=null;sprite.src=still;character.dataset.phase='still';};
    sprite.onerror=defaultPose;
    if(reduce){defaultPose();}
    else if(repaint){sprite.src=idle;character.dataset.phase='idle';}
    else{
     character.dataset.phase='entrance';
     sprite.onload=()=>{
      sprite.onload=null;
      if(film.voiceDelay&&voiceEnabled){clearTimeout(voiceTimer);voiceTimer=setTimeout(playVoice,film.voiceDelay);}
      else playVoice();
      ipTimer=setTimeout(()=>{
       if(!character.isConnected)return;
       sprite.src=idle;character.dataset.phase='idle';
      },film.duration);
     };
     sprite.src=film.start;
    }
   }else sprite.src=asset;
   character.append(sprite);rail.append(character);
  }
  if(variant==='simple'&&p.ip){
   const simple=node('div','lf-simple-feedback'),pen=node('div','lf-simple-feedback-pencil');
   pen.append(img('feedback-simple-pencil.svg'));simple.append(img('feedback-simple-book.svg','lf-simple-feedback-book'),pen);
   const ns='http://www.w3.org/2000/svg',mark=document.createElementNS(ns,'svg');mark.setAttribute('class','lf-simple-feedback-check');mark.setAttribute('viewBox','0 0 72 52');mark.setAttribute('aria-hidden','true');
   for(const [color,width] of [['#155200','18'],['#5DC43B','12']]){const path=document.createElementNS(ns,'path');for(const [k,v] of Object.entries({d:'M9 26L29 43L63 9',stroke:color,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'}))path.setAttribute(k,v);mark.append(path);}
   simple.append(mark);rail.append(simple);
  }
  rail.append(next);
  if(streak){const adorn=streak();if(adorn){adorn.classList.add('lf-existing-streak');rail.append(adorn);}}
  const recap=!preview?answers?.():null;if(recap)wrapper.append(recap);
  wrapper.append(rail);stage.classList.add('has-verdict');stage.append(wrapper);
  const releaseChoiceFit=globalThis.fitSelectionVerdict?.(stage,rail);
  if(voiceEnabled)voiceTimer=setTimeout(playVoice,matchMedia('(prefers-reduced-motion: reduce)').matches?0:350+film.voiceDelay);
  if(!preview&&!repaint&&ok&&showReward){balance+=5;const el=stage.querySelector('.lf-balance');if(el)el.textContent=balance;}
  let review=null, auto=0, closing=0, moved=[], closed=false, previewInert=[];
  if(preview){previewInert=[...stage.children].filter(el=>el!==wrapper).map(el=>[el,el.inert]);for(const [el] of previewInert)el.inert=true;}
  function schedule(){clearTimeout(auto);if(!p.next&&!preview&&!review)auto=setTimeout(advance,4000);}
  function advance(){if(closed||review)return;clear();action();}
  function openReview(){
   if(closed||review)return;cancelVoice();clearTimeout(auto);
   review=node('div','lf-explanation-layer');review.dataset.layout=modalLayout;review.dataset.tone=rail.dataset.tone;
   const dialog=node('section','lf-explanation-dialog');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',ok?'答案解析':'错题解析');
   const header=node('header','lf-explanation-header'),heading=node('h2','',ok?'答案解析':'错题解析');
   heading.id='lf-review-title';header.append(heading);
   if(modalLayout==='sheet'&&asset){
    const ip=node('div','lf-sheet-celebration'),sprite=img('');sprite.src=custom||(variant==='correct'?art['sheet-ip.png']:(film&&matchMedia('(prefers-reduced-motion: reduce)').matches?film.still:film?.idle)||asset);ip.setAttribute('aria-hidden','true');ip.append(sprite);header.append(ip);
   }
   const close=button('lf-close','',()=>closeReview());close.setAttribute('aria-label','关闭解析');
   close.append(img(modalLayout==='sheet'?'sheet-close.svg':'explanation-close.svg'));header.append(node('span','',title),close);
   const body=node('div','lf-explanation-body');
   if(modalLayout==='sheet'&&preview){
    const video=node('figure','lf-sheet-video'),thumb=node('div','lf-sheet-video-thumbnail'),play=node('span','lf-sheet-video-play'),cap=node('figcaption');
    video.setAttribute('aria-label','视频详解样式示意');play.append(img('sheet-play.svg'));thumb.append(img('sheet-video-cover.png','lf-sheet-video-cover'),play);cap.append(node('strong','','视频详解'),node('span','','1分20秒'));video.append(thumb,cap);body.append(video);
   }
   const story=node('section','lf-explanation-story'),answer=node('div','lf-explanation-answer'),copy=node('p','lf-explanation-text',text||'这里展示本题的文字解析。');
   copy.tabIndex=0;if(modalLayout==='sheet')story.append(node('h3','',ok?'答案解析':'错题解析'));
   answer.append(copy);
   if(modalLayout==='sheet'&&preview){const figure=node('div','lf-sheet-illustration');figure.setAttribute('aria-hidden','true');figure.append(img('sheet-illustration.svg'));answer.append(figure);}else answer.classList.add('lf-text-only');
   story.append(answer);body.append(story);dialog.append(header,body);review.append(dialog);wrapper.append(review);
   moved=[...stage.children].filter(el=>el!==wrapper).concat(recap?[rail,recap]:[rail]).map(el=>[el,el.inert]);for(const [el] of moved)el.inert=true;
   review.onclick=e=>{if(e.target===review)closeReview();};
   review.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();closeReview();}
    if(e.key==='Tab'){e.preventDefault();(document.activeElement===close?copy:close).focus({preventScroll:true});}
   });
   void review.offsetWidth;review.classList.add('lf-is-open');rail.classList.add('lf-is-explaining');close.focus({preventScroll:true});
  }
  function closeReview(){
   if(!review||review.inert)return;
   const old=review;old.classList.remove('lf-is-open');old.inert=true;rail.classList.remove('lf-is-explaining');
   for(const [el,v] of moved)el.inert=v;moved=[];openButton.focus({preventScroll:true});
   const finish=()=>{if(review===old)review=null;old.remove();schedule();};
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();else closing=setTimeout(finish,340);
  }
  current={isPreview:preview,refresh:()=>show(stage,{...args,repaint:true}),cleanup(){closed=true;releaseChoiceFit?.();cancelVoice();clearTimeout(ipTimer);clearTimeout(auto);clearTimeout(closing);for(const [el,v] of [...moved,...previewInert])el.inert=v;wrapper.remove();stage.classList.remove('has-verdict');}};
  if(!preview) (p.next?next:!openButton.hidden?openButton:stage).focus({preventScroll:true});
  schedule();return wrapper;
 }
 function init(api){
  const host=by('lab-shared-content');if(!host)return;successVoice.warm();wrongVoice.warm();
  const tabs=node('div','lf-setting-tabs'),nav=button('minor','导航栏',()=>select('nav')),feedback=button('minor','整题反馈',()=>select('feedback'));
  const panel=node('div','lf-settings-panel');host.append(tabs,panel);tabs.append(nav,feedback);
  let mode='nav';
  function select(value){if(mode!==value&&current?.isPreview)clear();mode=value;status='';renderSettings();}
  function save({refresh=true}={}){
   const old=cfg;cfg=JSON.parse(JSON.stringify(draft));
   try{localStorage.setItem(key,JSON.stringify(cfg));status='已生效 · 已保存到当前浏览器';}
   catch{status='已生效，但浏览器空间不足，刷新后会恢复已保存设置。';}
   if(old.timer!==cfg.timer||old.duration!==cfg.duration)stopTimer();
   if(hud?.head.isConnected){
    decorate(...hud.args);
    if(cfg.timer||old.voice!==cfg.voice)hud.hooks?.timer();
   }
   const badge=api.stage.querySelector('.lf-balance');if(badge)badge.textContent=String(balance);
   if(refresh&&current)current.refresh();
   const notice=panel.querySelector('.lf-settings-notice');if(notice)notice.textContent=status;
  }
  function sample(){
   show(api.stage,{outcome:{tone:'correct'},explanation:api.sample(),action:()=>{},actionText:'继续',preview:true});
  }
  function renderSettings(){
   nav.textContent='导航栏';feedback.textContent='反馈';
   nav.setAttribute('aria-pressed',String(mode==='nav'));feedback.setAttribute('aria-pressed',String(mode==='feedback'));
   panel.replaceChildren();
   const title=node('h3','lf-settings-title',mode==='nav'?'通用导航栏配置':'整题反馈配置');
   const grid=node('div','lf-settings-grid'),foot=node('div','lf-settings-footer'),notice=node('p','lf-settings-notice',status);
   notice.setAttribute('role','status');
   function row(...items){const r=node('div','lf-settings-row');r.append(...items);grid.append(r);}
   function check(label,checked,saveValue){
    const l=node('label','lf-toggle'),n=node('input');n.type='checkbox';n.setAttribute('role','switch');n.checked=checked;
    n.onchange=()=>{saveValue(n.checked);save();};l.append(n,node('span','',label));return l;
   }
   function choice(label,entries,value,saveValue){
    const l=node('label','lf-field',label),n=node('select');for(const [k,v] of entries){const o=node('option','',v);o.value=k;n.append(o);}
    n.value=value;n.onchange=()=>{saveValue(n.value);save();};l.append(n);return l;
   }
   const set=(k,val)=>draft[k]=val;
   if(mode==='nav'){
    const l=node('label','lf-field','时长'),n=node('input');n.type='number';n.min=1;n.max=5999;n.step=1;n.value=draft.duration;
    n.onchange=()=>{draft.duration=Math.max(1,Math.min(5999,Math.round(Number(n.value)||60)));n.value=draft.duration;save();};l.append(n,node('span','','秒'));
    row(check('倒计时',draft.timer,v=>set('timer',v)),l);
    row(check('答题进度',draft.progress,v=>set('progress',v)),choice('样式',[['numeric','数字'],['treasure','收集宝箱']],draft.progressStyle,v=>set('progressStyle',v)),choice('位置',[['left','靠左'],['right','靠右']],draft.progressPosition,v=>set('progressPosition',v)));
    row(check('题干文字',draft.text,v=>set('text',v)),check('题干语音',draft.voice,v=>set('voice',v)));
    row(check('虚拟货币',draft.currency,v=>set('currency',v)),choice('类别',Object.entries(currencyNames),draft.currencyType,v=>set('currencyType',v)));
    row(check('解题思路',draft.hint,v=>set('hint',v)));
   }else{
    const stateChoice=choice('反馈状态',Object.entries(names),draft.variant,v=>{draft.variant=v;});
    stateChoice.querySelector('select').onchange=e=>{draft.variant=e.target.value;save({refresh:false});sample();renderSettings();panel.querySelector('select')?.focus({preventScroll:true});};
    row(stateChoice);
    const profile=draft.profiles[draft.variant];
    const profileSetting=(k,label)=>check(label,profile[k],v=>profile[k]=v);
    row(profileSetting('ip','IP 反馈'));row(profileSetting('reward','虚拟货币'));row(profileSetting('explain','解析按钮'));
    row(choice('解析弹窗样式',[['sheet','半弹窗'],['dialog','居中弹窗']],draft.layout,v=>set('layout',v)));
    row(profileSetting('next','继续按钮'));
    const pack=node('fieldset','lf-upload'),legend=node('legend','','IP 反馈动效资源包'),upload=node('input'),fileLabel=node('label','lf-field','上传 ZIP 或四张图片：回答正确、回答错误、答题超时、部分答错');
    upload.type='file';upload.multiple=true;upload.accept='.zip,image/png,image/jpeg,image/webp,image/gif';
    upload.onchange=async()=>{const files=[...upload.files];upload.value='';if(!files.length)return;const seq=++uploadToken;notice.textContent='正在校验…';
     try{const data=await readPack(files);if(seq!==uploadToken)return;draft.pack=data;save();status='4 个状态已载入并生效。';renderSettings();}
     catch(e){if(seq===uploadToken)notice.textContent=e.message;}
    };
    fileLabel.append(upload);pack.append(legend,fileLabel);
    if(Object.keys(draft.pack).length)pack.append(button('minor','还原 IP 资源',()=>{uploadToken++;draft.pack={};save();renderSettings();}));
    grid.append(pack);
    foot.append(button('minor','预览此状态',()=>{sample();api.stage.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}));
    foot.append(button('minor','关闭预览',()=>{if(current?.isPreview)clear();}));
   }
   foot.append(button('minor','恢复通用默认',()=>{uploadToken++;draft=defaults();save();renderSettings();}));
   panel.dataset.mode=mode;panel.append(title,grid,foot,notice);
  }
  renderSettings();
 }
 function zipParts(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const fail=()=>{throw Error('ZIP 格式不支持，请重新打包，或直接选齐四张图片。');};
  const u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
  let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break;}
  if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))return fail();
  let p=u32(end+16);const endDir=p+u32(end+12),count=u16(end+10),parts=[];
  if(count>32||endDir>end)return fail();
  for(let i=0;i<count;i++){
   if(p+46>endDir||u32(p)!==0x02014b50)return fail();
   const flags=u16(p+8),method=u16(p+10),z=u32(p+20),size=u32(p+24),n=u16(p+28),local=u32(p+42),next=p+46+n+u16(p+30)+u16(p+32);
   if(next>endDir||local+30>bytes.length)return fail();
   const name=new TextDecoder().decode(bytes.slice(p+46,p+46+n));p=next;
   if(!imageKey(name))continue;
   if((flags&1)||![0,8].includes(method)||u32(local)!==0x04034b50||z>750000||size>750000)return fail();
   const start=local+30+u16(local+26)+u16(local+28);if(start+z>bytes.length)return fail();
   parts.push({name,method,size,data:bytes.slice(start,start+z)});
  }
  return parts;
 }
 const imageKey=name=>{
  const file=name.split('/').pop().toLowerCase(),m=file.match(/^(?:feedback[-_])?(correct|wrong|timeout|partial|回答正确|回答错误|答题超时|部分答错)\.(png|jpg|jpeg|webp|gif)$/i);
  return m?({回答正确:'correct',回答错误:'wrong',答题超时:'timeout',部分答错:'partial'}[m[1]]||m[1]):'';
 };
 async function readPack(files){
  if(files.reduce((n,f)=>n+f.size,0)>3000000)throw Error('资源包不能超过 3 MB。');
  const zip=files.length===1&&/\.zip$/i.test(files[0].name);
  const parts=zip?zipParts(new Uint8Array(await files[0].arrayBuffer())):await Promise.all(files.map(async f=>({name:f.name,method:0,data:new Uint8Array(await f.arrayBuffer()),size:f.size})));
  if(parts.length!==4)throw Error('请一次选齐四个反馈状态。');
  const result={};let total=0;
  for(const part of parts){
   const k=imageKey(part.name);
   if(!k||result[k])throw Error('文件应按四个不同反馈状态命名。');
   let bytes=part.data;
   if(part.method===8){
    let reader;
    try{reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();}
    catch{throw Error('此浏览器不能解压这类 ZIP，请直接选齐四张图片。');}
    const chunks=[];let length=0;
    try{for(;;){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>part.size||length>750000){await reader.cancel();throw Error('解压资源超出限制。');}chunks.push(value);}}
    catch{throw Error('ZIP 无法解压或资源超出限制。');}
    bytes=new Uint8Array(length);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}
   }
   if(bytes.length!==part.size||bytes.length>750000||(total+=bytes.length)>2500000)throw Error('单张不超过 750 KB，合计不超过 2.5 MB。');
   const header=Array.from(bytes.slice(0,12)),starts=(...nums)=>nums.every((x,i)=>x===header[i]);
   const mime=starts(137,80,78,71,13,10,26,10)?'png':starts(255,216,255)?'jpeg':starts(71,73,70,56)?'gif':starts(82,73,70,70)&&header.slice(8).join(',')==='87,69,66,80'?'webp':'';
   if(!mime)throw Error('只支持 PNG、JPEG、WebP 和 GIF 图片。');
   const data=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(Error('无法读取图片。'));reader.readAsDataURL(new Blob([bytes],{type:'image/'+mime}));});
   await new Promise((ok,no)=>{const image=new Image();image.onload=()=>image.width<=2048&&image.height<=2048?ok():no(Error('图片宽高不能超过 2048 像素。'));image.onerror=()=>no(Error('图片已损坏。'));image.src=data;});
   result[k]=data;
  }
  return result;
 }
 globalThis.labFeedback={init,show,clear,decorate,syncProgress,startTimer,stopTimer,resetBalance:()=>balance=1000,voice:()=>cfg.voice,timed:()=>cfg.timer};
})();
