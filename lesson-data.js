'use strict';
// Only shuffle gameplay order and select a skin, never substitute question content.
function makeLessonDeck(catalog,savedConfig={},random=Math.random){
 const api=globalThis.skinAdminStore,snapshot=api?.platformDefault?api.read():null;
 const pick=n=>Math.floor(random()*n),deck=catalog.map(game=>{
  const config=gameConfig(game,savedConfig[game.id]||(game.id==='selection'&&savedConfig.reading?migrateReadingChoice(savedConfig.reading):null));
  const available=snapshot?api.all(snapshot,'platform',game.id).filter(x=>x.status==='active'):[];
  if(available.length){
   const skin=available[pick(available.length)];
   const managed=api.tryView(new URLSearchParams({skinProject:'platform',previewSkin:skin.id}),game,snapshot);
   return {game,managed,config:{...config,skin:managed.index}};
  }
  return {game,config:{...config,skin:pick(game.skins.length)}};
 });
 for(let i=deck.length-1;i>0;i--){const j=pick(i+1);[deck[i],deck[j]]=[deck[j],deck[i]];}
 return deck;
}
function makeStageTrial(catalog,saved,params,api=globalThis.skinAdminStore){
 const id=params.get('stageTrial');if(!id||!api?.stagePlaylist)return null;
 const snapshot=api.read(),stage=snapshot.projects.find(p=>p.id===id);
 if(!stage)return null;
 const deck=api.stagePlaylist(snapshot,id,catalog).map(({game,skin})=>{
  const managed=api.tryView(new URLSearchParams({skinProject:id,previewSkin:skin.id}),game,snapshot);
  return {game,skin,managed,config:{...gameConfig(game,saved[game.id]),skin:managed.index}};
 });
 return {id,name:stage.name,deck};
}
function lessonOutcome(streak,won,hadMistake,graded){
 if(!won||hadMistake)return {streak:0,showStreak:false,tone:won?'corrected':'wrong'};
 if(!graded)return {streak,showStreak:false,tone:'done'};
 const next=streak+1;return {streak:next,showStreak:next>=2,tone:'correct'};
}
