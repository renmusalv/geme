'use strict';
(() => {
 const stage=document.getElementById('stage'),AudioEngine=window.AudioContext||window.webkitAudioContext;
 if(!stage||!AudioEngine)return;
 let ctx=null,active=null,pending=null,lastBubbleGesture=-Infinity;
 const acceptedControls='#restart,#defaults,#start-lesson,#start-lesson-mobile,#mobile-games,#games .game-tab,.settingFoot,.trial-settings,#bubble-trial-skin';
 const speechControls='.prompt-audio,.figma-nav,.reading-audio,.selection-listen,.selection-audio,.trial-settings,#replay';
 const isSpeaking=()=>Boolean(window.speechSynthesis?.speaking||window.speechSynthesis?.pending||
  (typeof readingPlayback!=='undefined'&&readingPlayback)||
  (typeof selectionAudio!=='undefined'&&selectionAudio)||
  (typeof selectionTalkButton!=='undefined'&&selectionTalkButton)||
  (typeof recording!=='undefined'&&recording?.state==='recording')||
  globalThis.bubbleVoiceFeedback?.audioBusy?.());
 const questionGeneration=()=>typeof generation==='undefined'?-1:generation;
 function activate(event){
  if(!event.isTrusted||!(event.target instanceof Element))return;
  if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;
  const target=event.target;
  if(target.closest(speechControls))stop();
  if(!stage.contains(target)&&!target.closest(acceptedControls))return;
  if(stage.dataset.game==='bubble'||target.closest('[data-game="bubble"],#start-lesson,#start-lesson-mobile'))lastBubbleGesture=performance.now();
  try{ctx??=new AudioEngine();if(ctx.state==='suspended'||ctx.state==='interrupted')Promise.resolve(ctx.resume()).catch(()=>{});}catch{}
 }
 document.addEventListener('click',activate,true);
 document.addEventListener('change',activate,true);
 document.addEventListener('keydown',activate,true);
 window.addEventListener('pagehide',()=>stop());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 function stop(){
  if(pending){clearTimeout(pending.timer);pending=null;}
  if(!active)return;
  const old=active;active=null;
  const time=ctx.currentTime;
  try{
   old.gain.gain.cancelScheduledValues(time);
   old.gain.gain.setTargetAtTime(.00001,time,.005);
   for(const source of old.sources)try{source.stop(time+.017);}catch{}
  }catch{}
 }
 function applicable(name){
  if(!ctx||ctx.state!=='running'||document.hidden||isSpeaking())return false;
  if(name==='blow'){
   if(performance.now()-lastBubbleGesture>14000||stage.dataset.game!=='bubble'||s.ended)return false;
   const r=stage.getBoundingClientRect();
   if(r.bottom<0||r.top>=window.innerHeight)return false;
  }
  if(name==='drop'&&s.ended)return false;
  return true;
 }
 let filteredNoise=null;
 function sound(name){
  const t=ctx.currentTime+.003,length={drop:.113,blow:.139,pop:.093,wrong:.094,done:.245}[name];
  if(!length)return;
  const top=ctx.createGain(),sources=[];
  top.gain.value=1;top.connect(ctx.destination);
  const voice={name,gain:top,sources,until:t+length};active=voice;
  const note=(start,tail,hz,endHz,level,attack=.006)=>{
   const at=t+start,osc=ctx.createOscillator(),amp=ctx.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(hz,at);
   osc.frequency.exponentialRampToValueAtTime(endHz,at+tail*.67);
   amp.gain.setValueAtTime(.00001,at);amp.gain.linearRampToValueAtTime(level,at+attack);
   amp.gain.exponentialRampToValueAtTime(.00002,at+tail*.92);
   osc.connect(amp).connect(top);sources.push(osc);osc.start(at);osc.stop(at+tail);
  };
  const air=(start,tail,level,hz,endHz)=>{
   const at=t+start;
   if(!filteredNoise){
    filteredNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.18),ctx.sampleRate);
    const samples=filteredNoise.getChannelData(0);let prev=0,seed=193501;
    for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;prev=.37*prev+.63*(seed/2147483648-1);samples[i]=prev;}
   }
   const n=ctx.createBufferSource(),band=ctx.createBiquadFilter(),amp=ctx.createGain();
   n.buffer=filteredNoise;band.type='bandpass';band.Q.value=.76;
   band.frequency.setValueAtTime(hz,at);band.frequency.exponentialRampToValueAtTime(endHz,at+tail*.78);
   amp.gain.setValueAtTime(.00001,at);amp.gain.linearRampToValueAtTime(level,at+Math.min(tail*.27,.021));
   amp.gain.exponentialRampToValueAtTime(.00002,at+tail*.94);
   n.connect(band).connect(amp).connect(top);sources.push(n);n.start(at);n.stop(at+tail);
  };
  if(name==='drop'){note(0,.102,1150,570,.091,.004);note(.001,.053,1910,940,.020,.003);}
  if(name==='blow'){air(0,.139,.150,680,1310);note(.018,.104,415,512,.011,.022);}
  if(name==='pop'){note(0,.071,1055,408,.140,.003);air(0,.045,.078,1750,1060);}
  if(name==='wrong'){note(0,.081,347,226,.068,.006);note(.011,.081,410,292,.025,.007);}
  if(name==='done'){note(0,.144,524,500,.087,.010);note(.074,.163,785,750,.070,.011);}
  setTimeout(()=>{if(active===voice)active=null;try{top.disconnect();}catch{}},Math.ceil(length*1000)+75);
 }
 function play(name,delay=0){
  if(!ctx||document.hidden||isSpeaking())return;
  if(name==='drop'||name==='blow'){
   if(pending||(active&&ctx.currentTime<active.until))return;
  }else if(active?.name===name&&ctx.currentTime<active.until-.036){return;}
  else if(active||pending)stop();
  const generationAtTap=questionGeneration(),requested=performance.now();
  const fire=()=>{
   pending=null;
   if(generationAtTap!==questionGeneration()||performance.now()-requested>delay+100||!applicable(name))return;
   try{sound(name);}catch{}
  };
  if(delay){const timer=setTimeout(fire,delay);pending={name,timer};}
  else fire();
 }
 globalThis.playgroundSfx={play,stop};
})();
