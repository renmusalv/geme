'use strict';
(() => {
const api=globalThis.skinAdminStore, games=globalThis.CATALOG;
const $=id=>document.getElementById(id), q=(a,b)=>a.querySelector(b);
const tag=(t,c,s)=>{const n=document.createElement(t);if(c)n.className=c;if(s)n.textContent=s;return n;};
const button=(text,cls,on)=>{const n=tag('button',cls,text);n.type='button';n.onclick=on;return n;};
const labels={draft:'草稿',active:'已发布',inactive:'已停用'};
const thumbs={
 bubble:['assets/bubble-clean-space.webp','bubble-cloud-footing.webp','bubble-scene-snow.webp','bubble-camp-tree.webp','bubble-bath-1.webp','bubble-bath-2.webp'],
 mole:['mole-coral-clean.webp','mole-cookie-clean.webp','skin-mole-l1.webp','skin-mole-en-ocean.webp','mole-grass-board.webp'],
 repeat:['assets/492-1206.webp','assets/492-1222.webp'],drag:['assets/492-1239.webp','assets/492-1255.webp'],
 flip:['assets/492-1305.webp','assets/492-1321.webp'],find:['find-profession-street.webp'],bridge:['assets/547-440.webp','assets/547-456.webp'],
 spell:['assets/492-1338.webp','assets/492-1354.webp'],order:['assets/492-1404.webp','assets/492-1420.webp'],group:['assets/492-1371.webp','assets/492-1387.webp'],
 trace:['assets/492-1470.webp','assets/492-1486.webp'],puzzle:['assets/492-1272.webp','assets/492-1288.webp'],voice:['assets/492-1503.webp','assets/492-1519.webp'],
 link:['assets/721-1252.webp','assets/721-1164.webp','assets/721-1208.webp'],
 reading:['assets/reading-select/forest.webp','assets/reading-select/island.webp','assets/reading-select/space.webp'],selection:['assets/reading-select/forest.webp','assets/reading-select/island.webp','assets/reading-select/space.webp']
};
const searchParams=new URLSearchParams(location.search),requestedGame=searchParams.get('game');
const inProject=searchParams.get('view')==='projects';
let state=api.read(),project=state.projects[0]?.id||'',game=games.some(g=>g.id===requestedGame)?requestedGame:'bubble',filter='all',editing=null,projectEditing=null,upload='',uploadedPack=null,uploadEpoch=0,preview=null,toastTimer,previewTimer;
const selected=()=>state.projects.find(x=>x.id===project);
const currentGame=()=>games.find(x=>x.id===game);
const allowBackground=api.acceptsBackground;
const clone=s=>JSON.parse(JSON.stringify(s));
function toast(message){const n=$('status');n.hidden=false;n.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,4400);}
function commit(change,onError){
 const next=clone(api.read());change(next);
 try{api.write(next);state=next;render();return true;}catch{(onError||toast)('保存失败：浏览器存储不可用或空间不足。请移除较大的背景后重试。');return false;}
}
const opts=(node,arr)=>node.replaceChildren(...arr.map(([id,name])=>new Option(name,id)));

 function navigation(){
  $('go-library').href='skin-admin.html?game='+game;
  $('go-projects').href='skin-admin.html?view=projects&game='+game;
  for(const [id,on] of [['go-library',!inProject],['go-projects',inProject]]){if(on)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');}
 }
function poster(s){
 if(api.safeImage(s.pack?.assets?.scene))return s.pack.assets.scene;
 if(api.safeImage(s.image))return s.image;
 const catalog=api.list(game),base=s.source==='builtin'?s.id:s.base,idx=catalog.findIndex(x=>x.id===base),arr=thumbs[game]||[];
 const source=arr[idx]||(idx===arr.length?'skin-'+game+'-l1.webp':idx===arr.length+1?'skin-'+game+'-en.webp':'');
 return source?(typeof siteAsset==='function'?siteAsset(source):source):'';
}
function pickGame(id){
 if(game===id)return;game=id;filter='all';$('search').value='';render();
 const u=new URL(location.href);u.searchParams.set('game',id);history.replaceState(history.state,'',u);
 $('game-picker').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
 if(matchMedia('(max-width:640px)').matches)$('game-title').scrollIntoView({block:'start'});
}
function showGamePicker(p){
 $('game-picker').replaceChildren(...games.map(item=>{
  const name=item.id==='selection'?'纯选择':item.name;
  const b=button(name,'game-choice',()=>pickGame(item.id));
  b.setAttribute('aria-pressed',String(item.id===game));
  const enabled=Boolean(inProject&&p&&api.config(state,p.id,item.id).enabled);
  if(enabled){const marker=tag('span','game-enabled-dot');marker.setAttribute('aria-hidden','true');b.prepend(marker);b.setAttribute('aria-label',name+'，已启用');}
  return b;
 }));
}
function pickProject(id){project=id;filter='all';$('search').value='';render();}
function render(){
 const p=selected(),g=currentGame(),cfg=api.config(state,project,game),active=api.effective(state,project,game),enabled=inProject&&!!p&&cfg.enabled;
 navigation();showGamePicker(p);$('project-tools').hidden=!inProject;$('project-controls').hidden=!inProject||!p;
 $('no-project').hidden=!inProject||!!p;$('new-skin').hidden=inProject;$('library-controls').hidden=inProject;$('library-flow').hidden=inProject;
 $('scope-help').textContent=inProject?'选择玩法，再设定本项目可用的皮肤。':'上传、预览和发布到当前玩法的皮肤库。';
 $('style-name').textContent=p?.style||(p?'未设置':'还没有项目线');$('edit-project').hidden=!p;
 $('scope').textContent=inProject?(p?.name||'项目线配置')+' / 玩法与皮肤':'玩法皮肤库 / 独立管理';
 $('game-title').textContent=g.name;$('enable-game').checked=cfg.enabled;$('try-default').disabled=!enabled;
 $('effective-name').textContent=enabled?active.name:'未启用';
 $('effective-detail').textContent=enabled?(cfg.selected.length?'由本项目从玩法皮肤库选用':'未选皮肤时，试玩暂用平台默认'):'直接点下方皮肤，即可启用并选用';
 $('project-summary').textContent=enabled?'已选 '+cfg.selected.length+' 套。可继续选，或把其中一套设为默认。':'点一套皮肤即可选用，玩法会同时启用。';
 $('projects').replaceChildren(...(!p?[tag('span','hint','从空白开始，建立自己的项目线。')]:[]),...state.projects.map(x=>{
  const b=button('','project',()=>pickProject(x.id));b.setAttribute('aria-pressed',String(x.id===project));
  const d=tag('i','dot');if(/^#[0-9a-f]{6}$/i.test(x.color))d.style.setProperty('--project-color',x.color);
  b.append(d,tag('span','',x.name));return b;
 }));
 const projectGames=games.filter(item=>p&&api.config(state,project,item.id).enabled);
 $('enabled-games').hidden=!inProject||!p;
 $('enabled-games').replaceChildren(tag('p','label','已启用玩法 · '+projectGames.length),...projectGames.map(item=>button(item.name,'quiet',()=>{game=item.id;render();})));
 for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
 const term=$('search').value.trim().toLocaleLowerCase(), all=api.all(state,project,game);
 const found=inProject?(p?all.filter(s=>s.status==='active'):[]):all.filter(s=>(filter==='all'||s.source===filter)&&s.name.toLocaleLowerCase().includes(term));
 $('count').textContent=inProject?(p?cfg.selected.length+' 套已选':''):(term||filter!=='all'?found.length+' / '+all.length+' 套皮肤':all.length+' 套皮肤');
 $('cards').replaceChildren(...found.map(s=>card(s,active,cfg)));
 $('empty').hidden=inProject||found.length>0;$('empty').textContent=term?'没有符合搜索条件的皮肤。':'这个玩法还没有自定义皮肤。点「上传皮肤」开始。';
}
function card(s,active,cfg){
 const isSelected=inProject&&cfg.enabled&&cfg.ids.includes(s.id);
 const isCurrent=isSelected&&s.id===active.id;
 const a=tag('article','card');a.dataset.current=String(isCurrent);a.dataset.selected=String(isSelected);a.dataset.skinId=s.id;
 const scene=tag(inProject?'span':'div','scene'),src=poster(s),fallback=tag(inProject?'span':'div','fallback',currentGame().icon);
 if(src){const im=tag('img');im.alt='';im.loading='lazy';im.onerror=()=>im.replaceWith(fallback);im.src=src;scene.append(im);}else scene.append(fallback);
 const badge=s.source==='builtin'?(s.isDefault?'平台默认':'平台皮肤'):labels[s.status];scene.append(tag('span','tag '+(s.source==='builtin'?'':s.status),badge));
 const body=tag(inProject?'span':'div','card-body');
 const subtitle=s.source==='builtin'?'平台资源':'v'+s.version+(s.pack?' · ZIP '+s.pack.version:'');
 body.append(tag(inProject?'span':'h3','skin-name',s.name),tag(inProject?'span':'p','skin-meta',subtitle));
 const actions=tag('div','card-actions');
 if(inProject){
    const pick=button('','project-pick',()=>toggleSkin(s,!isSelected));
    pick.setAttribute('aria-label','选用「'+s.name+'」');pick.setAttribute('aria-pressed',String(isSelected));
    const previewPhoto=tag('span','pick-image');previewPhoto.append(scene);pick.append(previewPhoto,body);
    const row=tag('span','pick-status');row.append(tag('span','pick-mark',isSelected?'✓':'+'),tag('span','',isCurrent?'本项目默认':isSelected?'已选用':'选用皮肤'));body.append(row);
    a.append(pick);
    if(isSelected&&!isCurrent)actions.append(button('设为默认','btn soft',()=>assign(s)));
 }else a.append(scene,body);
 actions.append(button('预览','btn soft',()=>openPreview(s)));
 if(!inProject&&s.source==='custom'){
  actions.append(button(s.status==='draft'?'编辑':'新版本','btn soft',()=>openEditor(s)));
  if(s.status==='active')actions.append(button('停用','btn soft',()=>disable(s)));
  if(s.status==='inactive')actions.append(button('重新启用','btn soft',()=>{if(commit(next=>{const x=next.skins.find(x=>x.id===s.id&&x.game===game);if(x&&x.status==='inactive')x.status='active';}))toast('已重新启用，可在项目配置中选用。');}));
 }
 a.append(actions);return a;
}
function toggleSkin(s,on){
 const p=project,g=game,n0=api.read(),before=api.config(n0,p,g);
 if(!n0.projects.some(x=>x.id===p)||api.skin(n0,p,g,s.id)?.status!=='active'){state=n0;render();toast('这套皮肤暂不可选。');return;}
 if(commit(n=>{const cfg=api.config(n,p,g);if(api.skin(n,p,g,s.id)?.status!=='active')return;
 api.setUsage(n,p,g,{enabled:on||cfg.enabled,ids:on?[...cfg.ids,s.id]:cfg.ids.filter(id=>id!==s.id)});})){
  const k=[...$('cards').querySelectorAll('.card')].find(a=>a.dataset.skinId===s.id);k?.querySelector('.project-pick')?.focus({preventScroll:true});
  if(!before.enabled&&on)toast('已启用「'+currentGame().name+'」并选用该皮肤。');
 }
}
function assign(s){
 const p=project,g=game;
 if(commit(n=>{const cfg=api.config(n,p,g);if(cfg.enabled&&cfg.selected.some(x=>x.id===s.id))n.bindings[api.key(p,g)]=s.id;}))toast('已更新当前项目线默认。');
}
function disable(s){
 const g=game,used=state.projects.filter(p=>api.config(state,p.id,g).ids.includes(s.id)).length;
 if(!confirm(used?'这套皮肤已被 '+used+' 个项目选用。停用后会从其可用列表移除，默认将切到其他已选皮肤或平台默认。继续吗？':'停用「'+s.name+'」？'))return;
 if(commit(n=>{const x=n.skins.find(x=>x.id===s.id&&x.game===g);if(x?.status==='active'){
 x.status='inactive';
 for(const p of n.projects){const cfg=api.config(n,p.id,g);api.setUsage(n,p.id,g,{enabled:cfg.enabled,ids:cfg.ids.filter(id=>id!==s.id)});}
 }}))toast('已停用。玩法库保留原皮肤。');
}
const editor=$('editor'), form=$('edit-form'), projectForm=$('project-form'), dialog=$('preview'), frame=$('preview-frame'), baseField=form.elements.base;
const isZipEditor=()=>game==='bubble'&&(!editing||Boolean(editing.pack));
function uploadState(){
 const background=allowBackground(game,baseField.value),zip=isZipEditor();
 $('upload-label').textContent=zip?'上传 ZIP 资源包':'上传皮肤图片';
 $('upload-mode').textContent=zip?'搓泡泡 v1':background?'应用为场景底图':'应用为外框装饰';
 $('base-row').hidden=zip;
 $('image-file').accept=zip?'.zip,application/zip,application/x-zip-compressed':'image/png,image/jpeg,image/webp';
 $('upload-help').textContent=zip?'选 ZIP 即可，不用解压；最大 8 MB。':'PNG / JPEG / WebP，最大 8 MB。角色、道具和题目内容沿用母版。';
 $('remove-image').hidden=zip?!uploadedPack:!upload;
 $('image-state').textContent=zip?(uploadedPack?'校验通过：'+Object.keys(uploadedPack.assets).length+' 项资源，保存草稿后试玩预览。':'包含 manifest.json、场景、两态角色、泡泡和答对／答错动效。'):upload?'图片已就绪，保存草稿后可立即试玩。':background?'建议使用 16:9 的场景底图。':'图片只显示在画面外框，不挡住题目。';
}
function openEditor(s){
 const isDraft=s?.status==='draft';
 editing=s?{...s}:null;++uploadEpoch;form.reset();$('save-draft').disabled=false;upload=api.safeImage(s?.image)?s.image:'';uploadedPack=s?.pack??null;
 $('edit-scope').textContent='玩法皮肤库 / '+currentGame().name;$('edit-title').textContent=!s?'上传皮肤资源':isDraft?'编辑草稿':'创建新版本';
 form.elements.name.value=s?.name??'';$('save-draft').textContent=s?'保存草稿并预览':'新建草稿并预览';
 opts(baseField,api.list(game).map(x=>[x.id,x.name]));baseField.value=s?.base||api.list(game)[0].id;
 $('edit-error').textContent='';uploadState();editor.showModal();
}
baseField.onchange=()=>{++uploadEpoch;$('save-draft').disabled=false;$('image-file').value='';uploadState();};
$('remove-image').onclick=()=>{++uploadEpoch;upload='';uploadedPack=null;$('save-draft').disabled=false;$('image-file').value='';uploadState();};
$('image-file').onchange=async()=>{
 const file=$('image-file').files[0];if(!file)return;const epoch=++uploadEpoch;
 if(isZipEditor())uploadedPack=null;
 $('edit-error').textContent='';$('save-draft').disabled=true;
 try{
  if(isZipEditor()){
   if(!/\.zip$/i.test(file.name))throw Error('请选择 .zip 资源包。');
   const p=await globalThis.bubbleSkinPack.read(file);
   if(epoch===uploadEpoch&&editor.open){uploadedPack=p;if(!form.elements.name.value.trim())form.elements.name.value=p.name;}
   return;
  }
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('请选择 8 MB 以内的 PNG、JPEG 或 WebP。');
  const url=URL.createObjectURL(file);
  try{
   const im=new Image();im.src=url;await im.decode();
   if(im.width<240||im.height<120||im.width*im.height>26000000)throw Error('图片太小或像素过大，请换一张接近 16:9 的场景图。');
   const canvas=document.createElement('canvas'),ratio=Math.min(1,1200/im.width,850/im.height);
   canvas.width=Math.round(im.width*ratio);canvas.height=Math.round(im.height*ratio);
   canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);
   let img=canvas.toDataURL('image/webp',.84);if(!api.safeImage(img))img=canvas.toDataURL('image/webp',.63);
   if(!api.safeImage(img))throw Error('图片压缩后仍过大，请改用较小场景。');
   if(epoch===uploadEpoch&&editor.open){upload=img;if(!form.elements.name.value.trim())form.elements.name.value=file.name.replace(/\.[^.]+$/,'').slice(0,30);}
  }finally{URL.revokeObjectURL(url);}
 }catch(e){if(epoch===uploadEpoch&&editor.open)$('edit-error').textContent=e?.message||'图片无法读取。';}
 finally{if(epoch===uploadEpoch&&editor.open){$('save-draft').disabled=false;uploadState();}}
};
editor.addEventListener('close',()=>++uploadEpoch);
form.onsubmit=e=>{
 e.preventDefault();
 const error=text=>$('edit-error').textContent=text,name=form.elements.name.value.trim(),base=baseField.value;
 if(!name)return error('请输入皮肤名称。');
 if(isZipEditor()&&!uploadedPack)return error('请先上传并校验一个搓泡泡 ZIP 资源包。');
 if(!isZipEditor()&&!editing&&!api.safeImage(upload))return error('请先上传一张皮肤图片。');
 const recent=api.read();
 if(editing?.status==='draft'&&!recent.skins.some(s=>s.id===editing.id&&s.status==='draft'))return error('草稿状态已更新，请关闭窗口后重新打开。');
 const lineage=editing?.lineage||api.id('family');
 const version=editing?.status==='draft'?editing.version:editing?Math.max(editing.version,...recent.skins.filter(s=>s.lineage===lineage).map(s=>s.version))+1:1;
 const s={id:editing?.status==='draft'?editing.id:api.id('skin'),lineage,version,rev:(editing?.status==='draft'?editing.rev||0:0)+1,game,name,base,source:'custom',status:'draft',placement:allowBackground(game,base)?'background':'frame',image:api.safeImage(upload)?upload:'',...(isZipEditor()?{pack:uploadedPack}:{})};
 if(commit(n=>{const i=n.skins.findIndex(x=>x.id===s.id);if(i>=0)n.skins.splice(i,1,s);else n.skins.push(s);},error)){
   editor.close();$('search').value='';filter='all';render();openPreview(s);
 }
};
function openProject(p){
 projectEditing=p?.id||null;projectForm.reset();$('project-error').textContent='';$('project-title').textContent=p?'编辑项目线':'新建项目线';
 projectForm.elements.name.value=p?.name||'';projectForm.elements.style.value=p?.style||'';projectForm.elements.color.value=p?.color||'#357d68';$('project-editor').showModal();
}
projectForm.onsubmit=e=>{
 e.preventDefault();const name=projectForm.elements.name.value.trim(),style=projectForm.elements.style.value.trim(),color=projectForm.elements.color.value;
 const error=text=>$('project-error').textContent=text;
 if(!name)return error('请输入项目线名称。');if(api.read().projects.some(x=>x.id!==projectEditing&&x.name===name))return error('已有同名的项目线。');
 const x={id:projectEditing||api.id('project'),name,style,color};
 if(commit(n=>{const i=n.projects.findIndex(p=>p.id===x.id);if(i<0)n.projects.push(x);else n.projects.splice(i,1,x);},error)){$('project-editor').close();pickProject(x.id);toast('项目线已保存。');}
};
function openPreview(s,asDefault=false){
 const ticket=api.id('preview');const previewScope=asDefault?project:'platform';preview={skin:s,project:previewScope,game,ticket,ready:false};
 const url=new URL('./',location.href);url.search=new URLSearchParams({v:'skin-admin',skinProject:previewScope,previewSkin:s.id,skinEmbed:'1',previewTicket:ticket});if(asDefault)url.searchParams.delete('previewSkin');url.hash=game;
 $('preview-title').textContent=s.name;$('preview-scope').textContent=(asDefault?(selected()?.name||'项目线'):'玩法皮肤库')+' / '+currentGame().name+' / '+(s.source==='builtin'?'平台皮肤':'v'+s.version+' · '+labels[s.status]);
 $('preview-status').textContent='正在加载实际玩法…';$('publish').disabled=true;$('publish').hidden=s.status!=='draft';$('preview-edit').hidden=s.status!=='draft';
 dialog.showModal();frame.src=url.href;clearTimeout(previewTimer);
 previewTimer=setTimeout(()=>{if(preview?.ticket===ticket&&!preview.ready)$('preview-status').textContent='预览还没加载成功。关闭后重试，确认加载完成才可发布。';},14000);
}
window.addEventListener('message',e=>{
 const m=e.data;if(e.origin!==location.origin||e.source!==frame.contentWindow||!dialog.open||!preview||m?.type!=='geme-skin-preview'||m.ticket!==preview.ticket||m.id!==preview.skin.id||m.version!==preview.skin.version)return;
 clearTimeout(previewTimer);preview.ready=m.ok===true;
 $('preview-status').textContent=preview.ready?(preview.skin.status==='draft'?'预览已就绪，可试玩检查。确认后发布，各项目可自行选用。':'预览已就绪，可操作试玩。'):'自定义背景加载失败，无法发布。请回去更换图片。';
 $('publish').disabled=!preview.ready||preview.skin.status!=='draft';
});
dialog.addEventListener('close',()=>{clearTimeout(previewTimer);frame.src='about:blank';preview=null;});
$('preview-edit').onclick=()=>{const s=preview?.skin;if(!s)return;dialog.close();openEditor(s);};
$('publish').onclick=()=>{
 const x=preview;if(!x?.ready||x.skin.status!=='draft')return;
 const latest=api.skin(api.read(),x.project,x.game,x.skin.id);
 if(latest?.status!=='draft'||latest.rev!==x.skin.rev){$('preview-status').textContent='草稿已变更，请重新打开预览再发布。';$('publish').disabled=true;return;}
 if(commit(n=>{const s=n.skins.find(s=>s.id===latest.id);s.status='active';s.publishedAt=new Date().toISOString();})) {dialog.close();toast('已发布到该玩法的皮肤库，项目线可选用。');}
};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>$(b.dataset.close).close();
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;render();};
$('search').oninput=render;

$('try-default').onclick=()=>{state=api.read();openPreview(api.effective(state,project,game),true);};
$('enable-game').onchange=e=>{const next=e.target.checked;commit(n=>{const cfg=api.config(n,project,game);api.setUsage(n,project,game,{enabled:next,ids:cfg.ids});});};
$('new-skin').onclick=()=>openEditor();$('new-project').onclick=$('new-project-empty').onclick=()=>openProject();$('edit-project').onclick=()=>openProject(selected());
window.addEventListener('storage',e=>{if(e.key===api.KEY){state=api.read();if(!selected())project=state.projects[0]?.id||'';render();}});
render();
})();
