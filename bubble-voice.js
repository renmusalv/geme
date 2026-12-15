'use strict';
(() => {
const $=id=>document.getElementById(id);
const lines={cat:'这是小猫。听一听，汪汪叫的是谁？',rabbit:'这是小兔，长着长耳朵。再找找小狗吧！',fallback:'这个不是小狗，再找找吧！'};
const audioNote='示例提醒使用小叫叫配音；自定义文字使用设备朗读。仅本次试玩，不保存到原项目。';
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
 if(own||clip)return {text:own||(key==='fallback'?lines.fallback:'听听这条提醒。'),clip};
 return {text:$('fallback').value.trim()||lines.fallback,clip:recorded.get('fallback')};
}
function playHint({text,clip}){
 const uploaded=Boolean(clip);
 clip=clip||globalThis.labNarration?.(text);
 if(!clip){speak(text);return}
 stopAudio();
 const version=voiceVersion,player=new Audio(clip);activePlayer=player;
 const current=()=>version===voiceVersion;
 player.onplaying=()=>{if(current())$('audioStatus').textContent=uploaded?'正在播放自定义录音…':'正在播放小叫叫配音…'};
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
for(const key of Object.keys(lines)){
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
function restore(){for(const [k,text] of Object.entries(lines))$(k).value=text}
for(const btn of document.querySelectorAll('.trial-settings button.preview[data-key]'))btn.onclick=()=>playHint(reminder(btn.dataset.key));
$('restore').onclick=()=>{stopAudio();for(const key of Object.keys(lines))clearRecording(key);restore();$('audioStatus').textContent='已恢复示例台词。'};
let lastHint=null;
function stop(){
 stopAudio();$('audioStatus').textContent=audioNote;
}
function reset(){
 stop();lastHint=null;$('replay').hidden=true;
}
$('replay').onclick=()=>{if(lastHint)playHint(lastHint)};
document.querySelector('.back-link').addEventListener('click',stop);
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
restore();
globalThis.bubbleVoiceFeedback={
 reset,stop,readPrompt:speak,
 wrong(item){
  const key=item==='🐱'?'cat':item==='🐰'?'rabbit':'fallback';
  lastHint=reminder(key);$('replay').hidden=false;playHint(lastHint);
  return lastHint.text;
 }
};
})();
