'use strict';
const $=id=>document.getElementById(id);
document.documentElement.style.setProperty('--trial-scene','url("'+siteAsset('assets/bubble-clean-cloud.webp')+'")');
document.documentElement.style.setProperty('--trial-animals','url("'+siteAsset('assets/492-1156.webp')+'")');
const defaults={cat:'这是小猫。听一听，汪汪叫的是谁？',rabbit:'这是小兔，长着长耳朵。再找找小狗吧！',fallback:'这个不是小狗，再找找吧！'};
const options=[{key:'dog',name:'小狗',pos:32.94},{key:'cat',name:'小猫',pos:61.74},{key:'rabbit',name:'小兔',pos:90.73}];
const question='找到小狗，点两次。',audioNote='朗读使用当前设备的语音。仅在本次试玩生效，不保存到原项目。';
const synth=globalThis.speechSynthesis;let voiceVersion=0,activeSpeech,activePlayer;
const recorded=new Map();
function stopAudio(){voiceVersion++;if(synth)synth.cancel();activeSpeech=null;if(activePlayer){activePlayer.pause();activePlayer=null}}
function speak(text){
 stopAudio();
 if(!synth||!globalThis.SpeechSynthesisUtterance){$('audioStatus').textContent='这个浏览器无法朗读，提醒仍会显示成文字。';return}
 const version=voiceVersion;
 const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=.91;
 const voices=synth.getVoices();const zh=voices.find(v=>v.lang.toLowerCase()==='zh-cn'&&v.localService)||voices.find(v=>v.lang.toLowerCase().startsWith('zh'));
 if(zh)u.voice=zh;
 u.onstart=()=>{if(version===voiceVersion)$('audioStatus').textContent='正在播放提醒…'};
 u.onend=()=>{if(version===voiceVersion){activeSpeech=null;$('audioStatus').textContent=audioNote}};
 u.onerror=()=>{if(version===voiceVersion){activeSpeech=null;$('audioStatus').textContent='设备没有播出语音，请检查系统语音或改用支持中文朗读的浏览器。'}};
 try{activeSpeech=u;synth.speak(u)}catch{activeSpeech=null;$('audioStatus').textContent='暂时无法朗读，仍可看文字提醒。'}
}
function reminder(key){
 const own=$(key)?.value.trim(),clip=recorded.get(key);
 if(own||clip)return {text:own||(key==='fallback'?defaults.fallback:'听听这条提醒。'),clip};
 return {text:$('fallback').value.trim()||defaults.fallback,clip:recorded.get('fallback')};
}
function playHint({text,clip}){
 if(!clip){speak(text);return}
 stopAudio();
 const version=voiceVersion,player=new Audio(clip);activePlayer=player;
 const current=()=>version===voiceVersion;
 player.onplaying=()=>{if(current())$('audioStatus').textContent='正在播放自定义录音…'};
 player.onended=()=>{if(current()){$('audioStatus').textContent=audioNote;activePlayer=null}};
 let failed=false;
 const fallback=()=>{if(current()&&!failed){failed=true;speak(text);}};
 player.onerror=fallback;
 player.play().catch(fallback);
}
function clearRecording(key){
 const clip=recorded.get(key);if(clip){if(lastHint?.clip===clip)lastHint={text:lastHint.text};URL.revokeObjectURL(clip);}
 recorded.delete(key);$(key+'File').value='';
 document.querySelector('[data-clear="'+key+'"]').hidden=true;
}
for(const key of Object.keys(defaults)){
 $(key+'File').onchange=()=>{
  const file=$(key+'File').files[0];
  if(!file)return;
  if(!/\.(mp3|m4a|aac|wav|ogg|webm)$/i.test(file.name)||file.size>10*1024*1024){
   $(key+'File').value='';$('audioStatus').textContent='请选择不超过 10 MB 的常用音频文件，例如 MP3 或 WAV。';return;
  }
  stopAudio();if(recorded.has(key)){const old=recorded.get(key);if(lastHint?.clip===old)lastHint={text:lastHint.text};URL.revokeObjectURL(old);}
  recorded.set(key,URL.createObjectURL(file));document.querySelector('[data-clear="'+key+'"]').hidden=false;
  $('audioStatus').textContent='已选录音，点试听检查播放效果。录音仅在本页使用，不上传。';
 };
 document.querySelector('[data-clear="'+key+'"]').onclick=()=>{stopAudio();clearRecording(key);$('audioStatus').textContent=audioNote};
}
function restore(){for(const [k,text] of Object.entries(defaults))$(k).value=text}
for(const btn of document.querySelectorAll('.preview'))btn.onclick=()=>playHint(reminder(btn.dataset.key));
$('questionAudio').onclick=()=>speak(question);
$('restore').onclick=()=>{stopAudio();for(const key of Object.keys(defaults))clearRecording(key);restore();$('audioStatus').textContent='已恢复示例台词。'};
let hits=0,finished=false,timer,lastHint=null,dogLane=-1,phase=0;
function feedback(tone,title,text){$('response').dataset.tone=tone;$('title').textContent=title;$('feedback').textContent=text}
function spawn(){
 if(finished)return;
 clearTimeout(timer);
 const lanes=[0,1,2].filter(i=>i!==dogLane);
 dogLane=lanes[Math.floor(Math.random()*lanes.length)];
 const distractors=Math.random()<.5?options.slice(1):options.slice(1).reverse();
 const wave=Array.from({length:3},(_,i)=>i===dogLane?options[0]:distractors.shift());
 const oldFocus=document.activeElement?.dataset?.key;
 $('field').replaceChildren();
 wave.forEach(({key,name,pos},i)=>{
  const b=document.createElement('button');b.type='button';b.className='bubble';b.dataset.key=key;b.setAttribute('aria-label',name);
  b.style.setProperty('--time',[4600,5200,6000][(i+phase)%3]+'ms');
  b.style.setProperty('--pos',pos+'%');b.append(document.createElement('span'));
  b.onclick=()=>{
   if(finished||b.disabled)return;
   if(key!=='dog'){lastHint=reminder(key);feedback('wrong','点到了'+name,lastHint.text);$('replay').hidden=false;playHint(lastHint);b.classList.add('boop');setTimeout(()=>b.classList.remove('boop'),450);return}
   hits++;b.classList.add('popped');b.disabled=true;
   stopAudio();$('audioStatus').textContent=audioNote;
   if(hits===2){finished=true;clearTimeout(timer);for(const x of $('field').children)x.disabled=true;feedback('done','找到两只小狗啦！','试玩完成。可以改一条提醒，再重新玩。');$('restart').focus({preventScroll:true});}
   else{feedback('right','找对啦！','再点一次小狗。');$('field').querySelector('button:not(:disabled)')?.focus({preventScroll:true});clearTimeout(timer);timer=setTimeout(spawn,900)}
  };
  $('field').append(b);
 });
 if(oldFocus)$('field').querySelector('[data-key="'+oldFocus+'"]')?.focus({preventScroll:true});
 phase++;
 timer=setTimeout(spawn,6000);
}
function restart(){clearTimeout(timer);stopAudio();$('audioStatus').textContent=audioNote;hits=0;finished=false;lastHint=null;$('replay').hidden=true;feedback('idle','点一个泡泡试试看','泡泡会飘走再回来，点错也可以继续找。');spawn()}
$('restart').onclick=restart;$('replay').onclick=()=>{if(lastHint)playHint(lastHint)};
addEventListener('pagehide',stopAudio);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();$('audioStatus').textContent=audioNote}});
restore();restart();
