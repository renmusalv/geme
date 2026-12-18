'use strict';
(() => {
 const stage=document.getElementById('stage');
 if(!stage)return;
 const reserved=[
  'button','input','textarea','select','label','a','summary','audio','video','canvas',
  '[role="button"]','[role="slider"]','[role="checkbox"]','[contenteditable="true"]',
  '[data-drop]','[draggable="true"]','[data-tap-feedback-ignore]',
  '.game-top','.in-game-hint','.whole-verdict','.lesson-summary','.mole-blast-layer',
  '.lf-result','.lf-bubble-recap','.lf-explanation-layer','[inert]'
 ].join(',');
 const blank=target=>{
  if(!(target instanceof Element)||target.closest(reserved))return false;
  const play=stage.querySelector(':scope > .game-body');
  if(!play||typeof s==='undefined'||!s||s.moleBlast)return false;
  if(stage.querySelector('.lf-explanation-layer.lf-is-open,[aria-modal="true"]:not([inert])'))return false;
  // The reference also acknowledges blank scenery while the result rail is visible.
  if(s.ended&&!stage.classList.contains('has-verdict'))return false;
  // A traced line is an answer surface. Decorative SVGs in other games are scenery.
  if(stage.dataset.game==='trace'&&target.closest('.trace-shot svg'))return false;
  return target===stage||play.contains(target);
 };
 let press=null;
 stage.addEventListener('pointerdown',event=>{
  press=null;
  if(!event.isPrimary||event.button!==0||!blank(event.target))return;
  press={pid:event.pointerId,x:event.clientX,y:event.clientY,version:generation};
 },{capture:true,passive:true});
 window.addEventListener('pointermove',event=>{
  if(press&&press.pid===event.pointerId&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>12)press=null;
 },{capture:true,passive:true});
 window.addEventListener('pointercancel',event=>{if(press?.pid===event.pointerId)press=null;},{capture:true,passive:true});
 stage.addEventListener('click',event=>{
  const start=press;press=null;
  if(!start||start.version!==generation||event.button!==0||event.detail===0||event.defaultPrevented||!blank(event.target)||Math.hypot(event.clientX-start.x,event.clientY-start.y)>12)return;
  const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
  const target=document.createElement('span');target.className='tap-spark-ring';
  target.setAttribute('aria-hidden','true');target.dataset.generation=String(start.version);
  target.style.left=((event.clientX-r.left)*stage.offsetWidth/r.width-stage.clientLeft)+'px';
  target.style.top=((event.clientY-r.top)*stage.offsetHeight/r.height-stage.clientTop)+'px';
  const old=stage.querySelectorAll(':scope > .tap-spark-ring');if(old.length>=8)old[0].remove();
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','-96 -96 192 192');svg.setAttribute('focusable','false');
  // Recreate the expanding ring, six rays, two dots and two asymmetrical stars.
  svg.innerHTML='<circle class="tap-spark-circle" r="45" fill="none" stroke="#f8fff3" stroke-width="2.2"/>'+
   '<g class="tap-spark-rays" fill="#f8fff3">'+
   '<path d="M-67-14l14 3 M-24-68l5 13 M48-49l-9 10 M53 16l13 4 M16 54l4 13 M-33 48l-8 9" fill="none" stroke="#f8fff3" stroke-width="5.5" stroke-linecap="round"/>'+
   '<circle cx="13" cy="-67" r="3.7"/><circle cx="-16" cy="70" r="4.3"/></g>'+
   '<g class="tap-spark-stars" fill="#ffd74d">'+
   '<path transform="translate(-71 20) rotate(-11) scale(1.17)" d="M0-10Q2-10 3-6L4-3 9-1Q12 0 9 2L4 4 2 9Q0 12-2 9L-4 4-9 2Q-12 0-9-2L-4-4-2-9Q-1-11 0-10Z"/>'+
   '<path transform="translate(68 -17) rotate(34) scale(.94)" d="M0-10Q2-10 3-6L4-3 9-1Q12 0 9 2L4 4 2 9Q0 12-2 9L-4 4-9 2Q-12 0-9-2L-4-4-2-9Q-1-11 0-10Z"/></g>';
  const ring=svg.querySelector('.tap-spark-circle');
  const rays=svg.querySelector('.tap-spark-rays');
  const stars=svg.querySelector('.tap-spark-stars');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const limit=(n)=>Math.max(0,Math.min(1,n));
  const ease=(n)=>1-Math.pow(1-limit(n),2.25);
  const draw=(ms)=>{
   // Set SVG geometry on each frame; CSS overrides cannot flatten the sequence.
   const size=ease(ms/425);
   const fade=1-limit((ms-275)/245);
   ring.setAttribute('r',(reduced?27+11*size:10+36*size).toFixed(2));
   ring.setAttribute('opacity',((.56+.44*ease(ms/112))*Math.pow(fade,1.15)).toFixed(3));
   const rayTime=ease((ms-25)/290), starTime=ease((ms-48)/305);
   const rayAlpha=ease((ms-25)/100)*Math.pow(1-limit((ms-240)/245),1.2);
   const starAlpha=ease((ms-48)/95)*Math.pow(1-limit((ms-272)/232),1.25);
   rays.setAttribute('transform','scale('+(reduced?.8+.2*rayTime:.34+.71*rayTime).toFixed(4)+')');
   stars.setAttribute('transform','scale('+(reduced?.8+.2*starTime:.43+.67*starTime).toFixed(4)+')');
   rays.setAttribute('opacity',(rayAlpha*(reduced?.55:1)).toFixed(3));
   stars.setAttribute('opacity',(starAlpha*(reduced?.65:1)).toFixed(3));
  };
  draw(0);
  target.append(svg);stage.append(target);
  let startTime=null;
  const cleanup=setTimeout(()=>target.remove(),900);
  function frame(now){
   if(!target.isConnected||generation!==start.version){
    clearTimeout(cleanup);target.remove();return;
   }
   startTime??=now;
   const ms=now-startTime;
   if(ms>=520){clearTimeout(cleanup);target.remove();return;}
   draw(ms);
   requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 },{capture:true,passive:true});
})();
