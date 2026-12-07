'use strict';
// A short, unscored sandbox for each operation. No question or answer events
// are dispatched here; a guide cannot consume a formal attempt.
(() => {
 const sayTap='跟着小手，点一下！';
 const sayDrag='跟着小手，按住，拖过去！';
 const scripts=Object.freeze({
  mole:'看到它冒出来，就点一下！',
  repeat:'跟着小手，多点几下！',
  drag:sayDrag,
  flip:'跟着小手，翻开这两个！',
  find:sayTap,
  bridge:sayTap,
  spell:'按住，拖进空格！',
  order:'跟着小手，拖到空位！',
  group:'按住它，拖到该去的地方！',
  trace:'从亮点开始，沿着线画过去！',
  puzzle:'按住这一块，拖进空位！',
  voice:'点小话筒，然后说出你的答案！',
  link:'先点这边，再点那边，把它们连起来！',
  reading:'先听一听，再点一下！',
  selection:sayTap
 });
 function render(id,{el,button,ns,makeHand,finish,later,speak}){
  const area=el('section','operation-guide operation-guide--'+id);
  area.setAttribute('aria-label','新手操作练习');
  area.dataset.tapFeedbackIgnore='';
  const board=el('div','operation-board');
  const hand=makeHand();hand.classList.add('operation-hand');
  const nodes=[];
  function focusCue(current){
   for(const b of nodes)b.classList.toggle('is-cued',b===current);
   for(const b of nodes)b.querySelector('.operation-hand')?.remove();
   if(current){current.append(hand);if(document.activeElement?.disabled)current.focus({preventScroll:true});}
  }
  function control(icon,label,fn,cls=''){
   const b=button('operation-control '+cls,'',fn);
   b.setAttribute('aria-label',label);b.title=label;
   const visual=el('span','operation-icon',icon);visual.setAttribute('aria-hidden','true');b.append(visual);
   nodes.push(b);return b;
  }
  const icon=(b,value)=>{b.querySelector('.operation-icon').textContent=value;};
  let done=false;
  function success(e,delay=400){
   if(done)return;
   done=true;focusCue(null);area.classList.add('is-complete');
   for(const b of nodes)b.disabled=true;
   finish({keyboard:e?.detail===0,delay});
  }
  function tapped(e,mark='✓',delay){
   if(done)return;
   icon(e.currentTarget,mark);e.currentTarget.classList.add('is-done');success(e,delay);
  }
  const arrow=()=>el('span','operation-arrow','➜');
  function dragPractice({token,label,dest,destLabel,cls='',filled=token}){
   const row=el('div','operation-row operation-drag '+cls);
   let selected=false,gesture=null,ghost=null,suppressClick=false;
   const a=control(token,label,()=>{
    if(done||suppressClick)return;
    selected=true;a.classList.add('is-armed');focusCue(z);
   },'operation-source');
   const z=control(dest,destLabel,e=>{if(selected)place(e);},'operation-destination');
   function place(e){
    if(done)return;
    icon(z,filled);z.classList.add('is-done');a.classList.add('is-moved');success(e);
   }
   function cleanup(){
    gesture=null;ghost?.remove();ghost=null;a.classList.remove('is-dragging');z.classList.remove('is-hovered');
   }
   const within=(x,y)=>{
    const r=z.getBoundingClientRect(),pad=10;
    return x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad;
   };
   a.onpointerdown=e=>{
    if(done||!e.isPrimary||e.button!==0)return;
    suppressClick=false;
    const r=a.getBoundingClientRect();
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-(r.left+r.width/2),dy:e.clientY-(r.top+r.height/2)};
    a.setPointerCapture(e.pointerId);
   };
   a.onpointermove=e=>{
    if(gesture?.id!==e.pointerId)return;
    if(!ghost&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<8)return;
    if(!ghost){
     const r=a.getBoundingClientRect();
     ghost=el('span','operation-ghost',token);ghost.setAttribute('aria-hidden','true');
     ghost.style.width=r.width+'px';ghost.style.height=r.height+'px';
     ghost.style.fontSize=getComputedStyle(a).fontSize;
     (document.fullscreenElement||document.body).append(ghost);
     a.classList.add('is-dragging');suppressClick=true;
    }
    ghost.style.left=e.clientX-gesture.dx+'px';ghost.style.top=e.clientY-gesture.dy+'px';
    z.classList.toggle('is-hovered',within(e.clientX,e.clientY));
   };
   a.onpointerup=e=>{
    if(gesture?.id!==e.pointerId)return;
    const moved=Boolean(ghost),dropped=moved&&within(e.clientX,e.clientY);
    cleanup();if(moved)later(()=>{suppressClick=false;},0);
    if(dropped)place(e);
    else if(moved){a.classList.add('operation-wiggle');later(()=>a.classList.remove('operation-wiggle'),325);}
   };
   a.onpointercancel=cleanup;a.onlostpointercapture=cleanup;
   area.cleanup=cleanup;
   row.append(a,arrow(),z);
   if(cls==='operation-order'){
    const second=el('span','operation-sample-option','2');second.setAttribute('aria-hidden','true');row.append(second);
   }
   board.append(row);focusCue(a);
  }
  function tracePractice(){
   const pad=el('div','operation-trace');
   const svg=ns('svg',{viewBox:'0 0 300 96','aria-hidden':'true',focusable:'false'});
   const points=[[28,69],[66,50],[107,36],[150,32],[193,36],[234,50],[272,69]];
   const line=points.map(p=>p.join(',')).join(' ');
   const ink=ns('polyline',{points:'',class:'operation-trace-ink'});
   svg.append(ns('polyline',{points:line,class:'operation-trace-track'}),ink,
    ns('circle',{cx:272,cy:69,r:9,class:'operation-trace-end'}));
   let active=null,prior=null,at=0,travel=[];
   const begin=control('','从起点沿线描画，键盘可按回车完成',()=>{},'operation-trace-start');
   function clear(){active=null;prior=null;at=0;travel=[];ink.setAttribute('points','');}
   function xy(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const z=p.matrixTransform(svg.getScreenCTM().inverse());return [z.x,z.y];}
   function move(p){
    const len=Math.hypot(p[0]-prior[0],p[1]-prior[1]),steps=Math.min(100,Math.max(1,Math.ceil(len/8)));
    for(let i=1;i<=steps;i++){
     const x=prior[0]+(p[0]-prior[0])*i/steps,y=prior[1]+(p[1]-prior[1])*i/steps;
     if(at<points.length&&Math.hypot(x-points[at][0],y-points[at][1])<=30)at++;
    }
    prior=p;travel.push(p);if(travel.length>400)travel=travel.filter((_,i)=>i%2===0);
    ink.setAttribute('points',travel.map(z=>z.join(',')).join(' '));
   }
   pad.onpointerdown=e=>{
    if(done||active!==null||!e.isPrimary||e.button!==0)return;
    const p=xy(e);
    if(Math.hypot(p[0]-points[0][0],p[1]-points[0][1])>38)return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);active=e.pointerId;prior=p;focusCue(null);move(p);
   };
   pad.onpointermove=e=>{if(active===e.pointerId)move(xy(e));};
   pad.onpointerup=e=>{
    if(active!==e.pointerId)return;
    move(xy(e));active=null;
    if(at===points.length){ink.setAttribute('points',line);success(e,480);}
    else{clear();focusCue(begin);}
   };
   pad.onpointercancel=()=>{if(active!==null&&!done){clear();focusCue(begin);}};
   begin.onclick=e=>{if(e.detail===0){ink.setAttribute('points',line);success(e);}};
   pad.append(svg,begin);board.append(pad);focusCue(begin);
  }
  if(id==='drag')dragPractice({token:'🍎',label:'拖动苹果',dest:'🧺',destLabel:'放进篮子',filled:'🍎'});
  else if(id==='spell')dragPractice({token:'A',label:'拖动字母 A',dest:'',destLabel:'放进字母空格',cls:'operation-letter'});
  else if(id==='order')dragPractice({token:'1',label:'拖动第一张卡片',dest:'',destLabel:'放到 2 前面',cls:'operation-order'});
  else if(id==='group')dragPractice({token:'●',label:'拖动圆形',dest:'◯',destLabel:'放进圆形框',cls:'operation-shape'});
  else if(id==='puzzle')dragPractice({token:'🧩',label:'拖动拼图片',dest:'',destLabel:'放入拼图缺口',cls:'operation-puzzle'});
  else if(id==='trace')tracePractice();
  else if(id==='flip'||id==='link'){
   const row=el('div','operation-row operation-pair');
   let first=false;
   const a=control(id==='flip'?'？':'★',id==='flip'?'翻开第一张卡片':'选择左边的星星',()=>{
    if(first||done)return;first=true;icon(a,'★');a.classList.add('is-armed');focusCue(z);
   });
   const z=control(id==='flip'?'？':'★',id==='flip'?'翻开第二张卡片':'连接右边的星星',e=>{
    if(!first||done)return;icon(z,'★');a.classList.add('is-done');z.classList.add('is-done');success(e,500);
   });
   const beam=el('span','operation-beam');beam.setAttribute('aria-hidden','true');
   row.append(beam,a,z);board.append(row);focusCue(a);
   if(id==='link'){
    let pid=null;
    a.classList.add('operation-source');
    a.onpointerdown=e=>{if(e.isPrimary&&e.button===0){pid=e.pointerId;a.setPointerCapture(pid);}};
    a.onpointerup=e=>{
     if(e.pointerId!==pid)return;pid=null;
     const r=z.getBoundingClientRect();
     if(e.clientX>=r.left-10&&e.clientX<=r.right+10&&e.clientY>=r.top-10&&e.clientY<=r.bottom+10){a.click();z.click();}
    };
    a.onpointercancel=()=>{pid=null;};
   }
  } else if(id==='repeat'){
   const dots=el('span','operation-dots');dots.setAttribute('aria-hidden','true');
   for(let i=0;i<3;i++)dots.append(el('i',''));
   let count=0;
   const b=control('✦','连续点按，共三下',e=>{
    if(done)return;
    dots.children[count++].classList.add('lit');
    b.classList.remove('operation-bounce');void b.offsetWidth;b.classList.add('operation-bounce');
    if(count===3)tapped(e,'★');
   },'operation-star');
   board.append(b,dots);focusCue(b);
  } else if(id==='reading'){
   const row=el('div','operation-row operation-read');
   let heard=false;
   const speaker=control('♪','听一听',()=>{
    if(done)return;heard=true;speaker.classList.add('is-armed');focusCue(answer);speak('你好呀！');
   },'operation-speak');
   const image=el('img');image.src='figma-prompt-speaker.svg';image.alt='';
   speaker.querySelector('.operation-icon').replaceChildren(image);
   const answer=control('☀','点一下选项',e=>{if(heard)tapped(e);});
   row.append(speaker,arrow(),answer);board.append(row);focusCue(speaker);
  } else if(id==='voice'){
   const b=control('','试点话筒，本次练习不录音',e=>{b.classList.add('operation-bounce');success(e,540);},'operation-mic');
   const svg=ns('svg',{viewBox:'0 0 48 48','aria-hidden':'true',focusable:'false'});
   svg.append(ns('rect',{x:17,y:4,width:14,height:24,rx:7,fill:'currentColor'}),
    ns('path',{d:'M11 22a13 13 0 0 0 26 0M24 35v8m-7 0h14',fill:'none',stroke:'currentColor','stroke-width':4,'stroke-linecap':'round'}));
   b.querySelector('.operation-icon').append(svg);
   board.append(b);focusCue(b);
  } else if(id==='bridge'){
   const b=control('★','点一个选项，铺一块石头',e=>tapped(e,'✓',570));
   const path=el('div','operation-bridge');
   path.setAttribute('aria-hidden','true');path.append(el('span','operation-walker','🐾'),el('i','operation-stone'));
   board.append(b,path);focusCue(b);
  } else if(id==='mole'){
   const hole=el('div','operation-hole');
   const b=control('🐹','点冒出来的目标',e=>tapped(e,'★'),'operation-mole');
   hole.append(b);board.append(hole);focusCue(b);
  } else {
   const b=control(id==='find'?'✦':'★',id==='find'?'点选场景里的目标':'点选一个答案',e=>tapped(e),id==='find'?'operation-find':'');
   if(id==='selection'){
    const option=el('span','operation-sample-option','☁');option.setAttribute('aria-hidden','true');
    const row=el('div','operation-row');row.append(b,option);board.append(row);
   }else board.append(b);
   focusCue(b);
  }
  area.append(board);return area;
 }
 globalThis.operationGuide={scripts,render};
})();
