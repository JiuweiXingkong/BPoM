'use strict';

let examMode='mix',examMinutes=60,examPaper=0,reportIndex=null;
let chosenIds=new Set(byPaper[0].map(q=>q.id));
const mixPlan=[
  ['判断',4,5],['填空',4,5],['简答',2,10],['长答',1,20],['往年题',1,20]
];
function mixQuestions(){
  const out=[],used=new Set();
  for(const [type,count,weight] of mixPlan){
    const candidates=type==='往年题'?pastQuestions.filter(q=>q.paper!==4):questions.filter(q=>q.type===type);
    const options=shuffle(candidates).filter(q=>!used.has(q.topic));
    for(const q of options.slice(0,count)){
      used.add(q.topic);out.push({id:q.id,weight});
    }
  }
  return out;
}
const pts=n=>+n.toFixed(2);
const examName=i=>papers[i].title.replace('季学期','')+' · 往年卷';
function selectPaper(i){
  examPaper=i;chosenIds=new Set(byPaper[i].map(q=>q.id));
}
function examScreen(){
  if(state.exam){
    if(expired(state.exam)){turnIn(true);return;}
    return showExam();
  }
  if(reportIndex!=null&&state.exams[reportIndex])return examReport(state.exams[reportIndex]);
  examSetup();
}
function examSetup(){
  const mix=examMode==='mix',arr=byPaper[examPaper],count=mix?12:chosenIds.size;
  const chosen=arr.map((q,i)=>`<label><input type="checkbox" value="${q.id}" ${chosenIds.has(q.id)?'checked':''}><span>${pad(i+1)}　${esc(q.prompt)}</span></label>`).join('');
  app.innerHTML=subhead('模拟考试','交卷前可随时改答。提交后，对照参考答案为每道主观题打分。')+
   `<div class="quizLayout examSetup"><section class="card setup">
    <h2>${icon('papers',22)}选择试卷</h2>
    <div class="modeCards">
    ${btn('examMode:mix',icon('stack',21)+'<span><b>综合模拟卷</b><small>五类题型 · 随机抽取</small></span>','pick '+(mix?'selected':''),'aria-pressed="'+mix+'"')}
    ${btn('examMode:past',icon('book',21)+'<span><b>往年卷</b><small>按来源选卷 · 可选小问</small></span>','pick '+(!mix?'selected':''),'aria-pressed="'+!mix+'"')}
    </div>
    ${mix?`<div class="plan">${mixPlan.map(([t,n,w])=>`<div><strong>${t}</strong><span>${n} 题 × ${w} 分</span></div>`).join('')}</div>`:
    `<label for="examPaper">试卷来源</label><select id="examPaper">${papers.map((p,i)=>byPaper[i].length?option(String(i),p.title+' · '+byPaper[i].length+' 题',String(examPaper)):'').join('')}</select>
    <details class="pickQs"><summary>选择本次要答的小问 · <span id="picked">${count}</span> / ${arr.length}</summary>
      <div class="line">${btn('checkAll','全选','plain')}${btn('checkNone','取消全选','plain')}</div><div class="qChecks">${chosen}</div>
    </details><p class="fine">默认包含所有可见小问，包括原卷选做题。可自行勾选，选中各题等权折算为 100 分。回忆卷的材料可能不完整。</p>`}
    <h3>考试时长</h3><div class="choices">${[30,60,90,120,0].map(m=>btn('duration:'+m,m?m+' 分钟':'不限时','pill '+(m===examMinutes?'selected':''))).join('')}</div>
    <p class="fine">限时模式到点自动交卷，离开页面期间继续计时。作答保存在此浏览器，交卷时空白题按 0 分计。</p>
    ${btn('startExam',icon('play',16)+'<span id="startLabel">开始考试 · '+count+' 题 / 100 分</span>','btn primary',count?'':'disabled')}
   </section><aside class="card analytics examSide">
    <h2>${icon('target',22)}评分方式</h2>
    <p>判断与固定答案填空由系统判分。其余题型按你的自评百分比折算，例如 20 分的题自评 75%，得 15 分。</p>
    <p>所有题目评分结束后生成成绩单。单题低于 ${mastery}% 会进入错题集。</p>
    <div class="historyHead"><h2>${icon('clock',20)}考试记录</h2><small>最近 5 次</small></div>
    ${state.exams.length?state.exams.map((r,i)=>btn('report:'+i,`<span>${esc(r.name)}<small>${new Date(r.ended).toLocaleString('zh-CN',{hour12:false})}</small></span><b>${pts(r.total)} 分</b>${icon('right',15)}`,'historyItem')).join(''):'<div class="noHistory">完成一次模拟考试后，可在这里回看试卷与评分。</div>'}
   </aside></div>`;
}
function updateSelection(){
  chosenIds=new Set($$('.qChecks input:checked').map(el=>el.value));
  const count=chosenIds.size;
  $('#picked').textContent=count;
  $('#startLabel').textContent=count?'开始考试 · '+count+' 题 / 100 分':'请先选择题目';
  $('#startLabel').parentElement.disabled=!count;
}
function startExam(){
  if(state.exam)return;
  const mix=examMode==='mix';
  const items=mix?mixQuestions():byPaper[examPaper].filter(q=>chosenIds.has(q.id)).map(q=>({id:q.id,weight:100/chosenIds.size}));
  if(!items.length)return;
  const now=Date.now();
  state.exam={name:mix?'综合模拟卷':examName(examPaper),started:now,deadline:examMinutes?now+examMinutes*60000:null,
    phase:'write',index:0,items:items.map(item=>({...item,value:'',flag:false,score:null}))};
  reportIndex=null;save();go('exam');
}
function expired(r){return r.phase==='write'&&r.deadline!=null&&Date.now()>=r.deadline;}
function clockText(ms){
  const seconds=Math.max(0,Math.ceil(ms/1000));
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(pad).join(':');
}
function examTick(){
  const r=state.exam;
  if(!r||r.phase!=='write')return;
  if(expired(r)){turnIn(true);return;}
  if(page!=='exam'||!$('#counter'))return;
  const remaining=r.deadline?r.deadline-Date.now():Date.now()-r.started;
  $('#counter').textContent=clockText(remaining);
  $('#counter').classList.toggle('no',!!r.deadline&&remaining<=300000);
}
function answered(item){return !!item.value.trim();}
function examNav(r){
  const writing=r.phase==='write';
  return r.items.map((item,j)=>{
    const status=writing?(answered(item)?'answered':''):(item.score==null?'':item.score<mastery?'low':'answered');
    return btn('examQ:'+j,pad(j+1),'numBtn '+status+(j===r.index?' current':'')+(item.flag?' flagged':''),
      'aria-label="第'+(j+1)+'题'+(writing?(answered(item)?'，已答':'，未答'):item.score==null?'，待评':'，已评')+'"');
  }).join('');
}
function examProgress(r){
  const done=r.items.filter(x=>r.phase==='write'?answered(x):x.score!=null).length;
  return (r.phase==='write'?'已答 ':'已评 ')+done+' / '+r.items.length;
}
function showExam(){
  const r=state.exam,i=r.index,item=r.items[i],q=qById[item.id],write=r.phase==='write';
  const size=r.items.length,isLast=i===size-1;
  const input=q.type==='判断'?`<div class="judge">${['正确','错误'].map(v=>btn('judge:'+v,icon(v==='正确'?'done':'close',17)+v,'btn '+(item.value===v?'selected':''),'aria-pressed="'+(item.value===v)+'"')).join('')}</div>`:
   `<textarea id="examText" maxlength="8000" aria-label="考试答案" placeholder="写下你的答案…" rows="${q.type==='填空'?2:q.type==='简答'?5:10}">${esc(item.value)}</textarea><div class="line"><small>自动保存至本机</small><small id="charCount">${item.value.length} 字</small></div>`;
  const next=r.items.findIndex(x=>x.score==null);
  const rating=isObjective(q)||!answered(item)?'':selfPanel('exam',item.score);
  const scoreLabel=item.score==null?'待自评':(answered(item)?isObjective(q)?'自动评分':'自评分':'未作答')+' · '+item.score+'%';
  app.innerHTML=`<div class="line roundHead examHead"><h2>${esc(r.name)}</h2>${write?'<span class="clockBox">'+icon('clock',18)+(r.deadline?'剩余时间':'已用时间')+' <b id="counter"></b></span>':'<span>'+(r.timedOut?'已到时交卷':'已交卷')+' · 核对与自评</span>'}</div>
  <div class="examLayout">
    <aside class="card examIndex"><div class="line"><h3>${write?'答题卡':'评分进度'}</h3><small id="examProgress">${examProgress(r)}</small></div>
      <div class="examNums">${examNav(r)}</div>
      <div class="legend">${write?'绿色为已答，橙点为标记':'白色为待评，橙色为待巩固'}</div>
      ${write?btn('turnIn','提交试卷','btn primary'):next<0?btn('finalize','生成成绩单','btn primary'):btn('examQ:'+next,'前往待评题','btn')}
      ${btn('discardExam','放弃本卷','plain discardExam')}
    </aside>
    <section class="card test examMain">
     <div class="line"><span>第 ${pad(i+1)} 题　<span class="label">${q.type}题</span> ${pts(item.weight)} 分</span>
     ${write?btn('flag',icon('pin',16)+(item.flag?'已标记':'标记'),'plain '+(item.flag?'marked':'')):'<strong>'+scoreLabel+'</strong>'}</div>
     ${q.paper!=null?'<p class="fine">'+esc(papers[q.paper].title)+' · 根据原题整理</p>':''}
     ${materialView(q,write)}<h2>${esc(q.prompt)}</h2>
     ${write?input:reviewBody(q,item.value)+rating}
     <div class="actions">
       ${btn('examQ:'+(i-1),icon('left',15)+'上一题','btn',i?'':'disabled')}
       ${isLast?(write?btn('turnIn','检查并交卷','btn primary'):next<0?btn('finalize','生成成绩单','btn primary'):next!==i?btn('examQ:'+next,'下一道待评题','btn'):''):btn('examQ:'+(i+1),'下一题'+icon('right',15),'btn')}
     </div></section>
  </div>`;
  if(write)examTick();
}
function questionAt(i){
  const r=state.exam;
  if(!r||!r.items[i])return;
  r.index=i;save();showExam();window.scrollTo(0,0);
  const grid=$('.examNums'),active=grid.querySelector('.current');
  grid.scrollTop=active.offsetTop-grid.clientHeight/2;
}
function turnIn(timedOut=false){
  const r=state.exam;
  if(!r||r.phase!=='write')return;
  r.phase='grade';r.timedOut=timedOut;r.ended=timedOut?r.deadline:Date.now();
  for(const item of r.items)item.score=answered(item)?autoScore(qById[item.id],item.value):0;
  r.index=Math.max(0,r.items.findIndex(x=>x.score==null));
  save();
  if(page==='exam'){popup.close();showExam();window.scrollTo(0,0);}
  else toast('模拟考试已到时交卷，请前往模拟考试自评。');
}
function rateExam(score){
  const r=state.exam;
  if(r?.phase!=='grade')return;
  r.items[r.index].score=score;
  const next=r.items.findIndex((x,j)=>x.score==null&&j>r.index);
  const remaining=next<0?r.items.findIndex(x=>x.score==null):next;
  if(remaining>=0)questionAt(remaining);
  else{
    save();showExam();window.scrollTo(0,0);
    modal('评分已完成','<p>你可以返回核对自评，或生成成绩单并更新错题集。</p><div class="buttons">'+btn('close','返回核对','btn')+btn('finalize','生成成绩单','btn primary')+'</div>');
  }
}
function finalize(){
  const r=state.exam;
  if(!r||r.phase!=='grade'||r.items.some(x=>x.score==null))return;
  popup.close();
  r.total=r.items.reduce((sum,it)=>sum+it.weight*it.score/100,0);
  r.items.forEach(it=>record(qById[it.id],it.value,it.score));
  state.exams.unshift(r);state.exams=state.exams.slice(0,5);
  state.exam=null;reportIndex=0;save();topbar();examScreen();window.scrollTo(0,0);
}
function examReport(r){
  const missed=r.items.filter(x=>x.score<mastery);
  const time=clockText(r.ended-r.started);
  app.innerHTML=`<div class="round"><section class="card result examResult"><span class="label">${esc(r.name)}</span>
    <div class="score">${pts(r.total)}<small> / 100 分</small></div><h1>模拟考试成绩单</h1>
    <p>用时 ${time}　共 ${r.items.length} 题，${missed.length} 题待巩固</p>
    <div class="buttons">${btn('backExam','返回模拟考试','btn')}${missed.length?btn('examRetry',icon('retry',16)+'重练薄弱题','btn primary'):''}</div></section>
    <div class="card savedList">${r.items.map((x,i)=>reviewRow(qById[x.id],i,x.value,x.score,pts(x.weight*x.score/100)+' 分 · ')).join('')}</div></div>`;
}
function examAction(key,arg){
  const r=state.exam;
  if(r&&expired(r)){turnIn(true);return;}
  switch(key){
    case 'examMode':examMode=arg;examSetup();break;
    case 'duration':examMinutes=+arg;$$('[data-do^="duration:"]').forEach(b=>b.classList.toggle('selected',b.dataset.do==='duration:'+arg));break;
    case 'paperExam':
      if(r){toast('请先完成当前模拟考试。');go('exam');return;}
      reportIndex=null;examMode='past';selectPaper(+arg);go('exam');break;
    case 'checkAll':case 'checkNone':$$('.qChecks input').forEach(el=>el.checked=key==='checkAll');updateSelection();break;
    case 'startExam':startExam();break;
    case 'examQ':questionAt(+arg);break;
    case 'flag':if(r?.phase==='write'){r.items[r.index].flag=!r.items[r.index].flag;save();showExam();}break;
    case 'judge':if(r?.phase==='write'){r.items[r.index].value=arg;save();showExam();}break;
    case 'turnIn':{
      if(r?.phase!=='write')return;
      const missing=r.items.filter(it=>!answered(it)).length;
      modal('确认交卷？','<p>'+examProgress(r)+'，还有 '+missing+' 道未答，'+r.items.filter(it=>it.flag).length+' 道标记。空白题计 0 分，交卷后只能核对和评分。</p><div class="buttons">'+btn('close','继续检查','btn')+btn('handIn','确认交卷','btn primary')+'</div>');break;
    }
    case 'handIn':turnIn();break;
    case 'discardExam':
      if(!r)return;
      modal('放弃本次模拟考试？','<p>本卷的作答和评分将被清除，不计入考试记录、错题集或章节统计。离开页面可保留进度，限时考试会继续计时。</p><div class="buttons">'+btn('close','保留试卷','btn primary')+btn('confirmDiscard','确认放弃','btn')+'</div>');
      break;
    case 'confirmDiscard':
      popup.close();state.exam=null;save();go('exam');break;
    case 'finalize':finalize();break;
    case 'report':reportIndex=+arg;examScreen();window.scrollTo(0,0);break;
    case 'backExam':reportIndex=null;examScreen();window.scrollTo(0,0);break;
    case 'examRetry':begin(state.exams[reportIndex].items.filter(x=>x.score<mastery).map(x=>x.id),'模拟考试错题');break;
  }
}
document.addEventListener('input',e=>{
  if(e.target.id!=='examText')return;
  const r=state.exam;
  if(!r||r.phase!=='write')return;
  if(expired(r)){turnIn(true);return;}
  r.items[r.index].value=e.target.value;
  $('#charCount').textContent=e.target.value.length+' 字';
  $('#examProgress').textContent=examProgress(r);
  $('.examNums .current').classList.toggle('answered',answered(r.items[r.index]));
  save();
});
document.addEventListener('change',e=>{
  if(e.target.id==='examPaper'){selectPaper(+e.target.value);examSetup();}
  if(e.target.matches('.qChecks input'))updateSelection();
});
