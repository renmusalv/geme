'use strict';
const FIND_PROFESSION_ART=Object.freeze({
 firefighter:['消防员','find-firefighter.webp'], police:['警察','find-police.webp'], doctor:['医生','find-doctor.webp']
});
const FIND_PROFESSION_IMAGES=Object.freeze({street:'find-profession-street.webp'});
const findProfessionDefaults=()=>({
 background:'street',
 roles:[
  {name:'消防员',art:'firefighter',correct:true},
  {name:'警察',art:'police',correct:false},
  {name:'医生',art:'doctor',correct:false}
 ]
});
function findProfessionImage(value,presets){
 if(typeof value==='string'&&(Object.hasOwn(presets,value)||(value.length<=READING_IMAGE_LIMIT&&READING_RASTER.test(value))))return value;
 return '';
}
const findRoleSource=art=>FIND_PROFESSION_ART[art]?.[1]??art;
const findBackdrop=config=>FIND_PROFESSION_IMAGES[config.findScene.background]??config.findScene.background;

function findProfessionModel(draft){
 if(!draft||!Array.isArray(draft.roles)||draft.roles.length<2||draft.roles.length>6)throw Error('请配置 2～6 个职业。');
 const background=findProfessionImage(draft.background,FIND_PROFESSION_IMAGES);
 if(!background)throw Error('请选择示例街景或直接上传场景背景。');
 const roles=Array.from(draft.roles,(entry,i)=>{
  const name=typeof entry?.name==='string'?entry.name.trim():'';
  if(!name||[...name].length>18)throw Error('请填写第 '+(i+1)+' 个职业的名称（最多 18 个字）。');
  const art=findProfessionImage(entry.art,FIND_PROFESSION_ART);
  if(!art)throw Error('请给「'+name+'」选一张职业插图或上传图片。');
  return {name,art,correct:entry.correct===true};
 });
 const answer=roles.flatMap((r,i)=>r.correct?[i]:[]);
 if(!answer.length||answer.length===roles.length)throw Error('请至少勾选一个正确目标，并保留一个未勾选的干扰项。');
 if(new Set(roles.map(r=>r.name.normalize('NFKC').toLowerCase())).size!==roles.length)throw Error('职业名称不能重复。');
 if(new Set(roles.map(r=>r.art)).size!==roles.length)throw Error('每个职业请使用不同的插图，方便孩子区分。');
 return {background,roles,items:roles.map(r=>r.name),answer};
}

function findProfessionEditor(config,form){
 const seed=config.findScene, box=el('fieldset','teacher-section find-author');
 box.append(el('legend','','场景与职业'),el('p','teacher-note','背景和职业都随这道题保存；直接点场景中的人物作答。'));form.append(box);
 let pending=0;
 function assetEditor({title,presets,value,resolve,help}){
  const wrap=el('div','find-asset'), choices=el('select'), file=el('input');
  const label=el('label','field'),upload=el('label','field'),preview=el('img','find-config-image');
  const note=el('p','teacher-note');note.setAttribute('role','status');
  let image=value;
  for(const [id,name] of [['','请选择插图'],...Object.entries(presets),['uploaded','已上传的图片']]){
   const option=el('option','',name);option.value=id;choices.append(option);
  }
  choices.options[choices.options.length-1].disabled=true;
  file.type='file';file.accept='image/png,image/jpeg,image/webp,image/gif,image/avif';
  label.append(el('span','',title),choices);upload.append(el('span','','或上传图片'),file);
  preview.alt='';preview.onerror=()=>{preview.hidden=true;};
  function sync(){choices.value=!image?'':Object.hasOwn(presets,image)?image:'uploaded';preview.hidden=!image;if(image)preview.src=resolve(image);else preview.removeAttribute('src');}
  choices.onchange=()=>{image=choices.value;note.textContent='';sync();};
  file.onchange=async()=>{const f=file.files[0];file.value='';if(!f)return;
   pending++;choices.disabled=file.disabled=true;note.textContent='正在处理图片…';
   try{image=await readingUpload(f);note.textContent='已添加图片。';sync();}
   catch(e){note.textContent=e.message;}
   finally{pending--;choices.disabled=file.disabled=false;}
  };
  wrap.append(label,upload);if(help)wrap.append(el('p','teacher-note',help));wrap.append(preview,note);sync();
  return {wrap,value:()=>image};
 }
 const bg=assetEditor({title:'场景背景',presets:{street:'示例街景'},value:seed.background,resolve:v=>FIND_PROFESSION_IMAGES[v]??v,help:'建议上传 16:9 横图。人物可在下方单独配置，不用画在背景上。'});
 const stack=el('div','teacher-list');
 const rows=[];
 const add=button('teacher-add','＋ 添加职业',()=>appendRole({name:'',art:'',correct:false},true));
 box.append(bg.wrap,el('h3','find-config-title','场景中的职业'),el('p','teacher-note','勾选要找的人物，可勾选多个。人物会根据数量自动排布。'),stack,add);
 function sync(){
  add.disabled=rows.length>=6;
  rows.forEach(({title,remove,name,correct},i)=>{
   title.textContent='职业 '+(i+1);remove.disabled=rows.length<=2;
   remove.setAttribute('aria-label','移除职业 '+(i+1));name.setAttribute('aria-label','职业 '+(i+1)+' 名称');correct.setAttribute('aria-label','职业 '+(i+1)+' 设为正确目标');
  });
 }
 function appendRole(role,focus=false){
  const row=el('div','teacher-card'), head=el('div','find-row-head'),title=el('strong');
  const remove=button('minor','移除',()=>{const i=rows.findIndex(v=>v.row===row);if(rows.length>2&&i>=0){rows.splice(i,1);row.remove();sync();add.focus({preventScroll:true});}});
  head.append(title,remove);
  const label=el('label','field'),name=el('input');name.type='text';name.maxLength=18;name.value=role.name;name.autocomplete='off';label.append(el('span','','职业名称'),name);
  const art=assetEditor({title:'人物插图',presets:Object.fromEntries(Object.entries(FIND_PROFESSION_ART).map(([k,v])=>[k,v[0]])),value:role.art,resolve:findRoleSource});
  const flag=el('label','teacher-answer'),correct=el('input');correct.type='checkbox';correct.checked=role.correct;flag.append(correct,el('span','','正确目标'));
  const update=()=>row.classList.toggle('teacher-selected',correct.checked);correct.onchange=update;update();
  row.append(head,label,art.wrap,flag);stack.append(row);rows.push({row,title,remove,name,correct,art});sync();if(focus)name.focus();
 }
 seed.roles.forEach(role=>appendRole(role));
 return ()=>{
  if(pending)throw Error('图片还在处理，请稍等再应用。');
  const value=findProfessionModel({background:bg.value(),roles:rows.map(r=>({name:r.name.value,art:r.art.value(),correct:r.correct.checked}))});
  return {findScene:{background:value.background,roles:value.roles},items:value.items.join('\n'),answers:value.answer.map(i=>i+1).join(',')};
 };
}

// Only the scenery reacts here; the profession controls keep their own feedback.
function pulseFindScenery(event){
 const view=event.currentTarget;
 if(event.target!==view||event.button!==0||event.detail===0)return;
 const rect=view.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 const pulse=el('span','find-tap-pulse');
 pulse.setAttribute('aria-hidden','true');
 Object.assign(pulse.style,{left:100*(event.clientX-rect.left)/rect.width+'%',top:100*(event.clientY-rect.top)/rect.height+'%'});
 while(view.childElementCount&&view.querySelectorAll('.find-tap-pulse').length>=8)view.querySelector('.find-tap-pulse').remove();
 view.append(pulse);
 const cleanup=setTimeout(()=>pulse.remove(),500);
 pulse.addEventListener('animationend',()=>{clearTimeout(cleanup);pulse.remove();},{once:true});
}

function playFindProfessions(){
 const view=scene('find-professions');
 view.addEventListener('click',pulseFindScenery);
 const rows=m.roles.length<=3?[m.roles.length]:[Math.ceil(m.roles.length/2),Math.floor(m.roles.length/2)];
 let index=0;
 rows.forEach((number,row)=>{
  const width=rows.length===1?Math.min(86,290/number):76;
  const gap=rows.length===1?(number===2?111:99):99;
  const y=rows.length===1?69:37+row*84,h=rows.length===1?125:78;
  for(let col=0;col<number;col++){
   const i=index++,r=m.roles[i],known=s.matched.has(i),wrong=s.glow===i;
   const target=rectButton(view,r.name,()=>oneOf(i),centered(number,col,200,gap,width,y,h),'find-role'+(wrong?' find-role-wrong':'')+(known?' find-role-found':''));
   target.dataset.focus='object-'+i;target.setAttribute('aria-label',r.name);
   const img=el('img','find-person-picture');img.alt='';img.draggable=false;
   img.onerror=()=>{img.hidden=true;target.querySelector('.find-role-fallback').hidden=false;};
   img.src=findRoleSource(r.art);
   const fallback=el('span','find-role-fallback',r.name);fallback.hidden=true;
   target.replaceChildren(img,fallback);
   if(known){target.setAttribute('aria-label',r.name+'，已找到');target.append(el('span','find-check','✓'));}
   target.disabled=known||s.ended;
  }
 });
 return view;
}
