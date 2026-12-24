'use strict';
// The same score scale is used in practice, past papers and mock exams.
const mastery=80;
const isObjective=q=>q.type==='判断'||q.type==='填空';
const percent=n=>Number(n.toFixed(1))+'%';
function norm(s){return s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');}
function autoScore(q,value){
  if(!isObjective(q))return null;
  return q.keys[0].some(term=>norm(value)===norm(term))?100:0;
}
function record(q,value,score){
  const s=state.stats[q.topic]??={sum:0,correct:0};
  s.sum++;
  // Old "correct" counts represent one full point per fully correct answer.
  s.correct=+(s.correct+score/100).toFixed(4);
  state.last[q.id]=score;
  if(score>=mastery)delete state.wrong[q.id];
  else state.wrong[q.id]={score,answer:value,time:Date.now(),count:(state.wrong[q.id]?.count||0)+1};
}
function topicLinks(q){
  return '<div class="topicLinks"><b>'+icon('book',15)+'关联知识点</b>'+
    (q.related||[q.topic]).map(i=>`<a href="#read/${i}">${chName(topics[i].ch)} · ${esc(topics[i].title)} ${icon('right',13)}</a>`).join('')+'</div>';
}
function materialView(q,open=true){
  if(!q.material?.length)return '';
  return `<details class="material" ${open?'open':''}><summary>题目材料</summary>${q.material.map(s=>'<p>'+esc(s)+'</p>').join('')}</details>`;
}
function sourceLink(q){
  return q.paper==null?'':`<a class="paperSource" href="#archive/${q.paper}/${q.index}">${icon('papers',15)}${esc(papers[q.paper].title)} · 查看原题</a>`;
}
function referenceAnswer(q){
  const external=q.reading?link(q.reading[2],esc(q.reading[1])+' '+icon('external',13),'refLink'):'';
  return `<div class="modelAnswer">${q.answer.split('\n').map(p=>'<p>'+esc(p)+'</p>').join('')}${q.hint?'<p>'+esc(q.hint)+'</p>':''}${external}</div>`;
}
function selfPanel(context,score=null){
  return `<section class="selfPanel" data-scope="${context}">
    <div class="line"><b>${icon('target',18)}百分比自评</b><small>低于 ${mastery}% 记入错题集</small></div>
    <p>请对照参考答案，按原理准确性、要点完整度和论证质量打分。表述可以不同。</p>
    <div class="rating">
      <input type="range" min="0" max="100" step="1" aria-label="拖动设置自评分" value="${score??0}">
      <label><input type="number" aria-label="自评分" required step="1" min="0" max="100" inputmode="numeric" placeholder="待评" value="${score??''}">%</label>
    </div>
    <div class="ratingFoot"><div class="presets">${[0,25,50,75,100].map(n=>btn('rate:'+n,n+'%','pill')).join('')}</div>
    ${btn('confirmScore','确认评分','btn primary')}</div>
    <span class="ratingError" role="alert"></span>
  </section>`;
}
function setRating(v){
  const box=$('.selfPanel');
  if(!box)return;
  const num=box.querySelector('input[type=number]');
  if(document.activeElement!==num)num.value=v;
  box.querySelector('input[type=range]').value=v;
  box.querySelectorAll('.pill').forEach(el=>el.classList.toggle('selected',el.textContent===v+'%'));
  box.querySelector('.ratingError').textContent='';
}
function confirmScore(){
  const box=$('.selfPanel');
  if(!box)return;
  const input=box.querySelector('input[type=number]'),score=input.valueAsNumber;
  if(!Number.isInteger(score)||score<0||score>100){
    box.querySelector('.ratingError').textContent='请输入 0 到 100 的整数，或选一个百分比。';input.focus();return;
  }
  if(box.dataset.scope==='exam'){rateExam(score);return;}
  const r=state.round, item=r.answers[r.index];
  if(!item||item.score!=null)return;
  item.score=score;savePractice(r,item);
}
function submit(value,skip=false){
  const r=state.round;if(!r||r.answers[r.index])return;
  const q=qById[r.ids[r.index]];
  if(!skip&&!norm(value)){toast('请先输入答案');$('#answer')?.focus();return;}
  const item={value,score:isObjective(q)&&skip?0:autoScore(q,value),skip};
  r.answers.push(item);
  savePractice(r,item);
  $('#feedback')?.scrollIntoView({block:'start'});
}
function savePractice(r,item){
  if(item.score!=null)record(qById[r.ids[r.index]],item.value,item.score);
  save();topbar();roundView();
  if(item.score!=null)$('.actions')?.scrollIntoView({block:'nearest'});
}
function reviewBody(q,value){
  return `<div class="compare"><div><h4>我的回答</h4><p class="mine">${esc(value)||'未作答'}</p></div>
  <div><h4>参考答案${q.paper!=null?' · 复习建议':''}</h4>${referenceAnswer(q)}</div></div>${topicLinks(q)}${sourceLink(q)}`;
}
function feedback(q,item){
  const s=item.score,waiting=s==null;
  return `<section id="feedback" class="${waiting?'pending':s>=mastery?'good':'bad'}">
    <div class="line"><b>${icon(waiting?'edit':s>=mastery?'done':'errors')}${waiting?'待自评':(isObjective(q)?s?'回答正确':'回答错误':'自评')+' · '+s+'%'}</b>
    <small>${waiting?'由你确认分数':s>=mastery?'本题已达标':'已加入错题集'}</small></div>
    ${reviewBody(q,item.value)}</section>${waiting?selfPanel('practice'):''}`;
}
function practiceSummary(r){
  const size=r.ids.length, missed=r.ids.filter((_,j)=>r.answers[j].score<mastery);
  const average=r.answers.reduce((sum,a)=>sum+a.score,0)/size;
  app.innerHTML=`<div class="round"><section class="card result"><div class="score">${percent(average)}</div><h1>本轮练习完成</h1><p>共 ${size} 题，平均得分 ${percent(average)}，${missed.length} 题待巩固。</p>
    <div class="buttons">${btn('stop','返回练习设置','btn')}${missed.length?btn('again',icon('retry')+'再练错题','btn primary'):btn('repeat','再练一次','btn primary')}</div></section>
    <div class="card savedList">${r.ids.map((id,j)=>reviewRow(qById[id],j,r.answers[j].value,r.answers[j].score)).join('')}</div></div>`;
}
function reviewRow(q,i,value,score,points=''){
  return `<details class="reviewRow"><summary><span>${i+1}. ${esc(q.prompt)}</span><b class="${score>=mastery?'yes':'no'}">${points}${score}%</b></summary>
    ${materialView(q,false)}${reviewBody(q,value)}</details>`;
}
function roundView(){
  const r=state.round,i=r.index,sz=r.ids.length;
  if(i>=sz){practiceSummary(r);return;}
  const q=qById[r.ids[i]],t=topics[q.topic],item=r.answers[i],judge=q.type==='判断';
  const manual=!isObjective(q);
  const action=item?(item.score==null?'':btn('nextq',(i+1===sz?'查看结果':'下一题')+icon('arrow',17),'btn primary')):
      btn('skip','不会，查看答案','plain')+(judge?'':btn('submit','提交答案','btn primary'));
  app.innerHTML=`<div class="round"><div class="line roundHead"><h2>${esc(r.name)}</h2>${btn('stop','结束练习 '+icon('close',16),'plain')}</div>
  <section class="card test">
    <div class="line"><span>${q.paper!=null?papers[q.paper].title:chName(t.ch)+' · '+t.title}</span><b>${i+1} / ${sz}</b></div>
    <div class="bar"><i style="width:${(i+1)/sz*100}%"></i></div>
    <span class="label">${q.type}题</span><small>${manual?'提交后自评':'自动判分'}</small>${materialView(q,!item)}<h2>${esc(q.prompt)}</h2>
    ${item?feedback(q,item):judge?`<div class="judge">${btn('true',icon('done')+'正确','btn')}${btn('false',icon('close')+'错误','btn')}</div>`:
    `<textarea aria-label="输入答案" id="answer" maxlength="8000" rows="${manual?q.type==='简答'?5:9:2}" placeholder="${manual?'写下你的作答，提交后对照参考答案评分…':'请输入答案…'}">${esc(r.draft)}</textarea><div class="fine">${manual?'Ctrl + Enter 提交 · 自评范围 0–100%':'忽略标点和空格 · Enter 提交'}</div>`}
    ${action?'<div class="actions">'+action+'</div>':''}
  </section></div>`;
}
function relatedQuestions(id){
  const arr=pastQuestions.filter(q=>q.related.includes(id));
  return `<div class="lessonMore">
    ${btn('single:e'+id,icon('edit',16)+'本节长答题','plain')}
    ${arr.length?btn('related:'+id,icon('papers',16)+'关联往年题 · '+arr.length,'plain'):''}
  </div>`;
}
function showRelated(id){
  modal('关联往年题',`<p>${esc(topics[id].title)}</p>${pastQuestions.filter(q=>q.related.includes(id)).map(q=>
    `<a class="hitItem" href="#archive/${q.paper}/${q.index}"><b>${esc(papers[q.paper].title)} · ${q.type}</b><span>${esc(q.prompt)}</span></a>`).join('')}`);
}
function paperBlock(q,number){
  const score=state.last[q.id];
  return `<section class="oldQuestion" id="line${q.index}">
    <div class="line"><span><span class="label">${pad(number)}　${q.type}</span>${q.paper===1&&q.index>13?'回帖补充':''}</span>${score!=null?'<small>上次自评 '+score+'%</small>':''}</div>
    <p class="stem">${esc(papers[q.paper].lines[q.index])}</p>
    ${topicLinks(q)}
    <div class="oldControls">${btn('explain:'+q.id,icon('book',16)+'参考答案'+icon('down',15),'plain solution','aria-expanded="false" aria-controls="ref'+q.index+'"')}${btn('single:'+q.id,icon('edit',15)+'作答自评','btn')}</div>
    <div class="answerBox" id="ref${q.index}" hidden>${referenceAnswer(q)}</div>
  </section>`;
}
function archive(){
  const p=papers[selectedPaper],arr=byPaper[selectedPaper];
  const overview=arr.length?`<div class="archiveInfo"><span>${arr.length} 道题 · 参考答案由讲义与相关原理整理，非官方评分标准。缺失的材料按已知条件分析。</span>
    <div>${btn('allRefs','展开全部答案','plain')}${btn('paperExam:'+selectedPaper,icon('clock',16)+'用本卷模拟','btn primary')}</div></div>`:'';
  app.innerHTML=subhead('往年题与解析','按学期查阅原题、参考答案和关联知识点。',btn('search',icon('search',16)+'搜索往年题','btn'))+
  `<div class="layout archive"><aside class="card archives"><h2>${icon('papers')}资料目录</h2>${papers.map((p,i)=>`<a href="#archive/${i}" class="${i===selectedPaper?'chosen':''}">${esc(p.title)}${byPaper[i].length?'<small>'+byPaper[i].length+'</small>':''}</a>`).join('')}</aside>
  <section class="card paperView"><select id="paperSelect" aria-label="选择试卷">${papers.map((p,i)=>option(''+i,p.title,''+selectedPaper)).join('')}</select><div class="line"><h2>${esc(p.title)}</h2>${link(p.src,icon('external',15)+'原文件')}</div>
    <p class="fine">${esc(p.note)}</p>${overview}
    ${p.lines.length?`<details class="memo" ${state.memos[selectedPaper]?'open':''}><summary>写下我的答题思路</summary><textarea aria-label="本卷答题笔记" rows="5" maxlength="30000" id="memo" placeholder="按题号记下答题要点，自动保存在本机…">${esc(state.memos[selectedPaper])}</textarea></details>`:'<p>原资料中此学期标为“待投稿”，尚无题目。</p>'}
    ${p.lines.map((v,i)=>{
      const q=pastByLine[selectedPaper+'.'+i];
      if(q)return paperBlock(q,arr.indexOf(q)+1);
      const heading=/^(?:[一二三四五六七八九十]+[、.．]|辨析（|PART |[a-f]\. |材料：|第[一二三四]题)/.test(v);
      const comment=selectedPaper===1&&i>=14;
      return `${comment&&i===14?'<h3>原帖讨论</h3>':''}<p id="line${i}" class="${heading?'paperH':''} ${comment?'discussion':''} ${v[0]==='#'?'fine':''}">${esc(v)}</p>`;
    }).join('')}
  </section></div>`;
  const current=$('.archives .chosen');
  if(current)current.parentNode.scrollTop=current.offsetTop-current.parentNode.offsetTop-90;
}
function toggleSolution(el,open){
  const box=document.getElementById(el.getAttribute('aria-controls'));
  box.hidden=!open;
  el.setAttribute('aria-expanded',open);
  el.innerHTML=icon('book',16)+(open?'收起答案':'参考答案')+icon(open?'up':'down',15);
}
document.addEventListener('input',e=>{
  if(e.target.closest('.selfPanel'))setRating(e.target.value);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing&&e.target.matches('.selfPanel input')){e.preventDefault();confirmScore();}
});
