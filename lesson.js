'use strict';
(() => {
 const stage=$('stage'),skipButton=$('skip-lesson'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const folder='assets/lesson/';
 const sprites=[
  ['img5',195.15,45.26,64.942,75.37,'rotate(34.54deg) scaleY(-1) skewX(1.92deg)',36.246,65.086],
  ['img6',146.6,-62.77,26.214,50.173],['img7',109.04,-62.77,20.822,50.173],
  ['img8',43.25,-25.44,180.764,132.157],['img9',63.29,-13.52,35.121,59.45],
  ['img10',75.29,175.06,46.566,33.23],['img11',45.69,76,178.016,117.485],
  ['img12',40.01,57.09,187.544,35.763],['img13',131,60,47.604,25.694],
  ['img14',111.12,170.21,14.459,3.433],['img15',169.32,170.56,11.616,3.235],
  ['imgGroup1',95.22,106.85,40.409,40.54],['imgGroup2',170.64,107.31,36.734,40.365],
  ['imgVector',148.18,88.85,11.164,35.132],['imgGroup4',135.65,85.53,28.134,21.245],
  ['imgVector1',148.18,88.85,11.164,35.132],['imgVector2',147.64,118.84,15.915,18.08],
  ['imgGroup5',93.55,97.09,116.154,6.863]
 ];
 let run=null,lastGame='bubble',overlay=null,review=null,sceneToken=0;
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
 function placement(e,l,b,w,h,maxW,maxH){Object.assign(e.style,{left:l/maxW*100+'%',bottom:b/maxH*100+'%',width:w/maxW*100+'%',height:h/maxH*100+'%'});return e;}
 function character(streak,warm){
  const ip=el('div','verdict-ip');ip.setAttribute('aria-hidden','true');
  if(!streak){
   if(warm)ip.classList.add('warm');
   ip.append(placement(art('regular-img20.png','ip-regular'),9,-34,295,267,320,280));return ip;
  }
  for(const [file,left,bottom,width,height,transform,iw,ih] of sprites){
   const tile=placement(el('span','ip-part'),left,bottom,width,height,320,280);
   const img=art('streak-'+file+'.svg');
   if(file==='imgGroup4'){img.style.maskImage='url("'+siteAsset(folder+'streak-imgGroup3.svg')+'")';img.style.maskRepeat='no-repeat';img.style.maskSize='39.68% 165.37%';img.style.maskPosition='70% 123%';}
   img.style.transform=transform||'rotate(180deg) scaleY(-1)';
   if(iw){img.style.width=iw/width*100+'%';img.style.height=ih/height*100+'%';}
   tile.append(img);ip.append(tile);
  }
  return ip;
 }
 function badge(outcome){
  const streak=outcome.showStreak,row=el('div','verdict-flair '+(streak?'combo':'speech'));
  if(streak){
   row.setAttribute('aria-label','连续答对 '+outcome.streak+' 题');
   row.append(el('b','','连对'),art('streak-imgUnion.svg','combo-cross'),el('strong','',String(outcome.streak)));
  }else if(outcome.tone==='correct'){
   row.setAttribute('aria-hidden','true');
   row.append(art('regular-imgVector3045.svg','balloon'),art('regular-imgVector3046.svg','balloon'),
    art('regular-img7.svg','flair-spark first'),art('regular-img8.svg','flair-spark second'),el('b','','潜力\n十足'));
  }else return null;
  return row;
 }
 function clear(){overlay?.remove();review?.remove();overlay=null;review=null;stage.classList.remove('has-verdict');}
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
  const graded=outcome.tone==='correct',warm=outcome.tone==='wrong'||outcome.tone==='corrected';
  const title={correct:'回答正确！',wrong:'再想一想！',corrected:'订正答对！',done:'任务完成！'}[outcome.tone];
  overlay=el('section','whole-verdict');overlay.dataset.tone=outcome.tone;overlay.setAttribute('aria-label','整题反馈');stage.classList.add('has-verdict');
  const bar=el('div','verdict-inner'),panel=el('div','verdict-panel');
  const message=el('strong','verdict-title',title);message.setAttribute('role','status');panel.append(message);
  const explain=button('verdict-explain','',()=>showReview(outcome,explain));explain.setAttribute('aria-expanded','false');
  explain.append(art('regular-imgLightBulb.svg'),el('span','','查看解析'));
  if(c.explanation.trim())panel.append(explain);
  const action=button('verdict-next','',()=>run?continueLesson():reset());
  const actionText=run?(run.index+1===run.deck.length?'完成':'继续'):'再玩一次';
  action.append(el('span','',actionText),art('regular-imgFeatherChevronRight.svg'));
  bar.append(panel,action,character(outcome.showStreak,warm));
  if(graded){const extra=badge(outcome);if(extra)bar.append(extra);}
  overlay.append(bar);stage.append(overlay);action.focus({preventScroll:true});
 }
 function addStageSkip(){
  if(!run||run.switching||s.ended||s.bridgeSettling)return;
  const control=button('lesson-skip lesson-skip-stage','跳过本题',skipQuestion);
  control.dataset.focus='lesson-stage-skip';stage.append(control);
 }
 function skipQuestion(){
  const lesson=run;
  if(!lesson||lesson.switching||lesson.exiting||s.ended||s.bridgeSettling||lesson.resultIndex===lesson.index)return;
  lesson.resultIndex=lesson.index;lesson.results.push('skipped');lesson.streak=0;globalThis.gameDataBoard?.close('skipped');
  s.ended=true;stopQuestion();
  try{window.speechSynthesis?.cancel();}catch{}
  continueLesson();
 }
 function finished(won){
  const lesson=run, wasMistake=s.hadMistake===true, graded=d.id!=='repeat';
  if(lesson&&!lesson.switching&&lesson.resultIndex!==lesson.index){
   skipButton.hidden=true;stage.querySelector('.lesson-skip-stage')?.remove();
   const outcome=lessonOutcome(lesson.streak,won,wasMistake,graded);
   globalThis.gameDataBoard?.finish(d.id,won,wasMistake);
   lesson.streak=outcome.streak;lesson.results.push(outcome.tone);lesson.resultIndex=lesson.index;
   after(()=>showVerdict(outcome),motion.matches?0:520);
  }else if(!lesson)after(()=>showVerdict(lessonOutcome(0,won,wasMistake,graded)),motion.matches?0:470);
 }
 function open(restart=false){
  if(run)return;
  if(!restart)lastGame=d?.id||'bubble';run={deck:makeLessonDeck(CATALOG,saved),index:0,streak:0,resultIndex:-1,results:[],switching:false};
  document.body.classList.add('learning');$('lesson-navigation').hidden=false;$('restart').hidden=true;
  for(const file of ['regular-img20.png','regular-imgLightBulb.svg','regular-imgFeatherChevronRight.svg','regular-imgVector3045.svg','regular-imgVector3046.svg','regular-img7.svg','regular-img8.svg',...sprites.map(([n])=>'streak-'+n+'.svg'),'streak-imgUnion.svg','streak-imgGroup3.svg'])prep(folder+file);
  loadQuestion();$('title').focus({preventScroll:true});$('title').scrollIntoView({block:'nearest'});
 }
 function loadQuestion(){
  const {game,config}=run.deck[run.index];
  d=game;c=config;
  $('title').textContent=d.name;$('summary').textContent='';
  skipButton.hidden=false;skipButton.disabled=false;reset();
  globalThis.gameDataBoard?.start(game.id);
  const next=run.deck[run.index+1],nextArt=next&&SKINS[next.game.id]?.[next.config.skin];if(nextArt)prep('assets/'+nextArt+'.webp');
 }
 function continueLesson(){
  if(!run||run.switching||run.exiting)return;
  run.switching=true;skipButton.disabled=true;stage.inert=true;
  const step=++sceneToken,lesson=run,target=run.deck[run.index+1];
  stage.classList.add('lesson-transition');
  const wait=new Promise(r=>setTimeout(r,motion.matches?0:165));
  const art=target&&SKINS[target.game.id]?.[target.config.skin];
  const scene=art?Promise.race([prep('assets/'+art+'.webp'),new Promise(r=>setTimeout(r,320))]):Promise.resolve();
  Promise.all([wait,scene]).then(()=>{
   if(run!==lesson||sceneToken!==step||lesson.exiting)return;
   stage.inert=false;
   if(!target){summary();stage.classList.remove('lesson-transition');return;}
   run.index++;run.switching=false;loadQuestion();stage.classList.remove('lesson-transition');stage.focus({preventScroll:true});
  });
 }
 function summary(){
  skipButton.hidden=true;clear();stage.replaceChildren();stage.classList.remove('faithful');stage.dataset.game='lesson-summary';stage.style.backgroundImage='none';
  const wrap=el('section','lesson-summary');wrap.setAttribute('aria-label','学习结果');
  const skipped=run.results.filter(x=>x==='skipped').length,answered=run.results.length-skipped;
  wrap.append(el('div','lesson-sun','✦'),el('h3','',answered?'今天的学习完成啦！':'本次学习结束'),
    el('p','',run.results.filter(x=>x==='correct').length+' 题一次答对 · 已作答 '+answered+' 题'+(skipped?' · 跳过 '+skipped+' 题':'')));
  const again=button('verdict-next','再学一遍',()=>{run=null;open(true)});
  wrap.append(again,button('minor','返回玩法',exit));stage.append(wrap);again.focus({preventScroll:true});
  $('title').textContent='学习完成';$('summary').textContent='可以重新随机出题，再试一次。';
 }
 async function exit(){
  if(!run||run.exiting)return;
  const lesson=run;lesson.exiting=true;
  if(document.fullscreenElement)try{await document.exitFullscreen();}catch{}
  if(run!==lesson)return;
  document.body.classList.remove('game-expanded');
  if(history.state?.playgroundLessonEntry===true)history.back();
  else location.replace('#'+lastGame);
 }
 function leave(){
  if(!run)return;
  globalThis.gameDataBoard?.close('exited');
  run=null;sceneToken++;stage.inert=false;skipButton.hidden=true;clear();stage.classList.remove('lesson-transition');document.body.classList.remove('learning');
  $('lesson-navigation').hidden=true;$('restart').hidden=false;
  requestAnimationFrame(()=>{
   if(!run){const small=$('start-lesson-mobile');(small.offsetParent?small:$('start-lesson')).focus({preventScroll:true});}
  });
 }
 window.addEventListener('pageshow',e=>{if(e.persisted&&run&&!run.switching&&!run.exiting&&!s.ended)globalThis.gameDataBoard?.start(d.id);});
 function questionProgress(){return run?(run.index+1)+'/'+run.deck.length:null;}
 $('title').tabIndex=-1;
 $('start-lesson').onclick=$('start-lesson-mobile').onclick=()=>{
  if(run)return;
  history.pushState({playgroundLessonEntry:true},'','#learn');
  open();
 };
 $('exit-lesson').onclick=exit;
 skipButton.onclick=skipQuestion;
 globalThis.lessonUI={open,leave,clear,finished,questionProgress,exit,addStageSkip,active:()=>!!run};
})();
