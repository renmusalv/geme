'use strict';
(() => {
 const KEY='geme-skin-library-v1';
 const LIST= {"bubble":[["space","星际气泡舱"],["cloud","云端气球节"],["snow","阅读 L1 · 雪原"],["camp","阅读 L1 · 营地"],["bath-duck","英语 · 小黄鸭浴室"],["bath-mint","英语 · 薄荷绿浴室"],["chick-forest","森林 · 小黄鸡"]],"mole":[["coral","海底珊瑚洞"],["cookie","烘焙饼干屋"],["shell","阅读 L1 · 贝壳沙坑"],["ocean","英语 · 海底寻宝"],["grass","欢乐草地"]],"repeat":[["egg","彩蛋孵化屋"],["gift","惊喜礼盒屋"],["stage","阅读 L1 · 彩蛋小剧场"],["farm","英语 · 农场孵化屋"]],"drag":[["tub","玩具浴缸"],["space","星际补给站"],["river","阅读 L1 · 河边喂河马"],["pool","英语 · 河马水池"]],"flip":[["forest","森林叶片卡"],["robot","机器人芯片卡"],["leaves","阅读 L1 · 叶片记忆"],["animal","英语 · 动物图卡"]],"find":[["street","通用界面"]],"bridge":[["oasis","沙漠绿洲"],["lava","熔岩洞窟"],["creek","阅读 L1 · 溪边踏石"],["story","英语 · 故事里的小桥"]],"spell":[["shell","沙滩贝壳拼词"],["snow","雪山营地"],["coast","阅读 L1 · 海岸贝壳"],["craft","英语 · 拼词手作台"]],"order":[["journal","绘本手账排序"],["train","轨道车厢排序"],["flower","阅读 L1 · 花圃成长记"],["seed","英语 · 种子手账"]],"group":[["castle","城堡宝箱分类"],["cargo","太空货舱分类"],["organizer","阅读 L1 · 小小收纳站"],["class","英语 · 教室分类架"]],"trace":[["sand","海底沙画板"],["laser","宇宙激光描画"],["sea","阅读 L1 · 浅海画板"],["paper","英语 · 纸上描画"]],"puzzle":[["pirate","海盗藏宝拼板"],["magnet","太空磁力拼板"],["voyage","阅读 L1 · 航海拼板"],["desk","英语 · 桌边拼图"]],"voice":[["picnic","田园野餐"],["moon","月球早餐站"],["grass","阅读 L1 · 草地野餐"],["breakfast","英语 · 早餐故事"]],"link":[["island","海岛寻宝"],["forest","森林寻物"],["space","星际卡舱"],["coast","阅读 L1 · 海边寻物"],["repair","英语 · 玩具修理台"]],"reading":[["forest","林间绘本"],["island","海岛故事书"],["space","星空阅读舱"],["mobile","阅读 L1 · 流动绘本车"],["tent","英语 · 帐篷故事角"]],"selection":[["forest","太空答题舱"],["storybook","林间绘本"],["l1-post","阅读 L1 · 小小邮局"],["l1-pond","阅读 L1 · 池塘观察站"]]};
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const seeds=[
  {id:'reading-l1',name:'阅读 L1',style:'绘本插画 · 自然场景',color:'#357d68'},
  {id:'english',name:'英语',style:'明快配色 · 日常与想象',color:'#7155c7'},
  {id:'general',name:'通用项目',style:'轻松、清楚、易识别',color:'#3b63cd'}
 ];
 const fresh=()=>({projects:[],skins:[],bindings:{},usage:{},platformDefaults:{},disabledBuiltins:{}});
 const acceptsBackground=(game,base)=>game==='bubble'||game==='mole'&&['b-shell','b-ocean'].includes(base);
 function withoutExamples(s){
  const projects=s.projects.filter(p=>{
   const example=seeds.find(x=>x.id===p.id);
   return !example||p.legacyRetained||p.name!==example.name||p.style!==example.style||p.color!==example.color||s.skins.some(x=>x.project===p.id)||Object.keys(s.bindings).some(k=>k.startsWith(p.id+':'))||Object.keys(s.usage||{}).some(k=>k.startsWith(p.id+':'));
  }).map(p=>seeds.some(x=>x.id===p.id)?{...p,legacyRetained:true}:p);
  const usage={...s.usage},bindings={...s.bindings};
  const former=id=>id==='b-forest'?'b-storybook':id,uniq=a=>[...new Set(a)];
  for(const p of projects){
   const from=p.id+':reading',to=p.id+':selection';
   const old=usage[from],current=usage[to];
   if(old||bindings[from]){
    usage[to]={enabled:current?.enabled===true||old?.enabled===true||(!old&&Boolean(bindings[from])),
      ids:uniq([...(current?.ids||[]),...(old?.ids||(bindings[from]?[bindings[from]]:[])).map(former)])};
    if(!bindings[to]&&bindings[from])bindings[to]=former(bindings[from]);
    delete usage[from];delete bindings[from];
   }
  }
  const retired=id=>['b-island','b-space','b-chalk','b-mat','b-mobile','b-tent'].includes(id);
  const fallback=id=>retired(id)?'b-forest':id;
  for(const p of projects){
   const k=p.id+':selection';
   if(Array.isArray(usage[k]?.ids))usage[k]={...usage[k],ids:uniq(usage[k].ids.map(fallback))};
   if(retired(bindings[k]))bindings[k]=fallback(bindings[k]);
  }
  const defaults={...s.platformDefaults},disabled={...s.disabledBuiltins};
  if(defaults.reading&&!defaults.selection)defaults.selection=former(defaults.reading);
  delete defaults.reading;
  if(retired(defaults.selection))delete defaults.selection;
  const order=Object.keys(LIST);
  for(const p of projects)for(const g of order){
   const k=p.id+':'+g;const existing=bindings[k];
   if(typeof existing==='string'&&!own(usage,k))usage[k]={enabled:true,ids:[existing]};
  }
  return {...s,projects,usage,bindings,platformDefaults:defaults,disabledBuiltins:disabled,skins:s.skins.map(({project,...skin})=>skin.game==='reading'?{...skin,game:'selection',base:fallback(former(skin.base))}:skin.game==='selection'&&retired(skin.base)?{...skin,base:fallback(skin.base)}:skin)};
 }
 const safeImage=s=>typeof s==='string'&&s.length<610000&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
 const list=(g)=>((own(LIST,g)&&LIST[g])||[]).map(([id,name],i)=>({id:'b-'+id,name,game:g,source:'builtin',status:'active',isDefault:!i,version:1}));
 function read(){try {const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.projects)&&Array.isArray(s.skins)&&s.bindings&&typeof s.bindings==='object')return withoutExamples(s);}catch{}return fresh();}
 const write=s=>localStorage.setItem(KEY,JSON.stringify(s));
 const custom=(s,g)=>s.skins.filter(x=>x.game===g);
 const inventory=(s,g)=>[...list(g).map(x=>({...x,status:s.disabledBuiltins?.[g]?.includes?.(x.id)?'inactive':'active'})),...custom(s,g)];
 const activeSkins=(s,g)=>inventory(s,g).filter(x=>x.status==='active');
 const platformDefault=(s,g)=>{
  const active=activeSkins(s,g);
  return active.find(x=>x.id===s.platformDefaults?.[g])||active[0];
 };
 const all=(s,p,g)=>{
  const preferred=platformDefault(s,g);
  return inventory(s,g).map(x=>({...x,isDefault:preferred?.id===x.id}));
 };
 const skin=(s,p,g,id)=>all(s,p,g).find(x=>x.id===id);
 function setPlatformDefault(s,g,id){
  if(!activeSkins(s,g).some(x=>x.id===id))return '只有已发布且启用的皮肤可以设为平台默认。';
  s.platformDefaults??={};s.platformDefaults[g]=id;
 }
 function setSkinStatus(s,g,id,next){
  const x=skin(s,'platform',g,id);
  if(!x||x.status==='draft'||!['active','inactive'].includes(next))return '这套皮肤目前不能执行该操作。';
  if(x.status===next)return;
  if(next==='inactive'&&x.isDefault)return activeSkins(s,g).length<2?'这是该玩法唯一可用的皮肤，不能停用。':'请先将另一套已发布的皮肤设为平台默认，再停用这套。';
  if(x.source==='builtin'){
   s.disabledBuiltins??={};const ids=new Set(s.disabledBuiltins[g]||[]);
   if(next==='inactive')ids.add(id);else ids.delete(id);
   s.disabledBuiltins[g]=[...ids];
  }else s.skins.find(z=>z.game===g&&z.id===id).status=next;
  if(next==='inactive')for(const p of s.projects){
   const cfg=config(s,p.id,g);if(cfg.ids.includes(id))setUsage(s,p.id,g,{enabled:cfg.enabled,ids:cfg.ids.filter(x=>x!==id)});
  }
 }
 const key=(p,g)=>p+':'+g;
 const config=(s,p,g)=>{
  const cfg=s.usage?.[key(p,g)];
  const available=activeSkins(s,g);
  const ids=Array.isArray(cfg?.ids)?[...new Set(cfg.ids)]:[];
  return {enabled:cfg?.enabled===true,ids,selected:ids.map(id=>available.find(x=>x.id===id)).filter(Boolean)};
 };
 const effective=(s,p,g)=>{
  const {enabled,selected}=config(s,p,g);
  return (enabled&&(selected.find(x=>x.id===s.bindings[key(p,g)])||selected[0]))||platformDefault(s,g);
 };
 function setUsage(s,p,g,cfg){
  if(!s.projects.some(x=>x.id===p)||!own(LIST,g))return;
  const k=key(p,g);s.usage??={};s.usage[k]={enabled:cfg.enabled===true,ids:[...new Set(cfg.ids)]};
  const valid=config(s,p,g).selected;
  if(!valid.some(x=>x.id===s.bindings[k]))delete s.bindings[k];
 }
 const id=prefix=>prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));
 function stagePlaylist(s,p,games){
  if(!p||!s.projects.some(x=>x.id===p))return [];
  return games.flatMap(game=>{
   const {enabled,selected}=config(s,p,game.id);
   if(!enabled)return [];
   const first=effective(s,p,game.id);
   return first?[first,...selected.filter(x=>x.id!==first.id)].map(skin=>({game,skin})):[];
  });
 }
 function tryView(params,game,snapshot){
  const p=params.get('skinProject');if(!p||!own(LIST,game.id))return null;
  const s=snapshot||read();if(p!=='platform'&&!s.projects.some(x=>x.id===p))return null;
  const explicit=params.get('previewSkin');const candidate=explicit?skin(s,p,game.id,explicit):null;
  const x=p==='platform'?(candidate||platformDefault(s,game.id)):(candidate?.status==='active'&&config(s,p,game.id).selected.some(k=>k.id===candidate.id)?candidate:effective(s,p,game.id));
  if(!x)return null;
  const base=list(game.id).find(k=>k.id===(x.source==='builtin'?x.id:x.base));
  const index=game.skins.indexOf(base?.name);
  const image=safeImage(x.image)?x.image:'';
  const isBackground=image&&acceptsBackground(game.id,x.base)&&x.placement!=='frame';
  const pck=x.pack, keys=['scene','foreground','characterIdle','characterBlow','bubble','hitEffect','missEffect'];
  let pack=null;
  if(game.id==='bubble'&&pck&&keys.filter(k=>k!=='foreground').every(k=>safeImage(pck.assets?.[k]))){
   const assets=Object.fromEntries(keys.filter(k=>safeImage(pck.assets[k])).map(k=>[k,pck.assets[k]]));
   const bound=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>typeof v==='number'&&v>=0&&v<=1);
   const num=(n,min,max,backup)=>typeof n==='number'&&Number.isFinite(n)?Math.min(max,Math.max(n,min)):backup;
   pack={assets,characterRect:bound(pck.layout?.characterRect,4)?pck.layout.characterRect:[.03,.60,.21,.35],origin:bound(pck.layout?.bubbleOrigin,2)?pck.layout.bubbleOrigin:[.219,.785],motions:{launch:num(pck.motions?.launch,330,700,530),blow:num(pck.motions?.blow,220,850,520),hit:num(pck.motions?.hit,200,500,350),miss:num(pck.motions?.miss,160,500,280)}};
  }
  return {index:index<0?0:index,id:x.id,version:x.version,background:pack?.assets.scene||(isBackground?image:''),frameArt:!pack&&!isBackground?image:'',pack};
 }
 globalThis.skinAdminStore={KEY,list,all,read,write,effective,config,setUsage,key,id,skin,safeImage,acceptsBackground,tryView,stagePlaylist,platformDefault,setPlatformDefault,setSkinStatus};
})();
