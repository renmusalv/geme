'use strict';
(() => {
 const stage=document.getElementById('stage');
 if(!stage)return;
 const reserved=[
  'button','input','textarea','select','label','a','summary','audio','video','canvas',
  '[role="button"]','[role="slider"]','[role="checkbox"]','[contenteditable="true"]',
  '[data-drop]','[draggable="true"]','[data-tap-feedback-ignore]',
  '.game-top','.in-game-hint','.whole-verdict','.lesson-summary','.mole-blast-layer'
 ].join(',');
 const blank=target=>{
  if(!(target instanceof Element)||target.closest(reserved)||stage.classList.contains('has-verdict'))return false;
  const play=stage.querySelector(':scope > .game-body');
  if(!play||typeof s==='undefined'||!s||s.ended||s.moleBlast)return false;
  // A traced line is an answer surface. Decorative SVGs in other games are scenery.
  if(stage.dataset.game==='trace'&&target.closest('.trace-shot svg'))return false;
  return target===stage||play.contains(target);
 };
 let press=null,count=0;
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
  const target=document.createElement('span');target.className='tap-cloud-rain';
  target.setAttribute('aria-hidden','true');target.dataset.generation=String(start.version);
  target.style.left=((event.clientX-r.left)*stage.offsetWidth/r.width-stage.clientLeft)+'px';
  target.style.top=((event.clientY-r.top)*stage.offsetHeight/r.height-stage.clientTop)+'px';
  const old=stage.querySelectorAll(':scope > .tap-cloud-rain');if(old.length>=8)old[0].remove();
  const id='tap-weather-'+(++count);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 42 42');svg.setAttribute('focusable','false');
  // Approved “云下落一滴” art and timing, without the comparison page or alternate presets.
  svg.innerHTML='<defs><linearGradient id="'+id+'d" x1="0" x2=".34" y1="0" y2="1"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="#fff" stop-opacity=".27"/><stop offset=".79" stop-color="#fff" stop-opacity=".41"/><stop offset="1" stop-color="#fff" stop-opacity=".87"/></linearGradient><linearGradient id="'+id+'c" x1="0" x2=".16" y1="0" y2="1"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".65" stop-color="#fff" stop-opacity=".67"/><stop offset="1" stop-color="#fff" stop-opacity=".29"/></linearGradient></defs>'+
   '<g transform="translate(5 -2) scale(.77)"><g class="tap-weather-cloud"><path d="M7.8 23.2C5.6 20.8 7.3 17.5 10 16.6C11.7 16 13.1 16.5 14.1 17.2C14.3 13.5 17.7 10.6 21.1 11.3C23.6 11.7 25.1 13.5 25.6 15.4C27.3 14.5 29.1 14.8 30.5 16.1C32 17.4 32 19.1 31.7 20C34.1 20.1 35.8 21.2 35.2 23.1C34.7 25 31.9 26.2 28.3 26.4L15 26.4C11.5 26.3 9.2 24.8 7.8 23.2Z" stroke="#fff" stroke-opacity=".9" stroke-width="1.03" fill="url(#'+id+'c)"/><path d="M11.8 20.1q1.1-1.4 3.4-.85m3-2.45q2.2-3.6 5.6-1.5" stroke="#fff" stroke-opacity=".83" stroke-width="1.12" fill="none" stroke-linecap="round"/></g></g>'+
   '<g transform="translate(7 8) scale(.67)"><g class="tap-weather-drop"><path d="M21 13C20 15.6 15.6 19.1 15.6 22.2C15.6 25.6 17.8 27.6 21 27.6S26.4 25.6 26.4 22.2C26.4 19.1 22 15.6 21 13Z" stroke="#fff" stroke-opacity=".91" stroke-width="1.1" fill="url(#'+id+'d)"/><path d="M18.4 22.5q.1-1.4 1.5-2.8" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.02" stroke-linecap="round"/></g></g>';
  target.append(svg);stage.append(target);
  globalThis.playgroundSfx?.play('drop',116);
  const cleanup=setTimeout(()=>target.remove(),500);
  target.addEventListener('animationend',e=>{if(e.target===target){clearTimeout(cleanup);target.remove();}});
 },{capture:true,passive:true});
})();
