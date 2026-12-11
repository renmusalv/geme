'use strict';
(() => {
 const KEY='geme-register-workflow-demo-v1';
 const id=x=>document.getElementById(x);
 const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const animals={'小鸭':'🦆','小兔':'🐇','小鸟':'🐦'},homes={'池塘':'💧','草地':'🌱','树梢':'🌳'};
 const stages=['阅读 L1','阅读 L2','英语 R1'];
 const defaults=()=>({step:1,name:'小动物回家',gameId:'animal-homes-demo',description:'点选小动物的家，练习观察与归类。',pack:null,checked:false,published:false,bindings:{},stage:stages[0]});
 let state=defaults(),attempt=null;
 try{
  const raw=JSON.parse(localStorage.getItem(KEY)||'null');
  if(raw&&typeof raw==='object'){
   state={...state,...raw,step:[1,2,3,4].includes(raw.step)?raw.step:1,stage:stages.includes(raw.stage)?raw.stage:stages[0],bindings:Object.fromEntries(stages.map(x=>[x,raw.bindings?.[x]===true]))};
   if(state.pack)state.pack=validate(state.pack);
   if(!state.pack){state.checked=false;state.published=false;state.step=Math.min(state.step,2);}
   if(!state.published&&state.step===4)state.step=3;
  }
 }catch{state=defaults();}
 const error=m=>{const e=id('demo-error');if(e)e.textContent=m;};
 function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(state));return true;}
  catch{error('浏览器不允许保存，当前页面仍可演示。');return false;}
 }
 function validate(raw){
  const fail=m=>{throw Error(m);};
  const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const has=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k);
  if(!plain(raw)||raw.schemaVersion!==1||raw.engine!=='animal-homes')fail('不支持这个版本包。请使用本页示例结构（animal-homes / schema 1）。');
  if(typeof raw.gameplayId!=='string'||typeof raw.version!=='string'||!/^[a-z][a-z0-9-]{2,39}$/.test(raw.gameplayId)||!/^[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$/.test(raw.version))fail('请检查玩法标识及版本号，例如 1.0.0。');
  if(raw.defaultSkin!=='forest-homes')fail('版本包缺少「森林小住处」默认皮肤。');
  const {prompt,pairs}=raw.content||{};
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>64||!Array.isArray(pairs)||pairs.length!==3)fail('请提供一条题干及三组小动物与住处。');
  if(pairs.some(x=>!plain(x)||!has(animals,x.animal)||!has(homes,x.home))||new Set(pairs.map(x=>x.animal)).size!==3||new Set(pairs.map(x=>x.home)).size!==3)fail('三组小动物和住处不能缺少或重复。');
  if(typeof raw.options?.shuffleHomes!=='boolean')fail('缺少 B 端选项：是否打乱住处。');
  // Data-only manifest. Copy known fields; uploaded files never run JavaScript.
  return {schemaVersion:1,gameplayId:raw.gameplayId,version:raw.version,engine:'animal-homes',defaultSkin:'forest-homes',content:{prompt:prompt.trim(),pairs:pairs.map(({animal,home})=>({animal,home}))},options:{shuffleHomes:raw.options.shuffleHomes}};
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
  return title(2,'关联版本与默认皮肤','正式后台由研发关联已构建的玩法版本。这里可用内置示例，或上传演示 JSON；不接受可执行代码。')+
   '<div class="actions">'+action('sample','载入示例版本','btn primary',locked)+'<a class="btn" download href="gameplay-register-demo.json">下载示例 JSON</a></div>'+
   '<div class="fields"><label class="full">上传版本描述（JSON，最大 32 KB）<input id="manifest" type="file" accept=".json,application/json"'+(locked?' disabled':'')+'></label></div>'+
   '<div class="rows"><div class="row"><span>研发版本</span><strong>'+(checked?'v'+escape(checked.version)+' · 已校验':'待关联')+'</strong></div><div class="row"><span>平台默认皮肤</span><strong>'+(checked?'森林小住处 · 已关联':'待关联')+'</strong></div></div>'+
   (checked?'<fieldset><legend>教研配置预览</legend><table><thead><tr><th>题内容</th><th>示例</th></tr></thead><tbody><tr><td>题干</td><td>'+escape(checked.content.prompt)+'</td></tr><tr><td>动物／正确住处</td><td>'+checked.content.pairs.map(x=>escape(x.animal+'／'+x.home)).join('、')+'</td></tr><tr><td>B 端配置</td><td><label style="display:flex;align-items:center"><input id="shuffle" type="checkbox"'+(checked.options.shuffleHomes?' checked':'')+(locked?' disabled':'')+'>打乱住处位置</label></td></tr></tbody></table></fieldset>':'')+
   foot(action('back1','上一步'),action('next3','下一步：试玩','btn primary',!checked));
 }
 function preview(){
  return title(3,'试玩确认与发布','完成示例题，再确认发布。发布只会让演示课程线“可选”，不会自动启用。')+
  '<div id="game" class="game"></div>'+foot(action('back2','上一步'),'<span class="actions" style="margin:0">'+action('retry','重玩')+(state.published?action('next4','查看课程线选用','btn primary'):action('publish','确认发布到演示库','btn primary',!state.checked))+'</span>');
 }
 function course(){
  const enabled=state.bindings[state.stage]===true;
  return title(4,'课程线选用','真实课程设置保持不变。这里用演示阶段验证：新玩法发布后是未选状态，要由负责人启用。')+
  '<div class="fields"><label class="full">演示课程线阶段<select id="stage-picker">'+stages.map(x=>'<option'+(state.stage===x?' selected':'')+'>'+escape(x)+'</option>').join('')+'</select></label></div>'+
  '<div class="row"><div><h3 style="margin:0">'+escape(state.name)+'</h3><p class="hint">'+(enabled?'已选玩法 · 默认皮肤：森林小住处':'未选玩法 · 不会出现在本阶段')+'</p></div><span class="state'+(enabled?' on':'')+'">'+(enabled?'已启用':'未启用')+'</span></div>'+
  '<div class="check-row" style="margin-top:10px"><label><input id="stage-enabled" type="checkbox"'+(enabled?' checked':'')+'>在此阶段启用</label>'+(enabled?action('course-preview','按本阶段试玩','btn primary'):'')+'</div>'+
  '<div id="course-game" class="game" hidden></div>'+foot(action('back3','返回玩法预览'),'<a class="btn" href="skin-admin.html">返回皮肤库</a>');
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
  id('summary-skin').textContent=state.pack?'森林小住处':'待配置';
  id('summary-uses').textContent=stages.filter(x=>state.bindings[x]).join('、')||'尚未选用';
  id('work').innerHTML=[info,resources,preview,course][state.step-1]();
  if(state.step===3)draw('game');
 }
 function nextOrder(pairIndex){
  const list=Object.keys(homes);return state.pack.options.shuffleHomes?list.slice(pairIndex+1).concat(list.slice(0,pairIndex+1)):list;
 }
 function draw(target){
  const box=id(target);if(!box||!state.pack)return;
  box.hidden=false;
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
  if(state.gameId!==gameId){state.pack=null;state.checked=false;}
  Object.assign(state,{name,gameId,description});go(2);
 });
 document.addEventListener('change',async e=>{
  if(e.target.id==='manifest'&&!state.published){
   const f=e.target.files?.[0];if(!f)return;const field=e.target;
   if(f.size>32768||!f.name.toLowerCase().endsWith('.json')){error('请选择 32 KB 以内的 .json 文件。');return;}
   try{const raw=JSON.parse(await f.text());if(state.step===2&&!state.published&&field.isConnected)applyPack(raw);}catch(err){if(field.isConnected)error(err instanceof SyntaxError?'文件不是有效的 JSON。':err.message);}
  }
  if(e.target.id==='shuffle'&&!state.published&&state.pack){state.pack.options.shuffleHomes=e.target.checked;state.checked=false;persist();}
  if(e.target.id==='stage-picker'&&stages.includes(e.target.value)){state.stage=e.target.value;attempt=null;render();persist();id('stage-picker').focus();}
  if(e.target.id==='stage-enabled'&&state.published){state.bindings[state.stage]=e.target.checked;attempt=null;render();persist();id('stage-enabled').focus();}
 });
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='reset'){
   if(!confirm('重置本浏览器的演示草稿、发布和课程线选择？'))return;
   state=defaults();go(1);return;
  }
  if(b.dataset.home&&attempt){
   const row=state.pack?.content.pairs[attempt.idx];if(!row)return;
   if(b.dataset.home!==row.home){b.classList.add('bad');id(attempt.target).querySelector('.game-result').textContent='不是这里，再试一次。';return;}
   attempt.idx++;attempt.message='找对啦！再帮下一只小动物。';draw(attempt.target);id(attempt.target).querySelector('.home')?.focus();return;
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
   case 'back1':go(1);break;
   case 'back2':go(2);break;
   case 'back3':if(state.pack)go(3);break;
   case 'next3':if(state.pack)go(3);break;
   case 'retry':attempt=null;draw('game');id('game').querySelector('.home')?.focus();break;
   case 'publish':if(state.pack&&state.checked&&!state.published){state.published=true;go(4);}break;
   case 'next4':if(state.published)go(4);break;
   case 'course-preview':if(state.published&&state.bindings[state.stage]){attempt=null;draw('course-game');id('course-game').querySelector('.home')?.focus();}break;
  }
 });
 render();
})();
