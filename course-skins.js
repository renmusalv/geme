'use strict';
// The series variants are appended as separate indices. The old layouts, artwork
// coordinates, scoring, and saved skin indices never change.
const COURSE_SKIN_NAMES={
 mole:['贝壳沙坑','游园敲敲乐'],repeat:['彩蛋小剧场','农场孵化屋'],drag:['河马戏水池','河马浴室'],
 flip:['叶片记忆','动物图卡'],find:['林间寻鸟','绘本花园'],bridge:['溪边踏石','故事里的小桥'],
 spell:['海岸贝壳','拼词手作台'],order:['花圃成长记','种子手账'],group:['小小收纳站','教室分类架'],
 trace:['浅海画板','纸上描画'],puzzle:['航海拼板','桌边拼图'],voice:['草地野餐','早餐故事'],
 link:['海边寻物','玩具修理台'],reading:['流动绘本车','帐篷故事角'],selection:['粉笔游戏场','教室地垫']
};
function courseSkin(game,skin){
 const labels=COURSE_SKIN_NAMES[game?.id], start=game?.skins.length-2;
 if(!labels||skin<start||skin>start+1)return null;
 return skin===start?'l1':'en';
}
function nativeSkin(game,skin){return courseSkin(game,skin)?0:skin;}
function courseSkinBackdrop(game,skin){
 const edition=courseSkin(game,skin);
 return edition?'skin-'+game.id+'-'+edition+'.webp':null;
}
function decorateCourseSkin(stage,edition,art,game){
 if(!edition||!stage.classList.contains('faithful')||game.id==='spell')return;
 const body=stage.querySelector('.game-body');
 if(!body)return;
 // Each game uses its own plate. The actual interactive targets sit above it.
 stage.style.backgroundImage='none';
 const base=el('div','series-original');
 base.style.backgroundImage=art;
 base.setAttribute('aria-hidden','true');body.prepend(base);
}
for(const game of CATALOG){
 const labels=COURSE_SKIN_NAMES[game.id];
 if(labels)game.skins.push('阅读 L1 · '+labels[0],'英语 · '+labels[1]);
}
// The independent voice experiment does not load this file.

function currentCourseSkin(){return document.getElementById('stage')?.dataset.artSeries;}
const COURSE_SCENE_DETAILS={
 mole:'<path fill="var(--series-panel)" d="M10 138Q36 94 112 99T206 94T293 99Q380 98 394 151L389 207Q374 225 335 225H57Q15 219 10 188Z"/><path fill="none" stroke="var(--series-edge)" stroke-width="2" opacity=".6" d="M31 188q13 17 36 18m268-98q25 2 36 23"/>',
 drag:'<ellipse cx="225" cy="133" rx="168" ry="66" fill="var(--series-edge)" opacity=".4"/><ellipse cx="225" cy="130" rx="165" ry="62" fill="var(--series-water)"/><path d="M76 130q7 25 54 40m196-82q37 13 43 30M120 117q23-13 43-14m112 55q27-3 40-10" fill="none" stroke="#fffafa" stroke-width="4" stroke-linecap="round" opacity=".75"/><path d="M165 147q8-13 25-14l104-2q14 1 19 15l-3 10q-6 7-17 7l-114 1q-16-1-18-9z" fill="#e9aa67"/><path d="M163 148q11-18 26-20l107 1q13 1 18 14l-4 9q-5 6-15 5l-114 2q-17 0-18-11z" fill="#ffdf8e"/><path d="M241 103q34-13 48 16 7 14-1 17-23 9-58-3z" fill="var(--series-hippo-shade)" stroke="var(--series-hippo-line)" stroke-width="1.7"/><path d="M256 125q12 0 16 8" fill="none" stroke="var(--series-hippo-line)" stroke-width="1.5" stroke-linecap="round"/><path d="M196 80q-7-6-6-15 4-10 14-6l10 8m39 1q4-11 15-8 10 5 3 16l-5 6" fill="var(--series-hippo)" stroke="var(--series-hippo-line)" stroke-width="2"/><path d="M199 69q-4-3-3-6 5-4 8 4m58 1q2-5 7-3 2 3-3 7" fill="none" stroke="var(--series-hippo-shade)" stroke-width="3" stroke-linecap="round"/><path d="M189 85q5-16 19-19 14-8 32-3 21 4 28 23 10 23-5 36-13 15-45 14-25 0-33-17-7-16 4-34z" fill="var(--series-hippo)" stroke="var(--series-hippo-line)" stroke-width="2"/><path d="M192 98q6-8 21-8 16 0 27 8 9 7 4 18-5 11-23 13-21 0-29-15-5-10 0-16z" fill="var(--series-hippo-mouth)"/><path d="M202 120q9-10 22-5 8 2 14 7-6 6-17 7-12-1-19-9z" fill="#ee9494"/><path d="M197 93q4-2 9-2l-1 6q-5 3-9 0zm34-1q5 1 9 4l-2 5q-4 3-7-1z" fill="#fff9eb"/><path d="M207 81q3-5 7-1m17 1q4-5 8 1" fill="none" stroke="var(--series-hippo-line)" stroke-width="2.1" stroke-linecap="round"/><ellipse cx="250" cy="96" rx="5.7" ry="3.5" fill="#f39290" opacity=".64"/><path d="M193 131q3-6 12-5 6 3 6 10-7 6-20 3-3-2 2-8zm44 1q5-6 16-4 6 4 4 11-7 7-20 3-3-4 0-10z" fill="var(--series-hippo)" stroke="var(--series-hippo-line)" stroke-width="1.4"/>',
 bridge:'<path fill="var(--series-water)" d="M142 111Q237 133 257 153Q292 178 349 225H35Q56 192 131 161Q188 134 142 111Z"/><path fill="var(--series-bank)" d="M0 151Q42 136 100 165L111 225H0zm400 0q-28-13-90 12l-20 62h110z"/><path fill="none" stroke="#fff" stroke-width="2" opacity=".65" stroke-linecap="round" d="M77 210q16-7 38-5m167-18q15-7 37-5M202 152q15-4 33 1"/>',
 find:'<path d="M19 188Q91 164 197 188Q303 165 381 188L367 206Q283 195 197 218 111 196 31 207Z" fill="var(--series-base)" stroke="var(--series-edge)" stroke-width="1.6"/><path d="M197 188v29" stroke="var(--series-edge)" opacity=".7" stroke-width="1.4"/><path d="M79 170q18-28 20-53l-28-19 5-6 28 11q9-18 8-42l11 2q3 25-2 46l26-15 4 7-31 23q-7 25 1 45z" fill="var(--series-bank)"/><path d="M42 90Q31 64 55 61Q70 49 86 54Q89 34 115 35Q139 33 149 52Q184 46 186 72Q182 95 153 96Q129 105 117 89Q89 105 68 95Q48 101 42 90Z" fill="var(--series-leaf)"/><path fill="var(--series-bench)" d="M260 143q0-5 5-5h70q4 0 4 5v15h-78zm-5 19q0-4 5-4h81q5 0 5 4v7h-91z"/><path stroke="var(--series-bank)" stroke-width="5" stroke-linecap="round" d="m264 168-3 15m75-15 3 15"/>',
 trace:'<path fill="var(--series-panel)" stroke="var(--series-edge)" stroke-width="4" d="M100 64Q91 64 89 77L84 174Q81 197 104 199L291 197Q311 198 313 177L315 85Q316 65 294 63Z"/><path fill="none" stroke="var(--series-edge)" stroke-width="1.3" opacity=".64" d="M103 66l0 127m183-125 3 129"/>'
};
function courseSceneDetail(x,key){
 const drawing=ns('svg',{viewBox:'0 0 400 225',preserveAspectRatio:'none',class:'series-scene-detail','aria-hidden':'true',focusable:'false'});
 // The source strings above are static, not content entered into the editor.
 drawing.innerHTML=COURSE_SCENE_DETAILS[key];x.append(drawing);
}

function courseEggBaskets(x){
 const b=ns('svg',{viewBox:'0 0 400 225',class:'series-scene-detail','aria-label':'左边有两个鸡蛋，右边有四个鸡蛋',role:'img',focusable:'false'});
 for(const [cx,eggs] of [[143,[[127,127],[157,127]]],[255,[[240,115],[267,115],[239,134],[269,134]]]]){
  const bowl=ns('g',{transform:'translate('+cx+' 0)'});
  bowl.append(ns('ellipse',{cx:0,cy:167,rx:50,ry:8,fill:'#774f3250'}),
   ns('path',{d:'M-44 124C-48 78 47 78 44 124',stroke:'var(--series-basket-edge)','stroke-width':10,fill:'none','stroke-linecap':'round'}),
   ns('path',{d:'M-43 122C-44 81 43 81 43 122',stroke:'var(--series-basket)','stroke-width':5,fill:'none','stroke-linecap':'round'}),
   ns('ellipse',{cx:0,cy:131,rx:52,ry:21,fill:'var(--series-basket-edge)'}));
  for(const [xx,yy] of eggs)bowl.append(ns('ellipse',{cx:xx-cx,cy:yy,rx:13,ry:15,fill:'#fff4da',stroke:'#c58b58','stroke-width':1.6}),ns('ellipse',{cx:xx-cx-4,cy:yy-5,rx:2.1,ry:3,fill:'#fff'}));
  bowl.append(ns('path',{d:'M-51 132q51 30 102 0l-10 26q-5 14-41 14t-41-14z',fill:'var(--series-basket)',stroke:'var(--series-basket-edge)','stroke-width':2}),
   ns('path',{d:'M-41 150q43 15 82 0m-72 12q31 9 62 0m-61-19 4 15m14-10 2 16m22-16-2 16m19-21-4 15',fill:'none',stroke:'var(--series-basket-edge)','stroke-opacity':.62,'stroke-width':1.6}));
  b.append(bowl);
 }
 x.append(b);
}
