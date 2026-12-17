'use strict';
(() => {
 const stage=$('stage'),skipButton=$('skip-lesson'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const folder='assets/lesson/';
 let run=null,lastGame='bubble',overlay=null,review=null;
 const trialRequested=skinPreviewParams.has('stageTrial');
 const stageTrial=makeStageTrial(CATALOG,saved,skinPreviewParams);
 const adminURL=new URL('skin-admin.html',location.href);
 adminURL.searchParams.set('view','projects');
 if(stageTrial)adminURL.searchParams.set('stage',stageTrial.id);
 const trialHome=$('stage-trial-entry'),trialContext=$('stage-trial-context');
 const track=()=>!run?.trial;
 if(trialRequested){
  document.body.classList.add('stage-trial-shell');
  if(stageTrial?.deck.length){
   const autoStart=()=>open();
   if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',autoStart,{once:true});
   else queueMicrotask(autoStart);
  }else{
   trialHome.hidden=false;
   $('stage-trial-back').href=adminURL.href;
   $('stage-trial-note').textContent=stageTrial?'这个阶段还没有已启用的玩法。返回配置并保存后再试。':'这个浏览器找不到该阶段的配置，请返回配置页。';
  }
 }
 const preloaded=new Map(),prep=name=>{
  if(!preloaded.has(name)){
   const image=new Image();image.src=siteAsset(name);
   preloaded.set(name,image.decode?.().catch(()=>{})??Promise.resolve());
  }
  return preloaded.get(name);
 };
 function art(file,cls=''){
  const img=el('img',cls);img.src=siteAsset(folder+file);img.alt='';img.draggable=false;return img;
 }
 function sourceArt(name,cls=''){
  const img=el('img',cls);img.src=FIGMA_FEEDBACK_ASSETS[name];img.alt='';img.draggable=false;return img;
 }
 function character(streak,warm){
  const ip=el('div','verdict-ip'+(warm?' warm':''));ip.setAttribute('aria-hidden','true');
  ip.append(sourceArt(streak?'streak-ip':'regular-ip','figma-feedback-ip'));return ip;
 }
 function badge(outcome){
  const streak=outcome.showStreak,row=el('div','verdict-flair '+(streak?'combo':'speech'));
  if(streak){
   row.setAttribute('role','img');row.setAttribute('aria-label','连续答对 '+outcome.streak+' 题');
   if(outcome.streak===2)row.append(sourceArt('streak-2','figma-streak-full'));
   else{
    row.classList.add('figma-streak-dynamic');
    row.append(sourceArt('combo-label','figma-combo-label'),sourceArt('combo-cross','figma-combo-cross'));
    const n=outcome.streak;
    row.append(n>=3&&n<=6?sourceArt('digit-'+n,'figma-combo-digit'):el('strong','figma-combo-count',String(n)));
   }
  }else if(outcome.tone==='correct'){
   row.setAttribute('aria-hidden','true');row.append(sourceArt('speech','figma-flair-speech'));
  }else return null;
  return row;
 }
 function clear(){globalThis.labFeedback?.clear();overlay?.remove();review?.remove();overlay=null;review=null;stage.classList.remove('has-verdict');}
 function showReview(outcome,source){
  if(review){review.remove();review=null;source.setAttribute('aria-expanded','false');source.focus();return;}
  review=el('section','verdict-review');review.setAttribute('role','region');review.setAttribute('aria-label','答案解析');
  const heading=el('header','review-title');heading.append(art('regular-imgLightBulb.svg'),el('strong','','答案解析'));
  heading.append(button('review-close','收起解析',()=>showReview(outcome,source)));
  review.append(heading,el('p','',c.explanation.trim()||'这道题暂时没有配置解析。'));
  overlay.append(review);source.setAttribute('aria-expanded','true');heading.querySelector('button').focus({preventScroll:true});
 }
 function showVerdict(outcome){
  if(!s.ended||overlay)return;
  if(globalThis.labFeedback){
   overlay=globalThis.labFeedback.show(stage,{outcome,timedOut:s.labTimeout===true,explanation:c.explanation,answers:()=>buildBubbleRecap(),afterAnswerVoice:d.id==='bubble'?bubbleAnswerVoice?.finished:null,action:()=>run?continueLesson():s.choiceRun?stepReferenceChoice():reset(),actionText:run?(run.index+1===run.deck.length?'完成':'继续'):s.choiceRun?'继续':'重玩',streak:outcome.showStreak?()=>badge(outcome):null});
   return;
  }
  const graded=outcome.tone==='correct',warm=outcome.tone==='wrong'||outcome.tone==='corrected';
  const title={correct:'回答正确！',wrong:'再想一想！',corrected:'订正答对！',done:'任务完成！'}[outcome.tone];
  overlay=el('section','whole-verdict');overlay.dataset.tone=outcome.tone;overlay.setAttribute('aria-label','整题反馈');stage.classList.add('has-verdict');
  const chick=stage.classList.contains('chick-forest');
  const bar=el('div',chick?'verdict-inner chick-feedback-rail':'verdict-inner figma-feedback-rail'),panel=el('div','verdict-panel');
  const message=el('strong','verdict-title',graded?'':title);message.setAttribute('role','status');
  if(chick)message.textContent=title.replace(/！$/,'');
  else if(graded)message.append(el('span','figma-feedback-sr',title),sourceArt('title','figma-correct-title'));
  panel.append(message);
  const explain=button('verdict-explain'+(graded?' figma-source-control':''),'',()=>showReview(outcome,explain));explain.setAttribute('aria-expanded','false');explain.setAttribute('aria-label','查看解析');
  if(chick)explain.append(el('i','chick-explain-glyph'),el('span','','解析'));
  else if(graded)explain.append(sourceArt('explain'));
  else explain.append(art('regular-imgLightBulb.svg'),el('span','','查看解析'));
  if(c.explanation.trim())panel.append(explain);
  const action=button('verdict-next','',()=>run?continueLesson():reset());
  const actionText=run?(run.index+1===run.deck.length?'完成':'继续'):'重玩';
  action.setAttribute('aria-label',actionText);
  if(chick)action.append(el('span','',actionText),el('i','chick-next-glyph'));
  else if(actionText==='继续'||actionText==='重玩'){action.classList.add('figma-source-control');action.append(sourceArt(actionText==='重玩'?'replay':'continue'));}
  else action.append(el('span','',actionText),art('regular-imgFeatherChevronRight.svg'));
  if(chick){
   const ip=el('div','chick-feedback-ip');ip.setAttribute('aria-hidden','true');bar.append(panel,action,ip);
   if(graded){const gem=el('span','chick-reward','+5');gem.setAttribute('aria-hidden','true');panel.prepend(gem);}
  }else bar.append(panel,action,character(outcome.showStreak,warm));
  if(graded&&(!chick||outcome.showStreak)){const extra=badge(outcome);if(extra)bar.append(extra);}
  overlay.append(bar);stage.append(overlay);action.focus({preventScroll:true});
 }
 function addStageSkip(){
  if(!run||run.switching||s.ended||s.bridgeSettling||s.guide)return;
  const control=button('lesson-skip lesson-skip-stage','跳过本题',skipQuestion);
  control.dataset.focus='lesson-stage-skip';stage.append(control);
 }
 function skipQuestion(){
  const lesson=run;
  if(!lesson||lesson.switching||lesson.exiting||s.ended||s.bridgeSettling||s.guide||lesson.resultIndex===lesson.index)return;
  lesson.resultIndex=lesson.index;lesson.results.push('skipped');lesson.streak=0;if(track())globalThis.gameDataBoard?.close('skipped');
  s.ended=true;stopQuestion();
  try{window.speechSynthesis?.cancel();}catch{}
  continueLesson();
 }
 function finished(won){
  const lesson=run, wasMistake=s.hadMistake===true, graded=d.id!=='repeat';
  const bubbleHold=d.id==='bubble'&&s.lastBubbleBurst?Math.max(0,Math.ceil(s.lastBubbleBurst-performance.now())+20):0;
  if(lesson&&!lesson.switching&&lesson.resultIndex!==lesson.index){
   skipButton.hidden=true;stage.querySelector('.lesson-skip-stage')?.remove();
   const outcome=lessonOutcome(lesson.streak,won,wasMistake,graded);
   if(track())globalThis.gameDataBoard?.finish(d.id,won,wasMistake);
   lesson.streak=outcome.streak;lesson.results.push(outcome.tone);lesson.resultIndex=lesson.index;
   after(()=>showVerdict(outcome),Math.max(bubbleHold,motion.matches?0:520));
  }else if(!lesson)after(()=>showVerdict(lessonOutcome(0,won,wasMistake,graded)),Math.max(bubbleHold,motion.matches||s.choiceRun?0:470));
 }
 function open(restart=false){
  if(run)return;
  globalThis.labFeedback?.resetBalance();
  if(trialRequested&&!stageTrial?.deck.length)return;
  if(!restart)lastGame=d?.id||'bubble';
  run={deck:stageTrial?.deck||makeLessonDeck(CATALOG,saved),trial:stageTrial,index:0,streak:0,resultIndex:-1,results:[],switching:false};
  document.body.classList.add('learning');$('lesson-navigation').hidden=false;$('restart').hidden=true;
  for(const file of ['regular-imgLightBulb.svg','regular-imgFeatherChevronRight.svg'])prep(folder+file);
  for(const url of Object.values(FIGMA_FEEDBACK_ASSETS))prep(url);
  loadQuestion();$('title').focus({preventScroll:true});$('title').scrollIntoView({block:'nearest'});
 }
 function loadQuestion(){
  const {game,config,skin,managed}=run.deck[run.index];
  stagedLessonSkin=managed?{game:game.id,managed}:null;
  d=game;c={...config};
  trialContext.hidden=!run.trial;
  if(run.trial){
   trialContext.textContent=run.trial.name+' · '+skin.name;
   adminURL.searchParams.set('game',game.id);
  }
  $('title').textContent=d.name;$('summary').textContent='';
  skipButton.hidden=false;skipButton.disabled=false;reset();
  if(s.guide)skipButton.hidden=true;
  else if(track())globalThis.gameDataBoard?.start(game.id);
  // Still in the Start, Continue or Skip click: mobile browsers may require user activation.
  readQuestionPrompt({automatic:true});
  const next=run.deck[run.index+1];if(next){const stageSkin=typeof nativeSkin==='function'?nativeSkin(next.game,next.config.skin):next.config.skin;const nextPlate=typeof courseSkinBackdrop==='function'&&courseSkinBackdrop(next.game,next.config.skin,next.config);const nextArt=SKINS[next.game.id]?.[stageSkin];if(next.managed?.background)prep(next.managed.background);else if(next.managed?.frameArt)prep(next.managed.frameArt);else if(nextPlate)prep(nextPlate);else if(nextArt)prep('assets/'+nextArt+'.webp');}
 }
 function startAfterGuide(){
  if(!run||run.switching||run.exiting||s.guide||s.ended)return;
  skipButton.hidden=false;
  if(track())globalThis.gameDataBoard?.start(d.id);readQuestionPrompt({automatic:true});
 }
 function continueLesson(){
  if(!run||run.switching||run.exiting)return;
  run.switching=true;
  const target=run.deck[run.index+1];
  if(!target){summary();return;}
  run.index++;run.switching=false;loadQuestion();
  if(!motion.matches)stage.animate?.([{opacity:.65,transform:'translateX(7px)'},{opacity:1,transform:'translateX(0)'}],{duration:190,easing:'ease-out'});
  stage.focus({preventScroll:true});
 }
 function summary(){
  skipButton.hidden=true;clear();stage.replaceChildren();stage.classList.remove('faithful','operation-guide-mode');stage.dataset.game='lesson-summary';stage.style.backgroundImage='none';
  const wrap=el('section','lesson-summary');wrap.setAttribute('aria-label','学习结果');
  const skipped=run.results.filter(x=>x==='skipped').length,answered=run.results.length-skipped;
  if(run.trial){
   stagedLessonSkin=null;
   wrap.append(el('div','lesson-sun','✦'),el('h3','','阶段试玩完成'),
      el('p','',answered+' 个已试玩'+(skipped?' · '+skipped+' 个已跳过':'')));
   const again=button('verdict-next','再试一遍',()=>{run=null;open(true)});
   wrap.append(again,button('minor','返回课程线配置',exit));stage.append(wrap);again.focus({preventScroll:true});
   $('title').textContent='阶段试玩完成';$('summary').textContent='';trialContext.textContent=run.trial.name;
   return;
  }
  wrap.append(el('div','lesson-sun','✦'),el('h3','',answered?'今天的学习完成啦！':'本次学习结束'),
    el('p','',run.results.filter(x=>x==='correct').length+' 题一次答对 · 已作答 '+answered+' 题'+(skipped?' · 跳过 '+skipped+' 题':'')));
  const again=button('verdict-next','再学一遍',()=>{run=null;open(true)});
  wrap.append(again,button('minor','返回玩法',exit));stage.append(wrap);again.focus({preventScroll:true});
  $('title').textContent='学习完成';$('summary').textContent='可以重新随机出题，再试一次。';
 }
 async function exit(){
  if(!run||run.exiting)return;
  const lesson=run;lesson.exiting=true;stopChoiceAudio();
  if(document.fullscreenElement)try{await document.exitFullscreen();}catch{}
  if(run!==lesson)return;
  document.body.classList.remove('game-expanded');
  if(lesson.trial){stopQuestion();location.replace(adminURL.href);return;}
  if(history.state?.playgroundLessonEntry===true)history.back();
  else location.replace('#'+lastGame);
 }
 function leave(){
  if(!run)return;
  if(track())globalThis.gameDataBoard?.close('exited');
  stopChoiceAudio();run=null;stagedLessonSkin=null;trialContext.hidden=true;skipButton.hidden=true;clear();document.body.classList.remove('learning');
  $('lesson-navigation').hidden=true;$('restart').hidden=false;
  requestAnimationFrame(()=>{
   if(!run){const small=$('start-lesson-mobile');(small.offsetParent?small:$('start-lesson')).focus({preventScroll:true});}
  });
 }
 window.addEventListener('pageshow',e=>{if(e.persisted&&run&&track()&&!run.switching&&!run.exiting&&!s.ended&&!s.guide)globalThis.gameDataBoard?.start(d.id);});
 function questionProgress(){return run?(run.index+1)+'/'+run.deck.length:null;}
 $('title').tabIndex=-1;
 $('start-lesson').onclick=$('start-lesson-mobile').onclick=()=>{
  if(run)return;
  history.pushState({playgroundLessonEntry:true},'','#learn');
  open();
 };
 $('exit-lesson').onclick=exit;
 skipButton.onclick=skipQuestion;
 globalThis.labFeedback?.init({stage,reset:()=>reset(),sample:()=>c?.explanation||''});
 globalThis.lessonUI={open,leave,clear,finished,questionProgress,details:()=>run?{index:run.index,total:run.deck.length,results:[...run.results]}:null,exit,addStageSkip,startAfterGuide,active:()=>!!run};
})();
