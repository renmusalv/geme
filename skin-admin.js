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
const requestedGame=new URLSearchParams(location.search).get('game');
let state=api.read(),project=state.projects[0]?.id||'',game=games.some(g=>g.id===requestedGame)?requestedGame:'bubble',filter='all',editing=null,projectEditing=null,upload='',uploadEpoch=0,preview=null,toastTimer,previewTimer;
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
opts($('game'),games.map(g=>[g.id,g.name]));
function poster(s){
 if(api.safeImage(s.image))return s.image;
 const catalog=api.list(game),base=s.source==='builtin'?s.id:s.base,idx=catalog.findIndex(x=>x.id===base),arr=thumbs[game]||[];
 const source=arr[idx]||(idx===arr.length?'skin-'+game+'-l1.webp':idx===arr.length+1?'skin-'+game+'-en.webp':'');
 return source?(typeof siteAsset==='function'?siteAsset(source):source):'';
}
function pickProject(id){project=id;filter='all';$('search').value='';render();}
function render(){
 const p=selected(),g=currentGame(),active=api.effective(state,project,game),explicit=p&&state.bindings[api.key(project,game)];
 $('game').value=game;$('style-name').textContent=p?.style||(p?'未设置':'还没有项目线');$('edit-project').hidden=!p;$('scope').textContent=(p?.name||'平台皮肤库')+' / 玩法皮肤';$('game-title').textContent=g.name;$('effective-name').textContent=active.name;
 $('effective-detail').textContent=!p?'新建项目线后可上传皮肤，或继续使用平台默认':active.isDefault?'跟随平台默认 · 无需单独发布':active.source==='custom'?'项目皮肤 · v'+active.version:'已选平台皮肤 · 仅在当前项目线使用';
 $('reset-default').hidden=!explicit;
 $('projects').replaceChildren(...(!p?[tag('span','hint','从空白开始，建立自己的项目线。')]:[]),...state.projects.map(x=>{
  const b=button('','project',()=>pickProject(x.id));b.setAttribute('aria-pressed',String(x.id===project));
  const d=tag('i','dot');if(/^#[0-9a-f]{6}$/i.test(x.color))d.style.setProperty('--project-color',x.color);
  b.append(d,tag('span','',x.name));return b;
 }));
 for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
 const term=$('search').value.trim().toLocaleLowerCase(), all=api.all(state,project,game);
 const found=all.filter(s=>(filter==='all'||s.source===filter)&&(s.name+' '+(s.style||'')).toLocaleLowerCase().includes(term));
 $('count').textContent=term||filter!=='all'?found.length+' / '+all.length+' 套皮肤':all.length+' 套皮肤';
 $('cards').replaceChildren(...found.map(s=>card(s,active)));
 $('empty').hidden=found.length>0;$('empty').textContent=term?'没有符合搜索条件的皮肤。':'这个玩法还没有项目皮肤。点「新建皮肤」开始。';
}
function card(s,active){
 const a=tag('article','card');a.dataset.current=String(s.id===active.id);a.dataset.skinId=s.id;
 const scene=tag('div','scene'),src=poster(s),fallback=tag('div','fallback',currentGame().icon);
 if(src){const im=tag('img');im.alt='';im.loading='lazy';im.onerror=()=>im.replaceWith(fallback);im.src=src;scene.append(im);}else scene.append(fallback);
 const badge=s.source==='builtin'?(s.isDefault?'平台默认':'平台皮肤'):labels[s.status];scene.append(tag('span','tag '+(s.source==='builtin'?'':s.status),badge));
 const body=tag('div','card-body');body.append(tag('h3','',s.name),tag('p','',s.source==='builtin'?(s.id===active.id?'当前项目默认':'可直接选用，无需发布'):'v'+s.version+' · '+(s.style||'沿用项目美术风格')+(s.id===active.id?' · 当前默认':'')));
 const actions=tag('div','card-actions');actions.append(button('预览','btn soft',()=>openPreview(s)));
 if(project&&s.status==='active'&&s.id!==active.id)actions.append(button('设为默认','btn soft',()=>assign(s)));
 if(s.source==='custom'){
  actions.append(button(s.status==='draft'?'编辑':'新版本','btn soft',()=>openEditor(s)));
  if(s.status==='active')actions.append(button('停用','btn soft',()=>disable(s)));
  if(s.status==='inactive')actions.append(button('重新启用','btn soft',()=>{if(commit(next=>{const x=next.skins.find(x=>x.id===s.id&&x.project===project&&x.game===game);if(x&&x.status==='inactive')x.status='active';}))toast('已重新启用，当前默认未变。');}));
 }
 a.append(scene,body,actions);return a;
}
function assign(s){
 const p=project,g=game;
 if(!confirm('把「'+s.name+'」设为本项目「'+currentGame().name+'」的默认皮肤？'))return;
 const latest=api.skin(api.read(),p,g,s.id);if(latest?.status!=='active'){toast('这套皮肤现在不可选，已保留原默认。');state=api.read();render();return;}
 if(commit(next=>{if(latest.isDefault)delete next.bindings[api.key(p,g)];else next.bindings[api.key(p,g)]=latest.id;}))toast('已更新当前项目线默认。');
}
function disable(s){
 const p=project,g=game,was=api.effective(state,p,g).id===s.id;
 if(!confirm(was?'停用后，这个玩法会回到平台默认。继续吗？':'停用「'+s.name+'」？'))return;
 if(commit(n=>{const x=n.skins.find(x=>x.id===s.id&&x.project===p&&x.game===g);if(x?.status==='active'){x.status='inactive';if(n.bindings[api.key(p,g)]===x.id)delete n.bindings[api.key(p,g)];}}))toast(was?'已停用，当前玩法已回到平台默认。':'已停用。');
}
const editor=$('editor'), form=$('edit-form'), projectForm=$('project-form'), dialog=$('preview'), frame=$('preview-frame'), baseField=form.elements.base;
function uploadState(){
 const background=allowBackground(game,baseField.value);
 $('upload-mode').textContent=background?'应用为场景底图':'应用为外框装饰';
 $('remove-image').hidden=!upload;
 $('image-state').textContent=upload?'图片已就绪，保存草稿后可立即试玩。':background?'建议使用 16:9 的场景底图。':'为了保留题目场景和操作区，图片只显示在画面外框，不挡住题目。';
}
function openEditor(s){
 if(!selected()){openProject(null,true);return;}
 const isDraft=s?.status==='draft';
 editing=s?{...s}:null;++uploadEpoch;form.reset();$('save-draft').disabled=false;upload=api.safeImage(s?.image)?s.image:'';
 $('edit-scope').textContent=selected().name+' / '+currentGame().name;$('edit-title').textContent=!s?'上传皮肤资源':isDraft?'编辑草稿':'创建新版本';
 form.elements.name.value=s?.name??'';form.elements.style.value=s?.style??'';$('save-draft').textContent=s?'保存草稿并预览':'新建草稿并预览';
 opts(baseField,api.list(game).map(x=>[x.id,x.name]));baseField.value=s?.base||api.list(game)[0].id;
 $('edit-error').textContent='';uploadState();editor.showModal();
}
baseField.onchange=()=>{++uploadEpoch;$('save-draft').disabled=false;$('image-file').value='';uploadState();};
$('remove-image').onclick=()=>{++uploadEpoch;upload='';$('save-draft').disabled=false;$('image-file').value='';uploadState();};
$('image-file').onchange=async()=>{
 const file=$('image-file').files[0];if(!file)return;const epoch=++uploadEpoch;
 $('edit-error').textContent='';$('save-draft').disabled=true;
 try{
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
 const error=text=>$('edit-error').textContent=text,name=form.elements.name.value.trim(),style=form.elements.style.value.trim(),base=baseField.value;
 if(!name)return error('请输入皮肤名称。');
 if(!editing&&!api.safeImage(upload))return error('请先上传一张皮肤图片。');
 const recent=api.read();
 if(editing?.status==='draft'&&!recent.skins.some(s=>s.id===editing.id&&s.status==='draft'))return error('草稿状态已更新，请关闭窗口后重新打开。');
 const lineage=editing?.lineage||api.id('family');
 const version=editing?.status==='draft'?editing.version:editing?Math.max(editing.version,...recent.skins.filter(s=>s.lineage===lineage).map(s=>s.version))+1:1;
 const s={id:editing?.status==='draft'?editing.id:api.id('skin'),lineage,version,rev:(editing?.status==='draft'?editing.rev||0:0)+1,project,game,name,style,base,source:'custom',status:'draft',placement:allowBackground(game,base)?'background':'frame',image:api.safeImage(upload)?upload:''};
 if(commit(n=>{const i=n.skins.findIndex(x=>x.id===s.id);if(i>=0)n.skins.splice(i,1,s);else n.skins.push(s);},error)){
   editor.close();$('search').value='';filter='all';render();openPreview(s);
 }
};
let uploadAfterProject=false;
function openProject(p,forUpload=false){
 uploadAfterProject=forUpload;
 projectEditing=p?.id||null;projectForm.reset();$('project-error').textContent='';$('project-title').textContent=p?'编辑项目线':'新建项目线';
 projectForm.elements.name.value=p?.name||'';projectForm.elements.style.value=p?.style||'';projectForm.elements.color.value=p?.color||'#357d68';$('project-editor').showModal();
}
projectForm.onsubmit=e=>{
 e.preventDefault();const name=projectForm.elements.name.value.trim(),style=projectForm.elements.style.value.trim(),color=projectForm.elements.color.value;
 const error=text=>$('project-error').textContent=text;
 if(!name)return error('请输入项目线名称。');if(api.read().projects.some(x=>x.id!==projectEditing&&x.name===name))return error('已有同名的项目线。');
 const x={id:projectEditing||api.id('project'),name,style,color};
 if(commit(n=>{const i=n.projects.findIndex(p=>p.id===x.id);if(i<0)n.projects.push(x);else n.projects.splice(i,1,x);},error)){$('project-editor').close();pickProject(x.id);if(uploadAfterProject){uploadAfterProject=false;openEditor();}else toast('项目线已保存。');}
};
function openPreview(s,asDefault=false){
 const ticket=api.id('preview');preview={skin:s,project,game,ticket,ready:false};
 const url=new URL('./',location.href);url.search=new URLSearchParams({v:'skin-admin',skinProject:project||'platform',previewSkin:s.id,skinEmbed:'1',previewTicket:ticket});if(asDefault)url.searchParams.delete('previewSkin');url.hash=game;
 $('preview-title').textContent=s.name;$('preview-scope').textContent=(selected()?.name||'平台皮肤库')+' / '+currentGame().name+' / '+(s.source==='builtin'?'平台皮肤':'v'+s.version+' · '+labels[s.status]);
 $('preview-status').textContent='正在加载实际玩法…';$('publish').disabled=true;$('publish').hidden=s.status!=='draft';$('preview-edit').hidden=s.status!=='draft';
 dialog.showModal();frame.src=url.href;clearTimeout(previewTimer);
 previewTimer=setTimeout(()=>{if(preview?.ticket===ticket&&!preview.ready)$('preview-status').textContent='预览还没加载成功。关闭后重试，确认加载完成才可发布。';},14000);
}
window.addEventListener('message',e=>{
 const m=e.data;if(e.origin!==location.origin||e.source!==frame.contentWindow||!dialog.open||!preview||m?.type!=='geme-skin-preview'||m.ticket!==preview.ticket||m.id!==preview.skin.id||m.version!==preview.skin.version)return;
 clearTimeout(previewTimer);preview.ready=m.ok===true;
 $('preview-status').textContent=preview.ready?(preview.skin.status==='draft'?'预览已就绪，可试玩检查。确认后发布，暂不会替换当前默认。':'预览已就绪，可操作试玩。'):'自定义背景加载失败，无法发布。请回去更换图片。';
 $('publish').disabled=!preview.ready||preview.skin.status!=='draft';
});
dialog.addEventListener('close',()=>{clearTimeout(previewTimer);frame.src='about:blank';preview=null;});
$('preview-edit').onclick=()=>{const s=preview?.skin;if(!s)return;dialog.close();openEditor(s);};
$('publish').onclick=()=>{
 const x=preview;if(!x?.ready||x.skin.status!=='draft')return;
 const latest=api.skin(api.read(),x.project,x.game,x.skin.id);
 if(latest?.status!=='draft'||latest.rev!==x.skin.rev){$('preview-status').textContent='草稿已变更，请重新打开预览再发布。';$('publish').disabled=true;return;}
 if(commit(n=>{const s=n.skins.find(s=>s.id===latest.id);s.status='active';s.publishedAt=new Date().toISOString();})) {dialog.close();toast('皮肤已在本浏览器发布。可手动设为默认，原默认未变。');}
};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>$(b.dataset.close).close();
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;render();};
$('search').oninput=render;
$('game').onchange=e=>{game=e.target.value;filter='all';$('search').value='';render();};
$('try-default').onclick=()=>{state=api.read();openPreview(api.effective(state,project,game),true);};
$('reset-default').onclick=()=>{if(commit(n=>delete n.bindings[api.key(project,game)]))toast('已恢复为该玩法的平台默认。');};
$('new-skin').onclick=()=>openEditor();$('new-project').onclick=()=>openProject();$('edit-project').onclick=()=>openProject(selected());
window.addEventListener('storage',e=>{if(e.key===api.KEY){state=api.read();if(!selected())project=state.projects[0]?.id||'';render();}});
render();
})();
