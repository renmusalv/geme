'use strict';
window.addEventListener('DOMContentLoaded',()=>{
 const stage=document.getElementById('stage'),toggle=document.getElementById('report-toggle'),form=document.getElementById('report-form'),
  context=document.getElementById('report-context'),status=document.getElementById('report-status'),desc=form.elements.description,
  category=form.elements.category,submit=form.querySelector('button[type=submit]'),drafts=new Map();
 let current,submitting=false;
 const expanded=(flag,focus=false)=>{toggle.setAttribute('aria-expanded',String(flag));form.hidden=!flag;toggle.textContent=flag?'收起':'提问题';if(flag&&focus)desc.focus();};
 const notice=(text,type='')=>{status.textContent=text;status.dataset.type=type;};
 const keepDraft=()=>{if(current)drafts.set(current.key,[desc.value,category.value]);};
 function sync(){
  const game=CATALOG.find(x=>x.id===stage.dataset.game),skin=Number(stage.dataset.skin||'0');
  if(!game||!game.skins[skin])return;
  const key=game.id+':'+skin;if(key===current?.key)return;
  keepDraft();current={key,game:game.id,skin};
  context.textContent=game.name+' · '+game.skins[skin];
  const saved=drafts.get(key);desc.value=saved?.[0]||'';category.value=saved?.[1]||'交互';
  expanded(false);notice('');toggle.disabled=submitting;
 }
 sync();new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-game','data-skin']});
 toggle.onclick=()=>{expanded(form.hidden,true);if(!form.hidden)notice('');};
 form.onsubmit=async e=>{
  e.preventDefault();if(!current||submitting)return;
  const origin=current,description=desc.value.trim();
  if(description.length<4){notice('请至少填写 4 个字。','error');desc.focus();return;}

  const game=CATALOG.find(item=>item.id===origin.game);
  const file=new Blob(['\ufeff', '玩法：'+game.name+'\n皮肤：'+game.skins[origin.skin]+'\n分类：'+category.value+'\n\n'+description+'\n'],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(file), link=document.createElement('a');
  link.href=url;link.download='试玩反馈-'+game.name+'.txt';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  notice('已发起下载，请把反馈文本发给组织试玩的同事。','success');
 };
});
