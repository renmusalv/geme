'use strict';
const SPELL_MAX_TEXT=80,SPELL_MAX_GAPS=8,SPELL_MAX_EXTRA=4;
const spellComparable=text=>text.normalize('NFC');
const spellHasContent=text=>/[\p{L}\p{N}]/u.test(text);
function spellGraphemes(text){
 if(typeof Intl.Segmenter==='function')return [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)]
  .map(({segment,index})=>({start:index,end:index+segment.length,value:segment}));
 let i=0;return Array.from(text,value=>{const start=i;i+=value.length;return {start,end:i,value};});
}
function spellQuickRanges(text){
 if(/^[\p{Script=Latin}\p{M}]+(?:[’'\-][\p{Script=Latin}\p{M}]+)*$/u.test(text)){
  return spellGraphemes(text).filter(part=>spellHasContent(part.value));
 }
 // Latin words are clickable together; CJK characters can be selected together in the text field.
 const latin=/[\p{Script=Latin}\p{M}0-9]+(?:[’'\-][\p{Script=Latin}\p{M}0-9]+)*/gu;
 const words=Array.from(text.matchAll(latin),m=>({start:m.index,end:m.index+m[0].length,value:m[0]}));
 return words.concat(spellGraphemes(text).filter(g=>spellHasContent(g.value)&&!words.some(w=>g.start<w.end&&w.start<g.end))).sort((a,b)=>a.start-b.start);
}
function spellLegacy(items){
 const old=lines(items),letter=old.every(v=>spellGraphemes(v).length===1&&spellHasContent(v));
 if(letter)return {mode:'word',text:old.join(''),gaps:[],extra:[]};
 let text='';const gaps=[];
 for(const token of old){
  if(text)text+=' ';
  const start=text.length;text+=token;gaps.push([start,text.length]);
 }
 return {mode:'gaps',text,gaps,extra:[]};
}
function spellDraft(c){
 return c.spelling??spellLegacy(c.items);
}
function spellRange(text,start,end){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>text.length||end<=start)return null;
 const gs=spellGraphemes(text),raw=text.slice(start,end),trim=raw.trim(),offset=raw.indexOf(trim);
 if(!trim||!spellHasContent(trim)||trim.length>24)return null;
 start+=offset;end=start+trim.length;
 if(!gs.some(g=>g.start===start)||!gs.some(g=>g.end===end))return null;
 return [start,end];
}
function spellModel(c){
 const author=spellDraft(c);
 if(!author||!['word','gaps'].includes(author.mode)||typeof author.text!=='string')throw Error('请选择拼完整单词或补指定内容。');
 const text=author.text;
 if(!text.trim()||text.length>SPELL_MAX_TEXT||/[\r\n\u2028\u2029]/u.test(text))throw Error('请输入一行完整单词或句子，不超过 80 字。');
 if(author.mode==='word'&&!/^[\p{L}\p{M}]+(?:[’'\-][\p{L}\p{M}]+)*$/u.test(text))throw Error('拼完整单词请只输入一个单词；句子请选「补指定内容」。');
 const ranges=author.mode==='word'?spellGraphemes(text).filter(g=>spellHasContent(g.value)).map(g=>[g.start,g.end]):author.gaps;
 if(!Array.isArray(ranges)||ranges.length<1||ranges.length>SPELL_MAX_GAPS)throw Error('请设置 1～8 个空格。');
 const valid=Array.from(ranges,r=>{
  const v=Array.isArray(r)&&r.length===2&&spellRange(text,r[0],r[1]);
  if(!v||v[0]!==r[0]||v[1]!==r[1])throw Error('挖空位置无效，请重新选择。');return v;
 }).sort((a,b)=>a[0]-b[0]);
 if(valid.some((r,i)=>i&&r[0]<valid[i-1][1]))throw Error('两个空格不能重叠。');
 const target=valid.map(([a,b])=>text.slice(a,b)),extra=author.extra??[];
 if(!Array.isArray(extra)||extra.length>SPELL_MAX_EXTRA||extra.some(e=>typeof e!=='string'||!spellHasContent(e)||e!==e.trim()||e.length>24||/[\r\n\u2028\u2029]/u.test(e)))throw Error('干扰项最多 4 个，每个不超过 24 字。');
 const keys=extra.map(spellComparable);
 if(new Set(keys).size!==keys.length||keys.some(key=>target.some(v=>spellComparable(v)===key)))throw Error('干扰项不能重复，也不能与正确卡片相同。');
 if(target.every(v=>spellGraphemes(v).length===1)&&extra.some(v=>spellGraphemes(v).length!==1))throw Error('补单个字或字母时，干扰项也请填单个字或字母。');
 let cursor=0;const sections=[];
 valid.forEach(([a,b],slot)=>{if(a>cursor)sections.push({text:text.slice(cursor,a)});sections.push({slot});cursor=b;});
 if(cursor<text.length)sections.push({text:text.slice(cursor)});
 return {items:target.concat(extra),target,sections,spelling:{mode:author.mode,text,gaps:author.mode==='gaps'?valid:[],extra:[...extra]},stock:author.mode==='word'&&text==='cat'};
}
function spellDefaultPrompt(game,model){
 return model.stock?game.prompt:model.spelling.mode==='word'?(/\p{Script=Han}/u.test(model.spelling.text)?'把字拼成正确的词语。':'把字母拼成正确的单词。'):'把合适的卡片放进空格。';
}
function spellMatches(model,index,slot){
 return typeof model.items[index]==='string'&&typeof model.target[slot]==='string'&&spellComparable(model.items[index])===spellComparable(model.target[slot]);
}

function spellTeacherEditor(game,config,form){
 const initial=spellDraft(config);
 const box=el('fieldset','teacher-section spell-editor');
 box.append(el('legend','','拼写配置'));
 const label=(name,field)=>{const l=el('label','field');l.append(el('span','',name),field);return l;};
 const mode=el('select');
 for(const [value,name] of [['word','拼完整单词'],['gaps','补指定内容']]){
  const o=el('option','',name);o.value=value;mode.append(o);
 }
 mode.value=initial.mode;
 const source=el('textarea');source.rows=2;source.maxLength=SPELL_MAX_TEXT;source.value=initial.text;source.required=true;
 const sourceLabel=label('正确内容',source), tip=el('p','teacher-note'), blankArea=el('div','spell-blank-panel');
 const pick=button('teacher-small','将选中文字挖空',()=>toggle(source.selectionStart,source.selectionEnd));
 const tokens=el('div','spell-teacher-tokens');tokens.setAttribute('aria-label','可挖空文字');
 const chosen=el('div','spell-teacher-tokens');chosen.setAttribute('aria-label','已设置的空格');
 const blanksInfo=el('p','teacher-note');blanksInfo.setAttribute('aria-live','polite');
 blankArea.append(el('p','teacher-note','点下方文字可挖空；想把连续几个字合成一张卡，先在上方选中文字，再点「将选中文字挖空」。'),pick,tokens,chosen);
 const extraBox=el('div','spell-extras'), extraRows=[];
 const add=button('teacher-add','＋ 添加干扰项',()=>extraRow('',true));
 extraBox.append(el('strong','','干扰项（选填）'),el('p','teacher-note','填孩子可能选错的字母、字或词。'),add);
 box.append(label('练习方式',mode),sourceLabel,tip,blankArea,blanksInfo,extraBox);
 let ranges=(initial.gaps??[]).map(r=>[...r]),lastText=source.value;
 function extraRow(value='',focus=false){
  if(extraRows.length>=SPELL_MAX_EXTRA)return;
  const row=el('div','spell-extra-row'), ctl=el('input');ctl.type='text';ctl.maxLength=24;ctl.value=value;
  const rm=button('teacher-small','移除',()=>{extraRows.splice(extraRows.indexOf(ctl),1);row.remove();syncExtra();add.focus();});
  row.append(label('干扰项',ctl),rm);extraRows.push(ctl);extraBox.insertBefore(row,add);
  syncExtra();if(focus)ctl.focus();
 }
 function syncExtra(){add.disabled=extraRows.length>=SPELL_MAX_EXTRA;}
 function toggle(a,b){
  const range=spellRange(source.value,a,b);
  if(!range){blanksInfo.textContent='先选中要挖空的字或词。';return;}
  const [start,end]=range,i=ranges.findIndex(r=>r[0]===start&&r[1]===end);
  if(i>=0)ranges.splice(i,1);
  else{
   if(ranges.some(r=>start<r[1]&&r[0]<end)){blanksInfo.textContent='选到了已有空格。先移除重叠的空格。';return;}
   if(ranges.length>=SPELL_MAX_GAPS){blanksInfo.textContent='最多可挖 8 个空格。';return;}
   ranges.push(range);ranges.sort((l,r)=>l[0]-r[0]);
  }
  refresh();
  const restored=[...tokens.querySelectorAll('button')].find(b=>b.dataset.range===start+':'+end);
  (restored||pick).focus({preventScroll:true});
 }
 function refresh(){
  const partial=mode.value==='gaps',txt=source.value;
  blankArea.hidden=!partial;source.placeholder=partial?'例如：I like apples. 或 小猫在睡觉。':'例如：apple';
  tip.textContent=partial?'完整原文只需填一次，没挖空的内容会留在题面。':'系统会自动拆字母，不用逐个填正确卡片。';
  blanksInfo.textContent=partial?(ranges.length?'已挖空 '+ranges.length+' 处。':'尚未选中要挖空的内容。')+(ranges.length?' 修改原文后请重新选空格。':''):'已生成 '+spellGraphemes(txt).filter(g=>spellHasContent(g.value)).length+' 张正确卡片。';
  tokens.replaceChildren();chosen.replaceChildren();
  if(!partial)return;
  for(const {start,end,value} of spellQuickRanges(txt)){
   const active=ranges.some(r=>start>=r[0]&&end<=r[1]);
   const b=button('teacher-small spell-token',value,()=>toggle(start,end));
   b.dataset.range=start+':'+end;
   b.setAttribute('aria-pressed',String(active));
   b.setAttribute('aria-label',value+'（位置 '+(start+1)+'）');
   tokens.append(b);
  }
  ranges.forEach(([a,b])=>chosen.append(button('teacher-small spell-chosen','移除空格：'+txt.slice(a,b),()=>toggle(a,b))));
 }
 source.addEventListener('input',()=>{const changed=source.value!==lastText,had=ranges.length;if(changed){lastText=source.value;ranges=[];}refresh();if(changed&&had&&mode.value==='gaps')blanksInfo.textContent='原文已修改，请重新选择要挖空的位置。';});
 mode.addEventListener('change',refresh);
 (initial.extra??[]).forEach(v=>extraRow(v));
 refresh();form.append(box);
 return ()=>{
  // Trim plain words; do not trim the sentence because the ranges use its exact positions.
  const text=mode.value==='word'?source.value.trim():source.value;
  let spelling={mode:mode.value,text,gaps:ranges,extra:extraRows.map(input=>input.value.trim()).filter(Boolean)};
  const model=spellModel({...config,spelling});
  return {spelling:model.spelling,items:model.target.join('\n')};
 };
}
