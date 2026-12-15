'use strict';

const SELECTION_ASSET_PREFIX='assets/reading-select/';
const SELECTION_PICTURE_ASSETS=Object.freeze({snack:'snack.png',forest:'forest.webp',island:'island.webp',space:'space.webp',skunk:'../choice-lab/skunk.webp',foxTiger:'../choice-lab/fox-tiger.webp',foxAlone:'../choice-lab/fox-alone.webp','old-scene':'','old-bear':'','old-rabbit':'','old-squirrel':''});
const SELECTION_AUDIO_ASSETS=Object.freeze({body:'body.mp3',yummy:'yummy.mp3',daddy:'daddy-smile.mp3',mummy:'mummy-smile.mp3',skunkPrompt:'../choice-lab/question.mp3',skunkA:'../choice-lab/option-a.mp3',skunkB:'../choice-lab/option-b.mp3',skunkMaterial:'../choice-lab/material.mp3',storyPrompt:'../choice-lab/q2.mp3',storyMaterial:'../choice-lab/q2-material.mp3',bear:'../choice-lab/bear.mp3',rabbit:'../choice-lab/rabbit.mp3',cat:'../choice-lab/cat.mp3',foxPrompt:'../choice-lab/q4.mp3',foxA:'../choice-lab/scene-a.mp3',foxB:'../choice-lab/scene-b.mp3'});
const SELECTION_IMAGE_MAX=235000, SELECTION_AUDIO_MAX=225000, SELECTION_TOTAL_MAX=1800000;
const SELECTION_IMAGE_DATA=/^data:image\/(?:png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/]+={0,2}$/i;
const SELECTION_AUDIO_DATA=/^data:audio\/(?:mpeg|mp4|wav|ogg);base64,[A-Za-z0-9+/]+={0,2}$/i;
const selectionAsset=file=>siteAsset(file.startsWith('../choice-lab/')?'assets/'+file.slice(3):SELECTION_ASSET_PREFIX+file);

const selectionExamples=[['skunk','看图读题 · 臭鼬'],['story','图文材料 · 小熊借伞'],['fox','无材料 · 看图选择'],['word','看图选词和音'],['sentence','听题选长句'],['scene','看场景图选择']];
function referenceChoice(id){
 const row=(text,audio,extra={})=>({text,audio:'sample:'+audio,...extra});
 const make=(prompt,promptAudio,explanation,detail)=>({prompt,skin:0,skinChoice:'platform',explanation,selection:{preset:id,layout:'auto',promptImage:'',promptAlt:'',promptAudio:'sample:'+promptAudio,promptSpeech:'',materialText:'',materialImage:'',materialAudio:'',correct:0,...detail}});
 if(id==='skunk')return make('臭鼬遇到危险时会做什么？','skunkPrompt','臭鼬遇到危险会翘起尾巴，用喷出的臭气赶走敌人。',{
  materialImage:'sample:skunk',materialAlt:'臭鼬翘起尾巴',materialSpeech:'臭鼬正在林子里散步。遇到危险时，它翘起尾巴，向敌人喷出臭气，把敌人赶走。',materialAudio:'sample:skunkMaterial',
  options:[row('向敌人喷出臭气','skunkA'),row('展示漂亮的尾巴','skunkB')]});
 if(id==='story')return make('小熊把伞借给了谁？','storyPrompt','小熊看到小兔淋湿了，就把自己的伞借给了小兔。',{
  materialImage:'sample:skunk',materialAlt:'臭鼬翘起尾巴',materialText:'放学时，外面下起了雨。小熊看到小兔站在树下，耳朵都淋湿了，就把伞递给了小兔，自己跑到了屋檐下躲雨。',materialAudio:'sample:storyMaterial',correct:1,
  options:[row('小熊','bear'),row('小兔','rabbit'),row('小猫','cat')]});
 if(id==='fox')return make('哪幅图讲的是狐假虎威？','foxPrompt','第一幅图里，狐狸走在老虎前面。狐狸借着老虎的威风吓跑了小动物。',{
  layout:'gallery',options:[{image:'sample:foxTiger',alt:'狐狸走在老虎前面',audio:'sample:foxA'},{image:'sample:foxAlone',alt:'狐狸独自在森林里',audio:'sample:foxB'}]});
}
function migrateReadingChoice(config){
 const data=config.reading,mat=data?.material;
 if(!mat||!Array.isArray(data.options))return selectionPreset('story');
 const image=v=>/^sample:(scene|bear|rabbit|squirrel)$/.test(v||'')?'sample:old-'+v.slice(7):v;
 const options=data.options.map(opt=>({...opt,image:image(opt.image)}));
 const previous=config.skinChoice;
 const skinChoice=previous==='b-forest'?'b-storybook':previous||(['b-storybook','b-island','b-space','b-mobile','b-tent'][config.skin]||'platform');
 return {...config,skinChoice,selection:{preset:'',layout:data.layout==='split'?'split':'stacked',materialText:mat.text?(mat.title?mat.title+'\n'+mat.text:mat.text):'',materialImage:image(mat.image),materialAlt:mat.alt,options,correct:data.correct}};
}

function selectionPreset(id){
 const reference=referenceChoice(id);if(reference)return reference;
 const make=(prompt,skin,explanation,details)=>({prompt,skin,explanation,selection:{preset:id,layout:'auto',promptImage:'',promptAlt:'',promptAudio:'',promptSpeech:'',...details,correct:1}});
 switch(id){
  case 'word':return make('看图选词和音。',0,'“yummy” 表示“美味的、好吃的”，适合形容图里的点心。',{
   promptImage:'sample:snack',promptAlt:'一碗点心',
   options:[{text:'body',audio:'sample:body',speech:'body'},{text:'yummy',audio:'sample:yummy',speech:'yummy'}]});
  case 'sentence':return make('听一听，选出正确表达的句子。',1,'听到的是 “Mummy has a smiling face.”，意思是“妈妈露出了笑容”。',{
   promptAudio:'sample:mummy',promptSpeech:'Mummy has a smiling face.',
   options:[{text:'Daddy has a smiling face.',audio:'sample:daddy',speech:'Daddy has a smiling face.'},{text:'Mummy has a smiling face.',audio:'sample:mummy',speech:'Mummy has a smiling face.'}]});
  case 'scene':return make('哪幅图是在海边？',1,'有沙滩、海浪和椰树的图是在海边。',{
   options:[{image:'sample:forest',alt:'绿草地、树林和冒险小兔'},{image:'sample:island',alt:'蓝色海浪、沙滩和椰树'}]});
  default:throw Error('请选择一个示例。');
 }
}
const selectionDefaults=()=>selectionPreset('skunk').selection;

function selectionString(v,name,limit){
 if(v==null)return '';
 if(typeof v!=='string'||v.trim().length>limit)throw Error(name+'最多 '+limit+' 字。');
 return v.trim();
}
function selectionMedia(v,name,isAudio=false){
 if(v==null||v==='')return '';
 if(typeof v!=='string')throw Error(name+'格式不正确。');
 const max=isAudio?SELECTION_AUDIO_MAX:SELECTION_IMAGE_MAX;
 const assets=isAudio?SELECTION_AUDIO_ASSETS:SELECTION_PICTURE_ASSETS;
 const data=isAudio?SELECTION_AUDIO_DATA:SELECTION_IMAGE_DATA;
 const sample=v.startsWith('sample:')&&Object.hasOwn(assets,v.slice(7));
 if(sample||v.length<=max&&data.test(v))return v;
 if(v.length<=2000){
  try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}
 }
 throw Error(name+'格式不支持，请重新上传。');
}
function selectionModel(raw){
 if(!raw||!Array.isArray(raw.options)||raw.options.length<2||raw.options.length>6)throw Error('请添加 2～6 个选项。');
 if(!Number.isInteger(raw.correct)||raw.correct<0||raw.correct>=raw.options.length)throw Error('请指定一个正确答案。');
 const promptImage=selectionMedia(raw.promptImage,'题干图片'),promptAlt=selectionString(raw.promptAlt,'题干图片说明',140);
 const promptAudio=selectionMedia(raw.promptAudio,'题干语音',true),promptSpeech=selectionString(raw.promptSpeech,'题干朗读文字',300);
 const materialImage=selectionMedia(raw.materialImage,'材料图片'),materialText=selectionString(raw.materialText,'材料文字',1600),materialAlt=selectionString(raw.materialAlt,'材料图片说明',140);
 const materialAudio=selectionMedia(raw.materialAudio,'材料语音',true),materialSpeech=selectionString(raw.materialSpeech,'材料朗读文字',1600);
 let mediaSize=promptImage.length+promptAudio.length+materialImage.length+materialAudio.length;
 const items=Array.from(raw.options,(entry,i)=>{
  const n='选项 '+String.fromCharCode(65+i)+' ';
  const text=selectionString(entry?.text,n+'文字',300),image=selectionMedia(entry?.image,n+'图片');
  if(!text&&!image)throw Error(n+'请填写文字或上传图片。');
  const audio=selectionMedia(entry?.audio,n+'语音',true);
  mediaSize+=image.length+audio.length;
  return {text,image,alt:selectionString(entry?.alt,n+'图片说明',140),audio,speech:selectionString(entry?.speech,n+'朗读文字',300)};
 });
 if(mediaSize>SELECTION_TOTAL_MAX)throw Error('本题图片和语音合计过大，请减少文件数量或换用较小的文件。');
 const inferred=items.every(x=>x.image&&!x.text)?'gallery':items.some(x=>x.text.length>16||x.text.includes('\n'))?'list':'compact';
 const layout=raw.layout==='split'?(promptImage||materialImage||materialText?'split':'list'):['gallery','list','compact','stacked'].includes(raw.layout)?raw.layout:inferred;
 return {items,answer:raw.correct,promptImage,promptAlt,promptAudio,promptSpeech,materialImage,materialText,materialAlt,materialAudio,materialSpeech,layout,preset:raw.preset};
}

function selectionSource(source,assets){
 if(assets===SELECTION_PICTURE_ASSETS&&source.startsWith('sample:old-'))return readingPictures[source.slice(11)];
 if(!source.startsWith('sample:'))return source;
 const file=assets[source.slice(7)];
 // Keep prerecorded demo speech on normal same-origin media URLs.
 if(assets===SELECTION_AUDIO_ASSETS&&file?.startsWith('../choice-lab/'))return siteAsset('choice-voice-'+file.split('/').pop());
 return selectionAsset(file);
}

// Use verified recordings for exact matches, including the editable story example.
const choiceVoiceKey=words=>String(words||'').normalize('NFKC').replace(/[\s，。！？；、,.!?;：:]/gu,'');
const choiceOfflineVoices=new Map([
 ['臭鼬遇到危险时会做什么？','question'],['小熊把伞借给了谁？','q2'],['哪幅图讲的是狐假虎威？','q4'],
 ['向敌人喷出臭气','option-a'],['展示漂亮的尾巴','option-b'],
 ['小熊','bear'],['小兔','rabbit'],['小猫','cat'],['小狗','dog'],
 ['放学时，外面下起了雨。小熊看到小兔站在树下，耳朵都淋湿了，就把伞借给了小兔，自己跑到了屋檐下躲雨。','story-custom'],
 ['放学时，外面下起了雨。小熊看到小兔站在树下，耳朵都淋湿了，就把伞递给了小兔，自己跑到了屋檐下躲雨。','q2-material']
].map(([text,file])=>[choiceVoiceKey(text),file]));
const choiceAnimalWords=new Map([['小狗','choice-option-dog-word.mp3'],['小兔','choice-option-rabbit-word.mp3']]);
// Older English presets populated the optional narration field with the same
// sentence as the label. Treat that preset duplicate as automatic, not as a
// custom script carried forward after a teacher changes the option.
const choiceAutofilledOptionSamples=new Set(['sample:body','sample:yummy','sample:daddy','sample:mummy']);
function selectionOptionOverride(item){
 const speech=item.speech||'';
 return speech&&choiceAutofilledOptionSamples.has(item.audio)&&choiceStockSpeech.get(item.audio)===speech?'':speech;
}
function selectionOptionNarration(item){
 return [item.audio,selectionOptionOverride(item)||item.text||item.alt||''];
}
const choiceStockSpeech=new Map();
for(const [id] of selectionExamples){
 const {prompt,selection:x}=selectionPreset(id);
 for(const [audio,words] of [[x.promptAudio,x.promptSpeech||prompt],[x.materialAudio,x.materialSpeech||x.materialText],...x.options.map(o=>[o.audio,o.speech||o.text||o.alt])]){
  if(audio?.startsWith('sample:')&&words)choiceStockSpeech.set(audio,words);
 }
}
function selectionVoiceSource(audio,words){
 if(audio?.startsWith('selection-recorded:'))return audio.slice('selection-recorded:'.length);
 if(audio&&!audio.startsWith('sample:'))return selectionSource(audio,SELECTION_AUDIO_ASSETS);
 const recorded=globalThis.labNarration?.(words);
 if(recorded)return recorded;
 if(audio&&choiceStockSpeech.get(audio)===words)return selectionSource(audio,SELECTION_AUDIO_ASSETS);
 const key=choiceVoiceKey(words),animal=choiceAnimalWords.get(key);
 if(animal)return animal;
 const known=choiceOfflineVoices.get(key);
 return known?'choice-voice-'+known+'.mp3':'';
}
function selectionSpeechVoice(utterance,words){
 utterance.lang=/[\u3400-\u9fff]/.test(words)?'zh-CN':'en-US';
 const target=utterance.lang.toLowerCase().split('-');
 const voices=window.speechSynthesis?.getVoices?.()||[];
 const locale=v=>v.lang.replace(/_/g,'-').toLowerCase();
 const local=voices.filter(v=>v.localService);
 const lang=[...local,...voices];
 const preferred=lang.find(v=>locale(v)===utterance.lang.toLowerCase())||lang.find(v=>locale(v).split('-')[0]===target[0]);
 if(preferred)utterance.voice=preferred;
}
function selectionSpeakerFrames(){
 const active=el('span','chick-speaker-active');
 active.setAttribute('aria-hidden','true');
 for(let i=0;i<3;i++)active.append(el('i','chick-speaker-frame'));
 return active;
}

const selectionReferenceIds=['skunk','story','fox'];
let selectionRun=null;
const choiceMotion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
function sourceChoicePreset(config){
 const seed=config?.selection,id=seed?.preset;
 if(!selectionReferenceIds.includes(id))return '';
 const stock=referenceChoice(id);
 if(config.prompt!==stock.prompt)return '';
 const oldFox='第一幅图里，狐狸走在老虎前面，借着老虎的威风吓跑了小动物。';
 if(config.explanation!==stock.explanation&&!(id==='fox'&&config.explanation===oldFox))return '';
 try{
  const a=selectionModel(seed),b=selectionModel(stock.selection);
  if(id==='story'&&a.materialImage==='sample:old-scene'&&a.materialAlt==='小熊把雨伞递给小兔'){
   a.materialImage=b.materialImage;a.materialAlt=b.materialAlt;
  }
  return seed.layout===stock.selection.layout&&JSON.stringify(a)===JSON.stringify(b)?id:'';
 }catch{return '';}
}
function setChoiceReferenceQuestion(id){
 const stock=referenceChoice(id);
 c={...c,prompt:stock.prompt,explanation:stock.explanation,selection:stock.selection,shuffle:false};
 if(selectionRun)selectionRun.config=c;
}
function prepSelectionRun(resume=false){
 if(d.id!=='selection'||isLearning()||skinPreviewParams.has('skinEmbed')){selectionRun=null;return;}
 if(resume&&selectionRun)return;
 const id=sourceChoicePreset(c);
 if(!id){selectionRun=null;return;}
 const index=selectionRun?.config===c?selectionRun.start:selectionReferenceIds.indexOf(id);
 selectionRun={start:index,index,completed:index,correct:new Set()};
 setChoiceReferenceQuestion(selectionReferenceIds[index]);
 globalThis.labFeedback?.resetBalance();
}
function stepReferenceChoice(){
 const run=s?.choiceRun;if(!run||run!==selectionRun||!s.ended)return;
 if(run.index+1<selectionReferenceIds.length){
  run.index++;setChoiceReferenceQuestion(selectionReferenceIds[run.index]);showEditor();reset(false,true);
  $('stage').querySelector('.selection-answer')?.focus({preventScroll:true});return;
 }
 globalThis.lessonUI?.clear();stopQuestion();
 const stage=$('stage');
 for(const child of stage.querySelectorAll('.game-body,.game-top,.in-game-hint')){child.hidden=true;child.inert=true;}
 const wrap=el('section','choice-lab-finish');wrap.setAttribute('aria-label','选择题完成');
 const card=el('div','choice-lab-finish-card'),title=el('h2','','全部答完啦！');
 title.tabIndex=-1;
 const again=button('','再玩一次',()=>{run.start=0;showEditor();reset();showEditor();});
 const back=button('choice-finish-back','返回合集',()=>{location.hash='';$('games').querySelector('[data-game="selection"]')?.focus({preventScroll:true});});
 card.append(title,el('p','','共完成 '+selectionReferenceIds.length+' 道题，答对 '+run.correct.size+' 道。'),again,back);wrap.append(card);stage.append(wrap);title.focus({preventScroll:true});
}
function stopChoiceNarration(){
 if(s?.choiceNarration)s.choiceNarration=null;
 stopSelectionAudio();
}
function choiceReferenceAudio(control,audio,words){
 if(s?.ended||s?.choiceLocked)return;
 if(s)s.choiceNarration=null;
 selectionPlayAudio(audio,words,control);
}
function advanceChoiceNarration(queue){
 if(queue.state!==s||s.choiceNarration!==queue||s.ended)return;
 while(queue.steps.length&&(!queue.steps[0][0]?.isConnected||queue.steps[0][0].hidden))queue.steps.shift();
 if(!queue.steps.length){s.choiceNarration=null;return;}
 const [control,audio,words]=queue.steps[0];
 queue.blocked=false;
 selectionPlayAudio(audio,words,control,()=>{},()=>{queue.steps.shift();advanceChoiceNarration(queue);},()=>{queue.blocked=true;});
}
function enterReferenceSelection(){
 const state=s,stage=$('stage'),board=stage.querySelector('.selection-board');
 const prompt=stage.querySelector('.prompt'),voice=stage.querySelector('.prompt-audio');
 if(choiceMotion()){board?.classList.add('choice-lab-enter');prompt?.classList.add('choice-lab-prompt-enter');}
 globalThis.labFeedback?.startTimer(state,()=>{
  if(s!==state||state.choiceLocked||state.ended)return;
  state.labTimeout=true;finishReferenceSelection(null);
 });
 const pause=choiceMotion()?(board?.dataset.hasMaterial?1100:360):0;
 const serial=selectionAudioRequest;
 after(()=>{
  if(s!==state||state.choiceLocked||state.ended||selectionAudioRequest!==serial)return;
  const steps=[];
  if(voice&&!voice.hidden)steps.push([voice,m.promptAudio,m.promptSpeech||c.prompt]);
  const speech=stage.querySelector('.selection-material-listen');
  if(speech)steps.push([speech,m.materialAudio,m.materialSpeech||m.materialText]);
  for(const index of state.order){
   const option=m.items[index],control=stage.querySelector('[data-focus="selection-listen-'+index+'"]');
   if(control)steps.push([control,...selectionOptionNarration(option)]);
  }
  const queue={state,steps,blocked:false};state.choiceNarration=queue;advanceChoiceNarration(queue);
 },pause);
}
const selectionAnswerSounds={};
let selectionAnswerSoundPlaying=null,selectionAnswerSoundCleanup=null;
function stopSelectionAnswerSound(){
 const audio=selectionAnswerSoundPlaying;selectionAnswerSoundPlaying=null;
 selectionAnswerSoundCleanup?.();selectionAnswerSoundCleanup=null;
 if(audio){audio.pause();audio.currentTime=0;}
}
function setupSelectionAnswerSounds(){
 if(typeof Audio!=='function'||selectionAnswerSounds.correct)return;
 for(const [outcome,filename] of [['correct','choice-correct.mp3'],['wrong','choice-wrong.mp3']]){
  const audio=new Audio(siteAsset(filename));audio.preload='auto';
  audio.addEventListener('ended',()=>{if(selectionAnswerSoundPlaying===audio)selectionAnswerSoundPlaying=null;});
  selectionAnswerSounds[outcome]=audio;
 }
}
function playSelectionAnswerSound(correct,onDone){
 setupSelectionAnswerSounds();stopSelectionAnswerSound();
 const audio=selectionAnswerSounds[correct?'correct':'wrong'];if(!audio){onDone?.();return;}
 selectionAnswerSoundPlaying=audio;
 if(!onDone){
  audio.play()?.catch(()=>{if(selectionAnswerSoundPlaying===audio)selectionAnswerSoundPlaying=null;});
  return;
 }
 let settled=false;
 const done=()=>{
  if(settled)return;
  settled=true;cleanup();if(selectionAnswerSoundCleanup===cleanup)selectionAnswerSoundCleanup=null;
  onDone();
 };
 const cleanup=()=>{settled=true;audio.removeEventListener('ended',done);audio.removeEventListener('error',done);};
 selectionAnswerSoundCleanup=cleanup;
 audio.addEventListener('ended',done,{once:true});audio.addEventListener('error',done,{once:true});
 // A rejected or stalled sound can't block the answer.
 after(done,Math.max(1100,Number.isFinite(audio.duration)?audio.duration*1000+350:0));
 try{audio.play()?.catch(done);}catch{done();}
}
function lockSelectionAnswer(state){
 state.choiceLocked=true;globalThis.labFeedback?.stopTimer();
 $('stage').querySelectorAll('.selection-answer,.prompt-audio').forEach(b=>b.disabled=true);
}
function selectedOptionVoice(index,card,correct,commit=null){
 const state=s;
 stopChoiceNarration();stopQuestionPrompt();stopSelectionAnswerSound();
 const [clip,words]=selectionOptionNarration(m.items[index]);
 const speaker=card?.querySelector('.selection-listen')||null;
 const epoch=generation;
 let visibleReady=!commit,soundReady=false,voiceDone=false;
 const live=()=>s===state&&generation===epoch&&!state.ended;
 const finish=()=>{if(visibleReady&&soundReady&&live())commit?.();};
 const onVoiceDone=()=>{
  if(voiceDone||!live())return;
  voiceDone=true;
  playSelectionAnswerSound(correct,commit?()=>{soundReady=true;finish();}:null);
 };
 if(clip||words){
  selectionPlayAudio(clip,words,speaker,()=>{},onVoiceDone,onVoiceDone);
  const serial=selectionAudioRequest;
  after(()=>{
   if(!voiceDone&&live()&&serial===selectionAudioRequest){stopSelectionAudio();onVoiceDone();}
  },Math.max(9000,Math.min(35000,4000+[...words].length*620)));
 }else onVoiceDone();
 return ()=>{visibleReady=true;finish();};
}
// Keep the stars in the foreground for an entire visual beat before the verdict.
const CHOICE_STARS_MS=720,CHOICE_STARS_STILL_MS=620;
function playChoiceStars(card){
 if(!card?.isConnected)return;
 const stage=$('stage'),bounds=stage.getBoundingClientRect();
 const target=(card.querySelector('.selection-answer')||card).getBoundingClientRect();
 const sx=bounds.width/stage.offsetWidth,sy=bounds.height/stage.offsetHeight;
 if(!sx||!sy||!target.width)return;
 const spark=el('span','choice-lab-sparks');
 const top=Math.max(34,(target.top-bounds.top)/sy-stage.clientTop-4);
 spark.style.left=((target.left-bounds.left)/sx-stage.clientLeft)+'px';
 spark.style.top=top+'px';
 spark.style.width=(target.width/sx)+'px';
 spark.setAttribute('aria-hidden','true');
 const ns='http://www.w3.org/2000/svg';
 for(let i=0;i<9;i++){
  const piece=el('i'),svg=document.createElementNS(ns,'svg'),shape=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 36 36');svg.setAttribute('focusable','false');
  shape.setAttribute('d','M18 2 22.6 12 33.5 13.4 25.6 21.1 27.4 32 18 27 8.6 32 10.4 21.1 2.5 13.4 13.4 12Z');
  svg.append(shape);piece.append(svg);spark.append(piece);
 }
 stage.append(spark);
 after(()=>spark.remove(),choiceMotion()?CHOICE_STARS_MS:CHOICE_STARS_STILL_MS);
}
// Match the reference's two beats: the card sinks into its base, then
// springs up as the correct state and its stars appear.
const CHOICE_CORRECT_PRESS_MS=333, CHOICE_SHRINK_BEAT_MS=CHOICE_STARS_MS;
function pressCorrectChoice(card){
 card.dataset.phase='press-correct';
 const target=card.querySelector('.selection-answer');
 const ripple=el('span','choice-lab-tap-ring');
 ripple.setAttribute('aria-hidden','true');
 const point=target.choiceTapPoint||[.58,.55];
 ripple.style.left=(point[0]*100)+'%';
 ripple.style.top=(point[1]*100)+'%';
 target.append(ripple);
 after(()=>ripple.remove(),CHOICE_CORRECT_PRESS_MS);
}
function revealCorrectChoice(card){
 if(!card)return;
 playChoiceStars(card);
 if(choiceMotion())card.dataset.phase='correct';
}
// Fit the material and answers together above the fixed feedback rail.
globalThis.fitSelectionVerdict=(stage,rail)=>{
 const board=stage.querySelector('.selection-board');
 if(!board||stage.dataset.game!=='selection')return;
 board.classList.add('choice-verdict-measure');
 const content=[...board.children].filter(el=>!el.hidden&&!el.classList.contains('selection-media-warning'));
 const measure=()=>{
  if(!board.isConnected||!rail.isConnected)return;
  const box=board.getBoundingClientRect();
  if(!box.height||!board.offsetHeight)return;
  const scaleNow=box.height/board.offsetHeight;
  const stageBox=stage.getBoundingClientRect();
  const stageScale=stageBox.height/stage.offsetHeight||1;
  const deckDepth=Math.max(1,...content.map(el=>(el.getBoundingClientRect().bottom-box.top)/scaleNow+board.scrollTop));
  const railTop=stageBox.top+(stage.clientTop+rail.offsetTop)*stageScale;
  const available=Math.max(1,(railTop-box.top)/stageScale-Math.max(8,stage.clientWidth*.014));
  const maxScale=matchMedia('(max-width:570px) and (orientation:portrait)').matches?.94:.88;
  const fit=Math.min(maxScale,Math.max(.64,available/deckDepth));
  const view=available/fit;
  board.style.setProperty('--choice-verdict-scale',String(fit));
  board.style.setProperty('--choice-verdict-view',view+'px');
  board.classList.add('choice-verdict-fit');
  if(deckDepth<=view+1)board.scrollTop=0;
 };
 measure();
 const observer=new ResizeObserver(measure);
 observer.observe(stage);for(const child of content)observer.observe(child);
 return ()=>{observer.disconnect();board.classList.remove('choice-verdict-fit','choice-verdict-measure');};
};
function finishReferenceSelection(index,card=null){
 const state=s,run=state.choiceRun;
 if(!run||state.choiceLocked||state.ended)return;
 lockSelectionAnswer(state);
 const correct=index===m.answer;
 state.selectionChoice=index;run.completed=run.index+1;
 if(correct)run.correct.add(run.index);
 updateProgress($('stage').querySelector('.progress'));
 const finishChoice=()=>{
  if(s!==state||state.ended)return;
  if(correct)state.matched.add(index);
  finish(correct,index===null?'答题超时':correct?'回答正确':'回答错误');
  state.hintUntil=0;render();
 };
 if(index===null){stopChoiceNarration();stopQuestionPrompt();finishChoice();return;}
 const doneWithMotion=selectedOptionVoice(index,card,correct,finishChoice);
 const showChoice=()=>{
  if(!card||s!==state||state.ended)return;
  card.dataset.selected=correct?'good':'bad';
  if(correct)revealCorrectChoice(card);else card.dataset.phase='wrong';
 };
 if(!card||!choiceMotion()){showChoice();if(card&&correct)after(doneWithMotion,CHOICE_STARS_STILL_MS);else doneWithMotion();return;}
 if(correct)pressCorrectChoice(card);else card.dataset.phase='press';
 after(()=>{
  showChoice();
  after(doneWithMotion,correct?CHOICE_SHRINK_BEAT_MS:300);
 },correct?CHOICE_CORRECT_PRESS_MS:260);
}

let selectionAudioRequest=0,selectionAudio=null,selectionSpeech=null,selectionTalkButton=null,selectionAutomatic=false,selectionVoiceWatch=0;
function setSelectionSpeaker(control,active=false,pending=false){
 if(!control)return;
 control.classList.toggle('playing',active);control.classList.toggle('is-playing',active);
 control.setAttribute('aria-pressed',String(active||pending));
 if(pending)control.setAttribute('aria-busy','true');else control.removeAttribute('aria-busy');
}
function stopSelectionAudio(){
 selectionAudioRequest++;clearTimeout(selectionVoiceWatch);selectionAutomatic=false;
 if(selectionAudio){const x=selectionAudio;selectionAudio=null;x.onplaying=x.onended=x.onerror=null;try{x.pause();x.removeAttribute('src');x.load();}catch{}}
 setSelectionSpeaker(selectionTalkButton);selectionTalkButton=null;
 if(selectionSpeech){const u=selectionSpeech;selectionSpeech=null;u.onstart=u.onend=u.onerror=null;window.speechSynthesis?.cancel();}
}
function selectionPlayAudio(audio,speech,control=null,report=msg=>say(msg,'notice'),onDone=null,onBlocked=null){
 // A second tap stops playback without submitting an answer.
 if(control&&selectionTalkButton===control&&!selectionAutomatic){stopSelectionAudio();return;}
 stopSelectionAudio();
 const serial=selectionAudioRequest;
 selectionTalkButton=control;selectionAutomatic=Boolean(onBlocked);
 setSelectionSpeaker(control,false,true);
 const sole=()=>serial===selectionAudioRequest;
 const playing=()=>{if(sole()){clearTimeout(selectionVoiceWatch);setSelectionSpeaker(control,true);}};
 const done=()=>{if(!sole())return;clearTimeout(selectionVoiceWatch);selectionAudio=null;selectionSpeech=null;selectionTalkButton=null;selectionAutomatic=false;setSelectionSpeaker(control);};
 const complete=()=>{if(!sole())return;done();onDone?.();};
 const fallback=()=>{
  if(!sole())return;
  if(!speech||!window.speechSynthesis||typeof SpeechSynthesisUtterance!=='function'){complete();report('语音暂时无法播放，请检查音频来源或设备的朗读设置。');return;}
  try{
   const u=new SpeechSynthesisUtterance(speech);
   selectionSpeechVoice(u,speech);
   u.rate=.94;selectionSpeech=u;
   u.onstart=playing;u.onend=complete;u.onerror=e=>{if(!sole())return;complete();if(e.error!=='interrupted'&&e.error!=='canceled')report('语音暂时无法播放，请检查设备音量和朗读设置。');};
   selectionVoiceWatch=setTimeout(()=>{if(!sole())return;stopSelectionAudio();onDone?.();report('语音暂时无法播放，请检查设备的朗读设置。');},4000);
   window.speechSynthesis.resume();window.speechSynthesis.speak(u);
  }catch{complete();report('语音暂时无法播放。');}
 };
 const file=selectionVoiceSource(audio,speech);
 if(!file){fallback();return;}
 let failed=false;
 try{
  const media=new Audio(file);
  const unavailable=error=>{if(!sole()||failed)return;failed=true;clearTimeout(selectionVoiceWatch);media.onplaying=media.onerror=media.onended=null;media.pause();selectionAudio=null;if(error?.name==='NotAllowedError'&&onBlocked){done();onBlocked();}else fallback();};
  media.preload='auto';
  media.onplaying=playing;media.onended=complete;media.onerror=unavailable;selectionAudio=media;
  selectionVoiceWatch=setTimeout(unavailable,4500);
  const started=media.play();started?.catch(unavailable);
 }catch{fallback();}
}
function selectionListenPrompt({automatic=false}={}){
 const custom=m.promptAudio||m.promptSpeech;
 const report=automatic?()=>say('没有自动播出，可点喇叭重听题干。','notice',false):undefined;
 selectionPlayAudio(m.promptAudio,m.promptSpeech||(custom?'':c.prompt),null,report);
}

function selectionUploadAudio(file){
 return new Promise((resolveUpload,reject)=>{
  if(!file||file.size===0||file.size>160000){reject(Error('请上传不超过 160 KB 的 MP3、M4A、WAV 或 OGG，较长录音可先剪短。'));return;}
  const ext=file.name?.split('.').at(-1)?.toLowerCase();
  const mime=({mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg'})[ext];
  if(!mime||file.type&&!/^(?:audio\/|application\/(?:ogg|octet-stream)$)/i.test(file.type)){reject(Error('音频格式不支持，请使用 MP3、M4A、WAV 或 OGG。'));return;}
  const reader=new FileReader();
  reader.onerror=()=>reject(Error('无法读取音频文件。'));
  reader.onload=()=>{const value=String(reader.result||'').replace(/^data:[^;]*;base64,/,'data:'+mime+';base64,');if(value.length>SELECTION_AUDIO_MAX||!SELECTION_AUDIO_DATA.test(value)){reject(Error('音频文件无法使用。'));return;}resolveUpload(value);};
  reader.readAsDataURL(file);
 });
}

function selectionEditor(config,form){
 const seed=config.selection,rows=[];
 const autoPictures=seed.options.every(item=>item.image&&!item.text);
 function section(title,help){
  const f=el('fieldset','teacher-section selection-editor');
  f.append(el('legend','',title));if(help)f.append(el('p','teacher-note',help));form.append(f);return f;
 }
 function field(title,val='',max=300,tag='input'){
  const wrap=el('label','field'),input=el(tag);
  if(tag==='input')input.type='text';
  if(tag==='textarea')input.rows=2;
  input.value=val??'';input.maxLength=max;
  wrap.append(el('span','',title),input);return {wrap,input};
 }
 function selectField(title,items,value){
  const wrap=el('label','field'),input=el('select');
  items.forEach(([id,name])=>{const entry=el('option','',name);entry.value=id;input.append(entry);});
  input.value=value;wrap.append(el('span','',title),input);return {wrap,input};
 }
 function mediaControls(parent,kind,seedSource,imageFallback=''){
  const audio=kind==='语音';
  let embedded=seedSource||'',pending=false;
  const file=el('input');file.type='file';file.accept=audio?'audio/mpeg,audio/mp4,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg':'image/png,image/jpeg,image/webp,image/gif,image/avif';
  const upload=el('label','field selection-file'),label=el('span');upload.append(label,file);
  const current=()=>embedded||imageFallback;
  const thumbnail=audio?null:el('img','selection-editor-thumb');
  if(thumbnail){thumbnail.alt='当前配置的图片';thumbnail.loading='lazy';thumbnail.width=152;thumbnail.height=88;thumbnail.style.objectFit='contain';thumbnail.style.maxWidth='100%';thumbnail.referrerPolicy='no-referrer';}
  const note=el('span','teacher-note selection-media-status');note.setAttribute('role','status');
  const remove=button('teacher-small',imageFallback?'恢复示例图':'移除'+kind,()=>{embedded='';sync();parent.dispatchEvent(new Event('selection-media-change',{bubbles:true}));});
  const action=el('div','selection-media-actions');
  action.append(remove,note);
  function sync(override){
   const value=current();
   const status=value.startsWith('sample:')?'当前使用示例'+kind+'。':embedded?'已配置'+kind+'。':'';
   label.textContent=audio?'上传短音频（最大 160 KB）':value?'上传图片替换':'上传图片';
   note.textContent=override??status;remove.disabled=pending||!embedded||embedded===imageFallback;
   if(thumbnail){thumbnail.hidden=!value;if(value)thumbnail.src=selectionSource(value,SELECTION_PICTURE_ASSETS);else thumbnail.removeAttribute('src');}
  }
  file.addEventListener('change',async()=>{
   const next=file.files[0];file.value='';if(!next)return;
   pending=true;file.disabled=true;sync('正在处理'+kind+'…');
   let error;
   try{embedded=await(audio?selectionUploadAudio(next):readingUpload(next));}
   catch(err){error=err.message;}
   finally{pending=false;file.disabled=false;sync(error);parent.dispatchEvent(new Event('selection-media-change',{bubbles:true}));}
  });
  if(thumbnail)parent.append(thumbnail);parent.append(upload,action);sync();
  return {configured:()=>Boolean(embedded),read:()=>{if(pending)throw Error(kind+'仍在处理，请稍后再应用。');return current();},note};
 }
 const presets=el('details','fieldset selection-editor selection-config-extra');
 presets.append(el('summary','','布局与示例'));
 const currentPreset=selectionExamples.some(([id])=>id===seed.preset)?seed.preset:'';
 const picker=selectField('示例题',[['','请选择示例'],...selectionExamples],currentPreset);picker.input.options[0].disabled=true;
 picker.input.id='selection-example';
 const replacement=el('div','selection-field-group');replacement.hidden=true;
 const replacementNotice=el('p','teacher-note');
 let targetPreset='';
 replacementNotice.setAttribute('role','status');
 function switchExample(){
  try{
   const next=selectionPreset(targetPreset);
   apply({...config,retry:form.elements.retry.value==='true',shuffle:form.elements.shuffle.value==='true',...next},'示例已切换，可以试玩。');
   document.getElementById('selection-example')?.focus({preventScroll:true});
  }catch(err){picker.input.value=currentPreset;replacement.hidden=true;setNotice(err.message,'error');}
 }
 const confirmSwitch=button('teacher-add','替换并试玩',switchExample);
 const cancelSwitch=button('teacher-small','保留当前题目',()=>{
  targetPreset='';picker.input.value=currentPreset;replacement.hidden=true;picker.input.focus({preventScroll:true});
 });
 const switchingActions=el('div','selection-media-actions');switchingActions.append(confirmSwitch,cancelSwitch);
 replacement.append(replacementNotice,switchingActions);
 const layout=selectField('选项布局',[['auto','根据内容自动选择'],['gallery','大图卡'],['list','纵排长文'],['compact','并排短选项'],['stacked','上材料下选项'],['split','左材料右选项']],seed.layout||'auto');
 function disclosure(label){
  const box=el('details','selection-extra'),head=el('summary','',label),body=el('div','selection-extra-body');
  box.append(head,body);return {box,head,body};
 }
 const layoutHint=el('p','teacher-note');
 presets.append(picker.wrap,replacement,layout.wrap,layoutHint);
 const prompt=el('div','selection-editor selection-prompt-settings');form.append(prompt);
 const essentialPrompt=el('div','selection-essential');
 const promptExtra=disclosure('题干配图与语音（选填）');
 const promptImageGroup=el('div','selection-field-group');
 const promptImage=mediaControls(promptImageGroup,'图片',seed.promptImage);
 const promptAlt=field('题干图片说明（供读屏）',seed.promptAlt,140);promptImageGroup.append(promptAlt.wrap);
 const promptAudioGroup=el('div','selection-field-group');
 const promptAudio=mediaControls(promptAudioGroup,'语音',seed.promptAudio);
 const promptSpeech=field('题干朗读文字（选填）',seed.promptSpeech);promptAudioGroup.append(promptSpeech.wrap);
 promptExtra.body.append(promptAudioGroup);prompt.append(essentialPrompt,promptExtra.box);
 const material=section('阅读材料','');
 const materialType=selectField('材料类型',[['none','不显示材料'],['image','仅图片'],['text','仅文字'],['both','图片和文字']],seed.materialImage?(seed.materialText?'both':'image'):seed.materialText?'text':'none');
 const materialImageGroup=el('div','selection-field-group'),materialImage=mediaControls(materialImageGroup,'图片',seed.materialImage,'sample:skunk'),materialAlt=field('图片说明（选填）',seed.materialAlt,140);
 materialImageGroup.append(materialAlt.wrap);
 const materialText=field('材料文字',seed.materialText,1600,'textarea');
 const materialVoice=disclosure('材料语音（选填）');
 const materialAudio=mediaControls(materialVoice.body,'语音',seed.materialAudio),materialSpeech=field('朗读文字（选填）',seed.materialSpeech,1600,'textarea');
 materialVoice.body.append(materialSpeech.wrap);
 material.append(materialType.wrap,materialImageGroup,materialText.wrap,materialVoice.box);
 function materialVisibility(){
  const type=materialType.input.value;
  materialImageGroup.hidden=!['image','both'].includes(type);materialText.wrap.hidden=!['text','both'].includes(type);materialVoice.box.hidden=type==='none';
 }
 materialType.input.onchange=materialVisibility;materialVisibility();
 const options=section('作答选项','勾选一个正确答案。');
 const stack=el('div','teacher-list');const add=button('teacher-add','＋ 添加选项',()=>{append({});rows.at(-1).primary.querySelector('textarea,input[type=file]')?.focus();});options.append(stack,add);
 const preview=button('teacher-small','试听题干语音',()=>{
  try{
   const sound=selectionMedia(promptAudio.read(),'题干语音',true);
   const text=promptSpeech.input.value.trim()||(!sound?form.elements.prompt?.value?.trim():'');
   if(!sound&&!text){promptAudio.note.textContent='还没有可试听的题干语音。';return;}
   selectionPlayAudio(sound,text,preview,msg=>{promptAudio.note.textContent=msg;});
  }catch(err){promptAudio.note.textContent=err.message;}
 });preview.setAttribute('aria-pressed','false');promptAudioGroup.append(preview);
 function sync(){
  rows.forEach((r,i)=>{
   const letter=String.fromCharCode(65+i);r.title.textContent='选项 '+letter;r.remove.disabled=rows.length<=2;
   r.remove.setAttribute('aria-label','移除选项 '+letter);r.radio.setAttribute('aria-label','设为正确答案：选项 '+letter);
  });add.disabled=rows.length>=6;
 }
 function append(entry={},correct=false){
  const card=el('div','teacher-item selection-editor-option'),head=el('div','teacher-row-head'),title=el('strong');
  const remove=button('teacher-small','移除',()=>{if(rows.length<=2)return;rows.splice(rows.findIndex(r=>r.card===card),1);card.remove();sync();});
  head.append(title,remove);card.append(head);
  const primary=el('div','selection-essential'),extra=disclosure('补充图片或语音');
  const content=field('选项文字',entry.text,300,'textarea');content.input.rows=1;
  const photo=el('div','selection-field-group'),image=mediaControls(photo,'图片',entry.image);
  const alt=field('图片说明（供读屏）',entry.alt,140);
  const voice=el('div','selection-field-group'),audio=mediaControls(voice,'语音',entry.audio);
  const speech=field('朗读文字（选填）',selectionOptionOverride(entry));speech.input.placeholder='不填就读选项文字；也可上传录音';voice.append(speech.wrap);
  const preview=button('teacher-small','试听此选项',()=>{
   try{
    const [sound,words]=selectionOptionNarration({audio:selectionMedia(audio.read(),'语音',true),speech:speech.input.value.trim(),text:content.input.value.trim(),alt:alt.input.value.trim()});
    if(!sound&&!words){audio.note.textContent='请先填写选项文字、朗读文字，或上传录音。';return;}
    selectionPlayAudio(sound,words,preview,msg=>{audio.note.textContent=msg;});
   }catch(err){audio.note.textContent=err.message;}
  });preview.setAttribute('aria-pressed','false');voice.append(preview);
  const answer=el('label','teacher-answer'),radio=el('input');radio.type='radio';radio.name='selection-correct';radio.checked=correct;
  answer.append(radio,el('span','','正确答案'));
  head.insertBefore(answer,remove);card.append(primary,extra.box);stack.append(card);
  rows.push({card,title,remove,radio,primary,extra,content,photo,alt,voice,image,audio,speech,read:()=>({text:content.input.value.trim(),image:image.read(),alt:alt.input.value.trim(),audio:audio.read(),speech:speech.input.value.trim()})});sync();updateLayout();
 }
 function updateLayout(){
  const mode=layout.input.value;
  const imageFirst=mode==='gallery'||(mode==='auto'&&autoPictures);
  const split=mode==='split';
  layoutHint.textContent=split?'材料或题干配图放左侧，选项放右侧。没有材料或图时改为纵排。':imageFirst?'每个选项先配置大图，文字和语音按需补充。':'先填选项和勾选答案，其他内容按需展开。';
  essentialPrompt.hidden=!split;
  if(split)essentialPrompt.append(promptImageGroup);else promptExtra.body.insertBefore(promptImageGroup,promptAudioGroup);

  for(const row of rows){
   const picture=imageFirst;row.pictureFirst=picture;
   row.primary.append(picture?row.photo:row.content.wrap);
   row.extra.body.append(picture?row.content.wrap:row.photo,row.alt.wrap,row.voice);

  }
  updateBadges();
 }
 function updateBadges(){
  const split=layout.input.value==='split';
  promptExtra.head.textContent=(split?'题干语音（选填）':'题干配图与语音（选填）')+((!split&&promptImage.configured())||promptAudio.configured()||promptSpeech.input.value.trim()?' · 已配置':'');
  for(const row of rows){
   const picture=row.pictureFirst;
   const extra=row.audio.configured()||row.speech.input.value.trim()||row.alt.input.value.trim()||(picture?row.content.input.value.trim():row.image.configured());
   row.extra.head.textContent=(picture?'补充文字、图片说明或语音':'补充图片或语音')+'（选填）'+(extra?' · 已配置':'');
  }
 }
 for(const group of [prompt,options]){group.addEventListener('input',updateBadges);group.addEventListener('selection-media-change',updateBadges);}
 layout.input.addEventListener('change',updateLayout);
 seed.options.forEach((entry,i)=>append(entry,i===seed.correct));
 updateLayout();
 const readSelection=()=>{
 const type=materialType.input.value;const im=['image','both'].includes(type)?materialImage.read():'';const txt=['text','both'].includes(type)?materialText.input.value.trim():'';
 if(type==='image'&&!im||type==='both'&&!im)throw Error('请上传材料图片。');
 if(type==='text'&&!txt||type==='both'&&!txt)throw Error('请填写材料文字。');
 return {preset:seed.preset,materialImage:im,materialText:txt,materialAlt:im?materialAlt.input.value.trim():'',materialAudio:type==='none'?'':materialAudio.read(),materialSpeech:type==='none'?'':materialSpeech.input.value.trim(),layout:layout.input.value,promptImage:promptImage.read(),promptAlt:promptAlt.input.value.trim(),promptAudio:promptAudio.read(),promptSpeech:promptSpeech.input.value.trim(),options:rows.map(r=>r.read()),correct:rows.findIndex(r=>r.radio.checked)};};
 function customized(){
  try{
   const stock=selectionPreset(currentPreset),draft=readSelection();
   const explanation=form.elements.explanation.value.trim();
   const standardExplanation=explanation===stock.explanation||(currentPreset==='word'&&explanation===d.explanation);
   return form.elements.prompt.value.trim()!==stock.prompt||c.skin!==stock.skin||!standardExplanation
    ||draft.layout!==stock.selection.layout||JSON.stringify(selectionModel({...draft,preset:currentPreset}))!==JSON.stringify(selectionModel(stock.selection));
  }catch{return true;}
 }
 picker.input.addEventListener('change',()=>{
  replacement.hidden=true;
  targetPreset=picker.input.value;
  if(targetPreset===currentPreset)return;
  if(customized()){
   replacementNotice.textContent='要切换到「'+picker.input.selectedOptions[0].textContent+'」吗？这会替换当前的题干、选项、解析、布局和场景。';
   picker.input.value=currentPreset;replacement.hidden=false;return;
  }
  switchExample();
 });
 form.append(presets);
 return ()=>({selection:readSelection()});
}

PLAY.selection=()=>{
 setupSelectionAnswerSounds();
 const state=s,model=m;
 const wrap=el('div','selection-board');wrap.dataset.layout=model.layout;wrap.dataset.options=String(s.order.length);
 wrap.style.setProperty('--choice-option-count',s.order.length);
 wrap.dataset.optionType=model.items.every(x=>x.image&&!x.text)?'image':'text';
 const images=[],answers=[];
 const status=el('div','selection-media-warning');status.hidden=true;
 const statusText=el('span');statusText.setAttribute('role','status');
 const retry=button('minor','重新加载图片',()=>images.filter(entry=>entry.state==='error').forEach(loadImage));
 status.append(statusText,retry);
 const blocked=()=>images.some(entry=>entry.state!=='ready');
 const refresh=()=>{
  if(s!==state)return;
  const waiting=images.some(entry=>entry.state==='pending'), failed=images.some(entry=>entry.state==='error');
  answers.forEach(x=>{x.disabled=state.ended||state.choiceLocked||waiting||failed;});
  status.hidden=state.ended||(!waiting&&!failed);retry.hidden=!failed;
  statusText.textContent=failed?'图片未加载，暂不能作答。':waiting?'正在加载题目图片…':'';
 };
 function loadImage(entry){
  const {source,desc,holder}=entry;
  const picture=el('img');picture.alt=desc;picture.draggable=false;picture.referrerPolicy='no-referrer';
  const attempt=++entry.attempt;entry.state='pending';holder.replaceChildren(picture);
  function complete(ok){
   if(s!==state||entry.attempt!==attempt||entry.state!=='pending')return;
   picture.onload=picture.onerror=null;entry.state=ok?'ready':'error';
   if(!ok)holder.replaceChildren(el('span','selection-image-error','图片未加载'));
   refresh();
  }
  picture.onload=()=>complete(true);picture.onerror=()=>complete(false);
  picture.src=source;
  if(picture.complete&&picture.naturalWidth>0)complete(true);
  if(entry.state==='pending')after(()=>{if(wrap.isConnected)complete(false);},12000);
  refresh();
 }
 const figure=(image,desc,kind)=>{
  const holder=el(kind==='prompt'?'div':'span','selection-picture '+kind);
  if(image.startsWith('sample:'))holder.dataset.stockImage='true';
  const entry={holder,source:selectionSource(image,SELECTION_PICTURE_ASSETS),desc,attempt:0,state:'pending'};
  images.push(entry);loadImage(entry);return holder;
 };
 if(model.materialImage||model.materialText){
  wrap.dataset.hasMaterial='true';
  wrap.dataset.material=model.materialImage?(model.materialText?'both':'image'):'text';
  const panel=el('section','selection-material');
  panel.setAttribute('aria-label','题目材料');
  if(layoutSkin()===0){
   const decor=el('div','choice-reference-panel-art');decor.setAttribute('aria-hidden','true');
   for(const piece of ['grid-v','grid-h','vent-left','vent-right','edge','trim-left','trim-right','marks'])decor.append(el('i','choice-reference-'+piece));
   panel.append(decor);
  }
  if(model.materialImage)panel.append(figure(model.materialImage,model.materialAlt||'材料图片','material'));
  if(model.materialText){
   const words=el('p','selection-material-text',model.materialText);words.tabIndex=0;panel.append(words);
  }
  const spoken=model.materialSpeech||model.materialText;
  if(model.materialAudio||spoken){
   const listen=button('selection-material-listen','',()=>{if(s===state&&!state.ended)choiceReferenceAudio(listen,model.materialAudio,spoken);});
   listen.dataset.clickSfx='off';listen.setAttribute('aria-label','朗读材料');listen.setAttribute('aria-pressed','false');listen.disabled=state.ended;
   const icon=el('img');icon.src=selectionAsset('../choice-lab/speaker.svg');icon.alt='';listen.append(icon,selectionSpeakerFrames());panel.append(listen);
  }
  wrap.append(panel);
 }else if(model.promptImage){
  wrap.dataset.promptPicture='true';
  const panel=el('div','selection-prompt-panel');
  if(model.promptImage==='sample:snack')panel.classList.add('selection-demo-snack');
  panel.append(figure(model.promptImage,model.promptAlt||'题干图片','prompt'));
  wrap.append(panel);
 }
 const list=el('div','selection-options');list.setAttribute('role','group');list.setAttribute('aria-label','作答选项');
 s.order.forEach((i,visibleIndex)=>{
  const item=model.items[i],letter=String.fromCharCode(65+visibleIndex);
  const card=el('div','selection-card');card.dataset.selected=state.matched.has(i)?'good':state.selectionChoice===i&&state.ended&&!state.choiceRun?'bad':'';
  if(item.image&&!item.text)card.classList.add('selection-image-only');
  if(item.image&&item.text)card.classList.add('selection-mixed');
  const answer=tile('',()=>{
   if(s!==state||blocked()||state.choiceLocked)return;
   if(state.choiceRun){finishReferenceSelection(i,card);return;}
   state.selectionChoice=i;
   const correct=i===model.answer;
   const showWrong=()=>{
    list.querySelectorAll('[data-selected="bad"]').forEach(elm=>{elm.dataset.selected='';});
    card.dataset.selected='bad';
   };
   if(correct||!c.retry){
    lockSelectionAnswer(state);
    const commit=()=>{
     if(s!==state||state.ended)return;
     if(correct){state.matched.add(i);finish(true,'答对了！');}
     else mistake('这个答案不对。');
     render();
    };
    const doneWithMotion=selectedOptionVoice(i,card,correct,commit);
    const showCorrect=()=>{card.dataset.selected='good';revealCorrectChoice(card);};
    if(!correct){showWrong();doneWithMotion();}
    else if(!choiceMotion()){showCorrect();after(doneWithMotion,CHOICE_STARS_STILL_MS);}
    else{
     pressCorrectChoice(card);
     after(()=>{
      if(s!==state||state.ended)return;
      showCorrect();after(doneWithMotion,CHOICE_SHRINK_BEAT_MS);
     },CHOICE_CORRECT_PRESS_MS);
    }
    return;
   }
   state.hadMistake=true;showWrong();selectedOptionVoice(i,card,false);
   const flash=state.selectionFlash=(state.selectionFlash||0)+1;
   after(()=>{if(state.selectionFlash===flash)card.dataset.selected='';},520);
  },'selection-answer');
  answer.dataset.focus='selection-'+i;answer.dataset.clickSfx='off'; 
  answer.addEventListener('click',e=>{
   if(!e.detail){answer.choiceTapPoint=null;return;}
   const rect=answer.getBoundingClientRect();
   const clamp=n=>Math.max(0,Math.min(1,n));
   answer.choiceTapPoint=[clamp((e.clientX-rect.left)/rect.width),clamp((e.clientY-rect.top)/rect.height)];
  },true);
  const label=item.text?(item.image&&item.alt&&item.alt!==item.text?item.text+'，'+item.alt:item.text):item.alt||'图片';
  answer.setAttribute('aria-label','选项 '+letter+'：'+label);
  const badge=el('span','selection-letter',letter);badge.setAttribute('aria-hidden','true');
  answer.append(badge);
  if(item.image)answer.append(figure(item.image,'','option'));
  if(item.text)answer.append(el('span','selection-label',item.text));
  answers.push(answer);card.append(answer);
  const [clip,spoken]=selectionOptionNarration(item);
  if(clip||spoken){
   const listen=button('selection-listen','',()=>{
    if(s!==state||state.ended)return;
    choiceReferenceAudio(listen,clip,spoken);
   });
   listen.dataset.clickSfx='off';listen.setAttribute('aria-pressed','false');listen.setAttribute('aria-label','试听选项 '+letter);listen.title='试听选项 '+letter;listen.dataset.focus='selection-listen-'+i;
   if(state.ended)listen.disabled=true;
   const circle=el('span','selection-listen-circle'),icon=el('img');
   icon.src=layoutSkin()===0?selectionAsset('../choice-lab/speaker.svg'):selectionAsset('speaker.svg');icon.alt='';icon.width=24;icon.height=24;circle.append(icon,selectionSpeakerFrames());listen.append(circle);card.append(listen);
  }
  list.append(card);
 });
 wrap.append(status,list);refresh();return wrap;
};
