'use strict';
const $=id=>document.getElementById(id);
const skinPreviewParams=new URLSearchParams(location.search);
const cachedManagedSkins=new Map();
let stagedLessonSkin=null,editorManagedSkin=null;
function applyLibrarySkin(game,config,stored){
 const api=globalThis.skinAdminStore;if(!api?.platformDefault||skinPreviewParams.has('skinProject'))return;
 const state=api.read(),active=api.all(state,'platform',game.id).filter(x=>x.status==='active');
 const legacy=game.id==='selection'&&stored?.skin===7&&!stored.skinChoice?'b-storybook':typeof stored?.skin==='number'&&!stored.skinChoice?api.list(game.id).find(x=>x.name===game.skins[stored.skin])?.id:null;
 const chosen=active.find(x=>x.id===(stored?.skinChoice||legacy));
 config.skinChoice=chosen?.id||'platform';
 const selected=chosen||api.platformDefault(state,game.id);
 editorManagedSkin=selected?{game:game.id,managed:api.tryView(new URLSearchParams({skinProject:'platform',previewSkin:selected.id}),game,state)}:null;
 if(editorManagedSkin?.managed)config.skin=editorManagedSkin.managed.index;
 }
const chickForest=()=>d?.id==='bubble'&&c?.skin===6&&!bubbleVoiceTrial&&!currentBubblePack();
const usesReferenceBubbleMotion=()=>d?.id==='bubble'&&!bubbleVoiceTrial;
const currentBubblePack=()=>d?.id==='bubble'?resolveManagedSkin(d)?.pack:null;
const resolveManagedSkin=game=>{if(stagedLessonSkin?.game===game.id)return stagedLessonSkin.managed;if(!skinPreviewParams.has('skinProject'))return !globalThis.lessonUI?.active()&&editorManagedSkin?.game===game.id?editorManagedSkin.managed:null;if(!cachedManagedSkins.has(game.id))cachedManagedSkins.set(game.id,globalThis.skinAdminStore?.tryView(skinPreviewParams,game)||null);return cachedManagedSkins.get(game.id);};
if(skinPreviewParams.get('skinEmbed')==='1'&&skinPreviewParams.has('skinProject'))document.body.classList.add('skin-embed');
const bubbleVoiceTrial=document.body.hasAttribute('data-bubble-voice-trial');
const bubbleVoice=()=>bubbleVoiceTrial?globalThis.bubbleVoiceFeedback:null;
const legacyDogPrompt='听一听，找到小狗。',dogPrompt='仔细观察，找一找小狗吧！',dogPromptAsset='bubble-dog-prompt.mp3',bubbleGuideAsset='bubble-guide-voice.mp3';
// A decoded, looped WAV has no codec padding or timer restart at the seam.
const bubbleMusic=(()=>{
 const AudioEngine=window.AudioContext||window.webkitAudioContext;
 const tracks={bubble:'bubble-bgm-marimba.wav',mole:'mole-bgm-sprint.wav'},cache=new Map();
 const entranceKey='bubbleEntrance',promptKey='dogPrompt',guideClipKey='guideVoice',entrances=new Set();
 let ctx=null,mix=null,source=null;
 let wanted='',voice=false,effectUntil=0,effectTimer=0,startedAt=0,offset=0;
 const audible=()=>wanted&&!document.hidden;
 function prepare(key){
  if(!cache.has(key)){
   const bytes=fetch(key===entranceKey?'bubble-entrance.mp3':key===promptKey?dogPromptAsset:key===guideClipKey?bubbleGuideAsset:tracks[key],{mode:'same-origin'}).then(response=>{
    if(!response.ok)throw Error('Game audio unavailable');
    return response.arrayBuffer();
   }).catch(()=>null);
   cache.set(key,{bytes,buffer:null,decode:null});
  }
  return cache.get(key);
 }
 function level(){
  if(!ctx||!mix)return;
  const target=voice ? .044 : (performance.now()<effectUntil ? .13 : .22);
  const time=ctx.currentTime;
  mix.gain.cancelScheduledValues(time);
  mix.gain.setTargetAtTime(target,time,voice ? .027 : .085);
 }
 function start(){
  const buffer=cache.get(wanted)?.buffer;
  if(!audible()||!ctx||ctx.state!=='running'||!buffer||source)return;
  const node=ctx.createBufferSource();node.buffer=buffer;node.loop=true;
  const entrance=ctx.createGain(),at=ctx.currentTime;entrance.gain.setValueAtTime(0,at);
  entrance.gain.linearRampToValueAtTime(1,at+.095);
  node.connect(entrance);entrance.connect(mix);
  node.onended=()=>{node.disconnect();entrance.disconnect();};
  source={node,entrance,duration:buffer.duration};startedAt=at;
  level();node.start(at,offset%buffer.duration);
 }
 function halt(hold){
  if(source){
   const active=source;source=null;
   const at=ctx.currentTime;
   if(hold)offset=(offset+Math.max(0,at-startedAt))%active.duration;
   active.entrance.gain.cancelScheduledValues(at);
   active.entrance.gain.setTargetAtTime(0,at,.012);
   try{active.node.stop(at+.054);}catch{}
  }
  if(!hold)offset=0;
 }
 function decode(entry){
  if(!entry.buffer&&!entry.decode){
   entry.decode=entry.bytes.then(data=>data?ctx.decodeAudioData(data.slice(0)):null)
    .then(audio=>{entry.buffer=audio;start();}).catch(()=>{});
  }
 }
 function stopEntrances(){
  for(const node of entrances)try{node.stop();}catch{}
  entrances.clear();
 }
 function entrance(){
  const buffer=cache.get(entranceKey)?.buffer;
  if(wanted!=='bubble'||!audible()||ctx?.state!=='running'||!buffer)return;
  // Separate short voices keep staggered cues from cutting each other off.
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=buffer;gain.gain.value=voice ? .12 : .22;
  node.connect(gain);gain.connect(ctx.destination);entrances.add(node);
  node.onended=()=>{entrances.delete(node);node.disconnect();gain.disconnect();};
  node.start();
 }
 function playSpeech(key,onEnd){
  const data=cache.get(key)?.buffer;
  if(wanted!=='bubble'||!data||ctx?.state!=='running'||document.hidden)return null;
  try{
   const speech=ctx.createBufferSource(),gain=ctx.createGain();
   speech.buffer=data;gain.gain.value=.88;speech.connect(gain);gain.connect(ctx.destination);
   let cleaned=false;
   function dispose(){if(cleaned)return;cleaned=true;speech.onended=null;speech.disconnect();gain.disconnect();}
   speech.onended=()=>{dispose();onEnd();};
   speech.start();
   return {duration:data.duration,stop(){dispose();try{speech.stop();}catch{}}};
  }catch{return null;}
 }
 function wake(gesture=false){
  if(!AudioEngine||!audible())return;
  const entry=prepare(wanted),pop=wanted==='bubble'?prepare(entranceKey):null,prompt=wanted==='bubble'?prepare(promptKey):null,guideClip=wanted==='bubble'&&s?.guide?prepare(guideClipKey):null;
  if(!ctx&&!gesture&&!navigator.userActivation?.hasBeenActive)return;
  try{
   if(!ctx){
    ctx=new AudioEngine();mix=ctx.createGain();mix.gain.value=voice ? .044 : .22;mix.connect(ctx.destination);
    ctx.onstatechange=start;
   }
   if(ctx.state!=='running'){
    if(gesture||navigator.userActivation?.hasBeenActive)ctx.resume().then(start).catch(()=>{});
   }
   decode(entry);if(pop)decode(pop);if(prompt)decode(prompt);if(guideClip)decode(guideClip);
   start();
  }catch{}
 }
 return {
  scene(key){
   const target=Object.hasOwn(tracks,key)?key:'';
   if(target!==wanted){halt(false);stopEntrances();wanted=target;effectUntil=0;clearTimeout(effectTimer);}
   if(wanted)wake();else voice=false;
  },
  voice(on){voice=Boolean(on);level();},
  effect(){if(!wanted)return;effectUntil=performance.now()+795;level();clearTimeout(effectTimer);effectTimer=setTimeout(level,805);},
  gesture(event){if(event.isTrusted)wake(true);},
  entrance,playDogPrompt:(end)=>playSpeech(promptKey,end),playGuide:(end)=>playSpeech(guideClipKey,end),
  visibility(){if(document.hidden){halt(true);stopEntrances();}else wake();},
  leaving(){halt(true);stopEntrances();}
 };
})();
for(const name of ['pointerdown','pointerup','keydown','click'])document.addEventListener(name,bubbleMusic.gesture,true);
document.addEventListener('visibilitychange',bubbleMusic.visibility);
window.addEventListener('pagehide',bubbleMusic.leaving);
window.addEventListener('pageshow',bubbleMusic.visibility);

const layoutSkin=()=>typeof nativeSkin==='function'?nativeSkin(d,c.skin):c.skin;
const SKINS={bubble:['bubble-clean-space','bubble-clean-cloud','../bubble-scene-snow','../bubble-camp-tree','../bubble-bath-1','../bubble-bath-2'],mole:['492-1173','492-1189',null,null,'../mole-grass-board'],repeat:['492-1206','492-1222'],drag:['492-1239','492-1255'],flip:['492-1305','492-1321'],bridge:['547-440','547-456'],spell:['492-1338','492-1354'],order:['492-1404','492-1420'],group:['492-1371','492-1387'],trace:['492-1470','492-1486'],puzzle:['492-1272','492-1288'],voice:['492-1503','492-1519'],link:['721-1252','721-1164','721-1208'],single:['721-1164','721-1208'],reading:['reading-select/forest','reading-select/island','reading-select/space'],selection:['choice-lab/cabin','reading-select/forest','../choice-post-office','../choice-pond-watch']};
const hints={bubble:'泡泡会持续飘过。还没点够的目标会再出现。',mole:'地鼠会从不同洞口依次冒头，只点题目要找的对象。',repeat:'反复点同一个对象，看看会发生什么。',drag:'拖动物品，也可以先点物品再点接收对象。',flip:'一次翻两张，匹配成功就保留。',find:'看一看人物的衣着，点出题目要找的职业。',bridge:'每答对一次铺一块石头，走一步。',spell:'拖卡片入格，也可以先点卡片再点空格。',order:'拖卡片到编号位置，也可以点选后放入。',group:'拖进类别箱，也可以先点卡片再点箱子。',trace:'从亮绿起点出发，沿虚线描画。',puzzle:'拖碎片到拼板，也可以点选后放入。',voice:'可开麦作答，或用文字模拟识别结果。',link:'依次点两张相配的图文卡，也可拖放配对。',single:'点一个场景选项，直接判定。',reading:'先看材料，可试听，再点一个答案。',selection:'可先试听，点选项即作答。'};
const MOLE_BOMB=-1,BUBBLE_MAX=8;
const BUBBLE_DIFFICULTIES=[['low','低｜慢'],['medium','中｜标准'],['high','高｜快']];
const BUBBLE_SPEED_SCALE=Object.freeze({low:.75,medium:1,high:1.6});
const LIST=new Set(['bubble','mole','drag','find','bridge','single']), PAIR=new Set(['flip','link','group']);
const TRACE_SHAPES=[['a','字母 A（三笔）'],['wave','波浪'],['zig','折线'],['triangle','三角形'],['quadrilateral','四边形']];
const TRACE_TOLERANCE=24;
const tracePrompt=(d,shape)=>({wave:'沿虚线描画波浪。',zig:'沿虚线描画折线。',triangle:'从绿点出发，沿虚线描出三角形。',quadrilateral:'从绿点出发，沿虚线描出四边形。'})[shape]??d.prompt;
const defaults=d=>({prompt:d.id==='bubble'&&!bubbleVoiceTrial?dogPrompt:d.prompt,explanation:d.explanation,skin:0,...(d.id==='mole'?{moleBomb:true}:{}),...(d.id==='find'?{findScene:findProfessionDefaults()}:{}),...(d.id==='bubble'?{bubbleCount:3,bubbleDifficulty:'medium',bubbleTargets:{...d.bubbleTargets}}:{}),items:d.items.join('\n'),answers:d.answers.join(','),retry:true,shuffle:['flip','spell','order','group','puzzle'].includes(d.id),count:d.id==='mole'?3:5,...(d.id==='bridge'?{bridgeCount:1,bridgeSteps:d.bridgeSteps.map(step=>({...step}))}:{}),speed:1400,language:d.id==='voice'?'zh-CN':'en-US',shape:'a',puzzleSize:2,...(d.id==='reading'?{reading:readingDefaults()}:{}),...(d.id==='selection'?{selection:selectionDefaults()}: {})});
const between=(n,min,max,x)=>Math.max(min,Math.min(max,Number.isFinite(+n)&&n!==''?Math.round(+n):x));
const lines=s=>String(s??'').split(/\n+/).map(v=>v.trim()).filter(Boolean);
const bubbleCountLimit=filled=>Math.min(BUBBLE_MAX,filled);
const fields=s=>String(s??'').split(/[,，]/).map(v=>v.trim()).filter(Boolean);
// Chinese IMEs often emit full-width digits or use 、 as the list separator
// when entering answer numbers. Do not normalize the actual learning content.
const answerNumbers=s=>[...new Set(String(s??'').normalize('NFKC').split(/[,、;\s]+/).filter(Boolean).map(v=>/^[0-9]+$/.test(v)?Number(v):NaN))];
const targetKeys=(answers,n)=>answerNumbers(answers).filter(k=>Number.isInteger(k)&&k>=1&&k<=n);
function bubbleQuotas(d,config,custom){
 const sample=config.items===d.items.join('\n')&&config.answers===d.answers.join(',');
 return Object.fromEntries(targetKeys(config.answers,lines(config.items).length).map(k=>
  [k,between(custom?.[k],1,20,sample?d.bubbleTargets?.[k]??1:1)]));
}
// Old bridge configs stored several pipe-delimited rows. Carry over the first
// usable answer set into the single-question editor without changing other settings.
function migrateBridge(d,raw){
 if(d.id!=='bridge'||typeof raw?.items!=='string'||fields(raw.answers).length)return raw;
 const old=lines(raw.items);if(!old.length||!old.every(row=>row.split('|').length===3))return raw;
 for(const row of old){
  const [prompt,values,index]=row.split('|').map(v=>v.trim()),options=fields(values),answer=Number(index);
  if(prompt&&options.length>=2&&options.length<=8&&Number.isInteger(answer)&&answer>=1&&answer<=options.length){
   const title=raw.prompt&&!['听一听，找到对应的单词。','帮小狐狸过河！'].includes(raw.prompt)?raw.prompt:prompt;
   return {...raw,prompt:title,items:options.join('\n'),answers:String(answer)};
  }
 }
 return raw;
}
const clean=(d,raw)=>{raw=migrateMole(d,migrateBridge(d,raw));const base=defaults(d),o={...base}; for(const k of ['prompt','explanation','items','answers'])if(typeof raw?.[k]==='string')o[k]=raw[k].slice(0,k==='items'?1800:280);for(const k of ['retry','shuffle'])if(typeof raw?.[k]==='boolean')o[k]=raw[k]; for(const [k,lo,hi] of [['skin',0,d.skins.length-1],['count',1,20],['speed',650,4000],['puzzleSize',2,3]])o[k]=between(raw?.[k],lo,hi,base[k]);for(const [k,values] of [['language',['en-US','zh-CN']],['shape',TRACE_SHAPES.map(([id])=>id)]])if(values.includes(raw?.[k]))o[k]=raw[k];if(d.id==='bubble'){if(BUBBLE_DIFFICULTIES.some(([id])=>id===raw?.bubbleDifficulty))o.bubbleDifficulty=raw.bubbleDifficulty;o.bubbleCount=between(raw?.bubbleCount,1,Math.max(1,bubbleCountLimit(lines(o.items).length)),base.bubbleCount);o.bubbleTargets=bubbleQuotas(d,o,raw?.bubbleTargets);}if(d.id==='reading'&&raw?.reading!=null)o.reading=raw.reading;if(d.id==='selection'&&raw?.selection!=null)o.selection=raw.selection;if(d.id==='spell'&&raw?.spelling!=null)o.spelling=raw.spelling;if(d.id==='bridge'){o.bridgeCount=between(raw?.bridgeCount,1,8,1);if(raw)o.bridgeSteps=raw.bridgeSteps??[];}if(d.id==='find'){o.skin=0;if(raw?.findScene!=null)o.findScene=raw.findScene;else if(raw){o.prompt=base.prompt;o.explanation=base.explanation;o.items=base.items;o.answers=base.answers;}}if(d.id==='mole'&&typeof raw?.moleBomb==='boolean')o.moleBomb=raw.moleBomb;if(typeof raw?.skinChoice==='string'&&raw.skinChoice.length<=140)o.skinChoice=raw.skinChoice;return o;};
function moleKey(label){
 const v=label.normalize('NFKC').trim().toLowerCase();
 return ['💣','炸弹','bomb'].includes(v)?'bomb':['🍎','苹果','apple'].includes(v)?'apple':['🍌','香蕉','banana'].includes(v)?'banana':v;
}
// Old saved and imported configs put the rule sprite in the content list.
function migrateMole(d,raw){
 if(d.id!=='mole'||typeof raw?.items!=='string'||typeof raw.moleBomb==='boolean')return raw;
 const old=lines(raw.items),keep=old.map(v=>moleKey(v)!=='bomb');
 if(keep.every(Boolean))return raw;
 const selected=answerNumbers(raw.answers);
 const answer=selected.length&&selected.every(i=>keep[i-1])?selected.map(i=>keep.slice(0,i).filter(Boolean).length).join(','):'';
 return {...raw,moleBomb:true,items:old.filter((_,i)=>keep[i]).join('\n'),answers:answer};
}
function moleDistractors(items,answer){
 const seen=new Set((Array.isArray(answer)?answer:[answer]).map(i=>moleKey(items[i])));
 return items.flatMap((label,i)=>{const key=moleKey(label);if(seen.has(key))return [];seen.add(key);return [i];});
}
const singleAnswer=new Set(['single','drag']);
function bridgeDistinct(items){
 const labels=items.map(v=>v.normalize('NFKC').replace(/\uFE0F/g,'').toLowerCase().replace(/\s+/g,' ').trim());
 return new Set(labels).size===items.length;
}
function bridgeStepModel(step,index){
 const title='第 '+(index+1)+' 步：',prompt=typeof step?.prompt==='string'?step.prompt.trim():'';
 const items=lines(step?.items),answer=answerNumbers(step?.answers);
 if(!prompt||prompt.length>280)throw Error(title+'请填写提示（最多 280 字）。');
 if(items.length<2||items.length>8||items.some(x=>x.length>140))throw Error(title+'请填写 2～8 个选项，每个最多 140 字。');
 if(!bridgeDistinct(items))throw Error(title+'选项不能重复。');
 if(answer.length!==1||!Number.isInteger(answer[0])||answer[0]<1||answer[0]>items.length)throw Error(title+'请选择一个正确答案。');
 return {prompt,items,answer:[answer[0]-1]};
}
function resolve(d,c){
 const raw=lines(c.items), id=d.id;
 if(id==='find'){if(!c.prompt.trim())throw Error('请填写题干。');return findProfessionModel(c.findScene);}
 if(id==='reading'){if(!c.prompt.trim())throw Error('请填写题干。');return readingModel(c.reading);}
 if(id==='selection'){if(!c.prompt.trim())throw Error('请填写题干。');return selectionModel(c.selection);}
 if(id==='spell'){if(!c.prompt.trim())throw Error('请填写题干。');return spellModel(c);}
 if(id==='bridge'){
  const draft=c.bridgeSteps??[];
  if(!Array.isArray(draft)||draft.length===1||draft.length>8)throw Error('请配置 2～8 个铺路步骤，或使用一套选项重复练习。');
  if(draft.length){
   const steps=Array.from(draft,bridgeStepModel);
   return {...steps[0],steps,needed:steps.length};
  }
 }
 if(!c.prompt.trim())throw Error('请填写题干。');
 if(raw.some(x=>x.length>140))throw Error('每行题目内容最多 140 字。');
 if(LIST.has(id)){
   const items=raw.slice(0,id==='bubble'?BUBBLE_MAX:id==='find'?12:8), n=items.length-(id==='drag'?1:0), answer=answerNumbers(c.answers);
   if(id==='mole'&&raw.some(v=>moleKey(v)==='bomb'))throw Error('炸弹请在「玩法规则」开启，不用填写为题目内容。');
   if(id==='mole'&&n<2)throw Error('至少填写一个正确对象和一个普通干扰项，炸弹不算。');
   if((id!=='mole'&&n<2)||raw.length!==items.length)throw Error(id==='drag'?'请填 2～7 个可拖物品，最后一行为接收对象。':'请填写 2～'+(id==='find'?12:8)+' 个选项。');
   if(!answer.length||answer.some(i=>!Number.isInteger(i)||i<1||i>n)||(singleAnswer.has(id)&&answer.length!==1))throw Error('配置未应用：正确项请填 1～'+n+' 之间的'+(singleAnswer.has(id)?'一个序号。':'序号，例如 1 或 1、2。'));
   const resolved={items,answer:answer.map(i=>i-1)};
   if(id==='bridge'){
    if(!bridgeDistinct(items))throw Error('铺路选项有重复内容，请让每个选项都能区分。');
    resolved.needed=answer.length===1?between(c.bridgeCount,1,8,1):answer.length;
   }
   if(id==='mole'){
    const targets=new Set(resolved.answer.map(i=>moleKey(items[i])));
    if(targets.size!==resolved.answer.length)throw Error('正确选项里有重复对象，请只保留一个。');
    resolved.distractors=moleDistractors(items,resolved.answer);
    if(!resolved.distractors.length)throw Error('至少留一个未勾选、且内容与正确选项不同的普通干扰项。炸弹不算。');
    if(c.moleBomb)resolved.distractors.push(MOLE_BOMB);
   }
   if(id==='bubble'){
    const quotas=bubbleQuotas(d,c,c.bubbleTargets);
    resolved.needed=answer.map(i=>quotas[i]).reduce((n,count)=>n+count,0);
    resolved.quotas=Object.fromEntries(answer.map(i=>[i-1,quotas[i]]));
   }
   return resolved;
 }
 if(PAIR.has(id)){
   if(raw.length<2||raw.length>(id==='flip'?5:6)||raw.some(x=>x.split('=').length!==2||x.split('=').some(a=>!a.trim())))throw Error('每行用等号分隔，填写 2～'+(id==='flip'?'5':'6')+' 组。');
   const pairs=raw.map(l=>l.split('=').map(v=>v.trim()));
   if(id==='group'&&(pairs.some(p=>!fields(p[1]).length)||pairs.flatMap(p=>fields(p[1])).length>12))throw Error('每个分类至少放 1 项，全部物品不超过 12 个。');
   return {pairs};
 }
 if(id==='order'&&(raw.length<2||raw.length>8))throw Error('依照正确顺序填 2～8 行。');
 if(['voice','repeat'].includes(id)&&(raw.length<2||raw.length>(id==='voice'?7:2)))throw Error(id==='voice'?'第 1 行是提示物，其余 1～6 行为可接受答案。':'请分别填写点击对象与奖励，共 2 行。');
 return {items:raw};
}
// The editor and guided learning share the same authored configuration.
function gameConfig(game,stored){
 const cfg=clean(game,stored);
 // Only migrate the previous stock demo; retain author-written question text.
 if(!bubbleVoiceTrial&&game.id==='bubble'&&cfg.prompt.trim()===legacyDogPrompt
   &&cfg.items===game.items.join('\n')&&cfg.answers===game.answers.join(','))cfg.prompt=dogPrompt;
 try{resolve(game,cfg);return cfg;}catch{return defaults(game);}
}
let saved={};if(!bubbleVoiceTrial)try{const v=JSON.parse(localStorage.getItem('gameplay-lab-v1')||'{}');if(v&&typeof v==='object')saved=v;}catch{}
let d,c,m,s,generation=0;let timers=new Set(), recording=null,recognition=null,stream=null, recordingUrl='',dragger=null,moleAction=null,dragSuppressUntil=0;
function after(fn,ms){const g=generation,id=setTimeout(()=>{timers.delete(id);if(g===generation)fn()},ms);timers.add(id);return id;}
function persist(){try{localStorage.setItem('gameplay-lab-v1',JSON.stringify(saved));return true}catch{return false}}
function stopChoiceAudio(){if(typeof stopReadingAudio==='function')stopReadingAudio();if(typeof stopSelectionAudio==='function')stopSelectionAudio();}
function stopIO(){stopChoiceAudio();if(recognition){try{recognition.abort()}catch{}recognition=null;}if(recording&&recording.state!=='inactive'){try{recording.stop()}catch{}}recording=null;stream?.getTracks().forEach(t=>t.stop());stream=null;if(recordingUrl){URL.revokeObjectURL(recordingUrl);recordingUrl='';}}
function escText(el,value){el.textContent=value;return el}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function button(cls,txt,fn){const b=el('button',cls,txt);b.type='button';if(fn)b.onclick=fn;return b;}
function mix(items){const list=items.slice();for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}if(list.length>1&&list.every((v,i)=>v===items[i]))list.push(list.shift());return list;}
const indices=n=>Array.from({length:n},(_,i)=>i);
const ordered=n=>c.shuffle?mix(indices(n)):indices(n);
function pickGame(id){if(d?.id!==id)location.hash=id;else reset();}
function openGame(){
 if(bubbleVoiceTrial){
  d=CATALOG.find(x=>x.id==='bubble');
  c={...defaults(d),skin:Number($('bubble-trial-skin').value)};
  $('title').textContent=d.name;reset();return;
 }
 if(skinPreviewParams.has('stageTrial'))return;
 let id=decodeURIComponentSafe(location.hash.slice(1));
 const legacyReading=id==='reading';
 if(id==='single'||legacyReading){id='selection';const url=new URL(location.href);if(legacyReading)url.searchParams.set('choiceExample','reading');url.hash=id;history.replaceState(history.state,'',url);}
 if(id==='data'&&globalThis.gameDataBoard){globalThis.lessonUI?.leave();stopQuestion();globalThis.gameDataBoard.route(true);return;}
 globalThis.gameDataBoard?.route(false,id||'bubble');
 if(id==='learn'&&globalThis.lessonUI){globalThis.lessonUI.open();return;}globalThis.lessonUI?.leave();d=CATALOG.find(x=>x.id===id)||CATALOG[0];const legacyChoice=d.id==='selection'&&new URLSearchParams(location.search).get('choiceExample')==='reading';
 const authored=d.id==='selection'&&((legacyChoice&&saved.reading)?migrateReadingChoice(saved.reading):(!saved.selection&&saved.reading)?migrateReadingChoice(saved.reading):null);
 c=gameConfig(d,authored||saved[d.id]||(legacyChoice?selectionPreset('story'):null));
 applyLibrarySkin(d,c,authored||saved[d.id]||(legacyChoice?c:null));
 const managed=resolveManagedSkin(d);if(managed)c.skin=managed.index;
 if($('game-skin-upload'))$('game-skin-upload').href='skin-admin.html?game='+encodeURIComponent(d.id);
 $('mobile-games').value=d.id;$('title').textContent=d.name;$('summary').textContent=d.description;document.querySelectorAll('.game-tab').forEach(b=>{const yes=b.dataset.game===d.id;b.classList.toggle('active',yes);b.setAttribute('aria-pressed',String(yes));});
 showEditor();$('editor').scrollTop=0;reset();if(s.choiceRun)showEditor();
 if(managed&&window.parent!==window&&skinPreviewParams.get('skinEmbed')==='1'){
  const ticket=skinPreviewParams.get('previewTicket');const report=ok=>window.parent.postMessage({type:'geme-skin-preview',id:managed.id,version:managed.version,ticket,ok},location.origin);
  const srcs=managed.pack?Object.values(managed.pack.assets):[managed.background||managed.frameArt].filter(Boolean);
  if(srcs.length)Promise.all(srcs.map(src=>{const im=new Image();im.src=src;return im.decode();})).then(()=>report(true),()=>report(false));else requestAnimationFrame(()=>report(true));
 }
}
function decodeURIComponentSafe(x){try{return decodeURIComponent(x)}catch{return x}}
function setNotice(t,type=''){$('notice').textContent=t;$('notice').dataset.type=type;}
// Priorities are homepage markers, not lesson or question settings.
const gamePriorityLevels=[['','未设置'],['high','高优先级'],['medium','中优先级'],['low','低优先级']];
const gamePriorityKey=id=>'gameplay-lab-priority-v2:'+id;
// The shared lab starts from the published board, not an empty visitor profile.
const publishedPriorities=Object.freeze({
 bubble:'high',mole:'high',repeat:'low',drag:'low',flip:'low',find:'high',bridge:'medium',
 spell:'high',order:'high',group:'high',trace:'high',puzzle:'high',voice:'high',link:'high',selection:'high'
});
const priorityCodes=Object.freeze({h:'high',m:'medium',l:'low',n:''});
const priorityCode=Object.freeze({high:'h',medium:'m',low:'l','':'n'});
function parseSharedPriorities(raw){
 const out=new Map();
 if(!raw||raw.length>350)return out;
 for(const pair of raw.split(',')){
  const [id,code,...extra]=pair.split(':');
  if(!extra.length&&Object.hasOwn(publishedPriorities,id)&&Object.hasOwn(priorityCodes,code))out.set(id,priorityCodes[code]);
 }
 return out;
}
const sharedPriorities=parseSharedPriorities(skinPreviewParams.get('priorities'));
const priorityEdits=new Map(), priorityMarkers=new Map();
function getGamePriority(id){
 if(priorityEdits.has(id))return priorityEdits.get(id);
 if(sharedPriorities.has(id))return sharedPriorities.get(id);
 const key=gamePriorityKey(id);
 const valid=level=>gamePriorityLevels.some(([value])=>value===level);
 try{
  const savedLevel=localStorage.getItem(key);
  if(valid(savedLevel))return savedLevel;
  // Keep a previously marked priority; prefer the last-viewed project for conflicts.
  const preferred=localStorage.getItem('gameplay-lab-priority-project-v1')==='english'?'english':'reading';
  const other=preferred==='english'?'reading':'english';
  const old=[preferred,other].map(project=>localStorage.getItem('gameplay-lab-priority-v1:'+project+':'+id));
  const legacy=old.find(level=>level&&valid(level));
  if(legacy)return legacy;
 }catch{}
 return publishedPriorities[id]??'';
}
function buildPriorityShareURL(){
 // Share markers only: no local questions, skin previews, or author settings.
 const url=new URL('./',location.href);
 url.hash=d?.id??'bubble';
 url.searchParams.set('priorities',CATALOG.map(game=>game.id+':'+priorityCode[getGamePriority(game.id)]).join(','));
 return url.href;
}
async function copyPriorityShareURL(){
 const url=buildPriorityShareURL(),status=$('share-priority-status'),fallback=$('share-priority-fallback');
 fallback.hidden=true;
 try{await navigator.clipboard.writeText(url);status.textContent='已复制含优先级的链接。';}
 catch{fallback.value=url;fallback.hidden=false;fallback.focus();fallback.select();status.textContent='请复制下方链接，包含当前优先级。';}
}
function showGamePriority(game, badge, option){
 const level=getGamePriority(game.id);
 const label=gamePriorityLevels.find(([key])=>key===level)[1];
 badge.hidden=!level;
 badge.dataset.priority=level;
 badge.textContent=level?label:'';
 option.textContent=level?game.name+' · '+label:game.name;
}
function priorityField(game){
 const wrap=el('div','game-priority-setting'), label=el('label','field'), select=el('select');
 const status=el('small','game-priority-help','只做标记，不改排序。用「复制含优先级的链接」分享当前标记。');
 status.id='game-priority-help';status.setAttribute('role','status');
 select.setAttribute('aria-describedby',status.id);
 for(const [level,text] of gamePriorityLevels){const option=el('option','',text);option.value=level;select.append(option);}
 select.value=getGamePriority(game.id);
 select.onchange=()=>{
  const level=select.value;
  priorityEdits.set(game.id,level);
  try{
   // Store even an empty choice so a legacy marker cannot reappear after clearing.
   localStorage.setItem(gamePriorityKey(game.id),level);
   status.textContent=level?'已保存到本浏览器，并显示在首页。':'已清除首页优先级。';
  }catch{
   status.textContent='首页标记已更新，浏览器未允许保存，刷新后会恢复。';
  }
  const {badge,option}=priorityMarkers.get(game.id);
  showGamePriority(game,badge,option);
 };
 label.append(el('span','','优先级'),select);
 wrap.append(label,status);return wrap;
}

let readTeacherContent=null;
function showEditor(){
 const form=$('editor');form.replaceChildren();
 function field(k,label,type,opt,help){const w=el('label','field'),title=el('span','',label),input=el(type==='textarea'?'textarea':type==='select'?'select':'input');input.name=k;
  if(type==='textarea'){input.rows=k==='items'?4:2;input.maxLength=k==='items'?1800:280;} else if(type==='select'){for(const [v,n] of opt){const o=el('option','',n);o.value=v;input.append(o);}}else{input.type=type;if(type==='number'){[input.min,input.max]=opt;input.step=1;}else input.maxLength=280;}
  input.value=String(c[k]);w.append(title,input);if(help)w.append(el('small','',help));return w;
 }
 const sel=(k,label,list)=>field(k,label,'select',list);
 let syncMoleCount=()=>{};

 form.append(priorityField(d));
 if(d.id!=='find'){
  const api=globalThis.skinAdminStore;
  if(api?.platformDefault&&!skinPreviewParams.has('skinProject')){
   const state=api.read(),preferred=api.platformDefault(state,d.id);
   if(preferred){
    const slots=api.all(state,'platform',d.id).filter(x=>x.status==='active').map(x=>[x.id,x.name]);
    if(d.id==='selection'){
     const picker=sel('skinChoice','场景皮肤',slots.map(([id,name])=>[id,name+(id===preferred.id?'（默认）':'')]));
     picker.querySelector('select').value=slots.some(([id])=>id===c.skinChoice)?c.skinChoice:preferred.id;
     form.append(picker);
    }else form.append(sel('skinChoice','场景皮肤',[['platform','平台默认 · '+preferred.name],...slots]));
   }else form.append(sel('skin','场景皮肤',d.skins.map((x,i)=>[i,x])));
  }else form.append(sel('skin','场景皮肤',d.skins.map((x,i)=>[i,x])));
 }
 if(d.id==='bubble')form.append(field('bubbleDifficulty','难度','select',BUBBLE_DIFFICULTIES,'只改变泡泡飘动速度。选好后点「应用并重玩」。'));
 if(d.id!=='bridge'){
  const promptField=field('prompt','题干','text',null,['spell','trace'].includes(d.id)?'留空使用自动题干，也可以自行填写。':'');
  if(d.id==='spell'){
   const input=promptField.querySelector('input');
   if(c.prompt===d.prompt)input.value='';
   input.placeholder=spellDefaultPrompt(d,spellModel(c));
  }else if(d.id==='trace'){
   const input=promptField.querySelector('input');
   if(c.prompt===d.prompt)input.value='';
   input.placeholder=tracePrompt(d,c.shape);
  }
  form.append(promptField);
 }
 readTeacherContent=d.id==='find'?findProfessionEditor(c,form):d.id==='reading'?readingEditor(c,form):d.id==='selection'?selectionEditor(c,form):d.id==='bridge'?bridgeTeacherEditor(d,c,form):d.id==='spell'?spellTeacherEditor(d,c,form):teacherEditor(d,c,form,n=>syncMoleCount(n));
 if(d.id==='repeat')form.append(field('count','完成所需点击次数','number',[1,20]));
 if(d.id==='mole'){
  const rules=el('section','fieldset');rules.setAttribute('aria-labelledby','mole-rules-title');
  const title=el('strong','field','玩法规则');title.id='mole-rules-title';
  const count=field('count','需敲中次数','number',[1,20],'只有一个正确选项时适用。');
  const note=el('p','teacher-note','多个正确选项时，每个正确对象各敲中一次。');
  syncMoleCount=n=>{count.hidden=n!==1;count.querySelector('input').disabled=n!==1;note.hidden=n<=1;};
  syncMoleCount(answerNumbers(c.answers).length);
  rules.append(title,field('moleBomb','炸弹干扰','select',[['true','开启'],['false','关闭']],'独立玩法干扰，不计为题目选项。'),field('speed','每只停留时长（毫秒）','number',[650,4000]),count,note);
  form.append(rules);
 }
 if(d.id==='voice')form.append(sel('language','听题 / 识别语言',[['en-US','英语'],['zh-CN','普通话']]));
 if(d.id==='trace'){
  const field=sel('shape','轨迹形状',TRACE_SHAPES),picker=field.querySelector('select');
  picker.addEventListener('change',()=>{form.elements.prompt.placeholder=tracePrompt(d,picker.value);});
  form.append(field);
 }
 if(d.id==='puzzle')form.append(sel('puzzleSize','拼图规格',[[2,'2 × 2'],[3,'3 × 3']]));
 const adv=el('details','fieldset');adv.append(el('summary','','反馈与进阶'));const retry=new Set(['bubble','drag','find','bridge','spell','order','group','trace','puzzle','voice','link','single','reading','selection']);if(retry.has(d.id))adv.append(sel('retry','答错后',['true','false'].map((x,i)=>[x,i?'结束作答':'允许再试'])));
 if(['spell','order','flip','group','puzzle','link','single','reading','selection'].includes(d.id))adv.append(sel('shuffle','打乱对象顺序',[['false','不打乱'],['true','每次重玩打乱']]));
 adv.append(field('explanation','解析文案','textarea'));form.append(adv);
 setNotice('配置仅保存在本浏览器。');
}
function apply(x,label){const next=clean(d,x),resolved=resolve(d,next);if(d.id==='spell'&&next.explanation===d.explanation&&!resolved.stock)next.explanation='';if(d.id==='find'){next.findScene={background:resolved.background,roles:resolved.roles};next.items=resolved.items.join('\n');next.answers=resolved.answer.map(i=>i+1).join(',');}if(LIST.has(d.id))next.answers=resolved.answer.map(i=>i+1).join(',');applyLibrarySkin(d,next,x);c=next;saved[d.id]=c;const ok=persist(),form=$('editor'),scroll=form.scrollTop;showEditor();form.scrollTop=scroll;setNotice(ok?label:label+'（浏览器未允许保存）','success');reset();}
if(!bubbleVoiceTrial){
$('editor').onsubmit=e=>{
 e.preventDefault();
 const raw=Object.fromEntries(new FormData(e.currentTarget));
 delete raw['teacher-correct'];delete raw['reading-correct'];delete raw['selection-correct'];
 if(['spell','trace'].includes(d.id)&&!raw.prompt?.trim())raw.prompt=d.prompt;
 for(const k of ['retry','shuffle','moleBomb'])if(k in raw)raw[k]=raw[k]==='true';
 try{apply({...c,...raw,...readTeacherContent?.()},'配置已应用。')}
 catch(x){setNotice(x.message.startsWith('配置未应用')?x.message:'配置未应用：'+x.message,'error');}
};
$('defaults').onclick=()=>apply({...defaults(d),skinChoice:'platform'},'已恢复默认。');
$('download').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,game:d.id,config:c},null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='gameplay-'+d.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);};
$('upload').onchange=async e=>{const f=e.target.files[0],id=d.id;e.target.value='';if(!f)return;try{if(f.size>(['reading','selection','find'].includes(id)?4000000:32000))throw Error('文件过大。');const x=JSON.parse(await f.text());if(d.id!==id)return;if(x.version!==1||(x.game!==d.id&&!(id==='selection'&&x.game==='reading'))||!x.config||typeof x.config!=='object')throw Error('请选择当前玩法导出的 JSON。');apply(id==='selection'&&x.game==='reading'?migrateReadingChoice(x.config):x.config,'配置已导入。');}catch(err){setNotice(err instanceof SyntaxError?'JSON 格式不正确。':err.message)}};
}
$('restart').onclick=()=>{const show=Boolean(s?.choiceRun);reset();if(show)showEditor();};
const bubbleGuideReplay=$('replay-bubble-guide');
if(bubbleGuideReplay)bubbleGuideReplay.onclick=()=>{if(d&&!isLearning()&&gameIntroCue(d.id))reset(true);};
$('explain').onclick=()=>{const p=$('explanation');p.hidden=!p.hidden;$('explain').textContent=p.hidden?'看解析':'收起解析';};
const answerTypes=new Set(['good','bad','progress','notice']);
function paintFeedback(hint){
 const show=answerTypes.has(s.hintType)&&s.hintType!=='good'&&s.hintUntil>performance.now();
 hint.textContent=s.hint;hint.dataset.type=s.hintType;hint.dataset.active=String(show);
}
function say(text,type='',knowledgeError=true){
 if(type==='bad'&&knowledgeError&&!s.ended)s.hadMistake=true;
 s.hint=text;s.hintType=type;s.hintUntil=answerTypes.has(type)?performance.now()+1850:0;
 const status=$('feedback');status.textContent=text;status.dataset.type=type;
 const hint=$('stage').querySelector('.in-game-hint');if(hint)paintFeedback(hint);
 if(s.hintUntil){
  const until=s.hintUntil;
  after(()=>{if(s.hintUntil===until){s.hintUntil=0;const last=$('stage').querySelector('.in-game-hint');if(last)paintFeedback(last);}},1850);
 }
}
function finish(good=true,t){if(s.ended)return;s.ended=true;s.win=good;s.selected=null;s.glow=null;bubbleMusic.scene(false);stopBubbleIdleVoice();stopQuestionPrompt();stopIO();say(t|| (good?'做对了，完成啦！':'未完成，可以查看解析或重玩。'),good?'good':'bad');$('explain').hidden=Boolean(globalThis.labFeedback)||!c.explanation.trim();$('explanation').textContent=c.explanation;globalThis.lessonUI?.finished(good);}
function mistake(t='再试一次！'){if(!c.retry)finish(false,t+' 可重玩。');else say(t,'bad');}
function ready(){const n=m.items?.length||0;const order=ordered(n);return {matched:new Set(), placed:{}, selected:null, glow:null, hits:0,bubbleHits:{},bubblePopped:new Set(), order, deck:m.pairs? (c.shuffle?mix(indices(m.pairs.length*2)):indices(m.pairs.length*2)):[],columns:m.pairs?ordered(m.pairs.length):[], picked:[], running:false, moleSlots:[], moleBlast:null, ended:false, win:false, traceAt:0, strokes:[], hint:hints[d.id],hintType:'', rec:false, answer:'', transcript:''};}
function stopQuestion(){if(typeof stopSelectionAnswerSound==='function')stopSelectionAnswerSound();globalThis.labFeedback?.stopTimer();bubbleMusic.scene(false);$('stage').querySelector('.operation-guide')?.cleanup?.();stopQuestionPrompt();stopBubbleAnswerVoice();stopBubbleCorrectSound();stopBubbleWrongSound();stopBubbleGuideVoice();stopBubbleIdleVoice();bubbleVoice()?.reset();generation++;timers.forEach(clearTimeout);timers.clear();endDrag(false);stopIO();moleAction=null;}
const bubbleGuideSeen=new Set();
let bubbleGuideVoice=null;
function stopBubbleGuideVoice(){
 const active=bubbleGuideVoice;if(!active)return;
 bubbleGuideVoice=null;refreshBubbleMusicMix();
 try{if(active.stop)active.stop();else window.speechSynthesis?.cancel();}catch{}
}
function playRecordedBubbleGuide(text){
 const guide=s.guide,epoch=generation,ticket={stop:()=>{}};
 if(!guide)return;
 stopBubbleGuideVoice();bubbleGuideVoice=ticket;refreshBubbleMusicMix();
 const live=()=>bubbleGuideVoice===ticket&&epoch===generation&&s.guide===guide&&!guide.popping;
 function done(){if(live())stopBubbleGuideVoice();}
 function fallback(){if(live()){stopBubbleGuideVoice();playGuideVoice(text);}}
 const playback=bubbleMusic.playGuide(done);
 if(playback){ticket.stop=playback.stop;return;}
 try{
  const clip=new Audio(bubbleGuideAsset);clip.preload='auto';clip.volume=.88;
  const watch=after(fallback,2500);
  ticket.stop=()=>{clearTimeout(watch);timers.delete(watch);clip.onplaying=clip.onended=clip.onerror=null;clip.pause();};
  clip.onplaying=()=>{clearTimeout(watch);timers.delete(watch);};
  clip.onended=done;clip.onerror=fallback;clip.play()?.catch(fallback);
 }catch{fallback();}
}
function playGuideVoice(text,systemOnly=false){
 if(!text)return;
 stopBubbleGuideVoice();
 const source=!systemOnly&&globalThis.labNarration?.(text);
 if(source){
  const media=new Audio(source),ticket={stop:()=>{media.onended=media.onerror=null;media.pause();}};
  bubbleGuideVoice=ticket;refreshBubbleMusicMix();
  media.onended=()=>{if(bubbleGuideVoice===ticket)stopBubbleGuideVoice();};
  const fallback=()=>{if(bubbleGuideVoice===ticket){stopBubbleGuideVoice();playGuideVoice(text,true);}};
  media.onerror=fallback;
  try{media.play()?.catch(fallback);}catch{fallback();}
  return;
 }
 if(!window.speechSynthesis)return;
 try{
  const cue=new SpeechSynthesisUtterance(text);
  cue.lang='zh-CN';cue.rate=.88;cue.pitch=1.08;
  const voices=window.speechSynthesis.getVoices();
  const voice=voices.find(v=>/^zh[-_]CN$/i.test(v.lang)&&v.localService)
   ||voices.find(v=>/^zh[-_]CN$/i.test(v.lang));
  if(voice)cue.voice=voice;
  cue.onend=cue.onerror=()=>{if(bubbleGuideVoice===cue){bubbleGuideVoice=null;refreshBubbleMusicMix();}};
  window.speechSynthesis.cancel();bubbleGuideVoice=cue;refreshBubbleMusicMix();
  window.speechSynthesis.speak(cue);
 }catch{bubbleGuideVoice=null;refreshBubbleMusicMix();}
}
const SCENE_GUIDES=new Set(['drag','trace','link']);
const guideKey=(id,mode)=>SCENE_GUIDES.has(id)?'gameplay-lab-guide-v2:'+id+':'+mode:id==='bubble'?'gameplay-lab-bubble-guide-v1:'+mode:'gameplay-lab-guide-v1:'+id+':'+mode;
function hasSeenGuide(id,mode){
 const key=guideKey(id,mode);
 if(bubbleGuideSeen.has(key))return true;
 try{return localStorage.getItem(key)==='1';}catch{return false;}
}
function completeGuide(id,mode){
 const key=guideKey(id,mode);
 bubbleGuideSeen.add(key);try{localStorage.setItem(key,'1');}catch{}
}
function gameIntroCue(id){
 if(id==='bubble')return '跟着小手点一点。';
 if(id==='mole')return globalThis.operationGuide?.scripts.mole;
 return '';
}
function reset(replayGuide=false,resumeChoice=false){
 globalThis.lessonUI?.clear();stopQuestion();if(typeof prepSelectionRun==='function')prepSelectionRun(resumeChoice);
 m=resolve(d,c);s=ready();
 if(d.id==='selection'&&typeof selectionRun!=='undefined'&&selectionRun)s.choiceRun=selectionRun;
 $('explain').hidden=true;$('explain').textContent='看解析';$('explanation').hidden=true;
 const practice=$('replay-bubble-guide');
 if(d.id==='bubble'){prepareBubbleCorrectSound();if(!bubbleVoiceTrial)prepareBubbleWrongSound();}
 const cue=gameIntroCue(d.id);
 if(practice)practice.hidden=bubbleVoiceTrial||!cue||isLearning();
 const mode=skinPreviewParams.has('stageTrial')?'stage-trial':isLearning()?'lesson':'preview';
 if(!bubbleVoiceTrial&&cue&&(replayGuide===true||!hasSeenGuide(d.id,mode))){
  s.guide={id:d.id,mode,popping:false};
  say('跟着小手试一下，练习不计分。');render();if(d.id==='bubble')playRecordedBubbleGuide(cue);else playGuideVoice(cue);return;
 }
 if(d.id==='bubble'){
  say(hints[d.id]);
  render();if(!isLearning())readQuestionPrompt({automatic:true});return;
 }
 say(hints[d.id]);
 render();
 if(s.choiceRun){enterReferenceSelection();return;}
 if(!isLearning()&&(d.id==='mole'||globalThis.labFeedback?.timed()))readQuestionPrompt({automatic:true});
}
// One playback ticket per question, tied to the real start/end events.
let questionVoice=null;
const referencePromptText='三角龙喜欢吃什么食物呢？';
function refreshBubbleMusicMix(){bubbleMusic.voice(Boolean(bubbleGuideVoice||questionVoice||bubbleIdleVoice||bubbleAnswerVoice));}
function syncQuestionSpeaker(){
 refreshBubbleMusicMix();
 const button=$('stage').querySelector('.game-top .prompt-audio');
 if(!button)return;
 const active=questionVoice?.state===s&&questionVoice?.epoch===generation;
 button.classList.toggle('playing',Boolean(active&&questionVoice.playing));
 button.setAttribute('aria-pressed',String(Boolean(active)));
 button.setAttribute('aria-label',active?'停止播放题干':'播放题干');
 button.title=button.getAttribute('aria-label');
}
function stopQuestionPrompt(){
 const old=questionVoice;
 questionVoice=null;
 if(old){
  clearTimeout(old.watch);timers.delete(old.watch);
  try{old.cleanup?.();}catch{}
 }
 syncQuestionSpeaker();
}
function readQuestionPrompt({automatic=false}={}){
 if(!s||s.guide||s.ended)return;
 if(d.id==='bubble'&&!automatic){noteBubbleActivity(false);stopBubbleAnswerVoice();}
 if(s.choiceRun){if(!automatic)choiceReferenceAudio($('stage').querySelector('.prompt-audio'),m.promptAudio,m.promptSpeech||c.prompt);return;}
 const stage=$('stage'), text=(stage.dataset.spoken||stage.querySelector('.game-top .prompt-copy')?.textContent||c.prompt||'').trim();
 const gate=d.id==='bubble'&&!s.bubbleWave?.length?'bubble':d.id==='mole'&&!s.running?'mole':'';
 const readyToPlay=(err=false)=>{
  if(s.guide||s.ended)return;
  globalThis.labFeedback?.startTimer(s,()=>{s.labTimeout=true;finish(false,'答题超时。');});
  if(gate==='bubble'&&!s.bubbleWave?.length)nextBubbleWave();
  if(gate==='mole'&&!s.running){
   s.running=true;if(!err)say(hints.mole);
   scheduleMole(err?2100:230);
  }
 };
 if(globalThis.labFeedback&&!globalThis.labFeedback.voice()){stopQuestionPrompt();readyToPlay();return;}
 if(questionVoice){
  if(automatic)return;
  stopQuestionPrompt();readyToPlay();return;
 }
 const customSelection=d.id==='selection'&&(m.promptAudio||m.promptSpeech);
 const spoken=customSelection?(m.promptSpeech||text):text;
 const useDogClip=d.id==='bubble'&&!bubbleVoiceTrial&&text===dogPrompt;
 const source=d.id==='selection'?selectionVoiceSource(m.promptAudio,spoken):
  useDogClip?siteAsset(dogPromptAsset):d.id==='bubble'&&text===referencePromptText?siteAsset('bubble-reference-prompt.wav'):(globalThis.labNarration?.(spoken)||'');
 if(!source&&!spoken){readyToPlay();return;}
 stopChoiceAudio();bubbleVoice()?.stop();
 const ticket={state:s,epoch:generation,playing:false,watch:null,cleanup:null};
 questionVoice=ticket;syncQuestionSpeaker();
 const live=()=>questionVoice===ticket&&ticket.epoch===generation&&ticket.state===s&&!s.guide&&!s.ended;
 const done=(error=false)=>{
  if(!live())return;
  stopQuestionPrompt();
  if(error)say(automatic?'没有自动播出，可点喇叭重听题干。':'题干暂时无法朗读，请检查设备的语音设置。','notice',false);
  readyToPlay(error);
 };
 const watch=(fn,ms)=>{clearTimeout(ticket.watch);timers.delete(ticket.watch);ticket.watch=after(fn,ms);};
 const markPlaying=(limit)=>{if(!live())return;ticket.playing=true;syncQuestionSpeaker();watch(()=>done(true),limit);};
 const system=()=>{
  if(!live())return;
  if(!spoken||!window.speechSynthesis||typeof SpeechSynthesisUtterance!=='function'){done(true);return;}
  try{
   const u=new SpeechSynthesisUtterance(spoken);
   u.lang=d.id==='voice'?c.language:(/[\u3400-\u9fff]/.test(spoken)?'zh-CN':'en-US');
   if(usesReferenceBubbleMotion()||spoken===referencePromptText)u.rate=.86;
   const voices=window.speechSynthesis.getVoices?.()||[];
   const voice=voices.find(v=>v.localService&&v.lang.replace('_','-').toLowerCase()===u.lang.toLowerCase());
   if(d.id==='selection')selectionSpeechVoice(u,spoken);else if(voice)u.voice=voice;
   ticket.cleanup=()=>{u.onstart=u.onend=u.onerror=null;window.speechSynthesis.cancel();};
   u.onstart=()=>markPlaying(Math.max(10000,[...spoken].length*680+5500));
   u.onend=()=>done();u.onerror=()=>done(true);
   watch(()=>done(true),d.id==='selection'?4000:2500);if(d.id==='selection')window.speechSynthesis.resume();window.speechSynthesis.speak(u);
  }catch{done(true);}
 };
 if(!source){system();return;}
 if(useDogClip){
  const playback=bubbleMusic.playDogPrompt(()=>done());
  if(playback){ticket.cleanup=playback.stop;markPlaying(Math.max(5000,playback.duration*1000+5000));return;}
 }
 let media;
 const fallback=()=>{
  if(!live()||!ticket.cleanup)return;
  const cleanup=ticket.cleanup;ticket.cleanup=null;cleanup();
  ticket.playing=false;syncQuestionSpeaker();system();
 };
 try{
  media=new Audio(source);media.preload='auto';if(useDogClip)media.volume=.88;
  ticket.cleanup=()=>{media.onplaying=media.onended=media.onerror=null;media.pause();};
  media.onplaying=()=>markPlaying(Number.isFinite(media.duration)?Math.max(5000,media.duration*1000+5000):35000);
  media.onended=()=>done();media.onerror=fallback;
  watch(fallback,2500);media.play()?.catch(fallback);
 }catch{if(ticket.cleanup)fallback();else system();}
}
document.addEventListener('click',event=>{
 if(event.target.closest('.reading-audio,.reading-material-audio,.selection-audio,.selection-listen,.selection-material-listen'))stopQuestionPrompt();
},true);
function selected(i){s.selected=s.selected===i?null:i;render();}
function wrongGlow(i,t){s.glow=i;mistake(t);render();if(!s.ended)after(()=>{s.glow=null;if(dragger)$('stage').querySelectorAll('.bad').forEach(b=>b.classList.remove('bad'));else render()},380);}
function handled(fn){return ()=>{if(!s.ended)fn();};}
function tile(txt,fn,cl=''){const b=button('tile '+cl,txt,fn&&handled(fn));if(s.ended)b.disabled=true;return b;}
function mat(help){const x=el('div','mat');if(help)x.append(el('p','help',help));return x;}
const isLearning=()=>Boolean(globalThis.lessonUI?.active());
function updateProgress(progress){
 if(!progress)return;
 const lesson=globalThis.lessonUI?.questionProgress();
 const preview=!isLearning()&&!bubbleVoiceTrial&&!skinPreviewParams.has('skinEmbed')&&!document.body.classList.contains('skin-embed');
 const value=lesson??(s.choiceRun?s.choiceRun.completed+'/'+selectionReferenceIds.length:preview?'1/1':'');
 progress.hidden=!value;
 progress.textContent=value;
 if(value)progress.setAttribute('aria-label',(lesson?'学习':'试玩')+'题目进度：'+value);
 else progress.removeAttribute('aria-label');
 globalThis.labFeedback?.syncProgress(progress,s);
}
function showStageResult(stage){
 if(globalThis.lessonUI)return;
 if(!stage.querySelector('.stage-result'))stage.append(el('div','stage-result'+(s.win?'':' unsuccessful'),s.win?'✓ 完成':'未完成'));
 if(!stage.querySelector('.stage-replay'))stage.append(button('stage-replay','重玩',reset));
}
function render(){
 const stage=$('stage'), focus=document.activeElement?.dataset?.focus, voiceActive=document.activeElement?.id==='voiceSim';
 // Timed waves and other repaints may happen during a neutral cloud acknowledgment.
 // Do not detach that animation unless the question actually changes or ends.
 for(const child of [...stage.childNodes]){
  if(!s.ended&&child.nodeType===1&&child.classList.contains('tap-cloud-rain')&&child.dataset.generation===String(generation))continue;
  child.remove();
 }
 const nativeGuide=Boolean(s.guide&&SCENE_GUIDES.has(d.id));
 stage.classList.toggle('scene-guide-mode',nativeGuide);
 stage.classList.toggle('operation-guide-mode',Boolean(s.guide&&d.id!=='bubble'&&!nativeGuide));
 const edition=typeof courseSkin==='function'?courseSkin(d,c.skin):null,baseSkin=layoutSkin();
 stage.classList.toggle('chick-forest',chickForest());stage.classList.toggle('bubble-reference-motion',usesReferenceBubbleMotion());stage.dataset.game=d.id;stage.dataset.spellLayout=d.id==='spell'&&!s.guide?'themed':'';stage.dataset.skin=String(baseSkin);stage.dataset.tone=baseSkin===1?'warm':['find','voice','single','flip','link'].includes(d.id)?'green':'';
 if(edition)stage.dataset.artSeries=edition;else delete stage.dataset.artSeries;
 const backdrop=edition?courseSkinBackdrop(d,c.skin,c):
  d.id==='find'?findBackdrop(c):d.id==='mole'?(baseSkin===MOLE_GRASS_SKIN?'mole-grass-board.webp':['mole-coral-clean.webp','mole-cookie-clean.webp'][baseSkin]):
  d.id==='bubble'&&baseSkin===1&&!bubbleVoiceTrial?'bubble-cloud-footing.webp':null, bg=SKINS[d.id]?.[baseSkin];
 const uploaded=resolveManagedSkin(d)?.background;
 const art=uploaded?'url("'+uploaded+'")':backdrop?'url("'+backdrop+'")':bg?'url("'+siteAsset('assets/'+bg+'.webp')+'")':'none';
 stage.style.backgroundImage=art;stage.style.setProperty('--stage-art',art);
 const text=d.id==='bridge'?bridgeQuestion().prompt??c.prompt:d.id==='spell'&&c.prompt===d.prompt?spellDefaultPrompt(d,m):c.prompt;
 const head=el('div','game-top'+(bubbleVoiceTrial?'':' prompt-audio-rail')),prompt=el('div','prompt'),copy=el('span','prompt-copy',text),progress=el('span','progress');
 if([...text].length>24)copy.tabIndex=0;
 if(d.id==='bridge')copy.setAttribute('aria-live','polite');
 prompt.append(copy);
 const back=button('figma-nav','',()=>{if(globalThis.lessonUI?.active()){globalThis.lessonUI.exit();return;}if(document.fullscreenElement){document.exitFullscreen();return;}if(document.body.classList.contains('game-expanded')){document.body.classList.remove('game-expanded');return;}if(bubbleVoiceTrial){bubbleVoice()?.stop();location.assign('./#bubble');return;}const picker=$('mobile-games');if(picker.offsetParent)picker.focus();else $('games').querySelector('.active')?.focus();});
 const listen=button('prompt-audio','',()=>readQuestionPrompt());
 for(const [control,asset,label] of [[back,'figma-back.svg','回到玩法列表'],[listen,bubbleVoiceTrial?'figma-audio.svg':'../figma-prompt-speaker.svg','播放题干']]){
   const icon=el('img');icon.src=siteAsset('assets/'+asset);icon.alt='';icon.width=!bubbleVoiceTrial&&control===listen?73:48;icon.height=icon.width;
   control.append(icon);control.title=label;control.setAttribute('aria-label',label);
 }
 back.firstChild.remove();listen.firstChild.remove();
 const idle=el('span','chick-speaker-idle'), active=el('span','chick-speaker-active');
 idle.setAttribute('aria-hidden','true');active.setAttribute('aria-hidden','true');
 idle.append(el('i','chick-speaker-body'),el('i','chick-speaker-wave'));
 for(let i=1;i<=3;i++)active.append(el('i','chick-speaker-frame'));
 listen.append(idle,active);listen.setAttribute('aria-pressed','false');
 head.append(back,progress);
 if(!s.guide){prompt.prepend(listen);head.append(prompt);}

 delete stage.dataset.spoken;const body=el('div','game-body');body.append(s.guide&&!nativeGuide&&!['bubble','mole'].includes(d.id)?globalThis.operationGuide.render(d.id,{el,button,ns,makeHand:makeGuideHand,finish:enterAfterGuide,later:after,speak:playGuideVoice}):PLAY[d.id]());stage.append(head,body);
 const bubblePlane=usesReferenceBubbleMotion()?body.querySelector('.bubble-field'):null;
 if(bubblePlane){bubblePlane.classList.add('bubble-motion-plane');stage.append(bubblePlane);}
 bubbleMusic.scene(!bubbleVoiceTrial&&!s.ended?d.id:'');syncQuestionSpeaker();
 if(edition)decorateCourseSkin(stage,edition,art,d);
 const outerArt=resolveManagedSkin(d)?.frameArt;
 if(outerArt){const trim=el('div','project-skin-trim');trim.setAttribute('aria-hidden','true');trim.style.backgroundImage='url("'+outerArt+'")';stage.append(trim);}
 const bubblePack=currentBubblePack();
 stage.classList.toggle('has-bubble-pack',Boolean(bubblePack));
 if(bubblePack)renderBubbleSkinLayers(body,bubblePack);
 if(chickForest()){
  const scenic=el('div','chick-scenery');scenic.setAttribute('aria-hidden','true');
  const chick=el('i','chick-npc');scenic.append(el('i','chick-backdrop'),chick,el('i','chick-foreground'));body.prepend(scenic);
  if(!s.chickEntered){s.chickEntered=true;chick.classList.add('chick-entering');}
  if(!s.guide&&!s.ended&&s.bubbleWave?.length){chick.dataset.pose='blow';after(()=>{if(chick.isConnected)delete chick.dataset.pose;},650);}
 }
 if(d.id==='bubble'&&c.skin===3&&!bubbleVoiceTrial&&!bubblePack)body.prepend(campBreeze());
 if(bubblePlane&&s.guide){
  flyReferenceGuide(body,bubblePlane);
  const guide=s.guide;
  after(()=>{
   if(bubblePlane.isConnected&&s.guide===guide&&!guide.popping&&!guide.entrancePlayed){
    guide.entrancePlayed=true;bubbleMusic.entrance();
   }
  },50);
 }
 if(d.id==='bubble'&&!s.ended&&s.bubbleWave?.length){
  if(!chickForest())body.append(bubbleBlow());
  if(bubblePlane&&s.referenceMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   s.bubbleVisualMs=flyReferenceBubbles(body,bubblePlane);
  }
  // The fallback presents the whole batch on the same CSS beat.
  if(!s.bubbleVisualMs&&bubblePlane)after(()=>{
   if(!s.ended&&bubblePlane.isConnected){
    bubbleMusic.entrance();
    bubblePlane.querySelectorAll('.float-bubble').forEach(b=>remindBubble(b,bubblePlane));
   }
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:BUBBLE_BLOW_LEAD);
 }
 if(d.id==='mole'&&s.moleBlast)paintMoleBlast(stage,body);
 const hint=el('div','in-game-hint');hint.setAttribute('aria-hidden','true');paintFeedback(hint);stage.append(hint);
 if(!bubbleVoiceTrial)globalThis.labFeedback?.decorate(head,prompt,copy,listen,progress,s,()=>say(hints[d.id]||'先听题，再试一试。','notice',false),globalThis.lessonUI?.details(),{
  progress:()=>updateProgress(progress),
  timer:()=>{if(questionVoice&&!globalThis.labFeedback.voice())readQuestionPrompt();else if(!questionVoice)globalThis.labFeedback.startTimer(s,()=>{s.labTimeout=true;finish(false,'答题超时。');});}
 });
 updateProgress(progress);if(s.guide)progress.hidden=true;globalThis.labFeedback?.syncProgress(progress,s);
 if(s.ended)showStageResult(stage);else if(!s.guide)globalThis.lessonUI?.addStageSkip();
 if(focus){const next=[...stage.querySelectorAll('[data-focus]')].find(n=>n.dataset.focus===focus);if(next&&!next.disabled)next.focus({preventScroll:true});}
 if(voiceActive)$('voiceSim')?.focus({preventScroll:true});
 if(d.id==='link'&&!stage.classList.contains('faithful'))drawLinks();
}
const PLAY={};
// Align the character's feet with the center of each dynamic stone.
function bridgePosition(step,n){
 if(step===0)return 44;
 if(step>n)return 312;
 return 77+(step-.5)*(228/n)-21.5;
}
function bridgeWalk(step,via){
 s.bridgeWalkFrom=s.bridgeStep??0;s.bridgeStep=step;s.bridgeVia=via;render();
}
function bridgeQuestion(){return m.steps?.[s.bridgeAt??0]??m;}
function tapBridge(i,at=s.bridgeAt??0){
 const current=bridgeQuestion();
 if(at!==(s.bridgeAt??0)||s.ended||s.bridgeLocked||s.matched.has(i)||!current.items[i])return;
 if(!current.answer.includes(i)){
  s.glow=i;mistake(c.retry?'这不是要找的选项，再试试。':'这不是要找的选项。');render();
  if(!s.ended)after(()=>{if(!s.bridgeLocked&&s.glow===i){s.glow=null;render();}},380);
  return;
 }
 if(current.answer.length>1)s.matched.add(i);
 s.bridgeSuccess=i;s.glow=null;s.hits++;s.bridgeLocked=true;s.bridgeJustLaid=s.hits-1;
 const hit=s.hits,left=m.needed-hit;
 s.bridgeSettling=!left;
 say(left?'答对了！继续铺路。':'答对了！最后一块铺好了。','good');
 if(!left){
  const skip=$('skip-lesson');if(skip)skip.hidden=true;
 }
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 render();
 after(()=>{
  s.bridgeJustLaid=null;
  if(left){
   bridgeWalk(hit);
   after(()=>{
    s.bridgeWalkFrom=null;
    if(m.steps){
     s.bridgeAt=hit;
     s.order=ordered(bridgeQuestion().items.length);
     window.speechSynthesis?.cancel();
    }else if(current.answer.length===1&&s.order.length>1){
     const previous=s.order.indexOf(i),next=mix(s.order);
     if(next.indexOf(i)===previous)next.push(next.shift());
     s.order=next;
    }
    s.bridgeSuccess=null;s.bridgeLocked=false;render();
   },reduced?0:395);
  }else{
   bridgeWalk(m.needed+1,m.needed);
   after(()=>{s.bridgeWalkFrom=null;finish(true,'路铺好了，顺利过河！');render();},reduced?0:670);
  }
 },reduced?0:220);
}
// Use separate timings for each slot. Rotate the ordering on the next
// spawn so an answer is not consistently faster or slower than distractors.
// Geometry from the reference bubble prototype; lab question rules stay independent.
const referenceBubbleMotion=(()=>{
const maxBubbleSway=19;
const previousLowPositions=new WeakMap(),previousFourPositions=new WeakMap();
const ranks=new Map();
const bubbleSizes = [340, 340, 306, 306, 272, 272, 220, 220];
const portraitBubbleSizes = [268, 230, 190, 150, 150, 150, 144, 144];
const landscapeBubbleLayout = {
  lowStart: { x: 512, width: 1046, minCenterY: 502, maxCenterY: 580, npcTop: 590 },
  center: { x: 430, y: 128, width: 900, height: 520 },
  fallback: { x: 554, y: 110, width: 912, height: 646 },
  fourBubbleRows: {
    horizontal: [[470, 737], [870, 1149], [565, 780], [905, 1149]],
    vertical: [[126, 137], [451, 464]],
    fallback: [[568, 126], [1014, 134], [640, 452], [1086, 460]]
  },
  npc: { right: 549, top: 435 }
};
const portraitBubbleLayout = {
  lowStart: { x: 60, width: 680, minCenterY: 550, maxCenterY: 624, npcTop: 725 },
  center: { x: 105, y: 215, width: 590, height: 492 },
  fallback: { x: 74, y: 210, width: 652, height: 344 },
  fourBubbleRows: {
    horizontal: [[118, 303], [342, 520], [126, 327], [354, 545]],
    vertical: [[226, 255], [404, 420]],
    fallback: [[174, 226], [372, 236], [226, 402], [424, 414]]
  },
  npc: { right: 469, top: 570 }
};
function pickBubblePosition(area, slot, count, columns, size) {
  const row = Math.floor(slot / columns);
  const column = slot % columns;
  const columnsInRow = Math.min(columns, count - row * columns);
  const cellWidth = area.width / columnsInRow;
  const cellHeight = area.height / Math.ceil(count / columns);
  // Leave room for each bubble to float inside its cell.
  return {
    x: area.x + column * cellWidth + 12 + Math.random() * (cellWidth - size - 24),
    y: area.y + row * cellHeight + 16 + Math.random() * (cellHeight - size - 20),
    size
  };
}

function distanceFromNpc(x, y, npc) {
  return Math.hypot(Math.max(0, x - npc.right), Math.max(0, npc.top - y));
}

function placeLowBubbles({ lowStart, npc }, count, size) {
  const radius = size / 2;
  const spacing = size + 2 * maxBubbleSway + 2;
  const rowLength = size + (count - 1) * spacing;
  const width = Math.min(lowStart.width, rowLength + 112);
  const left = lowStart.x + (lowStart.width - width) / 2;
  const slack = width - rowLength - 2 * maxBubbleSway;
  const offsets = Array.from({ length: count }, () => Math.random() * slack).sort((a, b) => a - b);

  return offsets.map((offset, index) => {
    const x = left + maxBubbleSway + index * spacing + offset;
    const gap = Math.max(0, x - maxBubbleSway + radius - npc.right);
    // Keep the circle clear of the NPC even at its leftmost swing.
    const limit = gap >= radius
      ? lowStart.maxCenterY
      : Math.min(lowStart.maxCenterY, lowStart.npcTop - Math.sqrt(radius ** 2 - gap ** 2) - 4);
    const minCenterY = Math.min(lowStart.minCenterY, limit - 38);
    const y = minCenterY + Math.random() * (limit - minCenterY) - radius;
    return { x, y, size };
  });
}

function setBubbleMotion(positions, riseOrder, speedScale = 1) {
  const bottomToTop = positions.slice().sort((a, b) => b.y - a.y);
  const base = 64 + Math.random() * 10;
  const step = 42 / Math.max(1, positions.length - 1);
  const midX = positions.reduce((sum, position) => sum + position.x, 0) / positions.length;
  const lowestY = bottomToTop[0].y;
  // Separate lanes can rise in any order. In tight stacks, higher rows need to clear the way.
  const slowToFast = positions.length <= 3 ? riseOrder.map(slot => positions[slot]).reverse() : bottomToTop;
  slowToFast.forEach((position, index) => {
    position.riseSpeed = (base + index * step + Math.random() * Math.min(5, step / 2)) * speedScale;
    // Keep the bubbles close at release before their paths spread out.
    position.clusterX = Math.max(-64, Math.min(64, (midX - position.x) * .18));
    position.clusterY = Math.min(26, (lowestY - position.y) * .4);
  });
}

function staggerFourBubbles({ fourBubbleRows, npc }, size, previous) {
  const { horizontal, vertical, fallback } = fourBubbleRows;
  const radius = size / 2;
  const distanceFromPrevious = positions => previous
    ? Math.min(...positions.map(({ x, y }, index) => Math.hypot(x - previous[index].x, y - previous[index].y)))
    : Infinity;

  for (let attempt = 0; attempt < 240; attempt += 1) {
    const heights = vertical.flatMap(([top, bottom]) => {
      const rise = 5 + Math.random() * (bottom - top - 5);
      const y = top + Math.random() * (bottom - top - rise);
      return Math.random() < .5 ? [y, y + rise] : [y + rise, y];
    });
    const positions = horizontal.map(([left, right], index) => ({
      x: left + Math.random() * (right - left),
      y: heights[index],
      size
    }));
    const [upperLeft, upperRight, lowerLeft, lowerRight] = positions;
    if (Math.abs(upperLeft.x - lowerLeft.x) < 38 || Math.abs(upperRight.x - lowerRight.x) < 38) continue;
    if (distanceFromPrevious(positions) < 28) continue;
    // Floating bubbles can close the gap by 24px horizontally and 16px vertically.
    const clear = positions.every(({ x, y }, index) => (
      distanceFromNpc(x + radius - 12, y + radius, npc) >= radius
      && positions.slice(index + 1).every(other => Math.hypot(
        Math.max(0, Math.abs(x - other.x) - 24),
        Math.max(0, Math.abs(y - other.y) - 16)
      ) >= size + 2)
    ));
    if (clear) return positions;
  }

  // Each prior bubble can be within 18px of at most one of the five safe shifts.
  const safeShifts = [-80, -44, -8, 28, 64];
  return safeShifts
    .map(shift => fallback.map(([x, y]) => ({ x: x + shift, y, size })))
    .reduce((best, positions) => distanceFromPrevious(positions) > distanceFromPrevious(best) ? positions : best);
}

function scatterBubbles(layout, count, columns, size) {
  if (count <= 3) {
    const previous = previousLowPositions.get(layout);
    let positions = placeLowBubbles(layout, count, size);
    if (previous?.length === count) {
      const distance = candidate => Math.min(...candidate.map(({ x, y }, slot) => (
        Math.hypot(x - previous[slot].x, y - previous[slot].y)
      )));
      let gap = distance(positions);
      for (let attempt = 0; gap < 24 && attempt < 12; attempt += 1) {
        const candidate = placeLowBubbles(layout, count, size);
        const candidateGap = distance(candidate);
        if (candidateGap > gap) {
          positions = candidate;
          gap = candidateGap;
        }
      }
    }
    previousLowPositions.set(layout, positions);
    return positions;
  }
  if (count === 4) {
    const positions = staggerFourBubbles(layout, size, previousFourPositions.get(layout));
    previousFourPositions.set(layout, positions);
    return positions;
  }
  const { center, fallback, npc } = layout;
  const positions = [];
  for (let attempt = 0; attempt < 100 && positions.length < count; attempt += 1) {
    const position = pickBubblePosition(center, 0, 1, 1, size);
    const radius = size / 2;
    // Reserve the lower-left area occupied by the NPC, including bubble drift.
    if (distanceFromNpc(position.x + radius, position.y + radius, npc) < radius + 20) continue;
    if (positions.every(other => Math.hypot(other.x - position.x, other.y - position.y) >= size + 42)) {
      positions.push(position);
    }
  }
  if (positions.length === count) return positions;
  return Array.from({ length: count }, (_, slot) => pickBubblePosition(fallback, slot, count, columns, size));
}

function shuffle(values) {
  const shuffled = values.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function waveOrder(slots, firstSlots) {
  const order = shuffle(slots);
  if (order.length < 2) return order;
  let first = order.findIndex(slot => !firstSlots.has(slot));
  if (first === -1) {
    const last = Array.from(firstSlots).pop();
    firstSlots.clear();
    first = order.findIndex(slot => slot !== last);
  }
  [order[0], order[first]] = [order[first], order[0]];
  firstSlots.add(order[0]);
  return order;
}

function plan(count){
 const [launchStarts,riseStarts,driftStarts]=ranks.get(count)||[new Set(),new Set(),new Set()];
 ranks.set(count,[launchStarts,riseStarts,driftStarts]);
 const slots=indices(count),launch=waveOrder(slots,launchStarts),rise=waveOrder(slots,riseStarts),drift=waveOrder(slots,driftStarts);
 const direction=count===2||Math.random()<.5?-1:1;
 const extra=(portrait,size)=>{const x=portrait?65:490,track=portrait?168:264,y=portrait?225:119;
  return slots.map((i)=>({x:x+(i%4)*track+(Math.random()-.5)*15,
   y:y+Math.floor(i/4)*(portrait?257:325)+(Math.random()-.5)*22,size}));};
 const wide=count<=6?scatterBubbles(landscapeBubbleLayout,count,count>4?3:Math.min(2,count),bubbleSizes[count-1]):extra(false,bubbleSizes[count-1]);
 const phone=count<=6?scatterBubbles(portraitBubbleLayout,count,Math.min(3,count),portraitBubbleSizes[count-1]):extra(true,portraitBubbleSizes[count-1]);
 setBubbleMotion(wide,rise);setBubbleMotion(phone,rise,1.25);
 return slots.map(i=>{
  const lower=count<=3?12:7,upper=count<=3?19:12;
  const sway=(drift.indexOf(i)<Math.floor(count/2)?-direction:direction)*(lower+Math.random()*(upper-lower));
  return {wide:wide[i],phone:phone[i],rank:launch.indexOf(i),riseRank:rise.indexOf(i),sway,swayMs:5000+Math.random()*3200};
 });
}
return {plan};
})();
const BUBBLE_BLOW_LEAD=220,BUBBLE_FLIGHT_STAGGER=30;
const BUBBLE_DRIFT_MS=[3940,4800,4380,5240,4180,5020,4600,5480];
function bubbleSpeedScale(){
 if(bubbleVoiceTrial||matchMedia('(prefers-reduced-motion: reduce)').matches)return 1;
 return BUBBLE_SPEED_SCALE[c?.bubbleDifficulty]||1;
}
function bubbleDriftTimes(count,phase){
 const speed=bubbleSpeedScale();
 return Array.from({length:count},(_,i)=>Math.round(BUBBLE_DRIFT_MS[(i+phase)%BUBBLE_DRIFT_MS.length]/speed));
}
// The original answer artwork is flattened. Display just the intended object
// from the original fill as an interactive sprite, not a static answer underlay.
const ANIMAL_TOKEN={'🐶':0,'🐱':1,'🐰':2};
const ANIMAL_LABEL=['小狗','小猫','小兔'];
const bubbleName=value=>Object.hasOwn(ANIMAL_TOKEN,value)?ANIMAL_LABEL[ANIMAL_TOKEN[value]]:value;
const BUBBLE_SPRITES=[{asset:'492-1140.webp',rects:[[330,317,268,275],[614,317,268,275],[898,317,268,275]]},
 {asset:'492-1156.webp',rects:[[334,325,266,266],[626,325,266,266],[920,325,266,266]]}];
// Give the scenic skins their own material and illustrations without changing
// answer values, labels, motion, or the legacy cropped sprites.
const BUBBLE_SCENE_INK={
 2:{glow:'#ecedff',rim:'#fcfaff',animals:[['#efad80','#b27564','#fff0d8'],['#d0b7eb','#a186ce','#f8e6ff'],['#fff2e3','#d398ac','#fbc5d3']],ink:'#51415c',english:false},
 3:{glow:'#e5ffc5',rim:'#f9fff1',animals:[['#f4bc65','#bc7754','#fff1ca'],['#ffaa78','#d37050','#ffedc1'],['#fff3cb','#db9479','#f8b1a3']],ink:'#573d33',english:false},
 4:{glow:'#fff1d1',rim:'#fff9e9',animals:[['#d7a46f','#9c684d','#fff0d1'],['#edaa69','#b76f47','#ffe1b7'],['#e8dbc2','#b79384','#f2b3a8']],ink:'#5d433c',english:true},
 5:{glow:'#e4f5c6',rim:'#fcffed',animals:[['#cfaa77','#906b53','#f9e9c9'],['#e8b177','#ad7454','#ffebc9'],['#e6dfcf','#a99588','#efb8ad']],ink:'#514c3d',english:true},
};
function bubbleSceneAnimal(b,k,skin){
 const [base,dark,light]=skin.animals[k];
 const svg=ns('svg',{viewBox:'0 0 96 96',class:'bubble-scene-animal','aria-hidden':'true',focusable:'false'});
 const part=(d,fill,stroke='none',width=1.4)=>ns('path',{d,fill,stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'});
 const circle=(cx,cy,r,fill)=>ns('circle',{cx,cy,r,fill});
 const soft=skin.english?dark:'none';
 svg.append(ns('ellipse',{cx:48,cy:83,rx:25,ry:4,fill:dark,opacity:skin.english?.17:.12}));
 if(k===0){
   svg.append(part('M30 25C18 19 11 33 10 53C9 64 19 68 25 57L34 35Z',dark,soft),
     part('M66 25C78 19 85 33 86 53C87 64 77 68 71 57L62 35Z',dark,soft));
 }else if(k===1){
   svg.append(part('M22 52L17 22Q17 17 22 20L41 34H55L74 20Q79 17 79 22L74 52Z',base,soft),
     part('M25 37L22 25L35 34ZM71 37L74 25L61 34Z',light));
 }else{
   svg.append(part('M29 48C21 33 19 10 27 8C36 5 42 25 43 47ZM53 47C54 25 60 5 69 8C77 10 75 33 67 48Z',base,soft),
     part('M32 39C26 29 24 15 28 14C32 13 36 26 37 38ZM59 38C60 26 64 13 68 14C72 15 70 29 64 39Z',light));
 }
 const head=ns('ellipse',{cx:48,cy:k===2?58:53,rx:30,ry:k===2?22:27,fill:base,stroke:soft,'stroke-width':1.45});
 svg.append(head);
 if(k===0)svg.append(part('M24 55Q29 37 38 42Q44 48 38 56Q33 62 24 55Z',dark),ns('ellipse',{cx:48,cy:64,rx:15,ry:10,fill:light}));
 if(k===1)svg.append(part('M40 31L43 40M48 30V40M56 31L53 40', 'none',dark,2.4),part('M29 60L21 57M30 65L22 66M67 60L75 57M66 65L74 66','none',dark,1.5));
 if(k===2)svg.append(part('M48 68Q40 60 35 66Q29 74 39 76Q44 77 48 73Q52 77 57 76Q67 74 61 66Q56 60 48 68Z','#fffbef'));
 const y=k===2?56:51;
 svg.append(circle(37,y,3.15,skin.ink),circle(59,y,3.15,skin.ink),circle(36,y-1,1,'#fffdf4'),circle(58,y-1,1,'#fffdf4'),
   part('M44 '+(y+9)+'Q48 '+(y+6)+' 52 '+(y+9)+'Q50 '+(y+13)+' 48 '+(y+13)+'Q46 '+(y+13)+' 44 '+(y+9)+'Z',k===0?skin.ink:'#aa685e'),
   part('M48 '+(y+13)+'q-2 5 -6 3m6 -3q2 5 6 3','none',skin.ink,1.6));
 if(k!==0)svg.append(ns('ellipse',{cx:29,cy:y+9,rx:4,ry:2.4,fill:'#ed9384',opacity:.62}),ns('ellipse',{cx:67,cy:y+9,rx:4,ry:2.4,fill:'#ed9384',opacity:.62}));
 if(skin.english){
   // Small pencil dashes give the hand-painted animals a book-illustration edge.
   for(const [x,y] of [[31,42],[34,40],[62,43],[65,45],[30,69],[33,71],[58,73],[63,70],[52,43]]){
     if(k===0&&x<39&&y<50)continue;
     svg.append(ns('path',{d:'M'+x+' '+(y+1)+'l2 -1',stroke:dark,'stroke-width':.8,'stroke-linecap':'round',opacity:.38}));
   }
 }
 b.textContent='';b.classList.add('scene-animal');b.setAttribute('aria-label','泡泡 '+ANIMAL_LABEL[k]);b.append(svg);return true;
}
function bubbleSprite(b,label){
 if(!Object.hasOwn(ANIMAL_TOKEN,label))return false;
 const k=ANIMAL_TOKEN[label],skin=bubbleVoiceTrial?null:(BUBBLE_SCENE_INK[c.skin]??BUBBLE_SCENE_INK[c.skin===1?3:2]);
 if(skin)return bubbleSceneAnimal(b,k,skin);
 const {asset,rects}=BUBBLE_SPRITES[c.skin]??BUBBLE_SPRITES[0],[x,y,w,h]=rects[k];
 const art=el('span','bubble-art');art.setAttribute('aria-hidden','true');
 art.style.backgroundImage='url("'+siteAsset('assets/'+asset)+'")';
 art.style.backgroundSize=(1280/w*100)+'% '+(720/h*100)+'%';
 art.style.backgroundPosition=(x/(1280-w)*100)+'% '+(y/(720-h)*100)+'%';
 b.textContent='';b.classList.add('animal-bubble');b.setAttribute('aria-label','泡泡 '+ANIMAL_LABEL[k]);b.append(art);return true;
}
// The scene artwork already contains Piglet. Animate the expression and
// the burst over their exact scene positions rather than drawing a second character.
const BUBBLE_SCENE_SOURCES={2:[280,598],3:[330,539],4:[310,535],5:[312,509]};
// Only Reading L1 campsite: a clean plate with independently moving cloud and plant layers.
function renderBubbleSkinLayers(body,pack){
 const image=(src,cls)=>{const im=el('img',cls);im.alt='';im.src=src;im.setAttribute('aria-hidden','true');return im;};
 if(pack.assets.foreground)body.prepend(image(pack.assets.foreground,'bubble-pack-foreground'));
 const [x,y,w,h]=pack.characterRect,pawn=image(pack.assets.characterIdle,'bubble-pack-character');
 Object.assign(pawn.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
 if(!s.guide&&!s.ended&&s.bubbleWave?.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches){pawn.src=pack.assets.characterBlow;after(()=>{if(pawn.isConnected)pawn.src=pack.assets.characterIdle;},pack.motions.blow);}
 body.prepend(pawn);
}
function bubbleNozzle(){
 const pack=currentBubblePack();if(pack)return [pack.origin[0]*1439,pack.origin[1]*810];
 return BUBBLE_SCENE_SOURCES[c.skin]??(c.skin===1?[325,541]:[321,546]);
}
// Keep the lane's CSS center translate intact. Put take-off, drift and lift
// on one transform timeline, with the same position and velocity at the join.
const bubbleEase=(t)=>t*t*(3-2*t);
const bubbleCubic=(a,b,c,d,t)=>{
 const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;
};
function bubbleLift(p){
 // Same acceleration profile as the authored rise curve.
 let lo=0,hi=1;
 for(let i=0;i<14;i++){
  const t=(lo+hi)*.5;
  if(bubbleCubic(0,.32,.63,1,t)<p)lo=t;else hi=t;
 }
 return bubbleCubic(0,.16,.53,1,(lo+hi)*.5);
}
function bubbleArcFrames({x,y,gx=0,gy=0,initialLift=0,part=1,unit=1}){
 const dip=Math.max(5,Math.min(20,5+Math.abs(gx-x)*.035));
 const c1x=x+(gx-x)*.29,c2x=gx;
 const c2y=gy+initialLift;
 return Array.from({length:25},(_,i)=>{
  const t=i/24;
  const xx=bubbleCubic(x,c1x,c2x,gx,t),yy=bubbleCubic(y,y+dip,c2y,gy,t);
  const z=.04+.96*bubbleEase(t);
  return {offset:t*part,transform:'translate('+xx*unit+'px,'+yy*unit+'px) scale('+z+')',
   opacity:bubbleEase(Math.min(1,t/.19))};
 });
}
function referenceSway(x,motion,ms){
 const stops=[[0,x],[.12,0],[.34,motion.sway],[.67,-.65*motion.sway],[1,.35*motion.sway]];
 const t=Math.min(1,ms/motion.swayMs);
 for(let i=1;i<stops.length;i++){
  const [b,y]=stops[i], [a,z]=stops[i-1];
  if(t<=b)return z+(y-z)*bubbleEase((t-a)/(b-a));
 }
 return stops.at(-1)[1];
}
// Same normalized stage for all bubbles; the shot starts at the active skin's nozzle.
function referenceBubbleOrigin(body,scene,portrait,unit){
 if(chickForest())return [portrait?436.614:516.614,portrait?757:622];
 const picture=body.getBoundingClientRect(),[x,y]=bubbleNozzle();
 // The artwork and scene overlays fill the same proportional plane.
 return [
  (picture.left+x*picture.width/1439-scene.left)/unit,
  (picture.top+y*picture.height/810-scene.top)/unit
 ];
}
function flyReferenceBubbles(body,field){
 const scene=field.getBoundingClientRect();
 if(!scene.width||!scene.height)return 0;
 const portrait=matchMedia('(max-width:570px) and (orientation:portrait)').matches;
 const unit=scene.width/(portrait?800:1756);
 const [ox,oy]=referenceBubbleOrigin(body,scene,portrait,unit);
 const windup=150,flight=900,exit=500;
 let time=0;
 field.classList.add('from-nozzle');
 for(const lane of field.querySelectorAll('.bubble-lane:not(.popped)')){
  const motion=s.referenceMotion[Number(lane.dataset.motionSlot)],pos=portrait?motion.phone:motion.wide;
  const b=lane.querySelector('.float-bubble'),x=ox-pos.x-pos.size/2,y=oy-pos.y-pos.size/2;
  const delay=windup+motion.rank*135;
  const travel=pos.y+pos.clusterY+2;
  const riseMs=Math.max(2500,1000*travel/pos.riseSpeed)/bubbleSpeedScale(),duration=flight+riseMs;
  // Match the Bézier's initial vertical slope (.16/.32) across the join.
  const frames=bubbleArcFrames({x,y,gx:pos.clusterX,gy:pos.clusterY,
   initialLift:travel*.5*flight/(Math.max(1,riseMs)*3),part:flight/duration,unit});
  for(let i=1;i<=42;i++){
   const p=i/42,ms=riseMs*p;
   const yy=pos.clusterY-travel*(i===42?1:bubbleLift(p)),xx=referenceSway(pos.clusterX,motion,ms);
   frames.push({offset:(flight+ms)/duration,transform:'translate('+xx*unit+'px,'+yy*unit+'px) scale(1)',opacity:1});
  }
  lane.classList.add('taking-flight');b.disabled=true;
  after(()=>{
   if(!s.ended&&lane.isConnected&&!lane.classList.contains('drifted')&&!lane.classList.contains('popped'))bubbleMusic.entrance();
  },delay);
  const motionAnimation=lane.animate(frames,{duration,delay,fill:'both',id:'bubble-nozzle-flight'});
  const art=b.querySelector('.bubble-scene-animal,.bubble-art,.bubble-label');
  art?.animate([{opacity:0},{offset:.48,opacity:0},{offset:.84,opacity:1},{opacity:1}],{duration:flight,delay,fill:'both',id:'bubble-reference-content'});
  after(()=>{
   lane.classList.remove('taking-flight');
   if(!s.ended&&!lane.classList.contains('popped')&&lane.isConnected){
    b.disabled=false;remindBubble(b,field);
   }
  },delay+flight);
  motionAnimation.onfinish=()=>{if(!lane.classList.contains('popped')&&lane.isConnected)sendReferenceBubbleAway(lane,exit);};
  time=Math.max(time,delay+duration+exit);
 }
 return time;
}
function sendReferenceBubbleAway(lane,ms){
 const button=lane.querySelector('button');
 if(!button||lane.classList.contains('drifted')||lane.classList.contains('popped'))return;
 const pos=getComputedStyle(lane),stage=$('stage').getBoundingClientRect(),box=lane.getBoundingClientRect();
 const start={transform:pos.transform,opacity:pos.opacity};
 const endY=Math.max(box.height+28,box.bottom-stage.top+28);
 const matrix=pos.transform==='none'?new DOMMatrix():new DOMMatrix(pos.transform);
 const y=matrix.m42-endY;
 button.disabled=true;lane.classList.add('drifted');
 lane.getAnimations?.().forEach(a=>{a.onfinish=null;a.cancel();});
 lane.animate([start,{transform:'translate('+matrix.m41+'px,'+y+'px) scale(.25)',opacity:0}],{duration:ms,easing:'ease-in',fill:'both'});
}
function flyReferenceGuide(body,field){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const lane=field.querySelector('.bubble-guide-lane'),button=lane?.querySelector('button');
 if(!lane||!button||typeof lane.animate!=='function')return;
 const a=field.getBoundingClientRect(),b=button.getBoundingClientRect();
 if(!a.width||!b.width)return;
 const portrait=matchMedia('(max-width:570px) and (orientation:portrait)').matches;
 const unit=a.width/(portrait?800:1756),[ox,oy]=referenceBubbleOrigin(body,a,portrait,unit);
 const x=(a.left+ox*unit-b.left-b.width/2)/unit,y=(a.top+oy*unit-b.top-b.height/2)/unit;
 lane.classList.add('chick-guide-launching');button.disabled=true;
 lane.animate(bubbleArcFrames({x,y,unit}),{duration:900,fill:'both',id:'bubble-reference-guide-launch'});
 after(()=>{if(lane.isConnected&&s.guide&&!s.guide.popping){button.disabled=false;lane.classList.remove('chick-guide-launching');}},900);
}
function campBreeze(){
 const plate='bubble-camp-tree.webp', svg=ns('svg',{viewBox:'0 0 1440 810',preserveAspectRatio:'xMidYMid slice',class:'camp-breeze','aria-hidden':'true',focusable:'false'});
 const make=ns,defs=make('defs',{}),epoch=performance.now();
 svg.append(defs);
 const cloudShade=make('linearGradient',{id:'camp-cloud-paint',x1:'0',x2:'0',y1:'0',y2:'1'});
 cloudShade.append(make('stop',{offset:'0','stop-color':'#f0fdff'}),make('stop',{offset:'1','stop-color':'#c3f2f8'}));defs.append(cloudShade);
 const forms=[
  ['M1 48C-3 36 11 27 27 29 34 12 49 1 68 2 88 2 103 16 106 27 123 22 141 31 141 44 141 53 133 60 120 61 104 62 100 59 94 62 78 69 55 69 39 64 27 62 28 63 21 63 9 64 0 58 1 48Z','M3 47C15 45 25 48 36 49 44 47 52 42 65 44 77 44 80 50 85 50 105 40 117 48 123 49 127 50 136 45 140 44 140 55 132 60 120 61 104 62 100 59 94 62 78 69 55 69 39 64 27 62 28 63 21 63 9 64 0 58 3 47Z'],
  ['M0 48C1 33 15 28 31 30 40 14 55 3 73 2 92 1 111 11 121 27 141 22 160 30 162 44 164 58 146 65 129 62 118 61 116 66 103 68 83 71 67 70 54 66 46 64 41 63 33 64 15 66 0 61 0 48Z','M0 48C8 40 17 44 32 45 46 51 51 49 60 46 73 41 86 42 97 49 110 47 122 44 130 49 141 53 156 50 161 45 163 58 146 65 129 62 118 61 116 66 103 68 83 71 67 70 54 66 46 64 41 63 33 64 15 66 0 61 0 48Z']
 ];
 for(const [i,[x,y,k,scale,dt,span]] of [[314,229,1,.98,37,27],[1053,229,0,.92,43,19],[1244,200,1,.90,49,21]].entries()){
  const mount=make('g',{transform:'translate('+x+' '+y+') scale('+scale+')'}), cloud=make('g',{class:'camp-cloud-drift'});
  cloud.style.setProperty('--drift-time',dt+'s');cloud.style.setProperty('--drift-offset',(-(epoch/1000+i*7)%(2*dt))+'s');cloud.style.setProperty('--drift-width',span+'px');
  cloud.append(make('path',{d:forms[k][0],fill:'url(#camp-cloud-paint)'}),make('path',{d:forms[k][1],fill:'#afeaf1',opacity:'.39'}));mount.append(cloud);svg.append(mount);
 }
 for(const [i,[cx,cy,rx,ry,period,angle]] of [[78,817,161,172,6.6,1.9],[356,835,180,118,7.8,1.8],[1248,856,344,171,8.4,1.85]].entries()){
  const id='camp-frond-'+i, shade=make('radialGradient',{id:id+'-fade',cx:'0',cy:'0',r:'1',gradientUnits:'userSpaceOnUse',gradientTransform:'translate('+cx+' '+cy+') scale('+rx+' '+ry+')'});
  shade.append(make('stop',{offset:'0.6','stop-color':'white'}),make('stop',{offset:'1','stop-color':'white','stop-opacity':'0'}));defs.append(shade);
  const mask=make('mask',{id,maskUnits:'userSpaceOnUse',x:'0',y:'0',width:'1440',height:'810'});
  mask.append(make('rect',{width:'1440',height:'810',fill:'url(#'+id+'-fade)'}));defs.append(mask);
  const wrap=make('g',{mask:'url(#'+id+')'}), sway=make('g',{class:'camp-frond-sway'});
  sway.style.transformOrigin=cx+'px 810px';sway.style.setProperty('--sway-time',period+'s');sway.style.setProperty('--sway-offset',(-(epoch/1000+i*2)%period)+'s');sway.style.setProperty('--sway-angle',(i%2?-angle:angle)+'deg');
  sway.append(make('image',{href:plate,width:'1440',height:'810'}));wrap.append(sway);svg.append(wrap);
 }
 return svg;
}
function bubbleBlow(){
 const fx=ns('svg',{viewBox:'0 0 1439 810',preserveAspectRatio:'xMidYMid slice','aria-hidden':'true',focusable:'false',class:'bubble-blow'});
 const cloud=c.skin===1, face=ns('g',{class:'bubble-pig-exhale'});
 const sceneSource=BUBBLE_SCENE_SOURCES[c.skin], sceneInk=BUBBLE_SCENE_INK[c.skin];
 if(!sceneSource&&!currentBubblePack()){
 for(const [x,y,angle] of cloud?[[189,468,-9],[253,450,-11]]:[[188,476,-9],[250,458,-11]]){
  const eye=ns('g',{transform:'translate('+x+' '+y+') rotate('+angle+')'});
  eye.append(ns('ellipse',{rx:7.4,ry:11.5,fill:'#ffc5a2'}),
   ns('path',{d:'M-5 1 Q0 -4 5 1',fill:'none',stroke:'#492b22','stroke-width':2.7,'stroke-linecap':'round'}));
  face.append(eye);
 }
 for(const [x,y] of cloud?[[158,506],[280,475]]:[[157,513],[275,481]]){
  face.append(ns('ellipse',{class:'bubble-pig-cheek',cx:x,cy:y,rx:12,ry:7,fill:'#ff8999',transform:'rotate(-14 '+x+' '+y+')'}));
 }
 fx.append(face);
 }
 const [srcX,srcY]=bubbleNozzle();
 for(const [i,[radius,dx,dy]] of [[11,83,-38],[8,111,-76],[15,147,-42],[7,124,-11]].entries()){
  const placement=ns('g',{transform:'translate('+srcX+' '+srcY+')'}), droplet=ns('g',{class:'bubble-breath-puff'});
  droplet.style.setProperty('--puff-x',dx+'px');droplet.style.setProperty('--puff-y',dy+'px');droplet.style.setProperty('--puff-delay',(105+i*44)+'ms');
  droplet.append(ns('circle',{r:radius,fill:sceneInk?.glow??'#c9f3ff','fill-opacity':.52,stroke:sceneInk?.rim??'#f6ffff','stroke-width':2.25}),
   ns('path',{d:'M'+(-radius*.54)+' '+(-radius*.25)+' Q'+(-radius*.45)+' '+(-radius*.66)+' '+(-radius*.04)+' '+(-radius*.72),fill:'none',stroke:'#fff','stroke-width':2,'stroke-linecap':'round'}));
  placement.append(droplet);fx.append(placement);
 }
 return fx;
}
// Select eligible content in rotation, then shuffle its lanes independently.
let lastBubbleOpening=[];
function bubblePositionLayout(items,previous=[],random=Math.random){
 const order=items.slice(),prior=new Map(previous.map(({item,lane})=>[lane,item]));
 if(order.length===1){
  const lanes=[0,1,2].filter(lane=>prior.get(lane)!==order[0]);
  return [{item:order[0],lane:lanes[Math.floor(random()*lanes.length)]}];
 }
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [order[i],order[j]]=[order[j],order[i]];
 }
 // A shuffle can return the same lane. Swap those items without creating
 // new matches: option identities and lane assignments are unique.
 for(let i=0;i<order.length;i++)if(prior.get(i)===order[i]){
  const offset=1+Math.floor(random()*(order.length-1)),j=(i+offset)%order.length;
  [order[i],order[j]]=[order[j],order[i]];
 }
 return order.map((item,lane)=>({item,lane}));
}

// A whole missed wave cues the next wave; either answer tap counts.
const BUBBLE_IDLE_VOICE='https://oss-pro-fe-public.jojoread.com/application/aigc/mp3/e5a3814e-fd6e-4cb4-b87f-354f3b2ce975.mp3';
let bubbleIdleVoice=null;
function stopBubbleIdleVoice(){
 const audio=bubbleIdleVoice;
 if(!audio)return;
 bubbleIdleVoice=null;
 audio.onended=audio.onerror=null;
 audio.pause();audio.remove();
 refreshBubbleMusicMix();
}
function cancelBubbleIdleCue(){
 if(s?.bubbleIdleCue)s.bubbleIdleCue.cancelled=true;
 $('stage')?.querySelectorAll('.bubble-idle-ring').forEach(ring=>ring.remove());
 stopBubbleIdleVoice();
}
function noteBubbleActivity(rearm=true){
 if(!s||d?.id!=='bubble'||bubbleVoiceTrial)return;
 if(rearm)s.bubbleClickedThisWave=true;
 cancelBubbleIdleCue();
}
document.addEventListener('visibilitychange',()=>{
 if(d?.id!=='bubble'||!s?.bubbleWave?.length)return;
 if(document.hidden)s.bubbleWaveInterrupted=true;
 noteBubbleActivity(false);
});
function remindBubble(button,field){
 const cue=s.bubbleIdleCue;
 if(!cue||cue.cancelled||!field.isConnected||!button.isConnected||button.disabled||
    s.ended||s.guide||document.hidden)return;
 const ring=el('span','bubble-idle-ring');
 ring.setAttribute('aria-hidden','true');
 button.append(ring);
 after(()=>ring.remove(),1180);
 if(cue.voiceStarted||questionVoice||bubbleGuideVoice||globalThis.labFeedback?.voice()===false)return;
 cue.voiceStarted=true;
 const audio=new Audio(BUBBLE_IDLE_VOICE);
 audio.volume=.8;
 audio.hidden=true;audio.dataset.bubbleIdleVoice='';
 field.append(audio);
 bubbleIdleVoice=audio;refreshBubbleMusicMix();
 const done=()=>{if(bubbleIdleVoice===audio)stopBubbleIdleVoice();};
 audio.onended=audio.onerror=done;
 try{audio.play()?.catch(done);}catch{done();}
}
function updateBubbleIdleCue(first){
 stopBubbleIdleVoice();
 const missed=!first&&s.bubbleWave?.length&&!s.bubbleClickedThisWave&&!s.bubbleWaveInterrupted;
 s.bubbleIdleCue=missed&&!bubbleVoiceTrial&&!s.guide&&!document.hidden
  ? {voiceStarted:false,cancelled:false} : null;
 s.bubbleClickedThisWave=false;
 s.bubbleWaveInterrupted=document.hidden;
}

function nextBubbleWave(){
 if(s.ended)return;
 const settle=(s.lastBubbleBurst??0)-performance.now();
 if(settle>0){scheduleBubbleWave(Math.ceil(settle));return;}
 const wave=[],pool=indices(m.items.length);
 let cursor=s.bubbleCursor??0;
 for(let tried=0;tried<pool.length&&wave.length<c.bubbleCount;tried++){
   const i=pool[cursor%pool.length];cursor++;
   if(!s.matched.has(i))wave.push(i);
 }
 const phase=s.bubblePhase??0;
 s.bubblePhase=(phase+1)%BUBBLE_DRIFT_MS.length;
 s.bubbleDrift=bubbleDriftTimes(wave.length,phase);
 const first=!s.bubbleLayout;
 updateBubbleIdleCue(first);
 s.bubbleLayout=bubblePositionLayout(wave,first?lastBubbleOpening:s.bubbleLayout);
 s.referenceMotion=usesReferenceBubbleMotion()&&wave.length?referenceBubbleMotion.plan(wave.length):null;
 if(first)lastBubbleOpening=s.bubbleLayout;
 s.bubbleCursor=cursor;s.bubbleWave=wave;s.bubblePopped.clear();
 s.bubbleVisualMs=0;render();scheduleBubbleWave((s.bubbleVisualMs||Math.max(...s.bubbleDrift)+BUBBLE_BLOW_LEAD)+120);
}
function scheduleBubbleWave(delay){
 if(s.bubbleTimer){clearTimeout(s.bubbleTimer);timers.delete(s.bubbleTimer);}
 s.bubbleTimer=after(nextBubbleWave,delay);

}
const BUBBLE_BURST_MS=350;
let bubbleCorrectSound=null;
function prepareBubbleCorrectSound(){
 if(!bubbleCorrectSound){
  try{bubbleCorrectSound=new Audio(siteAsset('bubble-correct-pop.mp3'));bubbleCorrectSound.preload='auto';}
  catch{}
 }
 return bubbleCorrectSound;
}
function stopBubbleCorrectSound(){
 if(!bubbleCorrectSound)return;
 try{bubbleCorrectSound.pause();bubbleCorrectSound.currentTime=0;}catch{}
}
function playBubbleCorrectSound(){
 const audio=prepareBubbleCorrectSound();
 if(!audio)return;
 try{
  audio.currentTime=0;bubbleMusic.effect();
  // Keep play on the answer tap, so mobile browsers can use the gesture.
  audio.play()?.catch(()=>{});
 }catch{}
}
let bubbleAnswerVoice=null;
function stopBubbleAnswerVoice(){
 const old=bubbleAnswerVoice;
 if(!old)return;
 bubbleAnswerVoice=null;
 try{old.stop?.();}finally{clearTimeout(old.cutoff);old.resolve();refreshBubbleMusicMix();}
}
function speakBubbleAnswer(label){
 const words=bubbleName(label).trim();
 if(!words||globalThis.labFeedback?.voice()===false)return;
 stopQuestionPrompt();stopBubbleAnswerVoice();bubbleVoice()?.stop();
 const ticket={stop:null};
 ticket.finished=new Promise(resolve=>{ticket.resolve=resolve;});
 bubbleAnswerVoice=ticket;refreshBubbleMusicMix();
 const done=()=>{if(bubbleAnswerVoice===ticket)stopBubbleAnswerVoice();};
 ticket.cutoff=setTimeout(done,6500);
 const fallback=()=>{
  if(bubbleAnswerVoice!==ticket)return;
  ticket.stop?.();
  if(!window.speechSynthesis||typeof SpeechSynthesisUtterance!=='function'){done();return;}
  try{
   const line=new SpeechSynthesisUtterance(words);
   line.lang=/[\u3400-\u9fff]/u.test(words)?'zh-CN':/[a-z]/i.test(words)?'en-US':'zh-CN';
   line.rate=.88;
   const voices=speechSynthesis.getVoices?.()??[];
   line.voice=voices.find(v=>v.lang===line.lang&&v.localService)||voices.find(v=>v.lang===line.lang)||null;
   line.onend=line.onerror=done;
   ticket.stop=()=>{line.onend=line.onerror=null;speechSynthesis.cancel();};
   speechSynthesis.speak(line);
  }catch{done();}
 };
 const source=globalThis.labNarration?.(words);
 if(!source){fallback();return;}
 try{
  const audio=new Audio(source);audio.onended=done;audio.onerror=fallback;
  audio.volume=.92;
  ticket.stop=()=>{audio.onended=audio.onerror=null;audio.pause();};
  audio.play()?.catch(fallback);
 }catch{fallback();}
}
function flashBubbleAnswer(b){
 const orb=b.querySelector('.bubble-glass-orb');
 if(!orb)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Keep the real answer on the same pixels; only the film gets its own layer.
 // Re-introducing a copied answer after the film fades makes the art blink.
 const film=reduced?null:orb.cloneNode(false);
 if(film){
  film.classList.add('bubble-pop-film');film.setAttribute('aria-hidden','true');b.prepend(film);
 }
 const duration=reduced?360:480;
 orb.style.setProperty('--bubble-answer-duration',duration+'ms');
 orb.classList.add('bubble-answer-flash');
 b.classList.add('show-answer-flash');
 s.lastBubbleBurst=Math.max(s.lastBubbleBurst??0,performance.now()+duration);
 after(()=>{
  film?.remove();orb.classList.remove('bubble-answer-flash');b.classList.remove('show-answer-flash');
 },duration);
}
function burstBubble(i,b){
 s.bubblePopped.add(i);
 animateBubbleBurst(b);
 stopBubbleWrongSound();playBubbleCorrectSound();
 if(!bubbleVoiceTrial){flashBubbleAnswer(b);speakBubbleAnswer(m.items[i]);}
}
function animateBubbleBurst(b){
 b.disabled=true;
 const lane=b.parentNode;
 lane.classList.add('popped');
 if(bubbleVoiceTrial)return;
 if(usesReferenceBubbleMotion())lane.getAnimations?.().forEach(a=>a.pause());
 else lane.getAnimations?.().find(a=>a.id==='bubble-nozzle-flight')?.pause();
 const motion=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(!motion)return;
 const pack=currentBubblePack(), duration=pack?.motions.hit??BUBBLE_BURST_MS;
 s.lastBubbleBurst=Math.max(s.lastBubbleBurst??0,performance.now()+duration);
 b.classList.add('bursting');
 const effect=el('span','bubble-burst');
 effect.setAttribute('aria-hidden','true');
 if(pack){
  const im=el('img','bubble-pack-hit');im.alt='';im.src=pack.assets.hitEffect;effect.append(im);b.append(effect);
  im.animate([{transform:'scale(.62)',opacity:1},{transform:'scale(1.28)',opacity:0}],{duration,fill:'forwards'});
  after(()=>{effect.remove();b.classList.remove('bursting');},duration);return;
 }
 if(usesReferenceBubbleMotion()){
  effect.append(el('i','chick-burst'));b.append(effect);
  after(()=>{effect.remove();b.classList.remove('bursting');},duration);return;
 }
 effect.append(el('i','bubble-rupture'));
 for(const [x,y,size] of [[-.57,-.3,.075],[-.28,-.58,.054],[.14,-.62,.083],[.48,-.42,.047],[.62,-.06,.071],[.53,.33,.051],[.2,.57,.076],[-.19,.61,.043],[-.55,.35,.086],[-.63,.03,.053]]){
   const drop=el('i','bubble-droplet');
   drop.style.setProperty('--burst-x',x*100+'%');drop.style.setProperty('--burst-y',y*100+'%');
   drop.style.setProperty('--drop-size',size*100+'%');effect.append(drop);
 }
 b.append(effect);
 after(()=>{effect.remove();b.classList.remove('bursting');},BUBBLE_BURST_MS);
}
let bubbleWrongSound=null;
function prepareBubbleWrongSound(){
 if(!bubbleWrongSound){
  try{bubbleWrongSound=new Audio(siteAsset('bubble-wrong-tap.mp3'));bubbleWrongSound.preload='auto';bubbleWrongSound.volume=.74;}catch{}
 }
 return bubbleWrongSound;
}
function stopBubbleWrongSound(){
 if(!bubbleWrongSound)return;
 try{bubbleWrongSound.pause();bubbleWrongSound.currentTime=0;}catch{}
}
function playBubbleWrongSound(){
 const sound=prepareBubbleWrongSound();
 if(!sound)return;
 try{sound.currentTime=0;sound.play()?.catch(()=>{});}catch{}
}
const bubbleWrongAnimations=new WeakMap();
function wobbleWrongBubble(b){
 if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const orb=b.querySelector('.bubble-glass-orb');
 if(!orb?.animate)return;
 bubbleWrongAnimations.get(orb)?.cancel();
 const pack=currentBubblePack(),duration=pack?.motions.miss??280;
 if(pack){orb.querySelector('.bubble-pack-miss')?.remove();const im=el('img','bubble-pack-miss');im.alt='';im.src=pack.assets.missEffect;orb.append(im);after(()=>im.remove(),duration);}
 bubbleWrongAnimations.set(orb,orb.animate([
  {transform:'none'},
  {transform:'translateX(-4px) rotate(-2deg)',offset:.20},
  {transform:'translateX(4px) rotate(2deg)',offset:.43},
  {transform:'translateX(-2px) rotate(-1deg)',offset:.68},
  {transform:'translateX(1px)',offset:.84},
  {transform:'none'}
 ],{duration,easing:'ease-out',id:'bubble-wrong-wobble'}));
}
function tapBubble(i,b){
 if(s.ended||b.disabled||b.parentElement?.classList.contains('taking-flight')||s.bubblePopped.has(i)||s.matched.has(i))return;
 noteBubbleActivity();
 if(!m.answer.includes(i)){
   if(bubbleVoiceTrial){
    mistake(bubbleVoice()?.wrong(m.items[i])??'这个泡泡不是目标，再看看题干。');
    if(s.ended){render();return;}
    b.classList.add('bad');after(()=>b.classList.remove('bad'),450);return;
   }
   // Wrong taps still count; the wobble and sound are enough on the playfield.
   if(!c.retry)finish(false);
   else{s.hadMistake=true;say('');}
   playBubbleWrongSound();wobbleWrongBubble(b);
   if(s.ended){
    clearTimeout(s.bubbleTimer);timers.delete(s.bubbleTimer);
    const stage=$('stage');stage.querySelectorAll('.float-bubble').forEach(button=>button.disabled=true);showStageResult(stage);
   }
   return;
 }
 const required=m.quotas[i],count=(s.bubbleHits[i]??0)+1;
 s.hits++;s.bubbleHits[i]=count;
 if(count===1)(s.bubbleRecapOrder??=[]).push(i);
 if(count>=required)s.matched.add(i);
 burstBubble(i,b);
 const stage=$('stage');updateProgress(stage.querySelector('.progress'));
 if(s.hits>=m.needed){
  bubbleVoice()?.stop();
  clearTimeout(s.bubbleTimer);timers.delete(s.bubbleTimer);
  finish(true,'太棒了，目标泡泡都点够啦！');stage.querySelectorAll('.float-bubble').forEach(button=>button.disabled=true);showStageResult(stage);
 }else{
  say('点对了！继续找。','good');
  // Once the visible targets have been popped, another set can drift in sooner.
  if(!s.bubbleWave.some(j=>m.quotas[j]&&!s.bubblePopped.has(j)&&!s.matched.has(j))){
   if(usesReferenceBubbleMotion()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    stage.querySelectorAll('.bubble-lane').forEach(lane=>sendReferenceBubbleAway(lane,380));scheduleBubbleWave(440);
   }else scheduleBubbleWave(1150);
  }
 }
}
function paintBubbleContent(b,label){
 if(!bubbleSprite(b,label)){
  // Reserve more space for an isolated letter, picture, or vocabulary word.
  const length=[...label].length;
  const scale=length<=2?1:length<=5?.77:length<=9?.62:length<=20?.48:.33;
  b.style.setProperty('--label-scale',String(scale));b.classList.add('word-bubble');
  const content=el('span','bubble-label',label);b.replaceChildren(content);
  b.setAttribute('aria-label','泡泡 '+label);b.title=label;
 }
 if(!bubbleVoiceTrial){
  b.classList.add('glass-bubble');
  const orb=el('span','bubble-glass-orb');
  const pack=currentBubblePack();if(pack)orb.style.backgroundImage='url("'+pack.assets.bubble+'")';
  orb.append(...b.childNodes);
  b.append(orb);
 }
}
function buildBubbleRecap(){
 if(d?.id!=='bubble'||bubbleVoiceTrial||!s.ended||!s.bubbleRecapOrder?.length)return null;
 const picked=s.bubbleRecapOrder.filter(i=>m.answer.includes(i)&&s.bubbleHits[i]>0);
 if(!picked.length)return null;
 const recap=el('section','lf-bubble-recap');
 recap.setAttribute('aria-label','你选对的答案');
 if(picked.length>4)recap.dataset.dense='';
 const list=el('ul','lf-bubble-recap-list');
 for(const [order,index] of picked.entries()){
  const label=m.items[index],slot=el('li','lf-bubble-recap-item'),bubble=el('span','lf-bubble-recap-orb');
  slot.dataset.recapIndex=index;slot.setAttribute('aria-label',bubbleName(label));
  slot.style.setProperty('--recap-order',order);
  paintBubbleContent(bubble,label);bubble.removeAttribute('title');bubble.setAttribute('aria-hidden','true');bubble.removeAttribute('aria-label');
  slot.append(bubble);list.append(slot);
 }
 recap.append(list);return recap;
}
function enterAfterGuide({keyboard=false,delay=400}={}){
 const guide=s.guide;
 if(!guide||guide.popping)return;
 guide.popping=true;stopBubbleGuideVoice();completeGuide(guide.id,guide.mode);
 after(()=>{
  if(s.guide!==guide)return;
  s.guide=null;say(hints[d.id]);
  render();
  if(keyboard)$('stage').focus({preventScroll:true});
  if(guide.mode==='lesson'||guide.mode==='stage-trial')globalThis.lessonUI?.startAfterGuide();
  else readQuestionPrompt({automatic:true});
 },globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?Math.min(delay,300):delay);
}
function makeGuideHand(){
 const hand=ns('svg',{viewBox:'0 0 76 94',class:'bubble-guide-hand','aria-hidden':'true',focusable:'false'});
 hand.append(
  // Rounded cartoon mitten: the fingertip remains the animation anchor.
  ns('path',{d:'M28 71Q45 76 64 68L66 81Q65 89 51 91L36 91Q27 90 27 84Z',fill:'#ffd27a',stroke:'#965d43','stroke-width':3,'stroke-linejoin':'round'}),
  ns('path',{d:'M33 78Q46 82 59 77',fill:'none',stroke:'#fff1bc','stroke-width':3.5,'stroke-linecap':'round'}),
  ns('path',{d:'M28 72Q22 69 19 64L8 51C2 44 8 36 15 39Q19 40 23 46L22 20C21 11 25 6 31 6C38 6 41 11 41 18L40 38C44 32 52 34 54 40C60 36 66 40 67 46C73 45 76 50 74 57L71 66C68 75 58 79 47 79C38 79 32 77 28 72Z',fill:'#fff3dc',stroke:'#965d43','stroke-width':3,'stroke-linejoin':'round'}),
  ns('path',{d:'M9 47Q13 50 17 55L25 65Q35 75 49 74Q64 74 71 64C68 74 58 78 47 78Q31 78 24 70L10 52Q8 50 9 47Z',fill:'#ffddbc'}),
  ns('path',{d:'M28 17Q28 13 31 12M24 49Q27 52 28 56M42 44Q46 43 48 46M56 48Q59 47 60 50',fill:'none',stroke:'#d69d7c','stroke-width':2.3,'stroke-linecap':'round'})
 );
 return hand;
}
function renderBubbleGuide(){
 const field=el('div','bubble-field bubble-guide-area'),lane=el('div','bubble-lane bubble-guide-lane');
 lane.dataset.tapFeedbackIgnore='';
 const b=button('tile bubble float-bubble glass-bubble bubble-guide-target','',event=>{
  if(!s.guide||s.guide.popping)return;
  animateBubbleBurst(b);lane.classList.add('guide-popped');
  enterAfterGuide({keyboard:event.detail===0,delay:600});
  playBubbleCorrectSound();
 });
 const label=m.items[m.answer[0]];
 paintBubbleContent(b,label);
 b.setAttribute('aria-label','练习，点一下：'+(Object.hasOwn(ANIMAL_TOKEN,label)?ANIMAL_LABEL[ANIMAL_TOKEN[label]]:label));
 const halo=el('span','bubble-guide-halo');halo.setAttribute('aria-hidden','true');
 const hand=usesReferenceBubbleMotion()?el('span','chick-guide-hand'):makeGuideHand();
 if(usesReferenceBubbleMotion())for(const part of ['halo','ring','core','pointer'])hand.append(el('i','chick-hand-'+part));
 lane.append(b,halo,hand);field.append(lane);return field;
}
PLAY.bubble=()=>{
 if(s.guide)return renderBubbleGuide();
 const x=el('div','bubble-field'),layout=s.bubbleLayout??[];
 x.style.setProperty('--bubble-lead',BUBBLE_BLOW_LEAD+'ms');
 x.style.setProperty('--cols',layout.length===1?3:Math.min(4,layout.length||1));x.dataset.waveSize=String(layout.length);
 x.style.setProperty('--rows',layout.length>4?2:1);x.classList.toggle('two-rows',layout.length>4);
 x.classList.toggle('dense',layout.length>=4);
 for(const [index,{lane,item:i}] of layout.entries()){
   const slot=el('div','bubble-lane');slot.dataset.lane=String(lane);
   if(s.referenceMotion){
    const {wide,phone}=s.referenceMotion[index];
    slot.dataset.motionSlot=String(index);
    const sceneDesk={x:(wide.x+wide.size/2)/17.56,y:(wide.y+wide.size/2)/8.1};
    const scenePhone={x:(phone.x+phone.size/2)/8,y:(phone.y+phone.size/2)/9.8};
    for(const [key,v] of Object.entries({x:sceneDesk.x,y:sceneDesk.y,px:scenePhone.x,py:scenePhone.y}))slot.style.setProperty('--chick-'+key,v+'%');
    slot.style.setProperty('--chick-desk-size',String(wide.size));slot.style.setProperty('--chick-phone-size',String(phone.size));
   }
   if(layout.length===1)slot.style.gridColumnStart=String(lane+1);
   slot.style.setProperty('--sway',(lane%2===0?'1':'-1'));
   slot.style.setProperty('--skew',((lane%4)*13-17)+'px');
   slot.style.setProperty('--bubble-time',s.bubbleDrift[index]+'ms');
   const label=m.items[i],b=tile(label,()=>tapBubble(i,b),'bubble float-bubble');
   paintBubbleContent(b,label);
   slot.addEventListener('animationend',e=>{if(e.target===slot&&e.animationName==='bubble-float'){slot.classList.add('drifted');b.disabled=true;}});
   b.dataset.focus='choice-'+i;
   b.disabled||=s.bubblePopped.has(i)||s.matched.has(i);if(s.bubblePopped.has(i)||s.matched.has(i))slot.classList.add('popped');
   slot.append(b);x.append(slot);
 }
 return x;
};
function oneOf(i){if(s.matched.has(i))return;if(!m.answer.includes(i)){wrongGlow(i,'这个不是目标，再看看题干。');return;}s.matched.add(i);if(s.matched.size===m.answer.length)finish();else say('找对了！继续找。','good');render();}
PLAY.single=()=>{const x=mat('选一个场景物品'), grid=el('div','optGrid');for(const i of s.order){const b=tile(m.items[i],()=>oneOf(i),'big '+(s.matched.has(i)?'good':s.glow===i?'bad':''));b.dataset.focus='choice-'+i;grid.append(b);}x.append(grid);return x;};
PLAY.find=()=>{const x=el('div','objects'),loc=[[13,20],[26,77],[50,35],[77,16],[67,76],[39,60],[85,57],[12,50],[84,83],[29,29],[62,54],[51,87]];m.items.forEach((v,i)=>{const b=tile(v,()=>oneOf(i),s.matched.has(i)?'good':s.glow===i?'bad':'');b.style.left=loc[i][0]+'%';b.style.top=loc[i][1]+'%';b.disabled||=s.matched.has(i);b.dataset.focus='object-'+i;b.setAttribute('aria-label','场景物品 '+v+'，位置 '+(i+1));x.append(b);});return x;};
PLAY.repeat=()=>{const x=mat(s.ended?'奖励解锁！':'点一点，解锁奖励'),b=tile(s.win?m.items[1]:m.items[0],()=>{s.hits++;if(s.hits>=c.count)finish(true,'完成啦，奖励已解锁！');render();},'big '+(s.win?'good':''));b.dataset.focus='repeat';b.style.justifySelf='center';x.append(b);return x;};
function nextMoleEntry(answer,distractors,previous,random=Math.random){
 const holes=indices(6).filter(x=>x!==previous?.hole);
 const kind=previous?.run>=2?(previous.kind==='target'?'distractor':'target'):(random()<.58?'target':'distractor');
 const targets=Array.isArray(answer)?answer:[answer],lastTarget=previous?.lastTarget;
 const fresh=targets.filter(x=>x!==lastTarget),targetPool=fresh.length?fresh:targets;
 const unused=distractors.filter(x=>x!==previous?.item),pool=unused.length?unused:distractors;
 const hole=holes[Math.floor(random()*holes.length)], item=kind==='target'?targetPool[Math.floor(random()*targetPool.length)]:pool[Math.floor(random()*pool.length)];
 return {hole,item,lastTarget:kind==='target'?item:lastTarget,kind,run:previous?.kind===kind?previous.run+1:1,status:''};
}
function cancelMole(){
 clearTimeout(moleAction);timers.delete(moleAction);moleAction=null;
}
function scheduleMole(delay,fn=popMole){
 cancelMole();moleAction=after(fn,delay);
}
function popMole(){
 if(!s.running||s.ended||s.moleBlast)return;
 const targets=m.answer.length===1?m.answer:m.answer.filter(i=>!s.matched.has(i));
 if(!targets.length)return;
 const entry=nextMoleEntry(targets,m.distractors,s.lastMole);
 s.lastMole=entry;s.moleSlots=[entry];render();
 const duration=Math.round(c.speed*(.9+Math.random()*.2));
 scheduleMole(duration,retreatMole);
}
function retreatMole(){
 if(!s.running||s.ended)return;
 const sprite=$('stage').querySelector('.mole-person');
 if(sprite){sprite.disabled=true;sprite.classList.add('mole-retreat');}
 scheduleMole(170,()=>{
  s.moleSlots=[];render();scheduleMole(95+Math.floor(Math.random()*170));
 });
}
const MOLE_BOMB_PAUSE=800;
function paintMoleBlast(stage,body){
 if(!s.moleBlast||!body||stage.querySelector(':scope > .mole-blast-layer'))return;
 body.classList.add('mole-stage-stunned');
 body.querySelector('.mole-bomb')?.classList.add('mole-bomb-spent');
 const layer=el('div','mole-blast-layer');layer.setAttribute('aria-hidden','true');
 layer.style.setProperty('--mole-soot-duration',MOLE_BOMB_PAUSE+'ms');
 const soot=el('span','mole-soot');
 for(const [x,y,size] of [[4,49,30],[24,42,31],[46,44,39],[72,39,32],[93,44,39],[10,76,44],[40,81,48],[71,79,43],[101,78,42]]){
  const puff=el('i','mole-soot-clump');
  Object.assign(puff.style,{left:x+'%',top:y+'%',width:size+'%'});soot.append(puff);
 }
 layer.append(soot);
 const effect=el('span','mole-blast-fx');
 effect.style.left=s.moleBlast.x+'%';effect.style.top=s.moleBlast.y+'%';
 effect.append(el('i','mole-blast-ring'),el('i','mole-blast-star'),el('i','mole-blast-smoke'));
 for(const [i,[x,y]] of [[-.83,-.32],[-.45,-.77],[.17,-.87],[.75,-.48],[.86,.22],[.45,.77],[-.26,.80],[-.78,.39]].entries()){
  const spark=el('i','mole-blast-spark');
  spark.style.setProperty('--dx',(x*280)+'%');spark.style.setProperty('--dy',(y*280)+'%');
  spark.style.setProperty('--tilt',(i*45)+'deg');effect.append(spark);
 }
 layer.append(effect);stage.append(layer);
}
function triggerMoleBlast(control){
 const stage=$('stage'),body=stage.querySelector('.game-body');
 if(!body){scheduleMole(430,retreatMole);return;}
 // The scene is cropped differently on desktop and phone; the FX are stage-relative.
 const bounds=stage.getBoundingClientRect(),spot=control.getBoundingClientRect();
 if(!bounds.width||!bounds.height){scheduleMole(430,retreatMole);return;}
 s.moleBlast={x:(spot.left+spot.width/2-bounds.left)/bounds.width*100,
  y:(spot.top+spot.height*.41-bounds.top)/bounds.height*100};
 control.disabled=true;
 control.setAttribute('aria-label','炸弹已爆开');
 say('炸弹爆开啦，稍等一下！','bad',false);
 paintMoleBlast(stage,body);
 scheduleMole(MOLE_BOMB_PAUSE,()=>{
  s.moleBlast=null;s.moleSlots=[];
  if(!s.running||s.ended)return;
  say('继续找目标。','',false);
  popMole();
 });
}
function showMoleWhack(control,event){
 const stage=$('stage'),view=stage.getBoundingClientRect(),b=control.getBoundingClientRect();
 if(!view.width||!view.height)return;
 const pointer=event?.detail>0&&event.clientX>=b.left&&event.clientX<=b.right&&event.clientY>=b.top&&event.clientY<=b.bottom;
 const x=((pointer?event.clientX:b.left+b.width*.5)-view.left)/view.width*100;
 const y=((pointer?event.clientY:b.top+b.height*.42)-view.top)/view.height*100;
 const fx=el('span','mole-whack');fx.setAttribute('aria-hidden','true');fx.style.left=x+'%';fx.style.top=y+'%';
 fx.style.setProperty('--whack-side',x>66?'-1':'1');
 const index=c.skin, grass=index===MOLE_GRASS_SKIN;
 fx.classList.add('mole-whack-toy');
 if(grass)fx.classList.add('mole-whack-grass');
 fx.dataset.hammerSkin=String(index);
 const toy=el('i','mole-whack-icon');
 if(grass)grassMoleArt(toy,[0,0,442,420]);
 else Object.assign(toy.style,{
  backgroundImage:'url("mole-hammer-skins.webp")',backgroundSize:'200% 200%',
  backgroundPosition:(index%2*100)+'% '+(Math.floor(index/2)*100)+'%'
 });
 const rays=ns('svg',{viewBox:'0 0 100 96',class:'mole-whack-impact',focusable:'false'});
 for(const d of ['M7 30 1 19 20 24Z','M16 19 12 5 30 16Z','M29 12 35 1 40 15Z'])
  rays.append(ns('path',{d,fill:'#ff9a18',stroke:'#fffdf2','stroke-width':2.6,'stroke-linejoin':'round'}));
 fx.append(rays,toy);stage.append(fx);after(()=>fx.remove(),340);
}
function tapMole(entry,control,event){
 if(s.ended||!s.running||s.moleBlast||entry.status||!s.moleSlots.includes(entry))return;
 const bomb=entry.item===MOLE_BOMB,right=m.answer.includes(entry.item),multi=m.answer.length>1,label=bomb?'炸弹':m.items[entry.item];
 if(right&&multi&&s.matched.has(entry.item))return;
 showMoleWhack(control,event);
 if(bomb){entry.status='miss';triggerMoleBlast(control);return;}
 entry.status=right?'hit':'miss';
 control.disabled=true;
 control.classList.add('mole-'+entry.status);
 const badge=el('span','mole-feedback',right?'✓':'×');badge.setAttribute('aria-hidden','true');control.append(badge);
 control.setAttribute('aria-label','出现 '+(bomb?'炸弹':label)+'，'+(right?'点对了':'不是目标'));
 if(right){
  s.hits++;
  if(multi)s.matched.add(entry.item);
  const stage=$('stage');updateProgress(stage.querySelector('.progress'));
  if(multi?s.matched.size===m.answer.length:s.hits>=c.count){
   s.running=false;cancelMole();finish(true,'点对了！目标都找齐啦。');
   stage.querySelectorAll('.mole-person').forEach(b=>b.disabled=true);showStageResult(stage);
  }else{
   say(multi?'点对了！继续找还没敲到的目标。':'点对了！继续找。','good');scheduleMole(360,retreatMole);
  }
 }else{
  say('点错了，这不是目标。再找找！','bad');
  scheduleMole(430,retreatMole);
 }
}
PLAY.flip=()=>{const x=mat('翻开两张卡片找对应项'),grid=el('div','cardGrid');grid.style.setProperty('--cols',m.pairs.length<3?'2':m.pairs.length>4?'5':'3');
 s.deck.forEach(i=>{const pair=Math.floor(i/2),match=s.matched.has(pair),seen=s.picked.includes(i),b=tile(match||seen?m.pairs[pair][i%2]:'✦',()=>{if(s.picked.length===2||s.picked.includes(i)||match)return;s.picked.push(i);if(s.picked.length===2){const pair2=Math.floor(s.picked[0]/2);if(pair2===pair){s.matched.add(pair);s.picked=[];if(s.matched.size===m.pairs.length)finish();else say('配成一对！','good');}else{say('不是同一组，记住它们的位置。','bad');after(()=>{s.picked=[];render()},820);}}render();},'card '+(match?'good':seen?'sel':'back'));b.disabled||=match;b.dataset.focus='flip-'+i;b.setAttribute('aria-label',seen||match?b.textContent:'翻开卡片 '+(s.deck.indexOf(i)+1));grid.append(b);});x.append(grid);return x;};
// All six drag games use viewport client coordinates. Keep the exact point
// that was grabbed (not the center) and use a separate, transparent overlay.
function endDrag(block){
 if(!dragger)return;
 const z=dragger;dragger=null;
 z.layer?.remove();z.b.classList.remove('drag-in-flight');z.target?.classList.remove('hot');
 if(z.b.hasPointerCapture?.(z.pid))try{z.b.releasePointerCapture(z.pid);}catch{}
 if(block)dragSuppressUntil=performance.now()+450;
}
function withDrag(b,i,move){
 b.classList.add('drag-item');b.dataset.focus='drag-'+i;b.draggable=false;
 b.addEventListener('dragstart',e=>e.preventDefault());
 b.addEventListener('pointerdown',e=>{
  if(s.ended||b.disabled||e.button!==0||dragger)return;
  const box=b.getBoundingClientRect();
  dragger={i,x:e.clientX,y:e.clientY,grabX:e.clientX-box.left,grabY:e.clientY-box.top,
   width:box.width,height:box.height,pid:e.pointerId,ghost:null,move,b,stage:b.closest('.stage')};
 });
 b.addEventListener('lostpointercapture',e=>{if(dragger?.b===b&&dragger.pid===e.pointerId)endDrag(true);});
 b.onclick=e=>{if(!s.ended&&!suppressDragClick(e))selected(i);};return b;
}
function suppressDragClick(e){return Boolean(e?.detail)&&performance.now()<dragSuppressUntil;}
document.addEventListener('pointerdown',()=>{if(!dragger)dragSuppressUntil=0;},true);
function freezeDragArt(source,clone){
 const styles=getComputedStyle(source);
 for(let i=0;i<styles.length;i++){const key=styles[i];clone.style.setProperty(key,styles.getPropertyValue(key));}
 clone.style.transition='none';clone.style.animation='none';clone.style.pointerEvents='none';
 clone.removeAttribute('id');clone.removeAttribute('data-focus');clone.removeAttribute('data-drop');
 for(let i=0;i<source.children.length;i++)freezeDragArt(source.children[i],clone.children[i]);
}
function startDrag(z){
 const ghost=z.b.cloneNode(true);freezeDragArt(z.b,ghost);
 ghost.className='drag-ghost';ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;
 Object.assign(ghost.style,{position:'absolute',inset:'auto',left:'0px',top:'0px',margin:'0',
  width:z.width+'px',height:z.height+'px',minWidth:'0',minHeight:'0',maxWidth:'none',
  maxHeight:'none',boxSizing:'border-box',transform:'none',translate:'none',scale:'none',rotate:'none',
  visibility:'visible',opacity:'1',zIndex:'auto'});
 const fullscreen=document.fullscreenElement;
 z.layer=el('div','drag-overlay'+(fullscreen?' in-fullscreen':''));
 z.layer.setAttribute('aria-hidden','true');z.layer.append(ghost);(fullscreen||document.body).append(z.layer);
 z.ghost=ghost;z.b.classList.add('drag-in-flight');
 try{z.b.setPointerCapture(z.pid);}catch{}
}
function feedGuide(z,pos){
 if(z.stage?.dataset.game!=='drag')return;
 const target=z.stage.querySelector('[data-guide-x][data-drop]:not(:disabled)');
 if(!target)return;
 if(!z.guide){
  z.guide=ns('svg',{class:'feed-guide','aria-hidden':'true',focusable:'false'});
  for(const cls of ['feed-guide-shadow','feed-guide-line','feed-guide-flow','feed-guide-tip']){
   z.guide.append(ns('path',{class:cls,pathLength:100}));
  }
  z.layer.prepend(z.guide);
 }
 const origin=z.layer.getBoundingClientRect(), box=target.getBoundingClientRect();
 const x=box.left-origin.left+box.width*Number(target.dataset.guideX);
 const y=box.top-origin.top+box.height*Number(target.dataset.guideY);
 const ox=pos.left+z.width/2, oy=pos.top+z.height/2;
 const dx=x-ox,dy=y-oy, distance=Math.hypot(dx,dy);
 // Keep the cue outside the dragged artwork. Hide it once the ghost is close.
 const gap=Math.max(16,Math.min(z.width,z.height)*.47);
 const hide=distance<gap+19||!z.stage.isConnected;
 z.guide.style.display=hide?'none':'';
 if(hide)return;
 const ux=dx/distance,uy=dy/distance;
 const sx=ox+ux*gap,sy=oy+uy*gap;
 const bend=Math.min(26,(distance-gap)*.18);
 const cx=(sx+x)/2+uy*bend,cy=(sy+y)/2-ux*bend;
 const path='M '+sx+' '+sy+' Q '+cx+' '+cy+' '+x+' '+y;
 for(let i=0;i<3;i++)z.guide.children[i].setAttribute('d',path);
 const angle=Math.atan2(y-cy,x-cx),size=12;
 const left=[x-size*Math.cos(angle-.55),y-size*Math.sin(angle-.55)];
 const right=[x-size*Math.cos(angle+.55),y-size*Math.sin(angle+.55)];
 z.guide.children[3].setAttribute('d','M '+left.join(' ')+' L '+x+' '+y+' L '+right.join(' '));
}
function dragPosition(z,x,y,origin){
 return {left:x-z.grabX-origin.left,top:y-z.grabY-origin.top};
}
function dropAt(z,x,y){
 const at=(px,py)=>document.elementFromPoint(px,py)?.closest('[data-drop]');
 const valid=node=>node&&node!==z.b&&!node.disabled&&z.stage?.contains(node);
 const direct=at(x,y);
 if(direct)return valid(direct)?direct:null;
 // In ordering, placing the visible card over an empty frame also works when
 // a corner was grabbed. Other games retain their original pointer rule.
 if(z.stage?.dataset.game!=='order')return null;
 const center=at(x-z.grabX+z.width/2,y-z.grabY+z.height/2);
 return valid(center)&&center.classList.contains('order-slot')?center:null;
}
document.addEventListener('pointermove',e=>{
 const z=dragger;if(!z||z.pid!==e.pointerId)return;
 if(!z.ghost&&Math.hypot(e.clientX-z.x,e.clientY-z.y)>6)startDrag(z);
 if(!z.ghost)return;
 const pos=dragPosition(z,e.clientX,e.clientY,z.layer.getBoundingClientRect());
 z.ghost.style.left=pos.left+'px';z.ghost.style.top=pos.top+'px';
 feedGuide(z,pos);
 const target=dropAt(z,e.clientX,e.clientY);
 if(target!==z.target){z.target?.classList.remove('hot');target?.classList.add('hot');z.target=target;}
});
document.addEventListener('pointerup',e=>{
 const z=dragger;if(!z||z.pid!==e.pointerId)return;
 const moved=Boolean(z.ghost)||(z.stage?.dataset.game==='order'&&Math.hypot(e.clientX-z.x,e.clientY-z.y)>6);
 const target=moved?dropAt(z,e.clientX,e.clientY):null;
 endDrag(moved);
 if(s.ended)return;
 if(target)z.move(z.i,Number(target.dataset.drop));
 else if(moved)say(d.id==='link'?'没有连到卡片，拖到另一张卡片上。':'没有放进目标位置，可以再拖一次。','notice');
});
document.addEventListener('pointercancel',e=>{if(dragger?.pid===e.pointerId)endDrag(false);});
document.addEventListener('fullscreenchange',()=>endDrag(true));
window.addEventListener('blur',()=>endDrag(false));
function drop(node,i,move){node.classList.add('drop');node.dataset.drop=i;node.dataset.focus='drop-'+i;node.onclick=e=>{if(!s.ended&&!suppressDragClick(e)&&s.selected!==null)move(s.selected,i);};return node;}
PLAY.drag=()=>{const x=mat('把对的物品送过去'),row=el('div','tokens');const move=(i,j)=>{if(j!==0)return;if(i===m.answer[0]){s.matched.add(i);finish();render();}else wrongGlow(i,'接收对象要的是另一件物品。');};
 const dest=drop(tile(m.items.at(-1),null,'big slot '+(s.win?'good':'')),0,move);dest.style.justifySelf='center';dest.setAttribute('aria-label','接收对象 '+m.items.at(-1));x.append(dest);
 m.items.slice(0,-1).forEach((v,i)=>row.append(withDrag(tile(v,null,s.selected===i?'sel':s.matched.has(i)?'good':s.glow===i?'bad':''),i,move)));x.append(row);return x;};
function sortPlay(){
 const x=mat('按事情发生的顺序放入编号格。'), row=el('div','tokens'),slots=el('div','slots');
 const move=(i,j)=>{if(s.placed[j]!==undefined||Object.values(s.placed).includes(i))return;if(i!==j){wrongGlow(i,'这个位置不对，再试一次。');return;}s.placed[j]=i;s.selected=null;s.glow=null;if(Object.keys(s.placed).length===m.items.length)finish();else say('放对了！','good');render();};
 for(const i of s.order){const put=Object.values(s.placed).includes(i),b=tile(m.items[i],null,put?'good':s.selected===i?'sel':s.glow===i?'bad':'');b.disabled||=put;row.append(withDrag(b,i,move));}
 m.items.forEach((_,j)=>{const k=s.placed[j],b=drop(tile(k===undefined?String(j+1):m.items[k],null,'slot '+(k!==undefined?'good':'')),j,move);b.disabled||=k!==undefined;b.setAttribute('aria-label',k===undefined?'空格 '+(j+1):'已放入 '+m.items[k]);slots.append(b);});x.append(row,slots);return x;
}
PLAY.order=sortPlay;
PLAY.group=()=>{const x=mat('每个类别可放多个物品'), row=el('div','tokens'),dest=el('div','slots'),items=m.pairs.flatMap(([_,str],j)=>fields(str).map(v=>({v,j})));
 const move=(i,j)=>{if(s.matched.has(i))return;if(items[i].j!==j){wrongGlow(i,'这个物品不属于这一类。');return;}s.matched.add(i);s.selected=null;s.glow=null;if(s.matched.size===items.length)finish();else say('归类正确！','good');render();};
 for(const i of s.order.length?s.order:(s.groupOrder??=ordered(items.length))){const v=items[i].v,b=tile(v,null,s.matched.has(i)?'good':s.selected===i?'sel':s.glow===i?'bad':'');b.disabled||=s.matched.has(i);row.append(withDrag(b,i,move));}
 m.pairs.forEach(([label],j)=>{const placed=[...s.matched].filter(i=>items[i].j===j).map(i=>items[i].v);dest.append(drop(tile(label+(placed.length?' '+placed.join(' '):''),null,'slot '+(placed.length?'good':'')),j,move));});x.append(row,dest);return x;};
function linkWrong(i,j){
 if(s.linkError||s.ended)return;
 s.selected=null;s.glow=null;s.linkError=new Set([i,j]);
 mistake('这两张不是一对，再找找。');render();
 after(()=>{s.linkError=null;render();},430);
}
PLAY.link=()=>{const x=mat('配对成功后会保留连线'),w=el('div','linkWrap'),left=el('div','col'),right=el('div','col'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');
 const move=(i,j)=>{if(s.matched.has(i)||s.matched.has(j))return;if(i!==j){wrongGlow(i,'左右不是一对，再找找。');return;}s.matched.add(i);s.selected=null;s.glow=null;if(s.matched.size===m.pairs.length)finish();else say('连对了！','good');render();};
 m.pairs.forEach(([a],i)=>{const b=tile(a,null,s.matched.has(i)?'good':s.selected===i?'sel':s.glow===i?'bad':'');b.dataset.l=i;b.disabled||=s.matched.has(i);left.append(withDrag(b,i,move));});
 for(const j of s.columns){const b=drop(tile(m.pairs[j][1],null,s.matched.has(j)?'good':''),j,move);b.dataset.r=j;b.disabled||=s.matched.has(j);right.append(b);}
 w.append(svg,left,right);x.append(w);return x;};
function drawLinks(){if($('stage').classList.contains('faithful'))return;const w=$('stage').querySelector('.linkWrap');if(!w)return;const svg=w.firstChild,b=w.getBoundingClientRect();svg.replaceChildren();svg.setAttribute('viewBox','0 0 '+b.width+' '+b.height);
 for(const i of s.matched){const a=w.querySelector('[data-l="'+i+'"]').getBoundingClientRect(),z=w.querySelector('[data-r="'+i+'"]').getBoundingClientRect(),line=document.createElementNS('http://www.w3.org/2000/svg','path'),x1=a.right-b.left,y1=a.top+a.height/2-b.top,x2=z.left-b.left,y2=z.top+z.height/2-b.top;
 line.setAttribute('d','M '+x1+' '+y1+' C '+(x1+25)+' '+y1+', '+(x2-25)+' '+y2+', '+x2+' '+y2);line.setAttribute('fill','none');line.setAttribute('stroke','#28a36d');line.setAttribute('stroke-width','4');svg.append(line);}
}
window.addEventListener('resize',drawLinks);
const PATHS={a:[[[100,207],[220,29]],[[220,29],[340,207]],[[152,134],[287,134]]],wave:[[[38,140],[91,82],[147,61],[203,100],[258,154],[317,176],[379,118]]],zig:[[[38,170],[110,64],[176,151],[245,45],[311,141],[379,59]]],triangle:[[[210,38],[100,191],[320,191],[210,38]]],quadrilateral:[[[143,54],[281,54],[326,184],[94,184],[143,54]]]};
function sample(vertices){const out=[vertices[0]];for(let i=1;i<vertices.length;i++){const a=vertices[i-1],b=vertices[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/9);for(let j=1;j<=steps;j++)out.push([a[0]+(b[0]-a[0])*j/steps,a[1]+(b[1]-a[1])*j/steps]);}return out;}
function ns(tag,props){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(props))n.setAttribute(k,v);return n;}
const pointstr=pts=>pts.map(p=>p.join(',')).join(' ');
PLAY.trace=()=>{
 const guide=s.guide,paths=guide?[[[72,156],[123,128],[180,107],[239,98],[298,105],[348,121]]]:PATHS[c.shape],current=paths[s.traceAt],x=mat(current?'笔画 '+(s.traceAt+1)+' / '+paths.length:'全部笔画已完成');x.classList.add('trace');
 const svg=ns('svg',{viewBox:'0 0 420 235','aria-label':'描画练习面板'});x.append(svg);
 paths.forEach((line,i)=>svg.append(ns('polyline',{points:pointstr(line),stroke:i<s.traceAt?'#68f0a8':'#a7c8ff','stroke-width':i<s.traceAt?'8':'6','stroke-dasharray':i<s.traceAt?'none':'9 9'})));
 if(!current||s.ended)return x;
 if(guide){svg.classList.add('scene-trace-svg');svg.setAttribute('aria-label','从绿点开始，沿着虚线画到黄色终点');}
 const start=current[0],last=current.at(-1),closed=start[0]===last[0]&&start[1]===last[1];
 svg.append(ns('circle',{cx:start[0],cy:start[1],r:10,fill:'#6af9ad'}));
 if(!closed)svg.append(ns('circle',{cx:last[0],cy:last[1],r:9,fill:'#ffe091'}));
 const ink=ns('polyline',{points:'',stroke:'#4ef2fc','stroke-width':'7'});svg.append(ink);
 const checkpoints=sample(current);let at=0,holding=null,inkPts=[],prior=null;
 const pos=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const z=p.matrixTransform(svg.getScreenCTM().inverse());return [z.x,z.y];};
 const near=(a,b,r)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=r;
 const accept=p=>{while(at<checkpoints.length&&near(p,checkpoints[at],Math.max(8,TRACE_TOLERANCE*.64)))at++;};
 let hand=null,ping=null;
 if(guide){
  ping=ns('circle',{cx:start[0],cy:start[1],r:15,class:'scene-trace-ping'});
  const handAt=ns('g',{transform:'translate('+start.join(' ')+')','aria-hidden':'true','pointer-events':'none'});
  const glide=ns('g',{class:'scene-trace-glide'}),icon=makeGuideHand();
  icon.classList.remove('bubble-guide-hand');icon.setAttribute('x','-18');icon.setAttribute('y','-4');icon.setAttribute('width','49');icon.setAttribute('height','60');
  hand=handAt;glide.append(icon);handAt.append(glide);svg.append(ping,handAt);
 }
 const cue=visible=>{if(hand){hand.style.display=ping.style.display=visible?'':'none';}};
 svg.onpointerdown=e=>{if(guide?.popping||holding!==null||e.button!==0)return;const p=pos(e);if(!near(p,start,TRACE_TOLERANCE)){say('从亮绿起点开始描画。',guide?'notice':'bad');return;}e.preventDefault();svg.setPointerCapture(e.pointerId);holding=e.pointerId;cue(false);inkPts=[p];prior=p;at=0;accept(p);ink.setAttribute('points',pointstr(inkPts));};
 svg.onpointermove=e=>{if(holding!==e.pointerId)return;const p=pos(e);for(const item of sample([prior,p]))accept(item);prior=p;inkPts.push(p);if(inkPts.length>1400)inkPts=inkPts.filter((_,i)=>i%2===0);ink.setAttribute('points',pointstr(inkPts));};
 svg.onpointerup=e=>{if(holding!==e.pointerId)return;holding=null;const p=pos(e);for(const item of sample([prior,p]))accept(item);if(guide){
  if(at===checkpoints.length&&near(p,last,TRACE_TOLERANCE)){
   ink.setAttribute('points',pointstr(current));ink.classList.add('scene-trace-complete');enterAfterGuide({delay:470});
  }else{ink.setAttribute('points','');cue(true);say('从绿点出发，画到黄色小点。','notice');}
  return;
 }if(at===checkpoints.length&&near(p,last,TRACE_TOLERANCE)){s.traceAt++;if(s.traceAt===paths.length)finish();else say('这一笔完成，请描下一笔。','good');}else mistake(closed?'沿着虚线描完一圈，回到绿色起点。':'沿着虚线，走到黄色终点。');render();};
 svg.onlostpointercapture=svg.onpointercancel=()=>{if(holding===null)return;holding=null;ink.setAttribute('points','');cue(true);say('描画已中断，请从起点重试。','notice');};return x;
};
const puzzleArt=['puzzle-map.svg','puzzle-orbit.svg'];
function puzzleLook(b,i,n){b.style.setProperty('--puzzle','url("'+siteAsset('assets/'+puzzleArt[layoutSkin()])+'")');b.style.backgroundSize=(n*100)+'% '+(n*100)+'%';b.style.backgroundPosition=(i%n)*100/(n-1)+'% '+Math.floor(i/n)*100/(n-1)+'%';}
PLAY.puzzle=()=>{const n=c.puzzleSize,N=n*n,order=s.puzzleOrder??=ordered(N),x=mat('拖动图片碎片，把整幅图拼回来。'),board=el('div','puzzleBoard'),row=el('div','tokens');board.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';board.style.gridTemplateRows=board.style.gridTemplateColumns;board.style.maxWidth=n===3?'230px':'205px';
 const move=(i,j)=>{if(s.matched.has(i)||s.matched.has(j))return;if(i!==j){wrongGlow(i,'看看颜色和图案边缘，再试一次。');return;}s.matched.add(i);s.selected=null;s.glow=null;if(s.matched.size===N)finish();else say('拼对一块！','good');render();};
 indices(N).forEach(i=>{const filled=s.matched.has(i),b=drop(tile(filled?'':'·',null,'slot puzzleSlot '+(filled?'filled good':'')),i,move);if(filled)puzzleLook(b,i,n);b.disabled||=filled;b.setAttribute('aria-label','拼图位置 '+(i+1)+(filled?' 已拼好':''));board.append(b);});
 order.forEach(i=>{if(s.matched.has(i))return;const b=tile('',null,'piece '+(s.selected===i?'sel':s.glow===i?'bad':''));puzzleLook(b,i,n);b.setAttribute('aria-label','拼图碎片 '+(order.indexOf(i)+1));row.append(withDrag(b,i,move));});x.append(board,row);return x;};
const norm=x=>x.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}]/gu,' ').trim().replace(/\s+/g,' ');
function assessVoice(text){if(s.ended)return;if(!text.trim()){say('先输入答案，再测试判定。','notice');return;}s.transcript=text;s.answer=text;const good=m.items.slice(1).some(v=>norm(v)===norm(text));if(good)finish(true,'答对了！答案匹配成功。');else mistake('答案不匹配，再试一次。');render();}
function mic(){
 const sr=window.SpeechRecognition||window.webkitSpeechRecognition,g=generation;
 if(s.rec){if(recognition){try{recognition.stop()}catch{}}else if(recording&&recording.state!=='inactive'){recording.stop();}return;}
 if(sr){try{
  const r=new sr();recognition=r;r.lang=c.language;r.continuous=false;r.interimResults=false;
  r.onresult=e=>{if(g===generation&&!s.ended){s.rec=false;assessVoice(e.results[0][0].transcript);}};
  r.onerror=()=>{if(g===generation&&!s.ended){s.rec=false;say('语音识别未能完成，可改用本地录音或文字测试。','notice');render();}};
  r.onend=()=>{if(g===generation){recognition=null;if(s.rec){s.rec=false;render();}}};
  r.start();s.rec=true;say('正在听，请说出答案。');render();return;
 }catch{recognition=null;}}
 localRecord();
}
async function localRecord(){
 const g=generation;
 if(s.rec){if(recording?.state==='recording')recording.stop();return;}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){say('浏览器没有可用录音功能，可用文字测试。','notice');return;}
 s.rec=true;say('等待麦克风许可。');render();
 try{
  const audio=await navigator.mediaDevices.getUserMedia({audio:true});if(g!==generation||s.ended){audio.getTracks().forEach(t=>t.stop());return;}stream=audio;
  const r=new MediaRecorder(audio),chunks=[];recording=r;r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  r.onstop=()=>{audio.getTracks().forEach(t=>t.stop());if(g!==generation||s.ended)return;if(recordingUrl)URL.revokeObjectURL(recordingUrl);recordingUrl=chunks.length?URL.createObjectURL(new Blob(chunks,{type:r.mimeType})):'';recording=null;s.rec=false;say(recordingUrl?'录音只可本地回放，不会判分。可输入文字测试。':'没有录到声音，可重试。');render();};
  r.start();say('正在本地录音。再次点录音按钮停止。');render();after(()=>{if(r.state==='recording')r.stop();},15000);
 }catch{if(g===generation){stream?.getTracks().forEach(t=>t.stop());stream=null;s.rec=false;say('麦克风不可用，可用文字测试。','notice');render();}}
}
PLAY.voice=()=>{const x=mat('听题，然后说出你的答案'),obj=el('div','tile big',m.items[0]),row=el('div','voiceControls'),sr=window.SpeechRecognition||window.webkitSpeechRecognition;obj.style.justifySelf='center';
 const micButton=button('primary',s.rec&&recognition?'停止识别':'🎙 语音作答',mic);micButton.disabled=s.ended||Boolean(s.rec&&!recognition);
 const recButton=button('minor',s.rec&&!recognition?'停止录音':'本地录音',localRecord);recButton.disabled=s.ended||Boolean(s.rec&&recognition);if(sr)row.append(micButton);row.append(recButton);
 const sim=el('input');sim.id='voiceSim';sim.placeholder='输入模拟识别文本';sim.setAttribute('aria-label','模拟识别文本');sim.maxLength=140;sim.value=s.answer;sim.disabled=s.ended;sim.oninput=()=>s.answer=sim.value;sim.onkeydown=e=>{if(e.key==='Enter')assessVoice(sim.value);};const check=button('minor','测试判定',()=>assessVoice(sim.value));check.disabled=s.ended;row.append(sim,check);x.append(obj,row);
 if(recordingUrl){const a=el('audio','voice-result');a.controls=true;a.src=recordingUrl;x.append(a);}
 if(s.transcript)x.append(el('p','help','识别 / 模拟文本：'+s.transcript));
 x.append(el('p','help',sr?'语音识别可能使用浏览器的在线服务；本地录音仅回放。':'当前浏览器未提供语音识别。可本地录音回放，或输入文字测试匹配。'));return x;};
if(!bubbleVoiceTrial){
$('total').textContent=CATALOG.length;
const mobileGames=$('mobile-games');
for(const game of CATALOG){
 const b=button('game-tab','',()=>pickGame(game.id)), icon=el('i','',game.icon);
 const badge=el('span','game-priority-badge'), option=el('option');
 b.dataset.game=game.id;icon.setAttribute('aria-hidden','true');option.value=game.id;
 showGamePriority(game,badge,option);
 b.append(icon,el('span','',game.name),badge);$('games').append(b);mobileGames.append(option);
 priorityMarkers.set(game.id,{badge,option});
}
window.addEventListener('hashchange',openGame);
mobileGames.onchange=()=>pickGame(mobileGames.value);
$('share-priorities').onclick=copyPriorityShareURL;
const configPanel=$('settings'),configWork=configPanel.parentElement;
let configFrame=0;
function sizeConfigPanel(){
 if(configFrame)return;
 configFrame=requestAnimationFrame(()=>{
  configFrame=0;
  if(!configPanel.getClientRects().length)return;
  const top=Math.max(12,configWork.getBoundingClientRect().top);
  configPanel.style.setProperty('--config-height',Math.floor(Math.max(208,window.innerHeight-top-12))+'px');
 });
}
window.addEventListener('scroll',sizeConfigPanel,{passive:true});
window.addEventListener('resize',sizeConfigPanel);
if(typeof ResizeObserver==='function'){
 const configObserver=new ResizeObserver(sizeConfigPanel);
 configObserver.observe(configWork);
}
sizeConfigPanel();
$('mobile-settings').onclick=()=>{
 const settings=$('settings'),button=$('mobile-settings'),expanded=settings.dataset.mobileOpen!=='true';
 settings.dataset.mobileOpen=String(expanded);button.setAttribute('aria-expanded',String(expanded));
 button.textContent=expanded?'收起配置':'展开配置';
 if(expanded&&settings.getBoundingClientRect().bottom>window.innerHeight)settings.scrollIntoView({block:'nearest'});
};
}
else $('bubble-trial-skin').onchange=openGame;
window.addEventListener('pagehide',()=>{stopQuestionPrompt();stopBubbleAnswerVoice();stopBubbleWrongSound();stopBubbleGuideVoice();stopBubbleIdleVoice();stopIO();});
window.addEventListener('pageshow',e=>{
 if(e.persisted&&s&&!s.guide&&!s.ended&&!questionVoice&&((d?.id==='mole'&&!s.running)||(d?.id==='bubble'&&!s.bubbleWave?.length)))readQuestionPrompt({automatic:true});
});
window.addEventListener('DOMContentLoaded',openGame,{once:true});

