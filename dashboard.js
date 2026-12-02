'use strict';
(() => {
 const KEY='gameplay-learning-stats-v1',LIMIT=3000;
 const ids=new Set([...CATALOG.map(g=>g.id),'single']), kinds=['correct','corrected','wrong','skipped','exited'];
 const tasks=new Set(['repeat','flip','trace']);
 const tally=()=>({correct:0,corrected:0,wrong:0,skipped:0,exited:0});
 let active=null, cache=[], localOK=true, source='local', sort='catalog';
 function read(){
  try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter(r=>Array.isArray(r)&&ids.has(r[0])&&kinds.includes(r[1])).slice(-LIMIT):[];}
  catch{localOK=false;return [];}
 }
 function outcome(tone){
  if(!active||!kinds.includes(tone))return;
  const row=[active,tone];active=null;
  if(localOK){
   const rows=[...read(),row].slice(-LIMIT);
   try{if(localOK){localStorage.setItem(KEY,JSON.stringify(rows));return;}}catch{localOK=false;}
  }
  cache.push(row);cache=cache.slice(-LIMIT);
 }
 function aggregate(rows){
  const counts=Object.fromEntries(CATALOG.map(g=>[g.id,tally()]));
  for(const [id,tone] of rows)if(Object.hasOwn(counts,id))counts[id][tone]++;
  return counts;
 }
 const sampled=Object.fromEntries(CATALOG.map(({id},i)=>[id,{
  correct:28+(i*13)%30,corrected:tasks.has(id)?0:3+(i*3)%10,wrong:tasks.has(id)?0:1+(i*2)%5,skipped:2+(i*5)%8,exited:3+(i*7)%14
 }]));
 const completed=c=>c.correct+c.corrected+c.wrong;
 const entered=c=>completed(c)+c.skipped+c.exited;
 const ratio=(n,d)=>d?n/d:null;
 const pct=(n,d)=>d?new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:1}).format(n/d):'—';
 const metrics=[
  {title:'正确率',value:c=>[c.correct,completed(c)],className:'correct'},
  {title:'订正率',value:c=>[c.corrected,completed(c)],className:'corrected'},
  {title:'跳出率',value:c=>[c.exited,entered(c)],className:'exited'},
  {title:'跳过率',value:c=>[c.skipped,entered(c)],className:'skipped'},
 ];
 function stat(n,d,key,label){
  const box=el('div','db-stat db-'+key);
  box.append(el('b','',pct(n,d)),el('small','',d?n+' / '+d:'暂无分母'));
  if(d)box.setAttribute('aria-label',label+' '+pct(n,d)+'，'+n+' / '+d);
  return box;
 }
 function makeCell(n,d,meta){
  const td=el('td');td.append(el('span','db-mobile-label',meta.title),stat(n,d,meta.className,meta.title));return td;
 }
 function render(){
  const local=source==='local',base=read(),data=local?aggregate([...base,...cache]):sampled;
  const total=tally();
  for(const c of Object.values(data))for(const k of kinds)total[k]+=c[k];
  $('db-local').setAttribute('aria-pressed',String(local));$('db-sample').setAttribute('aria-pressed',String(!local));
  $('db-source').textContent=local?'当前浏览器 · 学习试玩':'示例数据 · 不是真实学习记录';
  $('db-source').dataset.sample=String(!local);
  $('db-storage').hidden=localOK||!local;
  const cards=$('db-kpis');cards.replaceChildren();
  for(const [label,value,sub,key] of [
   ['进入题目',String(entered(total)),'每进入一道题计 1 次','entered'],
   ['正确率',pct(total.correct,completed(total)),total.correct+' 次答对或达标 / '+completed(total)+' 次有结果','correct'],
   ['订正率',pct(total.corrected,completed(total)),total.corrected+' 次订正答对 / '+completed(total)+' 次有结果','corrected'],
   ['跳出率',pct(total.exited,entered(total)),total.exited+' 次离开未作完 / '+entered(total)+' 次进入','exited']
  ]){
   const card=el('div','db-kpi db-'+key);card.append(el('span','',label),el('strong','',value),el('small','',sub));cards.append(card);
  }
  $('db-empty').hidden=!local||entered(total)>0;
  const order=[...CATALOG],compare=(a,b,n,d)=>{const x=ratio(n(data[a.id]),d(data[a.id])),y=ratio(n(data[b.id]),d(data[b.id]));return (y??-1)-(x??-1)||entered(data[b.id])-entered(data[a.id]);};
  if(sort==='entered')order.sort((a,b)=>entered(data[b.id])-entered(data[a.id]));
  if(sort==='correct')order.sort((a,b)=>compare(a,b,c=>c.correct,completed));
  if(sort==='exit')order.sort((a,b)=>compare(a,b,c=>c.exited,entered));
  const rows=$('db-rows');rows.replaceChildren();
  for(const g of order){
   const c=data[g.id],tr=el('tr'),name=el('th','db-game');name.scope='row';
   const icon=el('span','db-game-icon',g.icon);icon.setAttribute('aria-hidden','true');
   name.append(icon,el('span','',g.name));tr.append(name);
   const impressions=el('td');impressions.append(el('span','db-mobile-label','进入 / 有结果'),el('b','',String(entered(c))),el('small','db-volume',' / '+completed(c)));tr.append(impressions);
   for(const meta of metrics){const [n,d]=meta.value(c);tr.append(makeCell(n,d,meta));}
   rows.append(tr);
  }
 }
 let previous='bubble';
 function route(show,game){
  if(!show&&ids.has(game))previous=game;
  document.body.classList.toggle('show-data',show);
  $('data-board').hidden=!show;
  const link=$('open-data');
  if(show){link.setAttribute('aria-current','page');$('db-back').href='#'+previous;render();window.scrollTo(0,0);$('db-title').focus({preventScroll:true});}
  else link.removeAttribute('aria-current');
 }
 $('db-local').onclick=()=>{source='local';render();};
 $('db-sample').onclick=()=>{source='sample';render();};
 $('db-sort').onchange=e=>{sort=e.target.value;render();};
 window.addEventListener('pagehide',()=>outcome('exited'));
 window.addEventListener('storage',e=>{if(e.key===KEY&&!$('data-board').hidden)render();});
 globalThis.gameDataBoard={route,
  start(id){if(ids.has(id)){outcome('exited');active=id;}},
  finish(id,won,mistake){if(id===active)outcome(!won?'wrong':(tasks.has(id)||!mistake)?'correct':'corrected');},
  close:outcome
 };
})();
