'use strict';
const READING_IMAGE_LIMIT=235000;
const READING_BUILTINS=new Set(['scene','bear','rabbit','squirrel']);
const READING_RASTER=/^data:image\/(?:png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/]+={0,2}$/i;
const readingDefaults=()=>({
 material:{title:'小熊借雨伞',text:'放学时，外面下起了雨。小熊撑着一把红伞往家走，看到小兔站在树下，耳朵都淋湿了。小熊把红伞递给小兔，自己跑到了屋檐下。',image:'sample:scene',alt:'下着雨，小熊伸出手，小兔在红伞下握着伞柄。'},
 options:[
  {text:'小熊',image:'sample:bear',alt:'',speech:'小熊'},
  {text:'小兔',image:'sample:rabbit',alt:'',speech:'小兔'},
  {text:'小松鼠',image:'sample:squirrel',alt:'',speech:'小松鼠'}
 ],correct:1
});
function readingImageSource(value){
 if(!value)return '';
 if(value.startsWith('sample:')&&READING_BUILTINS.has(value.slice(7)))return value;
 if(value.length<=READING_IMAGE_LIMIT&&READING_RASTER.test(value))return value;
 if(value.length<=2000){
  try{const url=new URL(value);if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;}catch{}
 }
 throw Error('图片格式无效，请用「上传图片」重新添加。');
}

function readingAudioSource(raw){
 const value=typeof raw==='string'?raw.trim():'';
 if(!value)return '';
 if(value.startsWith('data:audio/'))return selectionMedia(value,'语音',true);
 if(value.length<=2000){
   try{const url=new URL(value);if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;}catch{}
 }
 throw Error('语音格式无效，请重新上传音频。');
}
let readingPlayback=null;
function stopReadingAudio(){
 const old=readingPlayback;
 readingPlayback=null;
 if(!old)return;
 old.button?.setAttribute('aria-pressed','false');
 if(old.audio){old.audio.pause();old.audio.removeAttribute('src');old.audio.load();}
 if(old.utterance)try{window.speechSynthesis?.cancel();}catch{}
}
function readingSpeechParts(speech){
 const chars=Array.from(speech),parts=[];
 for(let start=0;start<chars.length;){
  let end=Math.min(start+130,chars.length);
  if(end<chars.length){
   for(let i=end;i>start+58;i--){
    if(/[。！？；.!?;\n\s]/.test(chars[i-1])){end=i;break;}
   }
  }
  parts.push(chars.slice(start,end).join(''));start=end;
 }
 return parts;
}
function readingAudioPlay({audio='',speech='',parts},control){
 if(readingPlayback?.button===control){stopReadingAudio();return;}
 stopReadingAudio();
 try{window.speechSynthesis?.cancel();}catch{}
 const current={button:control};readingPlayback=current;
 const finish=()=>{if(readingPlayback!==current)return false;stopReadingAudio();return true;};
 const fail=()=>{if(finish())say('语音暂时无法播放。','notice',false);};
 control.setAttribute('aria-pressed','true');
 if(audio){
   try{
     const media=new Audio();current.audio=media;
     media.onended=finish;media.onerror=fail;media.src=audio;
     Promise.resolve(media.play()).catch(fail);
   }catch{fail();}
   return;
 }
 try{
   if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)throw Error();
   const queue=parts||[speech],lang=/[\u3400-\u9fff]/.test(speech)?'zh-CN':'en-US';let i=0;
   const next=()=>{
     if(readingPlayback!==current)return;
     if(i>=queue.length){finish();return;}
     try{
      const u=new SpeechSynthesisUtterance(queue[i++]);current.utterance=u;
      u.lang=lang;u.onend=()=>{if(current.utterance===u)next();};u.onerror=()=>{if(current.utterance===u)fail();};
      window.speechSynthesis.speak(u);
     }catch{fail();}
   };
   next();
 }catch{fail();}
}
function readingModel(value){
 const normalize=(row,name,limit)=>{
  const text=typeof row?.text==='string'?row.text.trim():'',alt=typeof row?.alt==='string'?row.alt.trim():'';
  if(text.length>limit||alt.length>140)throw Error(name+'：文字最多 '+limit+' 字，图片说明最多 140 字。');
  let image;try{image=readingImageSource(typeof row?.image==='string'?row.image.trim():'');}catch(err){throw Error(name+'：'+err.message);}
  if(!text&&!image)throw Error('请为'+name+'填写文字或添加图片。');
  return {text,image,alt:image?alt:''};
 };
 const material=normalize(value?.material,'阅读材料',1500);
 const title=typeof value?.material?.title==='string'?value.material.title.trim():'';
 if(title.length>80)throw Error('材料标题最多 80 字。');
 if(material.text)material.title=title;
 if(!Array.isArray(value?.options)||value.options.length<2||value.options.length>6)throw Error('请添加 2～6 个选项。');
 const items=Array.from(value.options,(row,i)=>{
   const label='选项 '+String.fromCharCode(65+i);
   const normalized=normalize(row,label,140);
   const speech=typeof row?.speech==='string'?row.speech.trim():'';
   if(speech.length>280)throw Error(label+'：朗读文字最多 280 字。');
   let audio;try{audio=readingAudioSource(row?.audio);}catch(err){throw Error(label+'：'+err.message);}
   return {...normalized,speech,audio};
 });
 const answer=value.correct;
 if(!Number.isInteger(answer)||answer<0||answer>=items.length)throw Error('请选择一个正确选项。');
 return {material,items,answer,layout:value.layout==='split'?'split':'stacked'};
}
const readingPictures=(()=>{
 const face=(kind,x,y,size=1)=>{
  const pal={bear:['#b97549','#f1c49e'],rabbit:['#f6e8f1','#e9a6bd'],squirrel:['#d47845','#f4b57a']}[kind];
  const [fur,inner]=pal;
  const ears={bear:'<circle cx="22" cy="24" r="16"/><circle cx="84" cy="24" r="16"/>',rabbit:'<ellipse cx="34" cy="24" rx="11" ry="24" transform="rotate(-11 34 24)"/><ellipse cx="73" cy="24" rx="11" ry="24" transform="rotate(11 73 24)"/>',squirrel:'<path d="M12 43 23 7 48 28ZM61 28 91 7 96 44Z"/>'}[kind];
  return `<g transform="translate(${x} ${y}) scale(${size})"><g fill="${fur}">${ears}<ellipse cx="53" cy="65" rx="48" ry="38"/></g><ellipse cx="53" cy="77" rx="24" ry="15" fill="${inner}"/><ellipse cx="53" cy="73" rx="5" ry="3.5" fill="#594146"/><g fill="#47323a"><circle cx="36" cy="60" r="4"/><circle cx="70" cy="60" r="4"/></g><path d="M48 81q5 6 10 0" fill="none" stroke="#66464b" stroke-width="2" stroke-linecap="round"/></g>`;
 };
 const svg=(w,h,body)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`);
 const rain=Array.from({length:19},(_,i)=>`<path d="M${(i*83+31)%600} ${(i*57+14)%177}l-7 15"/>`).join('');
 const scene=svg(600,310,`<rect width="600" height="310" fill="#d9eee9"/><path d="M0 211Q126 174 253 221T600 206V310H0Z" fill="#a7cdb7"/><path d="M0 264Q143 234 275 271T600 251V310H0Z" fill="#78a896"/><path d="M455 222l10-114 19-4 22 118Z" fill="#a48871"/><path d="M418 112c-41-29-15-81 20-85 4-26 63-36 84-9 46-9 65 37 47 69 16 23-14 52-55 43-20 19-77 16-96-18Z" fill="#6aa185"/><g fill="none" stroke="#f5fffc" stroke-width="4" opacity=".8" stroke-linecap="round">${rain}</g><ellipse cx="303" cy="284" rx="129" ry="12" fill="#5f928a" opacity=".38"/><path d="M184 276v-21q39-49 78 0v21Z" fill="#b97549"/><path d="M335 276v-19q36-42 76 0v19Z" fill="#f6e8f1"/>${face('bear',168,141,1.05)}${face('rabbit',324,139,1.02)}<path d="M237 250q21-8 41-3" stroke="#b97549" stroke-width="10" stroke-linecap="round"/><path transform="translate(104 0)" d="M270 251q-10 13-16 2v-8m16 6V116" fill="none" stroke="#5e4c49" stroke-width="5" stroke-linecap="round"/><path transform="translate(104 0)" d="M150 126Q174 66 269 64q87 5 116 62q-25-14-55 0q-33-14-61 0q-33-14-60 0q-32-14-59 0Z" fill="#e87f75"/><path transform="translate(104 0)" d="M209 126q8-44 60-62q47 21 61 62q-33-14-61 0q-33-14-60 0Z" fill="#f6a28b"/><path transform="translate(104 0)" d="M269 62v-9" stroke="#775052" stroke-width="4" stroke-linecap="round"/><circle cx="374" cy="249" r="6" fill="#f6e8f1"/>`);
 return {scene,...Object.fromEntries([['bear','#fae9d3'],['rabbit','#f3e4f5'],['squirrel','#e4efda']].map(([kind,bg])=>[kind,svg(140,112,`<rect width="140" height="112" rx="12" fill="${bg}"/>${face(kind,19,5,.96)}`)]))};
})();
function readingFigure(value,alt,watch=()=>{}){
 const image=el('img','reading-img');
 image.alt=alt;image.draggable=false;image.referrerPolicy='no-referrer';
 watch(image,value.startsWith('sample:')?readingPictures[value.slice(7)]:value);
 return image;
}
function readingUpload(file){
 return new Promise((resolve,reject)=>{
  if(!file||!/^image\/(png|jpeg|webp|gif|avif)$/i.test(file.type)||file.size>12000000){
   reject(Error('请选 JPG、PNG、WebP、GIF 或 AVIF 图片，不超过 12 MB。'));return;
  }
  const img=new Image(),url=URL.createObjectURL(file);
  img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('无法打开此图片。'));};
  img.onload=()=>{
   URL.revokeObjectURL(url);
   try{
    const canvas=el('canvas'),ctx=canvas.getContext('2d');let size=1200;
    while(size>=300){
     const scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight));
     canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
     ctx.drawImage(img,0,0,canvas.width,canvas.height);
     const data=canvas.toDataURL('image/webp',.82);
     if(data.length<=READING_IMAGE_LIMIT&&READING_RASTER.test(data)){resolve(data);return;}
     size=Math.floor(size*.72);
    }
    reject(Error('图片压缩后仍太大，请换一张较小的图。'));
   }catch{reject(Error('图片无法处理。'));}
  };
  img.src=url;
 });
}
function readingEditor(config,form){
 const seed=config.reading,rows=[];
 const section=(label,help)=>{
  const box=el('fieldset','teacher-section reading-editor');
  box.append(el('legend','',label),el('p','teacher-note',help));form.append(box);return box;
 };
 const layoutBox=section('版式','手机窄屏会自动把材料放在选项上方。');
 const layoutLabel=el('label','field'),layout=el('select');
 for(const [value,name] of [['stacked','上材料下选项'],['split','左材料右选项']]){
  const option=el('option','',name);option.value=value;layout.append(option);
 }
 layout.value=seed.layout==='split'?'split':'stacked';
 layoutLabel.append(el('span','','材料与选项布局'),layout);layoutBox.append(layoutLabel);
 const materialBox=section('阅读材料','文字和图片至少填写一种，也可以一起展示。');
 const optionsBox=section('作答选项','填写 2～6 个选项，可用纯文字、纯图片或图文。每项可配独立语音，再勾选一个正确答案。');
 const stack=el('div','teacher-list');
 const add=button('teacher-add','＋ 添加选项',()=>{appendOption({});rows.at(-1).card.querySelector('input')?.focus();});
 const initialCorrect=seed.correct;
 optionsBox.append(stack,add);
 function field(name,type,limit,v=''){
  const wrap=el('label','field'),input=el(type==='textarea'?'textarea':'input');
  if(type!=='textarea')input.type=type;
  if(limit)input.maxLength=limit;
  input.value=v;wrap.append(el('span','',name),input);return {wrap,input};
 }
 function mediaFields(box,value,material){
  const text=field(material?'材料文字':'选项文字',material?'textarea':'text',material?1500:140,value.text);
  if(material)text.input.rows=4;
  const alt=field('图片说明（供读屏，选填）','text',140,value.alt);
  alt.input.placeholder='补充图片独有的信息，无需重复文字';
  const title=material?field('材料标题（选填）','text',80,value.title):null;
  const speech=material?null:field('朗读文字（选填）','text',280,value.speech);
  let embedded=value.image||'',pending=false;
  let embeddedVoice=material?'':value.audio||'',voicePending=false;
  if(speech)speech.input.placeholder='没有录音时，可由浏览器朗读';
  const upload=el('input');upload.type='file';upload.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';
  const fileLabel=el('label','field reading-file');fileLabel.append(el('span','','上传图片'),upload);
  const note=el('p','teacher-note');note.setAttribute('role','status');
  function noteText(){note.textContent=embedded.startsWith('sample:')?'当前使用示例插图。':embedded?(embedded.startsWith('https://')?'已保留原图片，可上传替换。':'已添加本地图片。'):'';}
  const remove=button('minor','移除图片',()=>{embedded='';noteText();note.textContent='已移除图片。';});
  upload.onchange=async()=>{
   const file=upload.files[0];upload.value='';if(!file)return;
   pending=true;upload.disabled=true;remove.disabled=true;note.textContent='正在处理图片…';
   try{embedded=await readingUpload(file);noteText();}
   catch(err){note.textContent=err.message;}
   finally{pending=false;upload.disabled=false;remove.disabled=false;}
  };
  if(title)box.append(title.wrap);
  box.append(text.wrap,fileLabel,alt.wrap,remove,note);
  if(speech){
   const audition=button('minor','试听本选项',()=>{
    try{const audioValue=readingAudioSource(embeddedVoice),speechText=speech.input.value.trim();
      if(!audioValue&&!speechText){voiceStatus.textContent='请先上传音频或填写朗读文字。';return;}
      voiceStatus.textContent='';readingAudioPlay({audio:audioValue,speech:speechText},audition);
    }catch(err){voiceStatus.textContent=err.message;}
   });
   audition.setAttribute('aria-pressed','false');
   const voiceStatus=el('p','teacher-note');voiceStatus.setAttribute('role','status');
   const voiceFile=el('input');voiceFile.type='file';voiceFile.accept='audio/mpeg,audio/mp4,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg';
   const voiceLabel=el('label','field reading-file');voiceLabel.append(el('span','','上传短音频（最大 160 KB）'),voiceFile);
   const clearVoice=button('minor','移除录音',()=>{stopReadingAudio();embeddedVoice='';voiceStatus.textContent='已移除录音。';});
   if(embeddedVoice)voiceStatus.textContent=embeddedVoice.startsWith('https://')?'已保留原语音，可上传替换。':'已添加本地音频。';
   voiceFile.onchange=async()=>{
    const file=voiceFile.files[0];voiceFile.value='';if(!file)return;
    voicePending=true;voiceFile.disabled=true;clearVoice.disabled=true;audition.disabled=true;
    try{embeddedVoice=await selectionUploadAudio(file);voiceStatus.textContent='已添加本地音频。';}
    catch(err){voiceStatus.textContent=err.message;}
    finally{voicePending=false;voiceFile.disabled=false;clearVoice.disabled=false;audition.disabled=false;}
   };
   box.append(voiceLabel,clearVoice,speech.wrap,audition,voiceStatus);
  }
  noteText();
  return ()=>{if(pending||voicePending)throw Error('图片或语音还在处理，请稍后再应用。');return {text:text.input.value.trim(),image:embedded,alt:alt.input.value.trim(),...(title?{title:title.input.value.trim()}:{audio:embeddedVoice,speech:speech.input.value.trim()})};};
 }
 const readMaterial=mediaFields(materialBox,seed.material,true);
 function sync(){
  rows.forEach(({headline,radio,remove},i)=>{
   const letter=String.fromCharCode(65+i);headline.textContent='选项 '+letter;
   radio.setAttribute('aria-label','设为正确答案：选项 '+letter);
   remove.setAttribute('aria-label','移除选项 '+letter);remove.disabled=rows.length<=2;
  });add.disabled=rows.length>=6;
 }
 function appendOption(option,correct=false){
  const card=el('div','teacher-item reading-editor-option'),top=el('div','teacher-row-head'),headline=el('strong');
  const remove=button('teacher-small','移除',()=>{if(rows.length<=2)return;const index=rows.findIndex(row=>row.card===card);rows.splice(index,1);card.remove();sync();});
  top.append(headline,remove);card.append(top);
  const answer=el('label','teacher-answer'),radio=el('input');radio.type='radio';radio.name='reading-correct';radio.checked=correct;
  answer.append(radio,el('span','','正确答案'));
  const read=mediaFields(card,option,false);
  card.append(answer);stack.append(card);rows.push({card,headline,read,radio,remove});sync();
 }
 seed.options.forEach((option,i)=>appendOption(option,i===initialCorrect));
 return ()=>{
  const reading={layout:layout.value,material:readMaterial(),options:rows.map(r=>r.read()),correct:rows.findIndex(r=>r.radio.checked)};
  return {reading};
 };
}
PLAY.reading=()=>{
 const state=s,wrap=el('div','reading-board'),material=el('section','reading-material');
 wrap.dataset.layout=m.layout||'stacked';
 material.setAttribute('aria-label','阅读材料');
 const images=[],choices=[];
 const status=el('div','reading-media-status');
 status.setAttribute('role','status');
 status.hidden=true;
 const statusText=el('span');
 const retry=button('minor','重新加载图片',()=>images.filter(entry=>entry.state==='error').forEach(entry=>load(entry)));
 retry.hidden=true;status.append(statusText,retry);
 function check(){
   if(s!==state)return;
   const error=images.some(entry=>entry.state==='error');
   const pending=images.some(entry=>entry.state==='pending');
   const blocked=error||pending;
   wrap.dataset.media=error?'error':pending?'pending':'ready';
   for(const choice of choices)choice.disabled=state.ended||blocked;
   status.hidden=!blocked||state.ended;
   retry.hidden=!error;
   statusText.textContent=error?'图片未加载，暂不能作答。':pending?'正在加载题目图片…':'';
 }
 function load(entry){
   const {image,source}=entry;const attempt=++entry.attempt;
   entry.state='pending';image.removeAttribute('data-error');
   function complete(success){
     if(s!==state||entry.attempt!==attempt||entry.state!=='pending')return;
     entry.state=success?'ready':'error';
     if(!success)image.dataset.error='true';
     check();
   }
   image.onload=()=>complete(true);image.onerror=()=>complete(false);
   image.src=source;
   if(image.complete&&image.naturalWidth>0)complete(true);
   after(()=>{if(!wrap.isConnected)return;complete(false);},12000);
   check();
 }
 const watch=(image,source)=>{const entry={image,source,state:'pending',attempt:0};images.push(entry);load(entry);};
 const content=el('div','reading-material-content');
 if(m.material.image&&m.material.text)content.classList.add('with-text');
 if(m.material.image)content.append(readingFigure(m.material.image,m.material.alt||'阅读材料图片',watch));
 if(m.material.text){
   const copy=el('div','reading-copy');
   const head=el('div','reading-copy-head'), speech=m.material.text;
   if(m.material.title)head.append(el('h3','reading-material-title',m.material.title));
   const listen=button('reading-audio reading-material-audio','',()=>{
    if(s!==state)return;
    readingAudioPlay({speech,parts:readingSpeechParts(speech)},listen);
   });
   const icon=el('img');icon.src=siteAsset('assets/reading-select/speaker.svg');icon.alt='';icon.width=24;icon.height=24;
   const disk=el('span','reading-audio-disk');disk.append(icon);
   listen.append(disk,el('span','','朗读材料'));listen.type='button';
   listen.setAttribute('aria-pressed','false');listen.dataset.focus='reading-material-audio';
   head.append(listen);copy.append(head,el('p','reading-text',speech));content.append(copy);
 }
 material.append(content);wrap.append(material);
 const answers=el('section','reading-answers'),grid=el('div','reading-options');
 answers.setAttribute('aria-label','作答选项');
 answers.append(status,grid);
 s.order.forEach((index,visibleIndex)=>{
  const item=m.items[index],{text,image,alt}=item,letter=String.fromCharCode(65+visibleIndex);
  const cell=el('div','reading-option-card');
  const option=tile('',()=>{
   if(images.some(entry=>entry.state!=='ready'))return;
   stopReadingAudio();
   s.glow=null;s.readingChoice=index;
   if(index===m.answer){s.matched.add(index);finish(true,'答对了！');render();}
   else{
    s.glow=index;mistake(c.retry?'再看看材料，换一个答案试试。':'这个答案不对。');
    if(s.ended){render();return;}
    grid.querySelectorAll('.reading-option-card.bad').forEach(n=>n.classList.remove('bad'));
    cell.classList.add('bad');after(()=>cell.classList.remove('bad'),520);
   }
  },'reading-choice');
  if(s.matched.has(index)){option.classList.add('good');cell.classList.add('good');}
  else if(s.readingChoice===index&&s.ended){option.classList.add('bad');cell.classList.add('bad');}
  option.dataset.focus='reading-'+index;
  const hints=[text,image&&alt!==text?alt:''].filter(Boolean);
  option.setAttribute('aria-label','选项 '+letter+(hints.length?'：'+hints.join('，'):image?'：图片':''));
  const marker=el('span','reading-choice-letter',letter);marker.setAttribute('aria-hidden','true');option.append(marker);
  if(image)option.append(readingFigure(image,'',watch));
  if(text)option.append(el('span','reading-choice-text',text));
  if(image&&text)option.classList.add('with-image-text');
  choices.push(option);
  cell.append(option);
  if(item.audio||item.speech){
    const audio=button('reading-audio','',()=>readingAudioPlay(item,audio));
    const icon=el('img');icon.src=siteAsset('assets/reading-select/speaker.svg');icon.alt='';icon.width=24;icon.height=24;
    const disk=el('span','reading-audio-disk');disk.append(icon);
    audio.append(disk);audio.title='试听选项 '+letter;audio.setAttribute('aria-label',audio.title);
    audio.setAttribute('aria-pressed','false');audio.dataset.focus='reading-audio-'+index;
    cell.append(audio);
  }
  grid.append(cell);
 });
 wrap.append(answers);check();return wrap;
};
