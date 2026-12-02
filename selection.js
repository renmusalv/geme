'use strict';

const SELECTION_ASSET_PREFIX='assets/reading-select/';
const SELECTION_PICTURE_ASSETS=Object.freeze({snack:'snack.png',forest:'forest.webp',island:'island.webp',space:'space.webp'});
const SELECTION_AUDIO_ASSETS=Object.freeze({body:'body.mp3',yummy:'yummy.mp3',daddy:'daddy-smile.mp3',mummy:'mummy-smile.mp3'});
const SELECTION_IMAGE_MAX=235000, SELECTION_AUDIO_MAX=225000, SELECTION_TOTAL_MAX=1800000;
const SELECTION_IMAGE_DATA=/^data:image\/(?:png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/]+={0,2}$/i;
const SELECTION_AUDIO_DATA=/^data:audio\/(?:mpeg|mp4|wav|ogg);base64,[A-Za-z0-9+/]+={0,2}$/i;
const selectionAsset=file=>siteAsset(SELECTION_ASSET_PREFIX+file);
function selectionPreset(id){
 const make=(prompt,skin,explanation,details)=>({prompt,skin,explanation,selection:{preset:id,layout:'auto',promptImage:'',promptAlt:'',promptAudio:'',promptSpeech:'',...details,correct:1}});
 switch(id){
  case 'word':return make('看图选词和音。',0,'“yummy” 表示“美味的、好吃的”，适合形容图里的点心。',{
   promptImage:'sample:snack',promptAlt:'一碗点心',
   options:[{text:'body',audio:'sample:body',speech:'body'},{text:'yummy',audio:'sample:yummy',speech:'yummy'}]});
  case 'sentence':return make('听一听，选出正确表达的句子。',1,'听到的是 “Mummy has a smiling face.”，意思是“妈妈露出了笑容”。',{
   promptAudio:'sample:mummy',promptSpeech:'Mummy has a smiling face.',
   options:[{text:'Daddy has a smiling face.',audio:'sample:daddy',speech:'Daddy has a smiling face.'},{text:'Mummy has a smiling face.',audio:'sample:mummy',speech:'Mummy has a smiling face.'}]});
  case 'scene':return make('哪幅图是在海边？',2,'有沙滩、海浪和椰树的图是在海边。',{
   options:[{image:'sample:forest',alt:'绿草地、树林和冒险小兔'},{image:'sample:island',alt:'蓝色海浪、沙滩和椰树'}]});
  default:throw Error('请选择一个示例。');
 }
}
const selectionDefaults=()=>selectionPreset('word').selection;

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
 throw Error(name+'请使用 HTTPS 链接或上传支持的本地文件。');
}
function selectionModel(raw){
 if(!raw||!Array.isArray(raw.options)||raw.options.length<2||raw.options.length>6)throw Error('请添加 2～6 个选项。');
 if(!Number.isInteger(raw.correct)||raw.correct<0||raw.correct>=raw.options.length)throw Error('请指定一个正确答案。');
 const promptImage=selectionMedia(raw.promptImage,'题干图片'),promptAlt=selectionString(raw.promptAlt,'题干图片说明',140);
 const promptAudio=selectionMedia(raw.promptAudio,'题干语音',true),promptSpeech=selectionString(raw.promptSpeech,'题干朗读文字',300);
 let mediaSize=promptImage.length+promptAudio.length;
 const items=Array.from(raw.options,(entry,i)=>{
  const n='选项 '+String.fromCharCode(65+i)+' ';
  const text=selectionString(entry?.text,n+'文字',300),image=selectionMedia(entry?.image,n+'图片');
  if(!text&&!image)throw Error(n+'请填写文字或上传图片。');
  const audio=selectionMedia(entry?.audio,n+'语音',true);
  mediaSize+=image.length+audio.length;
  return {text,image,alt:selectionString(entry?.alt,n+'图片说明',140),audio,speech:selectionString(entry?.speech,n+'朗读文字',300)};
 });
 if(mediaSize>SELECTION_TOTAL_MAX)throw Error('本题图片和语音合计过大，请减少本地文件或改用 HTTPS 链接。');
 const inferred=items.every(x=>x.image&&!x.text)?'gallery':items.some(x=>x.text.length>16||x.text.includes('\n'))?'list':'compact';
 const layout=raw.layout==='split'?(promptImage?'split':'list'):['gallery','list','compact'].includes(raw.layout)?raw.layout:inferred;
 return {items,answer:raw.correct,promptImage,promptAlt,promptAudio,promptSpeech,layout,preset:raw.preset};
}

function selectionSource(source,assets){
 return source.startsWith('sample:')?selectionAsset(assets[source.slice(7)]):source;
}
let selectionAudioRequest=0,selectionAudio=null,selectionTalkButton=null;
function stopSelectionAudio(){
 selectionAudioRequest++;
 if(selectionAudio){const x=selectionAudio;selectionAudio=null;x.onended=null;x.onerror=null;try{x.pause();x.removeAttribute('src');x.load();}catch{}}
 if(selectionTalkButton){selectionTalkButton.classList.remove('is-playing');selectionTalkButton.removeAttribute('aria-busy');selectionTalkButton=null;}
 window.speechSynthesis?.cancel();
}
function selectionPlayAudio(audio,speech,control=null,report=msg=>say(msg,'notice')){
 // Stop a previously playing clip or utterance before starting a new one.
 stopSelectionAudio();
 const serial=selectionAudioRequest;
 selectionTalkButton=control;
 control?.classList.add('is-playing');control?.setAttribute('aria-busy','true');
 const sole=()=>serial===selectionAudioRequest;
 const done=()=>{if(!sole())return;selectionAudio=null;selectionTalkButton=null;control?.classList.remove('is-playing');control?.removeAttribute('aria-busy');};
 const fallback=()=>{
  if(!sole())return;
  if(!speech||!window.speechSynthesis||typeof SpeechSynthesisUtterance!=='function'){done();report('语音暂时无法播放，请检查音频来源或设备的朗读设置。');return;}
  try{
   const u=new SpeechSynthesisUtterance(speech);
   u.lang=/[\u3400-\u9fff]/.test(speech)?'zh-CN':'en-US';
   u.rate=.94;
   u.onend=done;u.onerror=e=>{if(!sole())return;done();if(e.error!=='interrupted'&&e.error!=='canceled')report('语音暂时无法播放，请检查设备音量和朗读设置。');};
   window.speechSynthesis.speak(u);
  }catch{done();report('语音暂时无法播放。');}
 };
 if(!audio){fallback();return;}
 let failed=false;
 try{
  const media=new Audio(selectionSource(audio,SELECTION_AUDIO_ASSETS));
  const unavailable=()=>{if(!sole()||failed)return;failed=true;media.pause();media.onerror=null;media.onended=null;selectionAudio=null;fallback();};
  media.preload='auto';
  media.onended=done;media.onerror=unavailable;selectionAudio=media;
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
  if(!file||file.size===0||file.size>160000){reject(Error('请上传不超过 160 KB 的 MP3、M4A、WAV 或 OGG；较长录音建议使用 HTTPS 链接。'));return;}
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
 function section(title,help){
  const f=el('fieldset','teacher-section selection-editor');
  f.append(el('legend','',title),el('p','teacher-note',help));form.append(f);return f;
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
 function mediaControls(parent,kind,seedSource){
  const audio=kind==='语音';
  const url=audio?field('语音 HTTPS 链接（选填）',/^https:\/\//i.test(seedSource||'')?seedSource:'',2000):null;
  if(url){url.input.placeholder='https://…';url.input.inputMode='url';}
  let embedded=url?.input.value?'':seedSource||'',pending=false;
  const file=el('input');file.type='file';file.accept=audio?'audio/mpeg,audio/mp4,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg':'image/png,image/jpeg,image/webp,image/gif,image/avif';
  const upload=el('label','field selection-file');upload.append(el('span','',audio?'上传短音频（最大 160 KB）':'上传图片'),file);
  const note=el('span','teacher-note selection-media-status');note.setAttribute('role','status');
  const remove=button('teacher-small','移除'+kind,()=>{embedded='';if(url)url.input.value='';sync();});
  const action=el('div','selection-media-actions');
  action.append(remove,note);
  function sync(override){
   const status=embedded.startsWith('sample:')?'当前使用示例'+kind+'。':embedded?(embedded.startsWith('https://')?'已保留原图片，可上传替换。':'已选本地'+kind+'。'):'';
   note.textContent=override??status;remove.disabled=pending||!embedded&&!url?.input.value.trim();
  }
  url?.input.addEventListener('input',()=>{embedded='';sync();});
  file.addEventListener('change',async()=>{
   const next=file.files[0];file.value='';if(!next)return;
   pending=true;file.disabled=true;if(url)url.input.disabled=true;sync('正在处理'+kind+'…');
   let error;
   try{embedded=await(audio?selectionUploadAudio(next):readingUpload(next));if(url)url.input.value='';}
   catch(err){error=err.message;}
   finally{pending=false;file.disabled=false;if(url)url.input.disabled=false;sync(error);}
  });
  if(url)parent.append(url.wrap);parent.append(upload,action);sync();
  return {read:()=>{if(pending)throw Error(kind+'仍在处理，请稍后再应用。');return url?.input.value.trim()||embedded;},note};
 }
 const presets=section('示例题与布局','换示例会替换当前题目和场景。示例可以继续编辑，换皮肤本身不会改变题目。');
 const picker=selectField('示例题',[['word','看图选词和音'],['sentence','听题选长句'],['scene','看场景图选择']],['word','sentence','scene'].includes(seed.preset)?seed.preset:'word');
 const loadPreset=button('teacher-add','载入并试玩',()=>{
  try{const next=selectionPreset(picker.input.value);apply({...config,...next},'示例已载入，可以试玩。');}
  catch(err){setNotice(err.message,'error');}
 });
 const layout=selectField('选项布局',[['auto','根据内容自动选择'],['gallery','大图卡'],['list','纵排长文'],['compact','并排短选项'],['split','左图右选项']],seed.layout||'auto');
 function disclosure(label){
  const box=el('details','selection-extra'),head=el('summary','',label),body=el('div','selection-extra-body');
  box.append(head,body);return {box,head,body};
 }
 const layoutHint=el('p','teacher-note');
 presets.append(picker.wrap,loadPreset,layout.wrap,layoutHint);
 const prompt=section('题干配图与语音','点右上角喇叭可听题干。未单独配语音时，由设备朗读。');
 const essentialPrompt=el('div','selection-essential');
 const promptExtra=disclosure('补充题干图片或语音');
 const promptImageGroup=el('div','selection-field-group');
 const promptImage=mediaControls(promptImageGroup,'图片',seed.promptImage);
 const promptAlt=field('题干图片说明（供读屏）',seed.promptAlt,140);promptImageGroup.append(promptAlt.wrap);
 const promptAudioGroup=el('div','selection-field-group');
 const promptAudio=mediaControls(promptAudioGroup,'语音',seed.promptAudio);
 const promptSpeech=field('题干朗读文字（选填）',seed.promptSpeech);promptAudioGroup.append(promptSpeech.wrap);
 promptExtra.body.append(promptAudioGroup);prompt.append(essentialPrompt,promptExtra.box);
 const options=section('作答选项','至少填 2 个选项，并勾选 1 个正确答案。');
 const stack=el('div','teacher-list');const add=button('teacher-add','＋ 添加选项',()=>{append({});rows.at(-1).primary.querySelector('textarea,input[type=file]')?.focus();});options.append(stack,add);
 const preview=button('teacher-small','试听题干语音',()=>{
  try{
   const sound=selectionMedia(promptAudio.read(),'题干语音',true);
   const text=promptSpeech.input.value.trim()||(!sound?form.elements.prompt?.value?.trim():'');
   if(!sound&&!text){promptAudio.note.textContent='还没有可试听的题干语音。';return;}
   selectionPlayAudio(sound,text,preview,msg=>{promptAudio.note.textContent=msg;});
  }catch(err){promptAudio.note.textContent=err.message;}
 });promptAudioGroup.append(preview);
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
  const content=field('选项文字',entry.text,300,'textarea');
  const photo=el('div','selection-field-group'),image=mediaControls(photo,'图片',entry.image);
  const alt=field('图片说明（供读屏）',entry.alt,140);
  const voice=el('div','selection-field-group'),audio=mediaControls(voice,'语音',entry.audio);
  const speech=field('朗读文字（选填）',entry.speech);speech.input.placeholder='填了才显示试听；也可以上传音频';voice.append(speech.wrap);
  const preview=button('teacher-small','试听此选项',()=>{
   try{
    const sound=selectionMedia(audio.read(),'语音',true);const words=speech.input.value.trim();
    if(!sound&&!words){audio.note.textContent='请先添加语音或朗读文字。';return;}
    selectionPlayAudio(sound,words,preview,msg=>{audio.note.textContent=msg;});
   }catch(err){audio.note.textContent=err.message;}
  });voice.append(preview);
  const answer=el('label','teacher-answer'),radio=el('input');radio.type='radio';radio.name='selection-correct';radio.checked=correct;
  answer.append(radio,el('span','','正确答案'));
  card.append(primary,answer,extra.box);stack.append(card);
  rows.push({card,title,remove,radio,primary,extra,content,photo,alt,voice,hadImage:!!entry.image,hadText:!!entry.text,hasExtra:!!(entry.audio||entry.speech||entry.alt),read:()=>({text:content.input.value.trim(),image:image.read(),alt:alt.input.value.trim(),audio:audio.read(),speech:speech.input.value.trim()})});sync();updateLayout();
 }
 function updateLayout(){
  const mode=layout.input.value;
  const imageFirst=mode==='gallery'||(mode==='auto'&&rows.length&&rows.every(r=>r.hadImage&&!r.hadText));
  const split=mode==='split';
  layoutHint.textContent=split?'上传题干图片，选项排在右侧。没有图时改为纵排。':imageFirst?'每个选项先配置大图，文字和语音按需补充。':'先填选项和勾选答案，其他内容按需展开。';
  essentialPrompt.hidden=!split;
  if(split)essentialPrompt.append(promptImageGroup);else promptExtra.body.insertBefore(promptImageGroup,promptAudioGroup);
  promptExtra.head.textContent=(split?'题干语音（选填）':'题干图片与语音（选填）')+((!split&&seed.promptImage)||seed.promptAudio||seed.promptSpeech?' · 已配置':'');
  for(const row of rows){
   const picture=imageFirst||(row.hadImage&&!row.hadText);
   row.primary.append(picture?row.photo:row.content.wrap);
   row.extra.body.append(picture?row.content.wrap:row.photo,row.alt.wrap,row.voice);
   row.extra.head.textContent=(picture?'补充文字、图片说明或语音':'补充图片或语音')+'（选填）'+(row.hasExtra||(picture?row.hadText:row.hadImage)?' · 已配置':'');
  }
 }
 layout.input.addEventListener('change',updateLayout);
 seed.options.forEach((entry,i)=>append(entry,i===seed.correct));
 updateLayout();
 return ()=>({selection:{preset:seed.preset,layout:layout.input.value,promptImage:promptImage.read(),promptAlt:promptAlt.input.value.trim(),promptAudio:promptAudio.read(),promptSpeech:promptSpeech.input.value.trim(),options:rows.map(r=>r.read()),correct:rows.findIndex(r=>r.radio.checked)}});
}

PLAY.selection=()=>{
 const state=s,model=m;
 const wrap=el('div','selection-board');wrap.dataset.layout=model.layout;wrap.dataset.options=String(s.order.length);
 const pending=new Set(),failures=new Set(),answers=[];
 const status=el('div','selection-media-warning');status.setAttribute('role','status');status.hidden=true;
 const refresh=()=>{
  const blocked=Boolean(pending.size||failures.size);
  answers.forEach(x=>{x.disabled=state.ended||blocked;});
  status.hidden=!failures.size;
  if(failures.size)status.textContent='有图片暂未加载，暂不能作答。可点「重玩」重试。';
 };
 const figure=(image,desc,kind)=>{
  const holder=el(kind==='prompt'?'div':'span','selection-picture '+kind),picture=el('img');
  picture.alt=desc;picture.draggable=false;picture.referrerPolicy='no-referrer';
  if(image.startsWith('sample:'))holder.dataset.stockImage='true';
  pending.add(picture);
  const load=()=>{pending.delete(picture);refresh();};
  const fail=()=>{pending.delete(picture);failures.add(picture);holder.replaceChildren(el('span','selection-image-error','图片未加载'));refresh();};
  picture.addEventListener('load',load,{once:true});
  picture.addEventListener('error',fail,{once:true});
  picture.src=selectionSource(image,SELECTION_PICTURE_ASSETS);holder.append(picture);
  if(picture.complete&&picture.naturalWidth>0)load();
  return holder;
 };
 if(model.promptImage){
  wrap.dataset.promptPicture='true';
  const panel=el('div','selection-prompt-panel');
  if(model.promptImage==='sample:snack')panel.classList.add('selection-demo-snack');
  panel.append(figure(model.promptImage,model.promptAlt||'题干图片','prompt'));
  wrap.append(panel);
 }
 const list=el('div','selection-options');list.setAttribute('role','group');list.setAttribute('aria-label','作答选项');
 s.order.forEach((i,visibleIndex)=>{
  const item=model.items[i],letter=String.fromCharCode(65+visibleIndex);
  const card=el('div','selection-card');card.dataset.selected=state.matched.has(i)?'good':state.selectionChoice===i&&state.ended?'bad':'';
  if(item.image&&!item.text)card.classList.add('selection-image-only');
  if(item.image&&item.text)card.classList.add('selection-mixed');
  const answer=tile('',()=>{
   if(s!==state||pending.size||failures.size)return;
   stopSelectionAudio();
   state.selectionChoice=i;
   if(i===model.answer){state.matched.add(i);finish(true,'答对了！');render();return;}
   mistake(c.retry?'再试试，选另一个答案。':'这个答案不对。');
   if(state.ended){render();return;}
   list.querySelectorAll('[data-selected="bad"]').forEach(elm=>{elm.dataset.selected='';});
   card.dataset.selected='bad';
   const wrong=i;after(()=>{if(state.selectionChoice===wrong){card.dataset.selected='';}},520);
  },'selection-answer');
  answer.dataset.focus='selection-'+i;
  const label=item.text?(item.image&&item.alt&&item.alt!==item.text?item.text+'，'+item.alt:item.text):item.alt||'图片';
  answer.setAttribute('aria-label','选项 '+letter+'：'+label);
  const badge=el('span','selection-letter',letter);badge.setAttribute('aria-hidden','true');
  answer.append(badge);
  if(item.image)answer.append(figure(item.image,'','option'));
  if(item.text)answer.append(el('span','selection-label',item.text));
  answers.push(answer);card.append(answer);
  if(item.audio||item.speech){
   const listen=button('selection-listen','',()=>{
    if(s!==state||state.ended)return;
    selectionPlayAudio(item.audio,item.speech,listen);
   });
   listen.setAttribute('aria-label','试听选项 '+letter);listen.title='试听选项 '+letter;listen.dataset.focus='selection-listen-'+i;
   if(state.ended)listen.disabled=true;
   const circle=el('span','selection-listen-circle'),icon=el('img');
   icon.src=selectionAsset('speaker.svg');icon.alt='';icon.width=24;icon.height=24;circle.append(icon);listen.append(circle);card.append(listen);
  }
  list.append(card);
 });
 wrap.append(list,status);refresh();return wrap;
};
