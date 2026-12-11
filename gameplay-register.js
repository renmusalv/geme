'use strict';
(() => {
 const KEY='geme-register-workflow-demo-v1';
 const V2='geme-register-workflow-demo-v2', COURSE='geme-register-course-demo-v2';
 const SAMPLE={"schemaVersion":1,"gameplayId":"animal-homes-demo","skinId":"forest-homes","name":"森林小住处","colors":["#cdebd8","#b4d9a6","#90c896","#70b393"]};
 const id=x=>document.getElementById(x);
 const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const animals={'小鸭':'🦆','小兔':'🐇','小鸟':'🐦'},homes={'池塘':'💧','草地':'🌱','树梢':'🌳'};
 const defaults=()=>({step:1,name:'小动物回家',gameId:'animal-homes-demo',description:'点选小动物的家，练习观察与归类。',pack:null,skins:[],defaultId:'',checked:false,published:false});
 let state=defaults(),attempt=null;
 function validSkin(s,gameplayId){
  if(!s||s.schemaVersion!==1||s.gameplayId!==gameplayId||typeof s.skinId!=='string'||!/^[a-z][a-z0-9-]{2,39}$/.test(s.skinId)||typeof s.name!=='string'||!s.name.trim()||s.name.trim().length>30)throw Error('请检查皮肤名称、皮肤标识和所属玩法标识。');
  if(!Array.isArray(s.colors)||s.colors.length!==4||s.colors.some(x=>typeof x!=='string'||!/^#[a-f0-9]{6}$/i.test(x)))throw Error('皮肤包需要提供四个有效的场景颜色。');
  return {schemaVersion:1,gameplayId,skinId:s.skinId,name:s.name.trim(),colors:[...s.colors]};
 }
 function restore(){
  try{
   const v2=localStorage.getItem(V2),r=JSON.parse(v2||localStorage.getItem(KEY)||'null'),s=defaults();
   if(!r||typeof r!=='object')return s;
   for(const k of ['name','gameId','description'])if(typeof r[k]==='string')s[k]=r[k];
   if(r.pack?.gameplayId===s.gameId)s.pack=validate(r.pack);
   if(s.pack&&v2&&Array.isArray(r.skins))s.skins=r.skins.slice(0,12).map(x=>validSkin(x,s.gameId));
   if(s.pack&&!v2&&r.published)s.skins=[{...SAMPLE,gameplayId:s.gameId}];
   s.defaultId=s.skins.find(x=>x.skinId===(v2?r.defaultId:SAMPLE.skinId))?.skinId||'';
   s.checked=Boolean(s.defaultId&&r.checked);s.published=Boolean(s.checked&&r.published);
   s.step=s.published?4:Math.min([1,2,3,4].includes(r.step)?r.step:1,s.defaultId?4:s.pack?3:2);
   return s;
  }catch{return defaults();}
 }
 state=restore();
 const skin=()=>state.skins.find(x=>x.skinId===state.defaultId);
 function paint(el){
  if(!el)return;
  const s=skin();el.dataset.empty=String(!s);for(let i=0;i<4;i++){if(s)el.style.setProperty('--s'+i,s.colors[i]);else el.style.removeProperty('--s'+i);}
 }
 if(!id('work')){mountCourse();return;}
 const error=m=>{const e=id('demo-error');if(e)e.textContent=m;};
 function persist(){
  try{localStorage.setItem(V2,JSON.stringify(state));return true;}
  catch{error('浏览器不允许保存，当前页面仍可演示。');return false;}
 }
 function validate(raw){
  const fail=m=>{throw Error(m);};
  const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const has=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k);
  if(!plain(raw)||raw.schemaVersion!==1||raw.engine!=='animal-homes')fail('不支持这个版本包。请使用本页示例结构（animal-homes / schema 1）。');
  if(typeof raw.gameplayId!=='string'||typeof raw.version!=='string'||!/^[a-z][a-z0-9-]{2,39}$/.test(raw.gameplayId)||!/^[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$/.test(raw.version))fail('请检查玩法标识及版本号，例如 1.0.0。');
  const {prompt,pairs}=raw.content||{};
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>64||!Array.isArray(pairs)||pairs.length!==3)fail('请提供一条题干及三组小动物与住处。');
  if(pairs.some(x=>!plain(x)||!has(animals,x.animal)||!has(homes,x.home))||new Set(pairs.map(x=>x.animal)).size!==3||new Set(pairs.map(x=>x.home)).size!==3)fail('三组小动物和住处不能缺少或重复。');
  if(typeof raw.options?.shuffleHomes!=='boolean')fail('缺少 B 端选项：是否打乱住处。');
  // Data-only manifest. Copy known fields; uploaded files never run JavaScript.
  return {schemaVersion:1,gameplayId:raw.gameplayId,version:raw.version,engine:'animal-homes',content:{prompt:prompt.trim(),pairs:pairs.map(({animal,home})=>({animal,home}))},options:{shuffleHomes:raw.options.shuffleHomes}};
 }
 const action=(name,label,cls='btn',off=false)=>'<button type="button" class="'+cls+'" data-action="'+name+'"'+(off?' disabled':'')+'>'+label+'</button>';
 const status=()=>state.published?'已发布到演示库':state.checked?'试玩已通过':state.pack?'版本已就绪':'未发布';
 const foot=(l,r)=>'<p id="demo-error" class="error" role="alert"></p><div class="actions end">'+l+r+'</div>';
 const title=(n,t,p)=>'<p class="eyebrow">步骤 '+n+' / 4</p><h2 id="step-title" tabindex="-1">'+t+'</h2><p class="hint">'+p+'</p>';
 function go(step){state.step=step;attempt=null;render();persist();id('step-title').focus();}
 function info(){
  return title(1,'登记玩法','填写给研发、设计和教研共同识别的基础信息。这里只登记，不启用。')+
  '<form id="info"><div class="fields"><label>玩法名称<input name="name" required maxlength="24" value="'+escape(state.name)+'"></label><label>玩法标识<input name="gameId" required maxlength="40" pattern="[a-z][a-z0-9\\-]{2,39}" value="'+escape(state.gameId)+'"></label><label class="full">玩法说明<textarea name="description" rows="2" maxlength="120" required>'+escape(state.description)+'</textarea></label></div>'+
  foot('','<button class="btn primary" type="submit">'+(state.published?'查看演示记录':'保存草稿，下一步')+'</button>')+'</form>';
 }
 function resources(){
  const checked=state.pack, locked=state.published;
  return title(2,'关联玩法版本','正式后台由研发关联已构建的玩法版本。这里可用内置示例，或上传演示 JSON；不接受可执行代码。')+
   '<div class="actions">'+action('sample','载入示例版本','btn primary',locked)+'<a class="btn" download href="gameplay-register-demo.json">下载示例 JSON</a></div>'+
   '<div class="fields"><label class="full">上传版本描述（JSON，最大 32 KB）<input id="manifest" type="file" accept=".json,application/json"'+(locked?' disabled':'')+'></label></div>'+
   '<div class="rows"><div class="row"><span>研发版本</span><strong>'+(checked?'v'+escape(checked.version)+' · 已校验':'待关联')+'</strong></div></div>'+
   (checked?'<fieldset><legend>教研配置预览</legend><table><thead><tr><th>题内容</th><th>示例</th></tr></thead><tbody><tr><td>题干</td><td>'+escape(checked.content.prompt)+'</td></tr><tr><td>动物／正确住处</td><td>'+checked.content.pairs.map(x=>escape(x.animal+'／'+x.home)).join('、')+'</td></tr><tr><td>B 端配置</td><td><label style="display:flex;align-items:center"><input id="shuffle" type="checkbox"'+(checked.options.shuffleHomes?' checked':'')+(locked?' disabled':'')+'>打乱住处位置</label></td></tr></tbody></table></fieldset>':'')+
   foot(action('back1','上一步'),action('next3','下一步：配置默认皮肤','btn primary',!checked));
 }
 function skinStep(){
  const locked=state.published;
  return title(3,'配置默认皮肤','玩法版本已单独保存。上传皮肤包或载入示例，再指定哪一套作为平台默认。')+
   '<div class="actions">'+action('skin-sample','载入示例皮肤','btn primary',locked)+'<a class="btn" download href="gameplay-register-skin.json">下载示例皮肤包</a></div>'+
   '<div class="fields"><label class="full">上传皮肤资源包（演示 JSON，最大 32 KB）<input id="skin-file" type="file" accept=".json,application/json"'+(locked?' disabled':'')+'></label></div>'+
   (state.skins.length?state.skins.map((s,i)=>'<div class="row skin-choice"><div><strong>'+escape(s.name)+'</strong><div aria-label="场景配色">'+s.colors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</div></div>'+
    (s.skinId===state.defaultId?'<span class="state on">平台默认</span>':action('choose-'+i,'设为默认','btn',locked))+'</div>').join(''):'<p class="hint">还没有皮肤。草稿已保存；配置默认皮肤后才能试玩和发布。</p>')+
   foot(action('back2','上一步'),action('next4','下一步：试玩','btn primary',!skin()));
 }
 function preview(){
  return title(4,'试玩确认与发布','用「'+escape(skin()?.name)+'」试玩。发布只入演示库，不自动加入课程线。')+
   '<div id="game" class="game"></div>'+
   (state.published?'<div class="published-note"><p><strong>已发布到演示库。</strong> 课程线的玩法和皮肤统一在「课程线配置」选择。</p><a class="btn primary" href="skin-admin.html?view=projects#demo-course">前往课程线配置</a></div>':'')+
   foot(action('back3','上一步'),'<span class="actions" style="margin:0">'+action('retry','重玩')+(state.published?'':action('publish','确认发布到演示库','btn primary',!state.checked))+'</span>');
 }
 function render(){
  document.querySelectorAll('.steps li').forEach((x,i)=>{
   const current=i===state.step-1;x.classList.toggle('done',i<state.step-1);
   if(current)x.setAttribute('aria-current','step');else x.removeAttribute('aria-current');
  });
  id('summary-name').textContent=state.name;
  id('summary-state').textContent=status();
  id('summary-state').classList.toggle('on',state.published);
  id('summary-version').textContent=state.pack?'v'+state.pack.version:'待关联';
  id('summary-skin').textContent=skin()?.name||'待配置';paint(document.querySelector('.cover'));
  id('work').innerHTML=[info,resources,skinStep,preview][state.step-1]();
  if(state.step===4)draw('game');
 }
 function nextOrder(pairIndex){
  const list=Object.keys(homes);return state.pack.options.shuffleHomes?list.slice(pairIndex+1).concat(list.slice(0,pairIndex+1)):list;
 }
 function draw(target){
  const box=id(target);if(!box||!state.pack)return;
  paint(box);box.hidden=false;
  if(!attempt||attempt.target!==target)attempt={target,idx:0,message:'选一个住处试试。'};
  if(attempt.idx>=state.pack.content.pairs.length){
   box.innerHTML='<h3>都到家啦！</h3><div class="target"><span aria-hidden="true">🎉</span>小动物都找到了住处</div><p class="game-result" role="status">3 / 3 · 试玩完成</p>';
   if(target==='game'){
    state.checked=true;const publish=document.querySelector('[data-action=publish]');if(publish)publish.disabled=false;
    id('summary-state').textContent=status();persist();
   }
   box.tabIndex=-1;box.focus();return;
  }
  const row=state.pack.content.pairs[attempt.idx];
  box.innerHTML='<h3>'+escape(state.pack.content.prompt)+'</h3><div class="target"><span aria-hidden="true">'+animals[row.animal]+'</span>'+escape(row.animal)+'</div><div class="homes">'+nextOrder(attempt.idx).map(x=>'<button class="home" type="button" data-home="'+x+'"><span aria-hidden="true">'+homes[x]+'</span>'+x+'</button>').join('')+'</div><p class="game-result" role="status">'+(attempt.idx+1)+' / 3 · '+escape(attempt.message)+'</p>';
 }
 function applyPack(raw){
  const verified=validate(raw);
  if(verified.gameplayId!==state.gameId)throw Error('版本包的玩法标识与登记信息不一致。');
  state.pack=verified;state.checked=false;render();persist();id('step-title').focus();
 }
 document.addEventListener('submit',e=>{
  if(e.target.id!=='info')return;e.preventDefault();
  if(state.published){go(2);return;}
  const f=new FormData(e.target),name=String(f.get('name')||'').trim(),gameId=String(f.get('gameId')||'').trim(),description=String(f.get('description')||'').trim();
  if(!name||!description||!/^[a-z][a-z0-9-]{2,39}$/.test(gameId)){error('请填写名称、说明，以及由小写字母、数字和短横线组成的玩法标识。');return;}
  if(state.gameId!==gameId){state.pack=null;state.skins=[];state.defaultId='';state.checked=false;}
  Object.assign(state,{name,gameId,description});go(2);
 });
 document.addEventListener('change',async e=>{
  if(e.target.id==='manifest'&&!state.published){
   const f=e.target.files?.[0];if(!f)return;const field=e.target;
   if(f.size>32768||!f.name.toLowerCase().endsWith('.json')){error('请选择 32 KB 以内的 .json 文件。');return;}
   try{const raw=JSON.parse(await f.text());if(state.step===2&&!state.published&&field.isConnected)applyPack(raw);}catch(err){if(field.isConnected)error(err instanceof SyntaxError?'文件不是有效的 JSON。':err.message);}
  }
  if(e.target.id==='shuffle'&&!state.published&&state.pack){state.pack.options.shuffleHomes=e.target.checked;state.checked=false;persist();}
  if(e.target.id==='skin-file'&&!state.published){
   const field=e.target,f=field.files?.[0];if(!f)return;
   if(f.size>32768||!f.name.toLowerCase().endsWith('.json')){error('请选择 32 KB 以内的皮肤 JSON。');return;}
   try{const raw=JSON.parse(await f.text());if(state.step===3&&!state.published&&field.isConnected)applySkin(raw);}
   catch(err){if(field.isConnected)error(err instanceof SyntaxError?'皮肤包不是有效的 JSON。':err.message);}
  }
 });
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='reset'){
   if(!confirm('重置本浏览器的演示草稿、发布和课程线选择？'))return;
   try{localStorage.removeItem(COURSE);}catch{}
   state=defaults();go(1);return;
  }
  if(b.dataset.home&&attempt){
   const row=state.pack?.content.pairs[attempt.idx];if(!row)return;
   if(b.dataset.home!==row.home){b.classList.add('bad');id(attempt.target).querySelector('.game-result').textContent='不是这里，再试一次。';return;}
   attempt.idx++;attempt.message='找对啦！再帮下一只小动物。';draw(attempt.target);id(attempt.target).querySelector('.home')?.focus();return;
  }
  if(b.dataset.action?.startsWith('choose-')&&state.step===3&&!state.published){
   const choice=state.skins[Number(b.dataset.action.slice(7))];
   if(choice){state.defaultId=choice.skinId;state.checked=false;render();persist();id('step-title').focus();}
   return;
  }
  switch(b.dataset.action){
   case 'sample':{
    if(state.step!==2||state.published)return;
    b.disabled=true;error('');
    try{
     const response=await fetch('gameplay-register-demo.json');if(!response.ok)throw Error('示例版本暂时无法加载，可下载 JSON 后手动上传。');
     const raw=await response.json();
     if(state.step===2&&!state.published&&b.isConnected)applyPack({...raw,gameplayId:state.gameId});
    }catch(err){if(b.isConnected)error(err.message);}
    finally{b.disabled=false;}break;
   }
   case 'skin-sample':
    if(state.step!==3||state.published)return;
    if(state.skins.some(s=>s.skinId===SAMPLE.skinId)){error('示例皮肤已载入，可点击「设为默认」。');return;}
    applySkin({...SAMPLE,gameplayId:state.gameId});break;
   case 'back1':go(1);break;
   case 'back2':go(2);break;
   case 'back3':if(state.pack)go(3);break;
   case 'next3':if(state.pack)go(3);break;
   case 'next4':if(state.pack&&skin())go(4);break;
   case 'retry':attempt=null;draw('game');id('game').querySelector('.home')?.focus();break;
   case 'publish':if(state.pack&&skin()&&state.checked&&!state.published){state.published=true;go(4);}break;
  }
 });
 function applySkin(raw){
  const s=validSkin(raw,state.gameId),i=state.skins.findIndex(x=>x.skinId===s.skinId);
  if(i<0&&state.skins.length>=12){error('演示库最多支持 12 套皮肤。');return;}
  if(i<0)state.skins.push(s);else state.skins.splice(i,1,s);
  if(state.defaultId===s.skinId)state.checked=false;
  render();persist();id('step-title').focus();
 }
 function mountCourse(){
  const root=id('wb-app');if(!root)return;
  let jump=true;
  function show(){
   id('demo-course')?.remove();
   const picker=id('wb-stage');if(!picker||!state.published)return;
   const section=document.createElement('section');section.className='wb-stage-game-group';section.id='demo-course';
   const scope=state.gameId+':'+picker.value;let choices={};
   try{choices=JSON.parse(localStorage.getItem(COURSE)||'{}')||{};}catch{}
   const picked=state.skins.find(s=>s.skinId===choices[scope]);
   section.innerHTML='<div class="wb-stage-game-head"><h2>新增玩法演示 · '+escape(state.name)+'</h2></div><p class="usage-copy">当前阶段：'+escape(picker.selectedOptions[0]?.textContent)+'。'+(picked?'已选：'+escape(picked.name):'未选用')+'。此演示不会修改正式配置。</p>'+
    '<div class="actions"><button type="button" class="btn" data-demo-pick="">不选用</button>'+state.skins.map(s=>'<button type="button" class="btn" data-demo-pick="'+escape(s.skinId)+'">'+escape(s.name)+(s.skinId===state.defaultId?' · 平台默认':'')+'</button>').join('')+'</div>';
   section.querySelectorAll('[data-demo-pick]').forEach(b=>{
    const chosen=b.dataset.demoPick;
    if(chosen===(picked?.skinId||''))b.classList.add('primary');
    b.setAttribute('aria-pressed',String(chosen===(picked?.skinId||'')));
    b.onclick=()=>{try{
     if(chosen)choices[scope]=chosen;else delete choices[scope];
     localStorage.setItem(COURSE,JSON.stringify(choices));show();
     Array.from(id('demo-course').querySelectorAll('[data-demo-pick]')).find(x=>x.dataset.demoPick===chosen)?.focus();
    }catch{section.querySelector('p').textContent='当前浏览器无法保存演示选择。';}};
   });
   const groups=root.querySelector('.wb-stage-groups');if(groups)groups.after(section);else root.append(section);
   if(jump&&location.hash==='#demo-course'){jump=false;section.scrollIntoView?.({block:'nearest'});}
  }
  new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(x=>x.id!=='demo-course')))show();}).observe(root,{childList:true});
  window.addEventListener('storage',e=>{if([V2,COURSE].includes(e.key)){state=restore();show();}});
  show();
 }
 render();
})();
