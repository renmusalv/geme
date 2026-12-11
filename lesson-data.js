'use strict';
// Only shuffle gameplay order and select a skin, never substitute question content.
function makeLessonDeck(catalog,savedConfig={},random=Math.random){
 const pick=n=>Math.floor(random()*n),deck=catalog.map(game=>({
  game,config:{...gameConfig(game,savedConfig[game.id]),skin:pick(game.skins.length)}
 }));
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
