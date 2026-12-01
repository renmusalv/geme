'use strict';
const READING_IMAGE_LIMIT=235000;
const READING_BUILTINS=new Set(['scene','bear','rabbit','squirrel']);
const READING_RASTER=/^data:image\/(?:png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/]+={0,2}$/i;
const readingDefaults=()=>({
 material:{text:'放学时，外面下起了雨。小熊撑着一把红伞往家走，看到小兔站在树下，耳朵都淋湿了。小熊把红伞递给小兔，自己跑到了屋檐下。',image:'sample:scene',alt:'下着雨，小熊伸出手，小兔在红伞下握着伞柄。'},
 options:[
  {text:'小熊',image:'sample:bear',alt:''},
  {text:'小兔',image:'sample:rabbit',alt:''},
  {text:'小松鼠',image:'sample:squirrel',alt:''}
 ],correct:1
});
function readingImageSource(value){
 if(!value)return '';
 if(value.startsWith('sample:')&&READING_BUILTINS.has(value.slice(7)))return value;
 if(value.length<=READING_IMAGE_LIMIT&&READING_RASTER.test(value))return value;
 if(value.length<=2000){
  try{const url=new URL(value);if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;}catch{}
 }
 throw Error('图片须为 HTTPS 链接，或通过「上传图片」添加。');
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
 if(!Array.isArray(value?.options)||value.options.length<2||value.options.length>6)throw Error('请添加 2～6 个选项。');
 const items=Array.from(value.options,(row,i)=>normalize(row,'选项 '+String.fromCharCode(65+i),140));
 const answer=value.correct;
 if(!Number.isInteger(answer)||answer<0||answer>=items.length)throw Error('请选择一个正确选项。');
 return {material,items,answer};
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
function readingFigure(value,alt){
 const image=el('img','reading-img');
 image.alt=alt;image.draggable=false;image.referrerPolicy='no-referrer';
 image.onerror=()=>{const msg=el('span','reading-img-error',alt?'图片未加载：'+alt:'图片未加载');image.replaceWith(msg);};
 image.src=value.startsWith('sample:')?readingPictures[value.slice(7)]:value;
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
    reject(Error('图片压缩后仍太大，请换一张，或使用图片链接。'));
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
 const materialBox=section('阅读材料','文字和图片至少填写一种，也可以一起展示。');
 const optionsBox=section('作答选项','填写 2～6 个选项，可用纯文字、纯图片或图文，并选定一个正确答案。');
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
  const image=field('图片链接（选填）','text',2000,/^https:\/\//i.test(value.image||'')?value.image:'');
  image.input.inputMode='url';image.input.placeholder='https://…';
  const alt=field('图片说明（供读屏，选填）','text',140,value.alt);
  let embedded=image.input.value?'':value.image||'',pending=false;
  const upload=el('input');upload.type='file';upload.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';
  const fileLabel=el('label','field reading-file');fileLabel.append(el('span','','上传图片'),upload);
  const note=el('p','teacher-note');note.setAttribute('role','status');
  function noteText(){note.textContent=embedded.startsWith('sample:')?'当前使用示例插图。':embedded?'已添加本地图片。':'';}
  const remove=button('minor','移除图片',()=>{embedded='';image.input.value='';noteText();note.textContent='已移除图片。';});
  image.input.oninput=()=>{embedded='';noteText();};
  upload.onchange=async()=>{
   const file=upload.files[0];upload.value='';if(!file)return;
   pending=true;upload.disabled=true;remove.disabled=true;image.input.disabled=true;note.textContent='正在处理图片…';
   try{embedded=await readingUpload(file);image.input.value='';noteText();}
   catch(err){note.textContent=err.message;}
   finally{pending=false;upload.disabled=false;remove.disabled=false;image.input.disabled=false;}
  };
  box.append(text.wrap,image.wrap,fileLabel,alt.wrap,remove,note);noteText();
  return ()=>{if(pending)throw Error('图片还在处理，请稍后再应用。');return {text:text.input.value.trim(),image:image.input.value.trim()||embedded,alt:alt.input.value.trim()};};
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
  const reading={material:readMaterial(),options:rows.map(r=>r.read()),correct:rows.findIndex(r=>r.radio.checked)};
  return {reading};
 };
}
PLAY.reading=()=>{
 const wrap=el('div','reading-board'),material=el('section','reading-material'),materialTitle=el('h3','','阅读材料');
 material.append(materialTitle);
 const content=el('div','reading-material-content');
 if(m.material.image&&m.material.text)content.classList.add('with-text');
 if(m.material.image)content.append(readingFigure(m.material.image,m.material.alt||'阅读材料图片'));
 if(m.material.text)content.append(el('p','reading-text',m.material.text));
 material.append(content);wrap.append(material);
 const answers=el('section','reading-answers'),answerTitle=el('h3','','选一个答案'),grid=el('div','reading-options');
 answers.append(answerTitle,grid);
 s.order.forEach((index,visibleIndex)=>{
  const {text,image,alt}=m.items[index],letter=String.fromCharCode(65+visibleIndex);
  const option=tile('',()=>{
   s.glow=null;s.readingChoice=index;
   if(index===m.answer){s.matched.add(index);finish(true,'答对了！');render();}
   else{
    s.glow=index;mistake(c.retry?'再看看材料，换一个答案试试。':'这个答案不对。');
    if(s.ended){render();return;}
    grid.querySelectorAll('.reading-choice.bad').forEach(n=>n.classList.remove('bad'));
    option.classList.add('bad');after(()=>option.classList.remove('bad'),520);
   }
  },'reading-choice '+(s.matched.has(index)?'good':s.readingChoice===index&&s.ended?'bad':''));
  option.dataset.focus='reading-'+index;
  option.setAttribute('aria-label','选项 '+letter+(text?'：'+text:alt?'：'+alt:''));
  const marker=el('span','reading-choice-letter',letter);marker.setAttribute('aria-hidden','true');option.append(marker);
  if(image)option.append(readingFigure(image,text?'':alt||'选项 '+letter+' 图片'));
  if(text)option.append(el('span','reading-choice-text',text));
  grid.append(option);
 });
 wrap.append(answers);return wrap;
};
