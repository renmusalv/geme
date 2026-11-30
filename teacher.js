'use strict';
// The visual editor writes the same saved format as before; old JSON stays portable.
function teacherEditor(game, config, form, onMoleSelection=()=>{}) {
 const id=game.id, rows=lines(config.items), picks=new Set(answerNumbers(config.answers)), flagGroup='teacher-correct';
 const blocks={
  bubble:['泡泡选项','填写文字或图标，可勾选多个正确选项。🐶、🐱、🐰 显示原画。','泡泡内容',2,BUBBLE_MAX],
  mole:['出现对象','可勾选一个或多个正确对象，至少留一个不同内容不勾选作干扰项。炸弹不算在内。','对象内容',2,8],
  find:['场景物品','勾选需要找出的物品，可以多选。','物品内容',2,12],
  single:['选项','选一个正确选项。','选项内容',2,8],
  drag:['可拖动物品','选一个正确物品，下方单独填写它要拖到哪里。','物品内容',2,7],
  spell:['字母','按正确拼写顺序填写，可用上下按钮调整。','字母',2,8],
  order:['排序卡片','按正确顺序填写，可用上下按钮调整。','卡片内容',2,8],
  voice:['可接受答案','每个说法单独填一栏，系统匹配其中一个即可。','可接受答案',1,6],
  flip:['卡片配对','每组填两张匹配的卡。','卡片',2,5],
  link:['连线配对','每组填左侧和右侧的一对内容。','连线',2,6],
  group:['分类及物品','每个类别单独填写名称，再添加属于它的物品。','类别',2,6]
 };
 const start=(label,tip)=>{
  const box=el('fieldset','teacher-section');
  box.append(el('legend','',label));if(tip)box.append(el('p','teacher-note',tip));form.append(box);return box;
 };
 function input(label,value='',type='text'){
  const labelEl=el('label','teacher-field'), title=el('span','',label), field=el('input');
  field.type=type;field.value=value;field.required=true;field.maxLength=140;
  if(type==='text')field.autocomplete='off';
  labelEl.append(title,field);
  return {labelEl,field,title};
 }
 const trimValue=control=>control.value.trim();
 const get=(control,label)=>{
  const text=trimValue(control);
  if(!text)throw Error('请填写'+label+'。');
  return text;
 };
 function list(parent,{initial,min,max,addLabel,entry,ranked=false,quota=null}){
  const stack=el('div','teacher-list'),add=button('teacher-add','＋ '+addLabel,()=>insert(undefined,true));
  const objects=[];parent.append(stack,add);
  function sync(){
   objects.forEach((record,i)=>{
    record.header.textContent=record.heading+' '+(i+1);
    record.remove.disabled=objects.length<=min;
    record.remove.setAttribute('aria-label','移除'+record.heading+' '+(i+1));
    record.correct?.setAttribute('aria-label',record.heading+' '+(i+1)+' 设为正确答案');
    if(record.up){
     record.up.disabled=i===0;record.down.disabled=i===objects.length-1;
     record.up.setAttribute('aria-label','上移'+record.heading+' '+(i+1));
     record.down.setAttribute('aria-label','下移'+record.heading+' '+(i+1));
    }
   });
   add.disabled=objects.length>=max||quota?.()===false;
  }
  function move(record,step){
   const i=objects.indexOf(record), j=i+step;if(j<0||j>=objects.length)return;
   const keep=document.activeElement;
   [objects[i],objects[j]]=[objects[j],objects[i]];
   if(step<0)stack.insertBefore(record.card,objects[i].card);
   else stack.insertBefore(objects[i].card,record.card);
   sync();(keep?.disabled?record.first:keep)?.focus();
  }
  function insert(value,focus=false){
   if(objects.length>=max||quota?.()===false)return;
   const card=el('div','teacher-card'),top=el('div','teacher-card-top'),header=el('strong'),tools=el('div','teacher-tools');
   const record={card,header};
   const remove=button('teacher-small','移除',()=>{
    const i=objects.indexOf(record);if(i<0||objects.length<=min)return;
    objects.splice(i,1);card.remove();sync();onChange();
    (objects[Math.min(i,objects.length-1)]?.first||add).focus();
   });record.remove=remove;
   if(ranked){
    record.up=button('teacher-small','↑',()=>move(record,-1));
    record.down=button('teacher-small','↓',()=>move(record,1));tools.append(record.up,record.down);
   }
   tools.append(remove);top.append(header,tools);card.append(top);
   const i=objects.length;Object.assign(record,entry(card,value,i));objects.push(record);stack.append(card);sync();onChange();
   if(focus)record.first?.focus();
  }
  let onChange=()=>{};
  initial.forEach(value=>insert(value));
  while(objects.length<min)insert(undefined);
  sync();
  return {objects,refresh:sync,onChange(fn){onChange=fn;}};
 }
 if(id==='trace'||id==='puzzle')return null;
 if(id==='repeat'){
  const box=start('题目内容'),target=input('点击对象',rows[0]),reward=input('解锁奖励',rows[1]);
  box.append(target.labelEl,reward.labelEl);
  return ()=>({items:[get(target.field,'点击对象'),get(reward.field,'解锁奖励')].join('\n')});
 }
 const [title,tip,label,min,max]=blocks[id], box=start(title,tip);
 if(id==='flip'||id==='link'){
  const pairs=list(box,{initial:rows.map(v=>v.split('=')),min,max,addLabel:'添加一组配对',entry(card,value){
   const a=input(id==='flip'?'第一张卡':'左侧内容',value?.[0]),b=input(id==='flip'?'第二张卡':'右侧内容',value?.[1]);
   const pair=el('div','teacher-pair');pair.append(a.labelEl,b.labelEl);card.append(pair);
   return {heading:'配对',first:a.field,a:a.field,b:b.field};
  }});
  return ()=>({items:pairs.objects.map(({a,b})=>{
   const sides=[get(a,'配对的两侧内容'),get(b,'配对的两侧内容')];
   if(sides.some(v=>v.includes('=')))throw Error('配对内容里不能使用等号。');
   return sides.join('=');
  }).join('\n')});
 }
 if(id==='group'){
  const memberLists=new Set(), syncMembers=()=>memberLists.forEach(l=>l.refresh());
  let categories;
  const activeMembers=()=>categories?.objects.reduce((n,record)=>n+record.members.objects.length,0)??0;
  categories=list(box,{initial:rows.map(v=>v.split('=')),min,max,addLabel:'添加类别',quota:()=>activeMembers()<12,entry(card,value){
   const title=input('类别名称',value?.[0]);card.classList.add('teacher-category');card.append(title.labelEl);
   const memberBox=el('div','teacher-members');card.append(memberBox);
   const members=list(memberBox,{initial:value?.[1]?fields(value[1]):[],min:1,max:11,addLabel:'添加物品',quota:()=>activeMembers()<12,entry(item,v){
    const itemField=input('物品',v);item.append(itemField.labelEl);return {heading:'物品',first:itemField.field};
   }});
   memberLists.add(members);members.onChange(()=>{categories?.refresh();syncMembers()});
   return {heading:'类别',first:title.field,members};
  }});
  categories.onChange(syncMembers);syncMembers();
  return ()=>({items:categories.objects.map(({first,members})=>{
   const category=get(first,'类别名称'), values=members.objects.map(v=>get(v.first,'分类物品'));
   if(category.includes('=')||values.some(v=>/[=,，]/.test(v)))throw Error('类别名称不要用等号，物品名称不要用等号或逗号。');
   return category+'='+values.join(',');
  }).join('\n')});
 }
 const graded=LIST.has(id), multi=graded&&!singleAnswer.has(id),ranked=id==='spell'||id==='order';
 const fixed=id==='voice'?input('画面提示',rows[0]):id==='drag'?input('接收对象',rows.at(-1)):null;
 if(id==='voice'){const hint=start('画面提示');hint.append(fixed.labelEl);box.before(hint);}
 let bubbleCount,bubbleInfo;
 if(id==='bubble'){
  bubbleCount=el('select');bubbleCount.name='bubbleCount';
  bubbleInfo=el('p','teacher-note');bubbleInfo.id='bubble-count-info';bubbleInfo.setAttribute('aria-live','polite');
  bubbleCount.setAttribute('aria-describedby',bubbleInfo.id);
  const countField=el('label','field');countField.append(el('span','','每次出现的泡泡数'),bubbleCount);
  const countGroup=el('div','bubble-count-setting');countGroup.append(countField,bubbleInfo);box.append(countGroup);
 }
 const candidates=id==='voice'?rows.slice(1):id==='drag'?rows.slice(0,-1):rows;
 const options=list(box,{initial:candidates,min,max,addLabel:id==='voice'?'添加可接受答案':ranked?'添加'+label:id==='drag'||id==='find'?'添加物品':'添加选项',ranked,entry(card,value,i){
  const item=input(label,value);card.append(item.labelEl);
  if(id==='bubble')item.field.addEventListener('input',()=>syncBubbleCount());
  const state={heading:ranked?(id==='spell'?'字母':'卡片'):id==='voice'?'答案':'选项',first:item.field};
  if(!graded)return state;
  const toggle=el('input');toggle.type=multi?'checkbox':'radio';toggle.name=flagGroup;toggle.checked=picks.has(i+1);
  const choice=el('label','teacher-answer');choice.append(toggle,el('span','','正确答案'));
  card.append(choice);state.correct=toggle;
  const update=()=>{card.classList.toggle('teacher-selected',toggle.checked);if(state.countLabel){state.countLabel.hidden=!toggle.checked;state.count.disabled=!toggle.checked;}};
  if(id==='bubble'){
   const count=input('需点中次数',config.bubbleTargets?.[i+1]??1,'number');count.field.min=1;count.field.max=20;count.field.step=1;
   count.labelEl.classList.add('teacher-quota');card.append(count.labelEl);state.count=count.field;state.countLabel=count.labelEl;
  }
  toggle.addEventListener('change',()=>{if(!multi)options.objects.forEach(r=>r.update());else update();if(id==='mole')notifyMole();});
  state.update=update;update();return state;
 }});
 function syncBubbleCount(){
  const max=bubbleCountLimit(options.objects.filter(record=>trimValue(record.first)).length);
  const previous=bubbleCount.value===''?config.bubbleCount:Number(bubbleCount.value);
  if(bubbleCount.options.length!==(max||1)||bubbleCount.disabled!==(max===0)){
   bubbleCount.replaceChildren(...Array.from({length:max||1},(_,i)=>{
    const opt=el('option','',max?(i+1)+' 个':'请先填写选项');opt.value=max?String(i+1):'';return opt;
   }));
  }
  bubbleCount.disabled=max===0;
  if(max)bubbleCount.value=String(Math.min(previous,max));
  bubbleInfo.textContent=max===0?'先添加并填写泡泡选项。':
   max===BUBBLE_MAX?'已填满 '+max+' 个选项，可设为同时出现 '+max+' 个。':'已填写 '+max+' 个选项，最多同时出现 '+max+' 个。想显示更多，请先添加并填写选项。';
 }
 function notifyMole(){onMoleSelection(options.objects.filter(r=>r.correct?.checked).length);}
 if(id==='bubble'){options.onChange(syncBubbleCount);syncBubbleCount();}
 if(id==='mole')options.onChange(notifyMole);
 if(id==='drag')start('放到哪里','单独填写接收物品的对象，例如河马。').append(fixed.labelEl);
 return ()=>{
  const entries=options.objects.map(r=>get(r.first,label)), next={items:entries.join('\n')};
  if(id==='drag')next.items=entries.concat(get(fixed.field,'接收对象')).join('\n');
  if(id==='voice')next.items=[get(fixed.field,'画面提示'),...entries].join('\n');
  if(graded){
   const keys=options.objects.flatMap((r,i)=>r.correct.checked?[i+1]:[]);
   if(!keys.length)throw Error('请在选项旁'+(multi?'勾选至少一个':'选择一个')+'正确答案。');
   next.answers=keys.join(',');
   if(id==='bubble')next.bubbleTargets=Object.fromEntries(keys.map(k=>[k,Number(options.objects[k-1].count.value)]));
  }
  return next;
 };
}


// The stone count follows the number of active steps; a single-step prompt may repeat.
function bridgeTeacherEditor(game,config,form){
 const box=el('fieldset','teacher-section bridge-editor'), stack=el('div','bridge-edit-stack');
 const summary=el('p','teacher-note bridge-edit-summary');summary.setAttribute('aria-live','polite');
 const add=button('teacher-add','＋ 添加一步',()=>{const card=insert();card.prompt.focus();});
 const count=el('select');count.name='bridgeCount';
 for(let i=1;i<=8;i++){const o=el('option','',i+' 次');o.value=String(i);count.append(o);}
 count.value=String(config.bridgeCount??1);
 const countLabel=el('label','field');countLabel.append(el('span','','需答对几次'),count);
 count.addEventListener('change',sync);
 box.append(el('legend','','铺路配置'),el('p','teacher-note','每步只选一个正确答案。答对一步，铺一块石头。'),stack,add,countLabel,summary);
 const cards=[];let serial=0;
 function sync(){
  const n=cards.length;
  add.disabled=n>=8;countLabel.hidden=n!==1;count.disabled=n!==1;
  summary.textContent=n===1?'同一提示答对 '+count.value+' 次，共铺 '+count.value+' 块石头。':'按顺序完成 '+n+' 步，共铺 '+n+' 块石头。';
  cards.forEach((card,i)=>{
   const title=n===1?'作答内容':'第 '+(i+1)+' 步';
   card.title.textContent=title;card.fieldset.setAttribute('aria-label',title);
   card.remove.hidden=n<=1;
   card.remove.setAttribute('aria-label','移除第 '+(i+1)+' 步');
   card.rows.forEach((r,j)=>{
    r.label.textContent='选项 '+(j+1);
    r.radio.setAttribute('aria-label',title+'选项 '+(j+1)+'设为正确答案');
    r.remove.setAttribute('aria-label',title+'移除选项 '+(j+1));
    r.remove.disabled=card.rows.length<=2;
   });
   card.add.disabled=card.rows.length>=8;
  });
 }
 function insert(step={}){
  const idx=++serial, fieldset=el('fieldset','bridge-edit-step'), rows=[], rowStack=el('div','bridge-option-stack'),head=el('div','teacher-card-top'),title=el('strong');
  const prompt=el('input');prompt.value=step.prompt??'';prompt.maxLength=280;prompt.placeholder='例如：听一听，找到 apple。';prompt.required=true;
  const label=el('label','teacher-field');label.append(el('span','','这一步的提示'),prompt);
  const remove=button('teacher-small','移除这一步',()=>{
   const i=cards.indexOf(card);if(i<0||cards.length<=1)return;
   cards.splice(i,1);fieldset.remove();sync();cards[Math.min(i,cards.length-1)].prompt.focus();
  });
  const add=button('teacher-add','＋ 添加选项',()=>{row('',false).input.focus();sync();});
  const card={fieldset,title,prompt,rows,remove,add};
  function row(value='',correct=false){
   const line=el('div','bridge-edit-option'),input=el('input');input.value=value;input.required=true;input.maxLength=140;
   const text=el('label','teacher-field'),label=el('span');text.append(label,input);
   const radio=el('input');radio.type='radio';radio.name='bridge-correct-'+idx;radio.checked=correct;
   const answer=el('label','teacher-answer');answer.append(radio,el('span','','正确'));
   const remove=button('teacher-small','移除',()=>{
    if(rows.length<=2)return;
    const i=rows.indexOf(r);rows.splice(i,1);line.remove();sync();rows[Math.min(i,rows.length-1)].input.focus();
   });
   const r={label,input,radio,remove};
   line.append(text,answer,remove);rows.push(r);rowStack.append(line);return r;
  }
  const items=lines(step.items),[correct]=answerNumbers(step.answers);
  for(let i=0;i<Math.max(2,items.length);i++)row(items[i],correct===i+1);
  head.append(title,remove);fieldset.append(head,label,rowStack,add);cards.push(card);stack.append(fieldset);sync();return card;
 }
 const old=answerNumbers(config.answers);
 if(config.bridgeSteps?.length)config.bridgeSteps.forEach(step=>insert(step));
 else if(old.length>1){
  const items=lines(config.items);
  const tip=el('p','teacher-note bridge-edit-legacy','旧版多选试玩仍保留。下方已按旧答案拆好步骤，请核对每步提示，再应用新版。');
  box.insertBefore(tip,stack);
  old.forEach(i=>insert({prompt:'找一找，点选「'+items[i-1]+'」。',items:config.items,answers:String(i)}));
 }else insert({prompt:config.prompt,items:config.items,answers:config.answers});
 form.append(box);
 return ()=>{
  const steps=cards.map(card=>({
   prompt:card.prompt.value.trim(),items:card.rows.map(row=>row.input.value.trim()).join('\n'),
   answers:String(card.rows.findIndex(row=>row.radio.checked)+1)
  }));
  steps.forEach((step,i)=>{
   if(cards[i].rows.some(row=>!row.input.value.trim()))throw Error('第 '+(i+1)+' 步：请填完所有选项。');
   bridgeStepModel(step,i);
  });
  return {...steps[0],bridgeSteps:steps.length>1?steps:[],bridgeCount:Number(count.value)};
 };
}
