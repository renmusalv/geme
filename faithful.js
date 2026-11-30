'use strict';
// Measurements are normalized to the 400 × 225 original artwork viewport.
// The original local fills supply scenery and sprites. Game state lives in DOM controls.
const framed=(node,x,y,w,h)=>{
 Object.assign(node.style,{left:x/4+'%',top:y/2.25+'%',width:w/4+'%',height:h/2.25+'%'});
 node.classList.add('shot-frame');return node;
};
const original=()=>SKINS[d.id][c.skin]+'.webp';
function paint(rect,{source=rect,asset=original(),mask}={}){
 const e=framed(el('span','shot-paint'),...rect);
 e.setAttribute('aria-hidden','true'); tex(e,source,asset);
 if(mask)e.style.clipPath=mask; return e;
}
function tex(e,[x,y,w,h],asset=original()){
 Object.assign(e.style,{backgroundImage:'url("'+siteAsset('assets/'+asset)+'")',backgroundSize:(400/w*100)+'% '+(225/h*100)+'%',backgroundPosition:(x/(400-w)*100||0)+'% '+(y/(225-h)*100||0)+'%'});
 return e;
}
function sprite(b,rect,mask){
 const art=el('span','shot-sprite');if(mask)art.style.clipPath=mask;
 tex(art,rect);b.textContent='';b.append(art);b.classList.add('has-art');return b;
}
function scene(cls=''){const x=el('div','shot '+cls);return x}
function markButton(label,fn,cls=''){const b=tile(label,fn,'shot-tile '+cls);b.setAttribute('aria-label',label||'互动区域');return b;}
function rectButton(x,label,action,rect,cls=''){const b=framed(markButton(label,action,cls),...rect);x.append(b);return b;}
function setFont(e,u){e.style.fontSize=u/4+'cqw';return e;}
function centered(n,i,cx,gap,w,y,h){return [cx+gap*(i-(n-1)/2)-w/2,y,w,h]}
function isDefaultItems(){return c.items===d.items.join('\n')}
function hideLabel(b){b.textContent='';b.classList.add('invisible-hit');return b;}
function posRect(e,rect){return framed(e,...rect)}
function patch(x,rect,source,mask){x.append(paint(rect,{source,mask}));}
function cleanBand(x,rect,style){const z=framed(el('span','shot-paint'),...rect);Object.assign(z.style,style);x.append(z);return z}
const ppct=(a,b)=>a/b*100+'%';
const circle='ellipse(48% 48% at 50% 50%)';
const itemNames={'🍎':'苹果','🍦':'冰淇淋','🍇':'葡萄','🍌':'香蕉','🐱':'小猫','🐰':'小兔','🐶':'小狗','🐦':'小鸟','🥚':'鸡蛋','🌙':'月亮','☁️':'白云','☀️':'太阳','▧':'田地','🎩':'帽子','⚽':'皮球','☕':'杯子','📕':'书'};
function naming(b,v){if(itemNames[v])b.setAttribute('aria-label',itemNames[v]);return b;}
const shotBaseRender=render;
render=function(){
 const st=$('stage');st.classList.toggle('faithful',d.id!=='bubble');
 if(d.id!=='voice')$('voice-tools')?.replaceChildren();
 shotBaseRender();
 if(d.id==='voice'&&isDefaultItems()&&c.prompt===d.prompt)st.dataset.spoken=d.prompt;
 if(d.id==='repeat'&&c.skin===1&&c.prompt===d.prompt)st.querySelector('.prompt-copy').textContent='点一点，打开惊喜礼盒。';
 if(d.id==='link'&&c.skin===1&&c.prompt===d.prompt){st.querySelector('.prompt-copy').textContent='找一找，给物品配上英文单词。';st.dataset.spoken='找一找，给物品配上英文单词。';}
 if(d.id==='trace'&&c.shape!=='a'&&c.prompt===d.prompt){const message=c.shape==='wave'?'沿虚线描画波浪。':'沿虚线描画折线。';st.querySelector('.prompt-copy').textContent=message;st.dataset.spoken=message;}
};
$('fullscreen').onclick=async()=>{const st=$('stage');if(document.fullscreenElement){await document.exitFullscreen();return;}if(document.body.classList.contains('game-expanded')){document.body.classList.remove('game-expanded');return;}try{if(st.requestFullscreen){await st.requestFullscreen();return}}catch{}document.body.classList.add('game-expanded');};
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('game-expanded')});
PLAY.mole=()=>{
 const x=scene('mole-shot'),holes=[[48,109,84,44],[155,109,87,44],[264,109,88,44],[48,165,84,45],[155,165,89,45],[263,165,89,45]];
 // Reuse the exact illustrated empty holes wherever the supplied fill shows an example pop-up.
 patch(x,[151,72,94,83],[44,72,94,83],'polygon(14% 0,85% 0,88% 35%,100% 54%,100% 84%,90% 100%,4% 100%,2% 55%,14% 42%)');
 patch(x,[260,136,92,77],[153,136,92,77],'polygon(13% 0,86% 0,100% 46%,100% 84%,96% 100%,0 100%,0 48%,15% 37%)');
 const readyToStart=!s.running&&!s.ended&&!isLearning();
 if(readyToStart){const b=rectButton(x,'开始',()=>{s.running=true;say('游戏开始，看到目标就点。');popMole();},[161,59,78,31],'scene-cta');b.setAttribute('aria-label','开始');}
 for(const entry of s.moleSlots){
  const [hx,hy,hw]=holes[entry.hole],bomb=entry.item===MOLE_BOMB,v=bomb?'炸弹':m.items[entry.item],key=bomb?'bomb':moleKey(v);
  const art=key==='apple'?[163,77,73,66]:key==='banana'?[270,139,74,67]:null;
  const b=rectButton(x,v,()=>tapMole(entry,b),[hx+6,hy-32,hw-12,62],'mole-person');
  b.setAttribute('aria-label','出现 '+(bomb?'炸弹':v));b.dataset.focus='mole-'+entry.hole;
  if(art)sprite(b,art,'polygon(10% 100%,0 86%,5% 60%,9% 38%,23% 14%,42% 0,61% 0,79% 14%,92% 39%,96% 61%,100% 84%,91% 100%)');
  else {
   b.classList.add(bomb?'mole-bomb':'custom-pop');const content=el('span','mole-custom-label',bomb?'💣':v);
   b.replaceChildren(content);b.title=bomb?'炸弹':v;setFont(content,bomb?42:[...v].length>9?12:[...v].length>4?16:24);
  }
  b.disabled||=Boolean(entry.status);
 }
 return x;
};
PLAY.repeat=()=>{
 const x=scene('repeat-shot'),r=c.skin===0?[106,48,191,168]:[105,38,179,165],reveal=c.skin===0?[146,88,107,103]:[139,91,117,99],v=m.items[1];
 const b=rectButton(x,s.win?v:m.items[0],()=>{s.hits++;if(s.hits>=c.count){finish(true,'完成啦，奖励已解锁！');speak(v);}else say('继续点一点。','progress');render();},r,'object-shell');
 hideLabel(b);b.setAttribute('aria-label',(s.win?'奖励 ': '点击 ')+m.items[s.win?1:0]);
 if(!s.win){
  const r=c.skin?[121,100,143,94]:[111,50,179,157],cover=cleanBand(x,r,{});
  cover.classList.add(c.skin?'gift-closed':'egg-closed');
  cover.style.opacity=1-s.hits/(c.count+1);
  if(!isDefaultItems()&&m.items[0]!=='🥚'){cover.textContent=m.items[0];cover.classList.add('prize');}
 }else if(v!=='A'){
  const cover=cleanBand(x,reveal,{borderRadius:'40%',background:c.skin?'linear-gradient(#dff6ff,#a6d1fc)':'linear-gradient(#e9f3ff,#bacde8)'});
  cover.classList.add('repeat-reveal','prize');cover.textContent=v;
 }
 if(!s.ended&&s.hits>0)b.classList.add('tapped');
 return x;
};
const foodArt={'🍎':[105,165,49,51],'🍦':[175,170,41,48],'🍇':[238,172,48,47]};
const foodMask={
 '🍎':'polygon(42% 5%,53% 2%,70% 0,83% 4%,83% 13%,74% 22%,84% 22%,96% 34%,97% 59%,89% 80%,78% 92%,62% 95%,52% 92%,37% 95%,23% 91%,10% 79%,4% 63%,4% 42%,14% 31%,29% 24%,46% 25%,43% 16%)',
 '🍦':'polygon(50% 1%,66% 7%,73% 17%,83% 21%,92% 31%,93% 42%,86% 50%,74% 50%,57% 85%,48% 93%,40% 88%,25% 56%,16% 49%,9% 45%,9% 37%,16% 25%,24% 21%,29% 9%,38% 4%)',
 '🍇':'polygon(46% 6%,60% 4%,61% 1%,75% 2%,87% 8%,95% 23%,92% 34%,83% 38%,82% 54%,72% 63%,69% 75%,58% 83%,49% 86%,43% 95%,28% 97%,20% 89%,17% 73%,7% 69%,5% 55%,10% 45%,17% 43%,21% 27%,36% 22%,43% 22%)'
};
PLAY.drag=()=>{
 const x=scene('feed-shot'),refs=c.skin?[64,172,260,52]:[65,177,255,47],originalFood=Object.keys(foodArt);
 cleanBand(x,[105,163,186,23],{background:c.skin?'linear-gradient(#bcc8ed,#bbc6ed)':'linear-gradient(#36c5ec,#40c9ee)',borderRadius:'8%'});
 const platform=cleanBand(x,refs,{background:c.skin?'linear-gradient(155deg,#dfe3fd,#b3bfeb)':'linear-gradient(150deg,#fff6d2,#fae7a8)'});
 platform.classList.add('feed-tray');
 const move=(i,j)=>{if(j!==0)return;if(i===m.answer[0]){s.matched.add(i);finish(true,'河马吃到正确的食物啦！');render();}else wrongGlow(i,'河马想吃的是另一件食物。');};
 const dest=rectButton(x,m.items.at(-1),null,c.skin?[178,52,122,107]:[179,54,116,106],'hippo');
 dest.setAttribute('aria-label','接收对象 '+(m.items.at(-1)==='🦛'?'河马':m.items.at(-1)));if(m.items.at(-1)==='🦛')hideLabel(dest);
 drop(dest,0,move);if(s.win){const heart=framed(el('span','feed-heart','♥'),257,58,35,33);x.append(heart);}
 m.items.slice(0,-1).forEach((v,i)=>{
   if(s.matched.has(i))return;
   const n=m.items.length-1,wide=Math.min(47,184/n),b=rectButton(x,v,null,centered(n,i,194,Math.min(67,238/n),wide,168,48),'food '+stateFor(i));
   naming(b,v);if(originalFood.includes(v)){
    const crop=foodArt[v].slice();sprite(b,crop,foodMask[v]);
   }else setFont(b,Math.min(23,wide*.62));
   withDrag(b,i,move);
 });return x;
};
function stateFor(i){return s.selected===i?'sel':s.glow===i?'bad':''}
PLAY.find=()=>{
 const x=scene('find-shot'),birds=c.skin?[[96,91,45,41],[260,145,48,42]]:[[88,84,46,43],[260,145,46,43]];
 x.onclick=e=>{if(!s.ended&&!e.target.closest('button')){mistake('这里没有要找的目标，再看看。');if(s.ended)render();}};
 const native=m.items.length>=2&&m.items[0]==='🐦'&&m.items[1]==='🐦';
 if(!native){patch(x,birds[0],[55,84,46,43],circle);patch(x,birds[1],[306,144,46,43],circle);}
 const coords=[[95,83,37,39],[266,141,39,43],[58,177,36,36],[296,74,36,36],[337,157,36,36],[39,143,36,36],[215,173,36,36],[184,106,36,36],[339,111,36,36],[117,151,36,36],[238,103,36,36],[153,183,36,36]];
 m.items.forEach((v,i)=>{
  const found=s.matched.has(i),b=rectButton(x,v,()=>oneOf(i),native&&i<2?birds[i]:coords[i],'scene-object '+(found?'good':s.glow===i?'bad':''));
  b.dataset.focus='object-'+i;b.setAttribute('aria-label','场景物品 '+(itemNames[v]||v)+'，位置 '+(i+1));
  if(native&&i<2)hideLabel(b);else setFont(b,24);
  if(found){b.disabled=true;b.append(el('span','find-check','✓'));}
 });
 return x;
};
PLAY.flip=()=>{
 const x=scene('flip-shot'),cols=m.pairs.length===2?2:m.pairs.length>4?5:m.pairs.length===4?4:3;
 const green=c.skin===0,defaultLayout=cols===3&&m.pairs.length===3;
 const tops=green?[[93,60,70,71],[164,60,72,71],[236,60,70,71]]:[[96,61,67,68],[165,61,69,68],[235,61,70,68]];
 const bottoms=green?[[94,130,70,69],[164,130,72,69],[233,130,73,69]]:[[96,132,68,65],[165,132,69,65],[236,132,69,65]];
 if(!defaultLayout)cleanBand(x,[90,58,225,150],{background:green?'linear-gradient(#9cce79,#a9d97d 38%,#8fc84f)':'linear-gradient(#b6d5ee,#dce7f7)',borderRadius:'9%'});
 const shape=green?'polygon(22% 9%,43% 6%,54% 7%,54% 3%,66% 0,71% 7%,66% 12%,80% 12%,93% 25%,99% 47%,94% 74%,78% 94%,56% 99%,25% 93%,7% 77%,0 51%,4% 31%)':'polygon(12% 0,87% 0,100% 13%,100% 87%,87% 100%,13% 100%,0 87%,0 13%)';
 s.deck.forEach((i,lane)=>{
  const pair=Math.floor(i/2),match=s.matched.has(pair),seen=s.picked.includes(i),label=m.pairs[pair][i%2];
  const w=Math.min(69,217/cols),r=defaultLayout?(lane<3?tops[lane]:bottoms[lane-3]):centered(cols,lane%cols,200,w+2,w,61+Math.floor(lane/cols)*70,68);
  const b=rectButton(x,match||seen?label:'',()=>{
   if(s.picked.length===2||s.picked.includes(i)||match)return;
   s.picked.push(i);
   if(s.picked.length===2){
    if(Math.floor(s.picked[0]/2)===pair){s.matched.add(pair);s.picked=[];if(s.matched.size===m.pairs.length)finish();else say('配成一对！','good');}
    else{s.flipMiss=true;say('不是同一组，记住它们的位置。','bad');after(()=>{s.flipMiss=false;s.picked=[];render()},820);}
   }render();
  },r,'flip-card '+(match?'good face':seen?(s.flipMiss?'face bad':'face'):'backface'));
  b.style.clipPath=shape;
  if(!seen&&!match)sprite(b,bottoms[0],shape);
  else if(label==='🐶')sprite(b,tops[0],shape);
  else setFont(b,label.length>4?14:28);
  b.disabled||=match;b.dataset.focus='flip-'+lane;b.setAttribute('aria-label',seen||match?(itemNames[label]||label):'翻开卡片 '+(lane+1));
 });return x;
};
PLAY.spell=()=>{
 const x=scene('spell-shot'),used=new Set(Object.values(s.placed)),wide=m.stock&&m.items.length>4;
 const move=(i,j)=>{
  if(s.ended||s.placed[j]!==undefined||used.has(i)||!m.items[i]||m.target[j]===undefined)return;
  if(!spellMatches(m,i,j)){wrongGlow(i,c.retry?'这个位置不对，再试一次。':'这个位置不对。');return;}
  s.placed[j]=i;s.selected=null;s.glow=null;
  if(Object.keys(s.placed).length===m.target.length)finish();else say('放对了！','good');render();
 };
 const wireSource=(b,v,i)=>{b.setAttribute('aria-label',v);b.setAttribute('aria-pressed',String(s.selected===i));withDrag(b,i,move);};
 const wireSlot=(b,j)=>{
  const k=s.placed[j];b.setAttribute('aria-label',k===undefined?'空格 '+(j+1):'已放入 '+m.items[k]);b.disabled||=k!==undefined;drop(b,j,move);
 };
 if(m.stock){
  const picture=wide?el('div','spell-stock-picture'):x;
  if(wide){x.classList.add('spell-wide');x.append(picture);}
  const patchRect=wide?[115,118,185,48]:[128,118,156,47];
  if(wide){patchRect[1]*=225/166;patchRect[3]*=225/166;}
  cleanBand(picture,patchRect,{background:c.skin?'#edf5ff':'#ffe7a6',borderRadius:wide?'7%':'18%'});
  const bank=wide?el('div','spell-stock-bank'):x;
  if(wide){bank.setAttribute('aria-label','可放入的卡片');x.append(bank);}
  else cleanBand(x,[86,166,228,59],{background:c.skin?'linear-gradient(100deg,#f0f7ff,#edf4fd 60%,#e6effa)':'linear-gradient(165deg,#ffe6a1,#ffe9ad)',borderRadius:'18%'});
  for(const [lane,i] of s.order.entries()){
   if(used.has(i)&&!wide)continue;
   const r=centered(s.order.length,lane,197,51,44,172,44);
   const v=m.items[i],b=wide?tile(v,null,'letter spell-live-chip '+stateFor(i)):rectButton(x,v,null,r,'letter '+stateFor(i));
   if(wide){
    bank.append(b);
    if(used.has(i)){b.classList.add('spell-used');b.disabled=true;}
   }else setFont(b,26);
   wireSource(b,v,i);
  }
  m.target.forEach((_,j)=>{
   const k=s.placed[j],r=centered(m.target.length,j,200,45,43,119,42);
   if(wide){r[1]*=225/166;r[3]*=225/166;}
   const b=rectButton(picture,k===undefined?'':m.items[k],null,r,'letter word-slot '+(k!==undefined?'filled':''));
   if(k!==undefined)setFont(b,26);wireSlot(b,j);
  });
  return x;
 }
 const board=el('div','spell-live-board'),sentence=el('div','spell-sentence'),bank=el('div','spell-bank');
 if(m.spelling.mode==='word'&&m.sections.every(part=>part.slot!==undefined)){
  sentence.classList.add('spell-letter-grid');
  sentence.style.setProperty('--slots',m.target.length);
  sentence.style.setProperty('--slots-compact',m.target.length>5?Math.ceil(m.target.length/2):m.target.length);
 }
 sentence.setAttribute('aria-label','待补全内容');bank.setAttribute('aria-label','可放入的卡片');
 for(const part of m.sections){
  if(part.text!==undefined){for(const text of part.text.split(/(\s+)/u).filter(Boolean))sentence.append(el('span','spell-fixed',text));continue;}
  const j=part.slot,k=s.placed[j],v=k===undefined?'':m.items[k];
  const b=tile(v,null,'letter spell-live-slot '+(k!==undefined?'filled':''));
  b.dataset.size=String(Math.min(9,spellGraphemes(m.target[j]).length));sentence.append(b);wireSlot(b,j);
 }
 for(const i of s.order){
  const v=m.items[i],b=tile(v,null,'letter spell-live-chip '+stateFor(i));bank.append(b);
  if(used.has(i)){b.classList.add('spell-used');b.disabled=true;b.setAttribute('aria-hidden','true');}
  wireSource(b,v,i);
 }
 board.append(sentence,bank);x.append(board);return x;
};
// Original scene coordinates, in the same 400 × 225 space as the illustration.
// The framed art stays painted once; only the plant moves into each slot.
const ORDER_LAYOUT=[
 {cards:[[91,65,69,67],[171,65,69,67],[253,65,71,67]],
  erase:[[99,72,55,54],[175,87,59,34],[259,81,60,43]],
  slots:[[90,150,73,53],[171,150,73,53],[252,150,73,53]],
  art:[[179,90,53,30],[262,82,57,42],[102,72,52,55]],paper:'#fdf2e1'},
 {cards:[[94,62,69,71],[174,62,69,71],[254,62,69,71]],
  erase:[[99,72,57,52],[181,86,53,34],[260,77,57,48]],
  slots:[[87,150,76,42],[169,150,76,42],[251,150,76,42]],
  art:[[181,90,54,30],[262,79,56,44],[102,72,54,53]],paper:'linear-gradient(#fdf0d8,#fceace)'}
];
const ORDER_MASKS=[
 [
  'polygon(53% 5%,40% 13%,27% 40%,17% 43%,2% 62%,2% 82%,25% 87%,92% 87%,97% 80%,95% 67%,70% 43%,73% 22%,69% 10%,61% 5%)',
  'polygon(65% 1%,27% 6%,12% 17%,13% 26%,23% 38%,44% 43%,43% 62%,30% 63%,5% 76%,4% 94%,24% 98%,86% 98%,94% 92%,88% 75%,68% 63%,57% 62%,57% 39%,74% 35%,86% 15%,86% 7%,77% 1%)',
  'polygon(41% 4%,33% 15%,21% 16%,12% 24%,12% 33%,24% 41%,21% 49%,27% 57%,15% 59%,12% 63%,24% 76%,6% 82%,0% 92%,4% 95%,94% 95%,98% 91%,92% 82%,75% 76%,87% 68%,88% 63%,71% 58%,80% 50%,77% 38%,85% 33%,87% 23%,80% 15%,64% 14%,56% 4%)'
 ],[
  'polygon(49% 5%,36% 17%,26% 47%,19% 48%,5% 70%,3% 85%,6% 90%,92% 90%,94% 78%,88% 65%,68% 47%,71% 22%,60% 5%)',
  'polygon(66% 9%,58% 14%,25% 15%,15% 23%,16% 33%,23% 42%,46% 47%,44% 65%,7% 78%,4% 94%,93% 94%,92% 85%,86% 77%,70% 68%,57% 67%,57% 43%,75% 38%,85% 22%,85% 14%,78% 9%)',
  'polygon(44% 4%,37% 8%,34% 16%,20% 19%,14% 26%,17% 37%,25% 42%,23% 53%,29% 59%,14% 63%,16% 72%,24% 79%,5% 86%,2% 93%,98% 93%,98% 88%,72% 80%,82% 74%,85% 67%,81% 62%,67% 60%,76% 53%,73% 39%,80% 34%,82% 25%,74% 16%,62% 15%,55% 5%)'
 ]
];
function orderPlant(b,art,k,fit,r){
 const source=art[k],ratio=source[2]/source[3],holder=el('span','order-plant');
 // Keep the art's ratio intact: the framed card can be taller than the train carriage.
 const w=Math.min(fit[0],fit[1]*ratio),h=w/ratio;
 holder.style.width=(w/r[2]*100)+'%';holder.style.height=(h/r[3]*100)+'%';
 holder.style.clipPath=ORDER_MASKS[c.skin][k];tex(holder,source);holder.setAttribute('aria-hidden','true');
 b.textContent='';b.append(holder);
}
function orderGeometry(n,lane,bottom){
 if(n===3)return ORDER_LAYOUT[c.skin][bottom?'slots':'cards'][lane];
 const gap=Math.min(83,312/n),w=Math.min(72,gap-5);
 return centered(n,lane,204,gap,w,bottom?151:68,bottom?54:56);
}
PLAY.order=()=>{
 const x=scene('order-shot'),n=m.items.length,layout=ORDER_LAYOUT[c.skin],native=n===3;
 const used=new Set(Object.values(s.placed));
 const move=(i,j)=>{
  if(s.placed[j]!==undefined||used.has(i))return;
  if(i!==j){wrongGlow(i,'这个位置不对，再试一次。');return;}
  s.placed[j]=i;s.selected=null;s.glow=null;
  if(Object.keys(s.placed).length===n)finish();else say('放对了！','good');render();
 };
 if(native){
  layout.erase.forEach(r=>cleanBand(x,r,{background:layout.paper,borderRadius:'7%'}));
 }else{
  cleanBand(x,[86,54,242,84],{background:c.skin?'linear-gradient(#b7e5fa 0 53%,#d4e99e 53%)':'linear-gradient(#f9e9d7,#f5d1a7)',borderRadius:'9%'});
  cleanBand(x,[84,143,249,72],{background:c.skin?'linear-gradient(#dceaa9,#f2c77f)':'linear-gradient(#f7d9b5,#f3c397)',borderRadius:'9%'});
 }
 const iconFor=(b,i,r,slot)=>{
  const raw=m.items[i],k=d.items.indexOf(raw);
  if(k!==-1){
   const w=slot?(c.skin?52:57):58,h=slot?(c.skin?32:42):55;
   orderPlant(b,layout.art,k,[Math.min(r[2]*.92,w),Math.min(r[3]*.85,h)],r);
  }else setFont(b,Math.min(r[2]*.42,raw.length>5?12:18));
 };
 for(const [lane,i] of s.order.entries()){
  if(used.has(i))continue;
  const r=orderGeometry(n,lane,false),b=rectButton(x,m.items[i],null,r,'order-card '+(native?'authored-frame ':'')+stateFor(i));
  iconFor(b,i,r,false);withDrag(b,i,move);
 }
 for(let j=0;j<n;j++){
  const k=s.placed[j],r=orderGeometry(n,j,true),filled=k!==undefined;
  const b=rectButton(x,filled?m.items[k]:native?'':String(j+1),null,r,'order-slot '+(native?'authored-frame ':'')+(filled?'filled':''));
  if(filled)iconFor(b,k,r,true);
  b.setAttribute('aria-label',filled?'已放入 '+m.items[k]:'空格 '+(j+1));
  b.disabled||=filled;drop(b,j,move);
 }
 return x;
};
const groupArt={'🍌':[158,63,52,52],'🐱':[216,63,52,52],'🐰':[274,63,52,52],'🍎':[116,112,43,43]};
PLAY.group=()=>{
 const x=scene('group-shot'),items=m.pairs.flatMap(([_,str],j)=>fields(str).map(v=>({v,j}))),order=s.groupOrder??=ordered(items.length),originalGroups=m.pairs.length===2;
 cleanBand(x,[97,58,236,61],{background:c.skin?'linear-gradient(#7b91cf,#8ea6e0)':'linear-gradient(#a8def6,#afe0f5)',borderRadius:'10%'});
 const appleUpper=cleanBand(x,[110,111,55,c.skin?43:24],{background:c.skin?'linear-gradient(#8298d8 0%,#a6b3e3 74%,#bec6e7 100%)':'linear-gradient(#aedff3 0%,#b5e0f1 96%)'});
 appleUpper.style.clipPath=c.skin?'polygon(7% 0,100% 0,99% 86%,65% 100%,8% 100%,0 77%)':'polygon(8% 0,100% 0,94% 88%,0 100%)';
 if(!c.skin){const lid=cleanBand(x,[111,131,47,29],{background:'linear-gradient(#e69e49,#f6cb88 19%,#e6ac64 33%,#f2c897 80%,#f9d9a4)',borderRadius:'22% 20% 12% 13%'});lid.style.borderTop='1px solid #fff2cc';}
 if(!originalGroups)cleanBand(x,[80,125,245,92],{background:c.skin?'linear-gradient(#a5b3e5,#c0c5e2)':'linear-gradient(#f7ded0,#f8dfca)',borderRadius:'10%'});
 const move=(i,j)=>{
  if(s.matched.has(i))return;
  if(items[i].j!==j){wrongGlow(i,'这个物品不属于这一类。');return;}
  s.matched.add(i);s.selected=null;s.glow=null;
  if(s.matched.size===items.length)finish();else say('归类正确！','good');render();
 };
 order.forEach((i,k)=>{
  const {v}=items[i];
  const n=items.length,cols=Math.min(6,n),unit=Math.min(56,285/cols);
  if(s.matched.has(i))return;
  const r=centered(cols,k%cols,211,unit,Math.min(51,unit-5),63+(n>6?Math.floor(k/cols)*28:0),n>6?31:51);
  const b=rectButton(x,v,null,r,'group-object '+stateFor(i));naming(b,v);
  if(groupArt[v])sprite(b,groupArt[v],v==='🍎'?'ellipse(45% 45% at 47% 50%)':'inset(4% round 19%)');else setFont(b,v.length>5?12:23);
  withDrag(b,i,move);
 });
 m.pairs.forEach(([label],j)=>{
  const n=m.pairs.length,r=originalGroups?[c.skin?(j?204:89):(j?207:78),126,110,84]:centered(n,j,200,Math.min(95,337/n),Math.min(86,320/n),149,56);
  const placed=[...s.matched].filter(i=>items[i].j===j);
  const b=rectButton(x,label,null,r,'group-bin '+(originalGroups?'original-bin':'custom-bin'));
  if(originalGroups){hideLabel(b);if(label!==['水果','动物'][j])b.append(el('span','bin-label',label));}
  if(placed.length){const tray=el('span','bin-items');for(const i of placed){const a=el('i','',items[i].v);tray.append(a);}b.append(tray);}
  b.setAttribute('aria-label',label+(placed.length?'，已放 '+placed.length+' 个':''));drop(b,j,move);
 });
 return x;
};
const bridgeIcons={'mouth':'👄','eye':'👁','nose':'👃','ear':'👂'};
PLAY.bridge=()=>{
 const x=scene('bridge-shot'),isHot=c.skin===1;
 cleanBand(x,[107,isHot?43:31,187,76],{background:isHot?'linear-gradient(#ceb5f0,#cbb3eb)':'linear-gradient(#cce1ef,#f7ecdf)',borderRadius:'12%',maskImage:'linear-gradient(to bottom,transparent 0%,#000 5%,#000 94%,transparent 100%)'});
 // Preserve the actual illustrated cliffs; animate the route and character separately.
 const r0=isHot?[179,123,45,49]:[180,120,45,53];
 patch(x,r0,isHot?[221,125,44,50]:[226,121,42,52],'ellipse(49% 47% at 50% 48%)');
 const segments=m.needed,built=s.hits,pos=step=>bridgePosition(step,segments);
 const path=framed(el('div','bridge-route'),77,169,228,33);path.setAttribute('aria-label','过河路径');
 for(let i=0;i<segments;i++){
  const stone=el('i',i<built?'built':'unbuilt');if(i===s.bridgeJustLaid)stone.classList.add('just-laid');path.append(stone);
 }
 x.append(path);
 const walker=framed(el('span','bridge-walker'),pos(s.bridgeStep??0),122,43,52);tex(walker,r0);walker.style.clipPath='polygon(41% 1%,61% 0,75% 10%,86% 30%,85% 62%,73% 80%,63% 99%,52% 98%,50% 79%,40% 79%,39% 100%,25% 99%,18% 79%,12% 65%,11% 34%,20% 17%)';
 if(s.bridgeWalkFrom!=null){walker.classList.add('crossing');walker.style.setProperty('--bridge-from',(pos(s.bridgeWalkFrom)-pos(s.bridgeStep))/4+'cqw');if(s.bridgeVia!=null){walker.classList.add('last-crossing');walker.style.setProperty('--bridge-via',(pos(s.bridgeVia)-pos(s.bridgeStep))/4+'cqw');}}
 x.append(walker);
 if(s.win||s.bridgeStep===segments+1)return x;
 const choices=s.order,question=bridgeQuestion(),at=s.bridgeAt??0;
 choices.forEach((i,position)=>{
  const v=question.items[i],matched=s.matched.has(i)||i===s.bridgeSuccess,dense=choices.length>4;
  const row=dense?Math.floor(position/4):0,col=dense?position%4:position,n=dense?Math.min(4,choices.length-row*4):choices.length;
  const rect=centered(n,col,198,Math.min(104,318/n),Math.min(69,285/n),dense?34+row*42:isHot?48:37,dense?39:isHot?59:64);
  const b=rectButton(x,v,()=>tapBridge(i,at),rect,'bridge-answer '+(matched?'good ':s.glow===i?'bad ':'')+(dense?'bridge-dense ':'')+(bridgeIcons[v]?'bridge-icon':''));
  b.disabled||=Boolean(s.bridgeLocked)||matched;
  b.replaceChildren();if(bridgeIcons[v]&&!dense)b.append(el('i','',bridgeIcons[v]));
  b.append(el('span','bridge-label',v));b.title=v;b.setAttribute('aria-label',matched?v+'，已选对':v);
  if(!dense&&(v==='mouth'||v==='eye')&&s.glow!==i){const ref=v==='mouth'?(isHot?[113,48,74,62]:[112,35,76,65]):(isHot?[215,48,77,62]:[215,35,76,65]);sprite(b,ref,'inset(2% round 13%)');}
  if(matched){const tick=el('b','bridge-check','✓');tick.setAttribute('aria-hidden','true');b.append(tick);}
  b.dataset.focus='bridge-'+at+'-'+i;
 });
 return x;
};
const traceBase=PLAY.trace;
PLAY.trace=()=>{
 const x=scene('trace-shot'),marine=c.skin===0,coord=marine?[89,64,221,130]:[98,63,207,139];
 const p=cleanBand(x,coord,{background:marine?'radial-gradient(ellipse at 45% 48%,#fff1ca,#ffebba 93%)':'radial-gradient(ellipse at 52% 45%,#253159,#22284b 95%)',borderRadius:'22%'});
 p.classList.add('trace-surface');
 // Match the starting point and pen direction in the Figma sample.
 PATHS.a=[[[211,30],[106,217]],[[211,30],[315,217]],[[156,145],[267,145]]];
 const base=traceBase(),svg=base.querySelector('svg');posRect(svg,coord);x.append(svg);
 if(marine){[...svg.children].forEach((e,i)=>{if(e.tagName.toLowerCase()==='polyline')e.setAttribute('stroke',i<(PATHS[c.shape].length)?i<s.traceAt?'#ef784b':'#ef9f83':'#ee632f');});}
 return x;
};
const carRects=[
 {board:[115,69,172,111],parts:[[116,70,86,55],[201,70,85,55],[116,124,86,55],[230,144,68,55]]},
 {board:[116,66,171,111],parts:[[116,66,85,55],[201,66,85,55],[116,121,85,55],[232,148,77,54]]}
];
PLAY.puzzle=()=>{
 const x=scene('puzzle-shot'),n=c.puzzleSize,N=n*n,info=carRects[c.skin],init=n===2;
 const rect=c.skin?[114,65,180,117]:[115,69,180,114];
 // The original illustration has three fitted corners and one loose corner.
 // With a 3×3 grid it reuses the same red-car artwork, then divides it into nine live regions.
 const tray=framed(el('div','puzzle-painted'),...rect);x.append(tray);
 const loose=c.skin?[230,147,80,60]:[228,140,74,64];
 cleanBand(x,loose,{background:c.skin?'linear-gradient(165deg,#cfcef6,#bebae5)':'linear-gradient(150deg,#db9c55,#d6874b)',borderRadius:'15%'});
 if(!s.puzzleSet){s.puzzleSet=true;if(init){[0,1,2].forEach(i=>s.matched.add(i));} }
 const setArt=(b,i)=>{
  if(init)sprite(b,info.parts[i],'inset(1% round 8%)');
  else {
   const [bx,by,bw,bh]=info.board,xx=i%n,yy=Math.floor(i/n),pieceX=bx+bw/n*xx,pieceY=by+bh/n*yy;
   let area=[pieceX,pieceY,bw/n,bh/n];
   if(xx===2&&yy===2){const last=info.parts[3];area=[last[0]+last[2]*.26,last[1]+last[3]*.27,last[2]*.65,last[3]*.68];}
   sprite(b,area,'inset(1%)');
  }
 };
 const move=(i,j)=>{
  if(s.matched.has(i))return;
  if(s.matched.has(j)){wrongGlow(i,'这里已经拼好了，找找空缺的位置。');return;}
  if(i!==j){wrongGlow(i,'这块放错了，看看颜色和图案边缘。');return;}
  s.matched.add(i);s.selected=null;s.glow=null;
  if(s.matched.size===N)finish(true,'小汽车拼好啦！');else say('拼对一块！','good');render();
 };
 const [bx,by,bw,bh]=rect;
 indices(N).forEach(j=>{
  const correct=s.matched.has(j),what='拼图位置 '+(j+1);
  const b=rectButton(x,correct?'':'·',null,[bx+(j%n)*bw/n,by+Math.floor(j/n)*bh/n,bw/n,bh/n],'car-slot '+(correct?'filled':''));
  if(correct){if(init&&j<3)hideLabel(b);else setArt(b,j);}
  b.setAttribute('aria-label',what+(correct?' 已拼好':''));drop(b,j,move);
 });
 const order=s.puzzleOrder??=ordered(N);
 for(const [idx,i] of order.entries()){
  if(s.matched.has(i))continue;
  const r=init?[309,151,67,53]:centered(N,idx,200,35,32,182,34);
  const b=rectButton(x,'',null,r,'car-piece '+stateFor(i));setArt(b,i);b.setAttribute('aria-label','拼图碎片 '+(idx+1));withDrag(b,i,move);
 }return x;
};
const voiceBase=PLAY.voice;
PLAY.voice=()=>{
 const x=scene('voice-shot'),defaultArt=isDefaultItems(),sr=window.SpeechRecognition||window.webkitSpeechRecognition;
 const frame=c.skin?[177,172,44,44]:[178,175,44,44];
 if(!defaultArt){
  const subject=cleanBand(x,[82,80,231,94],{background:c.skin?'linear-gradient(#a4b4e0,#d1d5ee)':'linear-gradient(#ffc0b8,#f9aaa2)',borderRadius:'22%'});
  subject.classList.add('replacement-subject');subject.textContent=m.items[0];
 }
 const micB=rectButton(x,'',()=>sr?mic():localRecord(),frame,'main-mic '+(s.rec?'listening':''));
 hideLabel(micB);micB.setAttribute('aria-label',s.rec?'停止录音':'开始语音作答');micB.disabled||=s.ended;
 if(s.rec){const ring=framed(el('span','microphone-ring'),...frame);x.append(ring);}
 const built=voiceBase();const tools=built.querySelector('.voiceControls');
 // The illustrated microphone is the primary action. Keep alternative controls in a separate tray below the image.
 const tray=el('div','voice-testing');tray.append(...tools.children);
 const replay=built.querySelector('audio');if(replay)tray.append(replay);
 if(s.transcript)tray.append(el('p','voice-transcript','识别 / 模拟：'+s.transcript));
 let outside=$('voice-tools');
 if(!outside){outside=el('div','');outside.id='voice-tools';$('stage').after(outside);}
 tray.append(el('p','voice-transcript','语音识别由浏览器提供。本地录音只回放，也可用文字测试答案。'));outside.replaceChildren(tray);
 return x;
};
const seaLink={'🌙':'1fc79','☁️':'ec399','▧':'4f47f','☀️':'70dae'},spaceLink={'🌙':'46605','☁️':'5a6e3','▧':'86719','☀️':'cf33e'},forestLink={'⚽':'a1ce1','📕':'a331d','☕':'b3550','🎩':'a8e82'};
const forestPairs=[['🎩','hat'],['⚽','ball'],['☕','cup'],['📕','book']];
function linkPairs(){return c.skin===1&&isDefaultItems()?forestPairs:m.pairs}
PLAY.link=()=>{
 const pairs=linkPairs(),n=pairs.length,x=scene('link-shot');
 const ref=['721-1252','721-1164','721-1208'][c.skin],icons=[seaLink,forestLink,spaceLink][c.skin];
 const board=framed(el('div','pair-board'),49.7,40.3,321,165.4);x.append(board);
 const ncols=Math.max(2,Math.min(6,n));
 const indicesAll=indices(n*2);
 const template= n===4&&isDefaultItems() ? (c.skin===1?[2,6,1,4,0,3,5,7]:[0,2,1,4,6,7,5,3]) : indicesAll;
 const layout=s.linkLayout??=(c.shuffle?mix(template):template);
 const move=(i,j)=>{
  if(s.linkError||s.ended||i===j||s.matched.has(Math.floor(i/2))||s.matched.has(Math.floor(j/2)))return;
  if(Math.floor(i/2)!==Math.floor(j/2)||i%2===j%2){linkWrong(i,j);return;}
  s.matched.add(Math.floor(i/2));s.selected=null;s.glow=null;
  if(s.matched.size===n)finish(true,'所有图和字都配对啦！');else say('配对成功！已配对的图文保留在原位。','good');render();
 };
 const baseW=Math.min(72,300/ncols-4),baseH=n>4?64:71;
 for(const [k,id] of layout.entries()){
  const p=Math.floor(id/2),v=pairs[p][id%2];
  const paired=s.matched.has(p);
  const b=rectButton(x,v,null,centered(ncols,k%ncols,209,Math.min(78,304/ncols),baseW,51+Math.floor(k/ncols)*78,baseH),'pair-card '+(paired?'paired':s.linkError?.has(id)?'wrong-pair':stateFor(id)));
  naming(b,v);
  if(icons[v]){b.replaceChildren();const img=el('img');img.src=siteAsset('assets/'+ref+'-'+icons[v]+'.svg');img.alt='';b.append(img);}
  else setFont(b,v.length===1?31:v.length>5?13:18);
  if(paired){
   const badge=el('span','pair-check','✓');badge.setAttribute('aria-hidden','true');b.append(badge);
   b.setAttribute('aria-label',b.getAttribute('aria-label')+'，已配对');
   b.disabled=true;continue;
  }
  withDrag(b,id,move);
  b.disabled||=Boolean(s.linkError);
  b.dataset.drop=id;
  b.onclick=e=>{if(s.ended||s.linkError||suppressDragClick(e))return;if(s.selected===null||s.selected===id)selected(id);else move(s.selected,id);};
 }return x;
};
PLAY.single=()=>{
 const x=scene('single-shot'),k=c.skin,bay=framed(el('div','choice-plinth'),103,168,243,29);x.append(bay);
 for(const [lane,i] of s.order.entries()){
  const v=m.items[i],n=m.items.length,w=Math.min(69,253/n),b=rectButton(x,v,()=>oneOf(i),centered(n,lane,224,Math.min(82,272/n),w,101,67),'single-option '+(s.matched.has(i)?'good':s.glow===i?'bad':''));
  b.dataset.focus='choice-'+i;naming(b,v);
  if(foodArt[v])sprite(b,foodArt[v],foodMask[v]);
  else if(v==='🍌')sprite(b,[163,67,41,41],'polygon(48% 10%,72% 0%,88% 15%,91% 34%,77% 67%,67% 86%,46% 98%,10% 96%,0 73%,11% 63%,34% 53%)');
  else setFont(b,v.length>5?12:26);
  if(v==='🍌'){const art=b.querySelector('.shot-sprite');if(art)tex(art,[163,67,41,41],'492-1371.webp');}
  if(foodArt[v]){const art=b.querySelector('.shot-sprite');if(art)tex(art,foodArt[v],k?'492-1255.webp':'492-1239.webp');}
 }
 return x;
};
