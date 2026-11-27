'use strict';
// Only shuffle gameplay order and select a skin, never substitute question content.
function makeLessonDeck(catalog,savedConfig={},random=Math.random){
 const pick=n=>Math.floor(random()*n),deck=catalog.map(game=>({
  game,config:{...gameConfig(game,savedConfig[game.id]),skin:pick(game.skins.length)}
 }));
 for(let i=deck.length-1;i>0;i--){const j=pick(i+1);[deck[i],deck[j]]=[deck[j],deck[i]];}
 return deck;
}
function lessonOutcome(streak,won,hadMistake,graded){
 if(!won||hadMistake)return {streak:0,showStreak:false,tone:won?'corrected':'wrong'};
 if(!graded)return {streak,showStreak:false,tone:'done'};
 const next=streak+1;return {streak:next,showStreak:next>=2,tone:'correct'};
}
