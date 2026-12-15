'use strict';
const faithfulSkin=()=>typeof layoutSkin==="function"?layoutSkin():c.skin;
const courseThemed=()=>typeof currentCourseSkin==='function'&&currentCourseSkin();
// Measurements are normalized to the 400 × 225 original artwork viewport.
// The original local fills supply scenery and sprites. Game state lives in DOM controls.
const framed=(node,x,y,w,h)=>{
 Object.assign(node.style,{left:x/4+'%',top:y/2.25+'%',width:w/4+'%',height:h/2.25+'%'});
 node.classList.add('shot-frame');return node;
};
const original=()=>SKINS[d.id][faithfulSkin()]+'.webp';
function paint(rect,{source=rect,asset=original(),mask}={}){
 const e=framed(el('span','shot-paint'),...rect);
 e.setAttribute('aria-hidden','true'); tex(e,source,asset);
 if(mask)e.style.clipPath=mask; return e;
}
function tex(e,[x,y,w,h],asset=original()){
 Object.assign(e.style,{backgroundImage:'url("'+siteAsset('assets/'+asset)+'")',backgroundSize:(400/w*100)+'% '+(225/h*100)+'%',backgroundPosition:(x/(400-w)*100||0)+'% '+(y/(225-h)*100||0)+'%'});
 return e;
}
function sprite(b,rect,mask,asset=original()){
 const art=el('span','shot-sprite');if(mask)art.style.clipPath=mask;
 tex(art,rect,asset);b.textContent='';b.append(art);b.classList.add('has-art');return b;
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
 const st=$('stage');st.classList.toggle('faithful',!['bubble','reading','selection'].includes(d.id));
 if(d.id!=='voice'||s.guide)$('voice-tools')?.replaceChildren();
 shotBaseRender();
 if(s.guide)return;
 if(d.id==='voice'&&isDefaultItems()&&c.prompt===d.prompt)st.dataset.spoken=d.prompt;
 if(d.id==='repeat'&&faithfulSkin()===1&&c.prompt===d.prompt)st.querySelector('.prompt-copy').textContent='点一点，打开惊喜礼盒。';
 if(d.id==='link'&&faithfulSkin()===1&&c.prompt===d.prompt){st.querySelector('.prompt-copy').textContent='找一找，给物品配上英文单词。';st.dataset.spoken='找一找，给物品配上英文单词。';}
 if(d.id==='trace'&&c.shape!=='a'&&c.prompt===d.prompt){const message=tracePrompt(d,c.shape);st.querySelector('.prompt-copy').textContent=message;st.dataset.spoken=message;}
};
$('fullscreen').onclick=async()=>{const st=$('stage');if(document.fullscreenElement){await document.exitFullscreen();return;}if(document.body.classList.contains('game-expanded')){document.body.classList.remove('game-expanded');return;}try{const frame=st.closest('.preview');if(frame?.requestFullscreen){await frame.requestFullscreen();return}}catch{}document.body.classList.add('game-expanded');};
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('game-expanded')});
// Coral shells are painted into the clean plate. This mask follows each actual
// inner front rim, so a live sprite goes behind the lip instead of over it.
const CORAL_MOLE_RIMS=[[228,[330.45,331.45,334.45,336.45,340.45,343.45,342.45,341.45,341.45,341.45,342.45,342.45,344.45,345.45,348.45,350.45,353.45,355.45,354.45,352.45,351.45,349.45,349.45,348.45,348.45,348.45,349.45,349.45,351.45,352.45,354.45,355.45,353.45,350.45,347.45,345.45,344.45,342.45,342.45,341.45,341.45,341.45,342.45,343.45,339.45,336.45,333.45,331.45,329.45]],[497,[330.45,332.45,334.45,337.45,341.45,343.45,342.45,341.45,341.45,341.45,342.45,343.45,344.45,346.45,348.45,351.45,354.45,356.45,354.45,352.45,351.45,349.45,349.45,348.45,348.45,348.45,348.45,349.45,350.45,352.45,353.45,355.45,354.45,351.45,348.45,346.45,344.45,343.45,342.45,341.45,341.45,341.45,342.45,343.45,340.45,336.45,333.45,331.45,329.45]],[770,[329.45,331.45,333.45,336.45,339.45,343.45,342.45,342.45,341.45,341.45,342.45,342.45,344.45,345.45,347.45,350.45,353.45,355.45,354.45,352.45,350.45,349.45,349.45,348.45,348.45,348.45,349.45,349.45,351.45,352.45,354.45,356.45,353.45,350.45,347.45,345.45,344.45,342.45,342.45,341.45,341.45,341.45,342.45,343.45,340.45,336.45,333.45,331.45,329.45]],[228,[469.45,471.45,474.45,477.45,482.45,484.45,483.45,483.45,483.45,483.45,484.45,484.45,486.45,488.45,490.45,493.45,496.45,499.45,497.45,495.45,493.45,492.45,491.45,491.45,491.45,491.45,491.45,492.45,494.45,495.45,497.45,499.45,497.45,493.45,490.45,488.45,486.45,485.45,484.45,483.45,483.45,483.45,484.45,484.45,480.45,476.45,472.45,470.45,468.45]],[497,[469.45,471.45,474.45,478.45,483.45,485.45,484.45,484.45,484.45,484.45,484.45,486.45,487.45,489.45,491.45,494.45,497.45,499.45,497.45,495.45,494.45,493.45,492.45,491.45,491.45,491.45,492.45,493.45,494.45,495.45,497.45,499.45,497.45,494.45,491.45,488.45,487.45,485.45,484.45,484.45,483.45,484.45,484.45,485.45,481.45,476.45,473.45,470.45,468.45]],[770,[470.45,472.45,474.45,478.45,482.45,485.45,484.45,484.45,484.45,484.45,484.45,485.45,487.45,488.45,491.45,493.45,496.45,499.45,497.45,495.45,494.45,492.45,492.45,491.45,491.45,491.45,491.45,492.45,494.45,495.45,497.45,499.45,497.45,493.45,490.45,488.45,486.45,485.45,484.45,483.45,483.45,483.45,484.45,485.45,481.45,477.45,474.45,471.45,469.45]]];
const COOKIE_MOLE_RIMS=[[230,[329.55,332.55,336.55,338.55,341.55,342.55,344.55,345.55,347.55,348.55,349.55,349.55,350.55,351.55,351.55,352.55,352.55,352.55,353.55,353.55,353.55,353.55,353.55,353.55,353.55,353.55,353.55,353.55,353.55,353.55,352.55,352.55,352.55,351.55,351.55,350.55,350.55,349.55,348.55,347.55,346.55,344.55,343.55,341.55,339.55,337.55,334.55,330.55,327.55]],[498,[328.55,333.55,336.55,339.55,341.55,342.55,344.55,345.55,347.55,348.55,349.55,350.55,350.55,351.55,351.55,352.55,352.55,353.55,353.55,353.55,353.55,353.55,354.55,354.55,354.55,354.55,353.55,353.55,353.55,353.55,353.55,352.55,352.55,352.55,351.55,350.55,350.55,349.55,348.55,347.55,346.55,345.55,343.55,342.55,340.55,338.55,335.55,332.55,326.55]],[769,[329.55,332.55,335.55,338.55,340.55,342.55,344.55,345.55,346.55,347.55,348.55,349.55,350.55,351.55,351.55,352.55,352.55,353.55,353.55,353.55,353.55,353.55,354.55,354.55,354.55,354.55,354.55,353.55,353.55,353.55,353.55,353.55,352.55,352.55,351.55,351.55,350.55,349.55,348.55,347.55,346.55,345.55,343.55,342.55,340.55,338.55,335.55,331.55,328.55]],[227,[467.55,473.55,476.55,479.55,481.55,483.55,485.55,486.55,487.55,488.55,489.55,490.55,491.55,492.55,492.55,493.55,493.55,494.55,494.55,494.55,495.55,495.55,495.55,495.55,495.55,495.55,495.55,495.55,494.55,494.55,494.55,493.55,493.55,492.55,492.55,491.55,490.55,490.55,489.55,488.55,487.55,485.55,484.55,482.55,480.55,478.55,476.55,472.55,467.55]],[498,[468.55,473.55,476.55,479.55,481.55,483.55,485.55,486.55,488.55,489.55,490.55,490.55,491.55,492.55,492.55,493.55,493.55,494.55,494.55,494.55,495.55,495.55,495.55,495.55,495.55,495.55,495.55,495.55,494.55,494.55,494.55,494.55,493.55,493.55,492.55,491.55,491.55,490.55,489.55,488.55,487.55,485.55,484.55,482.55,480.55,478.55,476.55,472.55,466.55]],[772,[470.55,474.55,478.55,480.55,482.55,484.55,485.55,486.55,488.55,489.55,490.55,491.55,491.55,492.55,493.55,493.55,494.55,494.55,494.55,494.55,495.55,495.55,495.55,495.55,495.55,495.55,495.55,495.55,494.55,494.55,494.55,494.55,493.55,493.55,492.55,491.55,491.55,490.55,489.55,488.55,487.55,485.55,484.55,482.55,480.55,478.55,476.55,472.55,468.55]]];
const CORAL_MOLE_ART={
 apple:{crop:[395,185,202,175], trace:[404,350, 36,223, 30,190, 39,160, 62,130, 80,90, 105,58, 135,35, 169,20, 201,14, 226,16, 255,24, 288,44, 319,72, 340,105, 346,126, 366,145, 371,171, 370,196, 365,223, 379,229, 386,244, 387,258, 378,273, 358,283, 355,310, 331,310, 311,315, 285,328, 264,342, 235,332, 206,328, 180,330, 161,334, 145,342, 120,327, 88,315, 62,309, 54,285, 33,276, 25,265, 25,239]},
 banana:{crop:[665,342,209,171], trace:[418,342, 45,211, 39,191, 39,165, 44,145, 65,120, 76,94, 92,65, 112,43, 143,25, 177,16, 209,14, 244,19, 274,32, 299,52, 322,80, 334,107, 348,125, 366,142, 379,161, 382,180, 377,207, 394,218, 399,235, 398,251, 387,265, 374,271, 365,291, 343,291, 321,296, 302,307, 286,315, 257,307, 225,305, 197,306, 165,313, 151,316, 126,304, 104,297, 80,291, 59,292, 54,269, 36,259, 29,243, 31,228]}
};
function coralSprite(b,key){
 const {crop,trace}=CORAL_MOLE_ART[key], [w,h,...pts]=trace, out=[];
 for(let i=0;i<pts.length;i+=2)out.push((100*pts[i]/w)+'% '+(100*pts[i+1]/h)+'%');
 sprite(b,[crop[0]*.4,crop[1]*225/563,crop[2]*.4,crop[3]*225/563],'polygon('+out.join(',')+')','492-1173.webp');
}
function coralMoleSlot(scene,entry,v,fn,key,rims){
 const [cx,edge]=rims[entry.hole], top=entry.hole<3?185:328;
 const bounds=563, height=186, width=208, left=cx-width/2;
 const frame=framed(el('span','coral-aperture'),left*.4,top*225/bounds,width*.4,height*225/bounds);
 const clip=(px,py)=>((px-left)*100/width)+'% '+((py-top)*100/height)+'%';
 const cut=edge.map((y,i)=>clip(cx-96+i*4,y));
 frame.style.clipPath='polygon(0% 0%, 100% 0%, 100% '+((edge.at(-1)-top)*100/height)+'%, '+cut.reverse().join(',')+', 0% '+((edge[0]-top)*100/height)+'%)';
 frame.style.pointerEvents='none';scene.append(frame);
 const b=markButton(v,fn,'mole-person coral-mole');
 const art=CORAL_MOLE_ART[key], ratio=art?art.crop[2]/art.crop[3]:1.26;
 const h=art?(rims===COOKIE_MOLE_RIMS?Math.min(175,(width-4)/ratio):175):122, w=ratio*h;
 Object.assign(b.style,{position:'absolute',left:(width-w)/2*100/width+'%',top:(height-h-1-(art?14:0))*100/height+'%',width:w*100/width+'%',height:h*100/height+'%',pointerEvents:'auto'});
 frame.append(b); return b;
}
// Reading L1: low, asymmetric sand lips rather than a rigid oval tray.
function sandMoleHole(index){
 const svg=ns('svg',{class:'series-mole-hole sand-mole-hole',viewBox:'0 0 100 46',preserveAspectRatio:'none','aria-hidden':'true',focusable:'false'});
 const shape=ns('g',{transform:index%2?'translate(100 0) scale(-1 1)':''});
 const draw=(d,fill)=>ns('path',{d,fill});
 shape.append(
  draw('M1 26C4 33 17 40 36 41c10 1 19 1 24 1 13 2 30-2 37-9 2-2 2-4 0-6-5-3-11-1-17 0-22 4-41 2-58-2C11 22 5 23 1 26Z','#de9e69'),
  draw('M2 24C3 16 16 9 33 7 40 6 45 3.5 53 4c7 .1 11 2 17 3 17 2 27 9 28 17 2 9-15 15-32 15-8 0-14 2-20 2-5 0-9-1-16-2C17 37 0 33 2 24Z','#ffd4a4'),
  draw('M7 23c1-8 19-13 32-13 7 0 10-2 17-2 5 0 12 1 17 2 14 2 21 7 21 13 0 8-20 13-40 13C31 37 7 32 7 23Z','#946442'),
  draw('M10 25c2-7 18-11 33-12 13-1 21-1 33 1 9 2 17 6 17 10-2 8-20 12-39 12-21 1-39-4-44-11Z','#72513f'),
  draw('M3 26c6 7 28 10 51 10 18 0 36-3 42-10-1 7-16 13-34 13-7 0-13 1-17 1s-9-1-16-2C16 36 4 32 3 26Z','#f4b981')
 );
 const bits=index===0||index===4?'M12 38c3 0 5 1 5 2s-2 2-4 2c-3 0-5-1-5-2s1-2 4-2Zm9 4c2-.5 4 0 4 1s-2 1-4 1-3-1 0-2Z':index===2||index===3?'M86 38c4-1 6 0 6 1s-2 2-5 2-5-2-1-3Z':'M21 39c1 1 1 2-1 2-3 0-4-1-3-2s3-1 4 0Z';
 shape.append(draw(bits,'#e7ac76'));svg.append(shape);return svg;
}
function coralDepthBubbles(){
 const fx=ns('svg',{viewBox:'0 0 400 225',preserveAspectRatio:'none',class:'coral-depth-bubbles','aria-hidden':'true',focusable:'false'});
 const now=performance.now()/1000;
 const defs=ns('defs',{}),rayPaint=ns('linearGradient',{id:'coral-light-falloff',x1:'0',x2:'0',y1:'0',y2:'1'});
 rayPaint.append(ns('stop',{offset:'0', 'stop-color':'#ecffff','stop-opacity':'.80'}),ns('stop',{offset:'.33','stop-color':'#deffff','stop-opacity':'.64'}),ns('stop',{offset:'1','stop-color':'#deffff','stop-opacity':'0'}));defs.append(rayPaint);fx.append(defs);
 for(const [i,[x,y,width,length,lean,seconds]] of [[100,49,7,47,-27,12.3],[141,50,9,55,-31,16.2],[263,50,8,54,27,14.8],[300,55,8,52,29,18.6]].entries()){
  const anchor=ns('g',{transform:'translate('+x+' '+y+')'}),sweep=ns('g',{class:'coral-ray-sweep'});
  sweep.style.setProperty('--ray-time',seconds+'s');sweep.style.setProperty('--ray-phase',(-(now+i*4)%(2*seconds))+'s');sweep.style.setProperty('--ray-angle',(i%2?2.7:-2.7)+'deg');
  sweep.append(ns('path',{d:'M0 0 Q'+(width/2)+' -1 '+width+' 0 L'+(lean+width*2.1)+' '+length+' Q'+(lean+width)+' '+(length+4)+' '+lean+' '+length+' Z',fill:'url(#coral-light-falloff)'}));anchor.append(sweep);fx.append(anchor);
 }
 // Different sizes rise at different speeds. A separate eddy offsets each
 // bubble sideways without adding stops or reversals to its upward motion.
 const vents=[
  [16,103,2.15,56,3.5,7.8,0.2],[27,96,1.38,61,-2.25,11.4,6.1],
  [39,91,2.35,62,4.7,7.4,2.5],[53,83,1.56,49,-2.9,9.9,8.4],
  [70,98,1.95,62,3.4,8.2,4.8],[325,88,1.37,46,-2.8,10.5,2.7],
  [338,98,2.53,60,4.2,7.1,5.9],[353,104,1.61,63,-2.8,11.3,1.2],
  [367,96,2.05,56,4.1,8.6,7.2],[383,88,2.58,57,-4.4,7.5,3.4]
 ];
 for(const [i,[x,y,r,travel,dx,time,offset]] of vents.entries()){
  const pos=ns('g',{transform:'translate('+x+' '+y+')'}),rise=ns('g',{class:'coral-depth-rise'}),eddy=ns('g',{class:'coral-depth-eddy'});
  const sway=2.1+(i%4)*.41;
  rise.style.setProperty('--depth-time',time+'s');rise.style.setProperty('--depth-phase',(-((now+offset)%time))+'s');
  rise.style.setProperty('--depth-y',-travel+'px');
  eddy.style.setProperty('--depth-x',dx+'px');
  eddy.style.setProperty('--eddy-time',sway+'s');eddy.style.setProperty('--eddy-phase',(-((now+offset)%(2*sway)))+'s');
  eddy.append(ns('ellipse',{rx:r,ry:r*.94,fill:'#c5f5ff','fill-opacity':'.16',stroke:'#ddfbff','stroke-opacity':'.74','stroke-width':'.51'}),ns('circle',{r:r*.22,cx:-r*.25,cy:-r*.39,fill:'#f5feff','fill-opacity':'.64'}));
  rise.append(eddy);pos.append(rise);fx.append(pos);
 }
 return fx;
}
// Exact fills from the Figma grass illustration; board, toy and option content
// are rendered independently so the sample never reveals the formal answer.
function grassMoleArt(node,[x,y,w,h]){
 Object.assign(node.style,{backgroundImage:'url("mole-grass-sprites.webp")',backgroundSize:(1430/w*100)+'% '+(462/h*100)+'%',backgroundPosition:(100*x/(1430-w))+'% '+(100*y/(462-h))+'%'});
 return node;
}
const grassMoleHoles=[[92,130],[200,130],[308,130],[91,189],[200,189],[309,189]];
function grassMoleSlot(sceneNode,entry,v,activate,key){
 const [cx,cy]=grassMoleHoles[entry.hole];
 const well=framed(el('div','mole-grass-well'),cx-40,cy-60,80,73);
 const b=markButton(v,activate,'mole-person mole-grass-person');
 sceneNode.append(well);well.append(b);b.replaceChildren();
 if(key==='bomb'){
  b.classList.add('mole-bomb','mole-grass-bomb');
  b.append(el('span','mole-grass-bomb-art','💣'));
 }else{
  b.append(grassMoleArt(el('span','mole-grass-character'),[481,10,485,401]));
  const crop=key==='apple'?[1235,0,159,148]:key==='banana'?[1017,12,131,111]:null;
  const fruitOnly=crop&&/^[🍎🍌]$/u.test(v.trim());
  if(crop)b.append(grassMoleArt(el('span','mole-grass-fruit'+(fruitOnly?' fruit-only':'')),crop));
  if(fruitOnly)return b;
  const label=el('span','mole-grass-label'+(crop?' with-fruit':''),v);
  if([...v].length>10)label.classList.add('mole-grass-long');
  b.append(label);
 }
 return b;
}
PLAY.mole=()=>{
 const grass=c.skin===MOLE_GRASS_SKIN,classic=!grass&&!courseThemed(),coral=classic&&faithfulSkin()===0;
 const x=scene('mole-shot'),holes=[[48,109,84,44],[155,109,87,44],[264,109,88,44],[48,165,84,45],[155,165,89,45],[263,165,89,45]];
 if(coral)x.append(coralDepthBubbles());
 if(typeof currentCourseSkin==='function'&&currentCourseSkin()){
  // Both painted course surfaces hold the live holes directly; no separate board.
  const sand=currentCourseSkin()==='l1';
  for(const [i,h] of holes.entries())x.append(framed(sand?sandMoleHole(i):el('i','series-mole-hole'),...h));
 }
 const guide=s.guide;
 if(guide){x.classList.add('mole-guide-scene');x.setAttribute('aria-label','打地鼠新手练习');x.dataset.tapFeedbackIgnore='';}
 const entries=guide?[{hole:1,item:m.answer[0]}]:s.moleSlots;
 for(const entry of entries){
  const [hx,hy,hw]=holes[entry.hole],bomb=entry.item===MOLE_BOMB,v=bomb?'炸弹':m.items[entry.item],key=bomb?'bomb':moleKey(v);
  const art=key==='apple'?[163,77,73,66]:key==='banana'?[270,139,74,67]:null;
  const activate=(event)=>{
   if(!guide){tapMole(entry,b,event);return;}
   if(s.guide!==guide||guide.popping)return;
   showMoleWhack(b,event);
   b.disabled=true;b.classList.add('mole-hit');
   const badge=el('span','mole-feedback','✓');badge.setAttribute('aria-hidden','true');b.append(badge);
   x.classList.add('mole-guide-cleared');
   after(()=>b.classList.add('mole-retreat'),220);
   enterAfterGuide({keyboard:event.detail===0,delay:485});
  };
  const b=grass?grassMoleSlot(x,entry,v,activate,key):classic?coralMoleSlot(x,entry,v,activate,key,coral?CORAL_MOLE_RIMS:COOKIE_MOLE_RIMS):rectButton(x,v,activate,[hx+6,hy-32,hw-12,62],'mole-person');
  b.onclick=activate; // Preserve pointer coordinates; keyboard clicks use the target center.
  b.setAttribute('aria-label','出现 '+(bomb?'炸弹':v));b.dataset.focus='mole-'+entry.hole;
  if(grass){ /* Layered grass silhouette already uses the actual option text. */ }
  else if(classic&&CORAL_MOLE_ART[key])coralSprite(b,key);
  else if(art)sprite(b,art,'polygon(10% 100%,0 86%,5% 60%,9% 38%,23% 14%,42% 0,61% 0,79% 14%,92% 39%,96% 61%,100% 84%,91% 100%)');
  else {
   b.classList.add(bomb?'mole-bomb':'custom-pop');const content=el('span','mole-custom-label',bomb?'💣':v);
   b.replaceChildren(content);b.title=bomb?'炸弹':v;
   if(classic){
    const len=[...v].length;
    Object.assign(b.style,{display:'grid',placeItems:'center'});
    Object.assign(content.style,{transform:'translateY(-9%)',maxWidth:'96%',paddingInline:'.12cqw'});
    if(bomb||len<=3)content.style.whiteSpace='nowrap';
    setFont(content,bomb?39:len<=2?20:len<=3?16:len<=7?13:10);
   }else setFont(content,bomb?42:[...v].length>9?12:[...v].length>4?16:24);
  }
  b.disabled||=Boolean(entry.status);
  if(guide){
   b.classList.add('mole-guide-target');b.setAttribute('aria-label','练习，点一下：'+v);
   const hand=makeGuideHand();
   hand.classList.add('mole-guide-hand');
   x.append(framed(hand,...(grass?[grassMoleHoles[entry.hole][0]+21,grassMoleHoles[entry.hole][1]-46,27,36]:[hx+hw*.60,hy-35,30,38])));
  }
 }
 return x;
};
PLAY.repeat=()=>{
 const x=scene('repeat-shot'),r=faithfulSkin()===0?[106,48,191,168]:[105,38,179,165],reveal=faithfulSkin()===0?[146,88,107,103]:[139,91,117,99],v=m.items[1];

 const b=rectButton(x,s.win?v:m.items[0],()=>{s.hits++;if(s.hits>=c.count){finish(true,'完成啦，奖励已解锁！');playGuideVoice(v);}else say('继续点一点。','progress');render();},r,'object-shell');
 hideLabel(b);b.setAttribute('aria-label',(s.win?'奖励 ': '点击 ')+m.items[s.win?1:0]);
 if(courseThemed()){
  const egg=el('span','series-egg'+(s.win?' hatch-open':''));
  if(s.win||(!isDefaultItems()&&m.items[0]!=='🥚'))egg.append(el('b','series-egg-reward',s.win?v:m.items[0]));
  if(!s.win&&s.hits>0){
   const cracks=ns('svg',{viewBox:'0 0 130 120',class:'series-egg-cracks','aria-hidden':'true'});
   cracks.append(ns('path',{d:s.hits/c.count>.55?'M25 54l24 5 10-14 15 9 14-10 20 6m-34 4-4 20 13 8':'M43 61l17-9 12 11 18-7',fill:'none',stroke:'var(--series-hippo-line)','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'}));
   egg.append(cracks);
  }
  egg.setAttribute('aria-hidden','true');b.append(egg);
  if(!s.ended&&s.hits>0)b.classList.add('tapped');
  return x;
 }

 if(!s.win){
  const r=faithfulSkin()?[121,100,143,94]:[111,50,179,157],cover=cleanBand(x,r,{});
  cover.classList.add(faithfulSkin()?'gift-closed':'egg-closed');
  cover.style.opacity=1-s.hits/(c.count+1);
  if(!isDefaultItems()&&m.items[0]!=='🥚'){cover.textContent=m.items[0];cover.classList.add('prize');}
 }else if(v!=='A'){
  const cover=cleanBand(x,reveal,{borderRadius:'40%',background:faithfulSkin()?'linear-gradient(#dff6ff,#a6d1fc)':'linear-gradient(#e9f3ff,#bacde8)'});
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
 const x=scene('feed-shot'),refs=faithfulSkin()?[64,172,260,52]:[65,177,255,47],originalFood=Object.keys(foodArt);
 const guide=s.guide,edition=courseThemed(),painted=edition?courseFeedScene(c,edition):null;
 if(!edition)cleanBand(x,[105,163,186,23],{background:faithfulSkin()?'linear-gradient(#bcc8ed,#bbc6ed)':'linear-gradient(#36c5ec,#40c9ee)',borderRadius:'8%'});
 const platform=cleanBand(x,refs,{background:faithfulSkin()?'linear-gradient(155deg,#dfe3fd,#b3bfeb)':'linear-gradient(150deg,#fff6d2,#fae7a8)'});
 platform.classList.add('feed-tray');
 if(edition)platform.style.background='var(--series-ground)';
 const move=(i,j)=>{
  if(j!==0)return;
  if(guide){
   if(guide.popping)return;
   guide.placed=true;enterAfterGuide({keyboard:guide.keyboard,delay:470});render();return;
  }if(i===m.answer[0]){s.matched.add(i);finish(true,'河马吃到正确的食物啦！');render();}else wrongGlow(i,'河马想吃的是另一件食物。');};
 const frame=painted?.drop??(faithfulSkin()?[178,52,122,107]:[179,54,116,106]);
 const dest=rectButton(x,m.items.at(-1),null,frame,'hippo');
 dest.setAttribute('aria-label','接收对象 '+(m.items.at(-1)==='🦛'?'河马':m.items.at(-1)));if(m.items.at(-1)==='🦛')hideLabel(dest);
 // Anchor the cue at the open mouth, not the center of the larger drop control.
 if(painted){
  dest.dataset.guideX=(painted.mouth[0]-frame[0])/frame[2];dest.dataset.guideY=(painted.mouth[1]-frame[1])/frame[3];
 }else{
  dest.dataset.guideX=faithfulSkin() ? .31 : .32;dest.dataset.guideY=faithfulSkin() ? .48 : .51;
 }
 drop(dest,0,move);
 if(guide){
  x.classList.add('scene-feed-guide');
  dest.disabled=Boolean(guide.placed);
  dest.onclick=e=>{if(guide.selected&&!suppressDragClick(e)){guide.keyboard=e.detail===0;move(0,0);}};
  const ring=framed(el('span','scene-mouth-cue'),frame[0]+frame[2]*Number(dest.dataset.guideX)-11,frame[1]+frame[3]*Number(dest.dataset.guideY)-11,22,22);
  ring.setAttribute('aria-hidden','true');
  if(!guide.placed)x.append(ring);
 }
 if(s.win||guide?.placed){const heart=framed(el('span','feed-heart','♥'),...(painted?.heart??[257,58,35,33]));x.append(heart);}
 (guide?['🍊']:m.items.slice(0,-1)).forEach((v,i)=>{
   if(guide?.placed)return;
   if(s.matched.has(i))return;
   const n=guide?1:m.items.length-1,wide=Math.min(47,184/n),b=rectButton(x,v,null,centered(n,i,194,Math.min(67,238/n),wide,168,48),'food '+(guide?(guide.selected?'sel':''):stateFor(i)));
   naming(b,v);if(originalFood.includes(v)){
    const crop=foodArt[v].slice();sprite(b,crop,foodMask[v]);
   }else setFont(b,Math.min(23,wide*.62));
   withDrag(b,i,move);
   if(guide){
    b.setAttribute('aria-label','练习用的橘子');
    b.addEventListener('pointerdown',()=>{guide.keyboard=false;});
    b.onclick=e=>{if(guide.popping||suppressDragClick(e))return;guide.selected=true;render();if(e.detail===0)$('stage').querySelector('.hippo')?.focus({preventScroll:true});};
    if(guide.selected)sceneGuideCue(dest,Number(dest.dataset.guideX),Number(dest.dataset.guideY));
    else sceneGuideCue(b,.58,.46);
   }
 });return x;
};
function sceneGuideCue(target,x=.55,y=.52){
 const pointer=makeGuideHand();
 pointer.classList.remove('bubble-guide-hand');pointer.classList.add('scene-guide-hand');
 pointer.style.left=x*100+'%';pointer.style.top=y*100+'%';
 target.classList.add('scene-guide-focus');target.append(pointer);
}
function stateFor(i){return s.selected===i?'sel':s.glow===i?'bad':''}
PLAY.find=()=>playFindProfessions();
PLAY.flip=()=>{
 const x=scene('flip-shot'),cols=m.pairs.length===2?2:m.pairs.length>4?5:m.pairs.length===4?4:3;
 const green=faithfulSkin()===0,defaultLayout=cols===3&&m.pairs.length===3;
 const tops=green?[[93,60,70,71],[164,60,72,71],[236,60,70,71]]:[[96,61,67,68],[165,61,69,68],[235,61,70,68]];
 const bottoms=green?[[94,130,70,69],[164,130,72,69],[233,130,73,69]]:[[96,132,68,65],[165,132,69,65],[236,132,69,65]];
 if(!defaultLayout&&!courseThemed())cleanBand(x,[90,58,225,150],{background:green?'linear-gradient(#9cce79,#a9d97d 38%,#8fc84f)':'linear-gradient(#b6d5ee,#dce7f7)',borderRadius:'9%'});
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
// Reuse the original cat and a genuinely blank shell/sign. The screenshot's
// printed example letters are never included in an interactive card.
const SPELL_CARD_ART=[
 {crop:[177,122,45,45],mask:'polygon(49% 0,62% 0,71% 7%,80% 9%,92% 22%,99% 37%,100% 51%,93% 64%,83% 72%,95% 77%,94% 85%,83% 96%,64% 100%,34% 100%,15% 95%,6% 84%,6% 77%,17% 71%,7% 61%,0 50%,0 38%,6% 24%,15% 13%,27% 8%,37% 4%)'},
 {crop:[173,121,54,40],mask:'polygon(4% 26%,6% 15%,12% 7%,23% 4%,48% 2%,76% 4%,90% 8%,97% 17%,100% 28%,100% 89%,95% 97%,6% 97%,1% 88%,1% 30%)'}
];
function spellTile(text,classes){
 const b=tile('',null,'spell-themed-tile '+classes),art=el('span','spell-tile-art'),label=el('span','spell-tile-label',text);
 const {crop,mask}=SPELL_CARD_ART[faithfulSkin()];tex(art,crop);art.style.clipPath=mask;art.setAttribute('aria-hidden','true');
 b.append(art,label);return b;
}
PLAY.spell=()=>{
 const x=scene('spell-shot spell-themed'),used=new Set(Object.values(s.placed)),picture=el('div','spell-picture');
 picture.setAttribute('aria-hidden','true');
 if(courseThemed()){
  const originalCat=el('span','series-spell-cat');tex(originalCat,[154.5,53,91,66]);
  picture.append(originalCat);
 }
 const rows=el('div','spell-themed-rows'),sentence=el('div','spell-sentence'),bank=el('div','spell-bank');
 const move=(i,j)=>{
  if(s.ended||s.placed[j]!==undefined||used.has(i)||!m.items[i]||m.target[j]===undefined)return;
  if(!spellMatches(m,i,j)){wrongGlow(i,c.retry?'这个位置不对，再试一次。':'这个位置不对。');return;}
  s.placed[j]=i;s.selected=null;s.glow=null;
  if(Object.keys(s.placed).length===m.target.length)finish();else say('放对了！','good');render();
 };
 if(m.spelling.mode==='word'&&m.sections.every(part=>part.slot!==undefined)){
  sentence.classList.add('spell-letter-grid');
  sentence.style.setProperty('--slots',m.target.length);
  sentence.style.setProperty('--slots-compact',m.target.length>5?Math.ceil(m.target.length/2):m.target.length);
 }
 sentence.setAttribute('aria-label','待补全内容');bank.setAttribute('aria-label','可放入的卡片');
 for(const part of m.sections){
  if(part.text!==undefined){for(const text of part.text.split(/(\s+)/u).filter(Boolean))sentence.append(el('span','spell-fixed',text));continue;}
  const j=part.slot,k=s.placed[j],v=k===undefined?'':m.items[k];
  const b=spellTile(v,'spell-live-slot '+(k===undefined?'spell-blank':'filled'));
  b.style.setProperty('--spell-label-size',Math.min(9,spellGraphemes(m.target[j]).length));
  b.setAttribute('aria-label',k===undefined?'空格 '+(j+1):'已放入 '+v);
  b.disabled||=k!==undefined;sentence.append(b);drop(b,j,move);
 }
 for(const i of s.order){
  const v=m.items[i],b=spellTile(v,'spell-live-chip '+stateFor(i));bank.append(b);
  b.style.setProperty('--spell-label-size',Math.min(9,spellGraphemes(v).length));
  b.setAttribute('aria-label',v);b.setAttribute('aria-pressed',String(s.selected===i));
  if(used.has(i)){b.classList.add('spell-used');b.disabled=true;b.setAttribute('aria-hidden','true');}
  withDrag(b,i,move);
 }
 rows.append(sentence,bank);x.append(picture,rows);return x;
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
 holder.style.clipPath=ORDER_MASKS[faithfulSkin()][k];tex(holder,source);holder.setAttribute('aria-hidden','true');
 b.textContent='';b.append(holder);
}
function orderGeometry(n,lane,bottom){
 if(n===3)return ORDER_LAYOUT[faithfulSkin()][bottom?'slots':'cards'][lane];
 const gap=Math.min(83,312/n),w=Math.min(72,gap-5);
 return centered(n,lane,204,gap,w,bottom?151:68,bottom?54:56);
}
PLAY.order=()=>{
 const x=scene('order-shot'),n=m.items.length,layout=ORDER_LAYOUT[faithfulSkin()],native=n===3&&!courseThemed();
 const used=new Set(Object.values(s.placed));
 const move=(i,j)=>{
  if(s.placed[j]!==undefined||used.has(i))return;
  if(m.items[i].normalize('NFC')!==m.items[j].normalize('NFC')){wrongGlow(i,c.retry?'这个位置不对，再试一次。':'这个位置不对。');return;}
  s.placed[j]=i;s.selected=null;s.glow=null;
  if(Object.keys(s.placed).length===n)finish();else say('放对了！','good');render();
 };
 if(courseThemed()){}else if(native){
  layout.erase.forEach(r=>cleanBand(x,r,{background:layout.paper,borderRadius:'7%'}));
 }else{
  cleanBand(x,[86,54,242,84],{background:faithfulSkin()?'linear-gradient(#b7e5fa 0 53%,#d4e99e 53%)':'linear-gradient(#f9e9d7,#f5d1a7)',borderRadius:'9%'});
  cleanBand(x,[84,143,249,72],{background:faithfulSkin()?'linear-gradient(#dceaa9,#f2c77f)':'linear-gradient(#f7d9b5,#f3c397)',borderRadius:'9%'});
 }
 const iconFor=(b,i,r,slot)=>{
  const raw=m.items[i],k=d.items.indexOf(raw);
  if(k!==-1){
   const w=slot?(faithfulSkin()?52:57):58,h=slot?(faithfulSkin()?32:42):55;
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
 const x=scene('group-shot'),items=m.pairs.flatMap(([_,str],j)=>fields(str).map(v=>({v,j}))),order=s.groupOrder??=ordered(items.length),pairOfBins=m.pairs.length===2,originalGroups=pairOfBins&&!courseThemed();
 if(!courseThemed()){
 cleanBand(x,[97,58,236,61],{background:faithfulSkin()?'linear-gradient(#7b91cf,#8ea6e0)':'linear-gradient(#a8def6,#afe0f5)',borderRadius:'10%'});
 const appleUpper=cleanBand(x,[110,111,55,faithfulSkin()?43:24],{background:faithfulSkin()?'linear-gradient(#8298d8 0%,#a6b3e3 74%,#bec6e7 100%)':'linear-gradient(#aedff3 0%,#b5e0f1 96%)'});
 appleUpper.style.clipPath=faithfulSkin()?'polygon(7% 0,100% 0,99% 86%,65% 100%,8% 100%,0 77%)':'polygon(8% 0,100% 0,94% 88%,0 100%)';
 if(!faithfulSkin()){const lid=cleanBand(x,[111,131,47,29],{background:'linear-gradient(#e69e49,#f6cb88 19%,#e6ac64 33%,#f2c897 80%,#f9d9a4)',borderRadius:'22% 20% 12% 13%'});lid.style.borderTop='1px solid #fff2cc';}
 if(!originalGroups)cleanBand(x,[80,125,245,92],{background:faithfulSkin()?'linear-gradient(#a5b3e5,#c0c5e2)':'linear-gradient(#f7ded0,#f8dfca)',borderRadius:'10%'});
 }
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
  const n=m.pairs.length,r=pairOfBins?[faithfulSkin()?(j?204:89):(j?207:78),126,110,84]:centered(n,j,200,Math.min(95,337/n),Math.min(86,320/n),149,56);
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
 const x=scene('bridge-shot'),isHot=faithfulSkin()===1,themed=typeof currentCourseSkin==='function'&&currentCourseSkin();
 if(themed)courseSceneDetail(x,'bridge');
 else cleanBand(x,[107,isHot?43:31,187,76],{background:isHot?'linear-gradient(#ceb5f0,#cbb3eb)':'linear-gradient(#cce1ef,#f7ecdf)',borderRadius:'12%',maskImage:'linear-gradient(to bottom,transparent 0%,#000 5%,#000 94%,transparent 100%)'});
 // Preserve the actual illustrated cliffs; animate the route and character separately.
 const r0=isHot?[179,123,45,49]:[180,120,45,53];
 if(!themed)patch(x,r0,isHot?[221,125,44,50]:[226,121,42,52],'ellipse(49% 47% at 50% 48%)');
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
 const x=scene('trace-shot'),marine=faithfulSkin()===0,coord=marine?[89,64,221,130]:[98,63,207,139];
 const themed=typeof currentCourseSkin==='function'&&currentCourseSkin();
 if(themed)courseSceneDetail(x,'trace');
 else cleanBand(x,coord,{background:marine?'radial-gradient(ellipse at 45% 48%,#fff1ca,#ffebba 93%)':'radial-gradient(ellipse at 52% 45%,#253159,#22284b 95%)',borderRadius:'22%'}).classList.add("trace-surface");
 // Match the starting point and pen direction in the Figma sample.
 PATHS.a=[[[211,30],[106,217]],[[211,30],[315,217]],[[156,145],[267,145]]];
 const base=traceBase(),svg=base.querySelector('svg');posRect(svg,coord);x.append(svg);
 if(marine){[...svg.children].forEach((e,i)=>{if(e.tagName.toLowerCase()==='polyline')e.setAttribute('stroke',i<(PATHS[c.shape].length)?i<s.traceAt?'#ef784b':'#ef9f83':'#ee632f');});}
 return x;
};
// A continuous target image shared by the reference, loose pieces and placed pieces.
const carImage='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="228" viewBox="0 0 360 228">
<path fill="#000" fill-opacity=".12" d="M19 195c0-8 73-15 161-15s161 7 161 15-73 15-161 15S19 203 19 195Z"/>
<path d="M24 132q7-31 49-37C91 35 113 8 180 8h26c59 0 87 34 102 88q24 4 30 26l3 41q-1 24-24 24H40q-22-1-22-20Z" fill="#fa4141" stroke="#8c191d" stroke-width="6" stroke-linejoin="round"/>
<path d="M28 128q7-19 45-25l13-2C105 44 123 18 180 18h24c58 0 77 31 91 82q26 2 34 19" fill="none" stroke="#ff7975" stroke-width="5" stroke-linecap="round"/>
<path d="M91 98q17-59 47-68 16-5 47-5h16q61 0 80 73Z" fill="#38c1eb" stroke="#901b21" stroke-width="5" stroke-linejoin="round"/>
<path d="M190 26v73" stroke="#8d1a20" stroke-width="5"/>
<path d="m115 77 24-27m-9 34 9-10m69-5 20-24m-5 34 10-11" fill="none" stroke="#bdf5ff" stroke-width="7" stroke-linecap="round"/>
<path d="M19 161q3 7 19 8h282q13-1 21-7v8q-2 18-18 18H41q-20 0-22-18Z" fill="#cad8e8" stroke="#403956" stroke-width="5"/>
<path d="M28 172q8 10 21 10h270" fill="none" stroke="#eef6ff" stroke-width="4"/>
<circle cx="50" cy="134" r="17" fill="#ffe83b" stroke="#b45617" stroke-width="4"/><path d="M43 136q-5-8 2-12" fill="none" stroke="#fffab0" stroke-width="4" stroke-linecap="round"/>
<path d="M331 123v20" stroke="#ffe194" stroke-width="5" stroke-linecap="round"/>
<g fill="#373849" stroke="#20212e" stroke-width="5"><circle cx="108" cy="179" r="33"/><circle cx="283" cy="179" r="33"/></g>
<g fill="#b7bad2" stroke="#575971" stroke-width="5"><circle cx="108" cy="179" r="19"/><circle cx="283" cy="179" r="19"/></g>
<path d="M99 169q5-5 11-4m78-49h19m67 53q5-5 11-4" fill="none" stroke="#fbe4dc" stroke-width="4" stroke-linecap="round"/>
</svg>`);
const carBackground=()=>faithfulSkin()?'linear-gradient(145deg,#f0eeff,#c9defa)':'linear-gradient(145deg,#ffe7ad,#ffd08c)';
function puzzleReference(x){
 const card=framed(el('figure','puzzle-reference'),11,82,94,79);
 const picture=el('img','puzzle-reference-image');picture.src=carImage;picture.alt='拼好的红色小汽车';picture.draggable=false;
 const art=el('div','puzzle-reference-art');art.style.background=carBackground();art.append(picture);
 card.append(el('figcaption','','完整参考图'),art);x.append(card);
}
PLAY.puzzle=()=>{
 const x=scene('puzzle-shot'),n=c.puzzleSize,N=n*n,init=n===2;
 const rect=faithfulSkin()?[114,65,180,117]:[115,69,180,114];
 // Hide the painted sample and its detached piece without covering the frame or scene.
 if(!courseThemed()){
 cleanBand(x,faithfulSkin()?[294,149,16,57]:[294,141,12,61],{background:faithfulSkin()?'linear-gradient(#c8c6ec,#c2bcea)':'linear-gradient(#dc9a5c,#d8894e)',borderRadius:'16%'});
 cleanBand(x,faithfulSkin()?[232,182,78,24]:[230,182,73,20],{background:faithfulSkin()?'linear-gradient(#c8c6ec,#c2bcea)':'linear-gradient(#dd9959,#d8894e)',borderRadius:'13%'});
 }
 const tray=framed(el('div','puzzle-painted'),...rect);tray.style.background=carBackground();x.append(tray);
 puzzleReference(x);
 if(!s.puzzleSet){s.puzzleSet=true;if(init){[0,1,2].forEach(i=>s.matched.add(i));} }
 const setArt=(b,i)=>{
  const art=el('span','shot-sprite car-fragment');
  art.style.backgroundImage='url("'+carImage+'"),'+carBackground();
  art.style.backgroundSize=(n*100)+'% '+(n*100)+'%';
  art.style.backgroundPosition=((i%n)*100/(n-1))+'% '+(Math.floor(i/n)*100/(n-1))+'%';
  b.replaceChildren(art);b.classList.add('has-art');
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
  if(correct)setArt(b,j);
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
 const frame=faithfulSkin()?[177,172,44,44]:[178,175,44,44];
 const themed=courseThemed();
 if(themed&&defaultArt)courseEggBaskets(x);
 if(themed)patch(x,frame,[179,178,41,41],circle);
 if(!defaultArt){
  const subject=cleanBand(x,[82,80,231,94],{background:faithfulSkin()?'linear-gradient(#a4b4e0,#d1d5ee)':'linear-gradient(#ffc0b8,#f9aaa2)',borderRadius:'22%'});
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
function linkPairs(){return faithfulSkin()===1&&isDefaultItems()?forestPairs:m.pairs}
PLAY.link=()=>{
 const guide=s.guide,pairs=guide?[['★','★'],['',''],['',''],['','']]:linkPairs(),n=pairs.length,x=scene('link-shot');
 if(guide)x.classList.add('scene-link-guide');
 const ref=['721-1252','721-1164','721-1208'][faithfulSkin()],icons=[seaLink,forestLink,spaceLink][faithfulSkin()];
 const board=framed(el('div','pair-board'),49.7,40.3,321,165.4);x.append(board);
 const ncols=Math.max(2,Math.min(6,n));
 const indicesAll=indices(n*2);
 const template= n===4&&isDefaultItems() ? (faithfulSkin()===1?[2,6,1,4,0,3,5,7]:[0,2,1,4,6,7,5,3]) : indicesAll;
 const layout=guide?[0,2,4,3,5,6,1,7]:(s.linkLayout??=(c.shuffle?mix(template):template));
 const move=(i,j)=>{
  if(guide){
   if(guide.popping||i===j||i>1||j>1)return;
   guide.matched=true;enterAfterGuide({keyboard:guide.keyboard,delay:500});render();return;
  }
  if(s.linkError||s.ended||i===j||s.matched.has(Math.floor(i/2))||s.matched.has(Math.floor(j/2)))return;
  if(Math.floor(i/2)!==Math.floor(j/2)||i%2===j%2){linkWrong(i,j);return;}
  s.matched.add(Math.floor(i/2));s.selected=null;s.glow=null;
  if(s.matched.size===n)finish(true,'所有图和字都配对啦！');else say('配对成功！已配对的图文保留在原位。','good');render();
 };
 const baseW=Math.min(72,300/ncols-4),baseH=n>4?64:71;
 for(const [k,id] of layout.entries()){
  const p=Math.floor(id/2),v=pairs[p][id%2];
  const paired=guide?Boolean(guide.matched&&p===0):s.matched.has(p);
  const b=rectButton(x,v,null,centered(ncols,k%ncols,209,Math.min(78,304/ncols),baseW,51+Math.floor(k/ncols)*78,baseH),'pair-card '+(paired?'paired':guide?(guide.selected===id?'sel':''):s.linkError?.has(id)?'wrong-pair':stateFor(id)));
  naming(b,v);
  if(guide){
   if(id>1){b.disabled=true;b.classList.add('scene-link-placeholder');b.setAttribute('aria-hidden','true');continue;}
   b.classList.add('scene-link-example');b.setAttribute('aria-label',id===0?'第一张示范卡':'第二张示范卡');
  }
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
  if(guide){
   const cued=(guide.selected??null)===null?0:1-guide.selected;
   if(cued===id)sceneGuideCue(b);
   b.addEventListener('pointerdown',()=>{guide.keyboard=false;});
   b.onclick=e=>{
    if(guide.popping||suppressDragClick(e))return;
    if(guide.selected==null||guide.selected===id){
     guide.selected=id;render();
     if(e.detail===0)$('stage').querySelector('.scene-guide-focus')?.focus({preventScroll:true});
    }else{guide.keyboard=e.detail===0;move(guide.selected,id);}
   };
  }else b.onclick=e=>{if(s.ended||s.linkError||suppressDragClick(e))return;if(s.selected===null||s.selected===id)selected(id);else move(s.selected,id);};
 }return x;
};
PLAY.single=()=>{
 const x=scene('single-shot'),k=faithfulSkin(),bay=framed(el('div','choice-plinth'),103,168,243,29);x.append(bay);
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
