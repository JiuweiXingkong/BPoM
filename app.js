'use strict';

const shapes = {
  book: '<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>',
  edit: '<path d="M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7"/><path d="m10 14 1-4L19 2l3 3-8 8-4 1zM17 4l3 3"/>',
  errors: '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m4-8 5 5m0-5-5 5"/>',
  star: '<path d="m12 2 3 6.4 7 1-5 5 .95 7L12 18l-6 3.4 1-7-5-5 7-1z"/>',
  papers: '<path d="M14 2H6q-2 0-2 2v16q0 2 2 2h12q2 0 2-2V8l-6-6v6h6M8 12h8m-8 4h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  moon: '<path d="M21 13A9.1 9.1 0 1 1 11 3 7.6 7.6 0 0 0 21 13Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  stack:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5" stroke-width="2.2"/>',
  expand:'<path d="m7 8 5-5 5 5M7 16l5 5 5-5"/>',
  down:'<path d="m6 9 6 6 6-6"/>', up:'<path d="m6 14 6-6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',left:'<path d="m15 6-6 6 6 6"/>',
  check:'<path d="m5 12 5 5 10-11"/>', done:'<circle cx="12" cy="12" r="9.5"/><path d="m8 12 3 3 5-6"/>',
  play:'<path d="M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1z" fill="currentColor" stroke="none"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  external:'<path d="M9 5H5v14h14v-4M12 12 21 3M14 3h7v7"/>',
  bulb:'<path d="M9 18h6m-5 3h4M9 15Q9 14 7 12a6.5 6.5 0 1 1 10 0q-2 2-2 3"/>',
  flame:'<path d="M12 22a8.5 8.5 0 0 1-7-13l2 2q4-4 3-9 7 3 6 10l3-4q6 12-7 14Z"/><path d="M12 22c-4-1-3-5 0-8 3 3 4 7 0 8Z"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1-1.5 2.4M12 17h.01"/>',
  retry:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/>',
  pin:'<path d="M6 3h12v18l-6-4-6 4z"/>',
  target:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r=".6"/>',
  note:'<path d="m4 16 13-13q1-1 2 0l2 2q1 1 0 2L8 20l-5 1 1-5zM15 5l4 4"/>'
};
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const icon = (key,size=18) => `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[key]}</svg>`;
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2,'0');
const btn = (action,label,css='',attrs='') => `<button type="button" class="${css}" data-do="${action}" ${attrs}>${label}</button>`;
const link = (url,label,css='') => `<a href="${esc(url)}" class="${css}" target="_blank" rel="noopener">${label}</a>`;
const app=$('#app'), popup=$('#popup');
const total=topics.length;
const chName = i => chapters[i].split(' ')[0];
const chapterItems = chapters.map((_,c)=>topics.map((t,i)=>t.ch===c?i:-1).filter(i=>i>=0));
const rowText = r => r.parts.map(p=>p[0]).join('');
const qById = Object.fromEntries(questions.map(q=>[q.id,q]));
const storageKey='bpom-study-1';
let state={ current:0, mastered:[], favorites:[], wrong:{}, stats:{}, memos:{}, dark:false, round:null };
let available=true;
try{ Object.assign(state,JSON.parse(localStorage.getItem(storageKey)||'{}')); }catch{available=false;}
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(state));}
  catch{available=false;toast('本浏览器无法保存进度，请保留当前页面。');}
}
let timeout;
function toast(text){
  $('#toast').textContent=text;
  $('#toast').classList.add('show');
  clearTimeout(timeout);
  timeout=setTimeout(()=>$('#toast').classList.remove('show'),2400);
}
function theme(){
  document.documentElement.classList.toggle('dark',state.dark);
  $('#theme').innerHTML=icon(state.dark?'sun':'moon',21);
  $('#theme').title=state.dark?'切换日间模式':'切换夜间模式';
  $('#theme').setAttribute('aria-label',$('#theme').title);
}
function modal(title,content,cls=''){
  popup.className=cls;
  popup.innerHTML=`<div class="pophead"><h2>${title}</h2>${btn('close',icon('close',22),'icon','aria-label="关闭"')}</div>${content}`;
  popup.showModal();
  popup.scrollTop=0;
}
const navItems=[['read','book','知识梳理'],['quiz','edit','答题练习'],['wrong','errors','错题集'],['archive','papers','往年题'],['fav','star','我的收藏']];
let page,opened=new Set([topics[state.current].ch]),recite=false,selectedPaper=0,scope='all',kind='全部',count=10,wrongCh=-1;
let focusRow=-1,findText='',archiveLine=-1;
function topbar(){
  $('#nav').innerHTML=navItems.map(([id,key,text])=>`<a ${page===id?'aria-current="page"':''} href="#${id}">${icon(key,18)}${text}${id==='wrong'&&wrongIds().length?`<small>${wrongIds().length}</small>`:''}</a>`).join('');
}
function go(hash){
  popup.close();
  if(location.hash==='#'+hash) render();else location.hash=hash;
}
function render(){
  popup.close();
  let [,id,n,extra]=location.hash.match(/^#(\w+)(?:\/(\d+))?(?:\/(\d+))?/)||[];
  page=navItems.some(a=>a[0]===id)?id:'read';
  if(page==='read'){
    if(topics[n])state.current=+n;
    if(extra!=null)focusRow=+extra;
    opened.add(topics[state.current].ch);
    save();
  }
  if(page==='archive'&&papers[n])selectedPaper=+n;
  topbar();
  ({read:reader,quiz:quiz,wrong:mistakes,archive:archive,fav:favorites})[page]();
  document.title=(page==='read'?topics[state.current].title:navItems.find(a=>a[0]===page)[2])+' · 马原研习室';
  window.scrollTo(0,0);
  if(page==='read'){
    if(focusRow>=0)scrollItem('#row'+focusRow);
    else if(n!=null)$('#reading').scrollIntoView();
    focusRow=-1;
    keepVisible();
  }
  if(page==='archive'&&archiveLine>=0){scrollItem('#line'+archiveLine);archiveLine=-1;}
}
function scrollItem(s){
  const el=$(s);if(!el)return;
  el.scrollIntoView({block:'center'});
  el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');
}
function hero(){
  return `<section class="hero">
    <div class="heroText"><div class="course"><h1>马克思主义基本原理</h1><span>2023 版</span></div>
    <div class="meta"><span>${icon('book',17)}${chapters.length} 个章节</span><i></i><span>${icon('stack',17)}${total} 个知识点</span><i></i><span>${icon('edit',16)}${questions.length} 道练习题</span></div>
    <div class="heroAct">${btn('practice',icon('play',16)+'开始练习','btn primary')}${link('复习资料.pdf',icon('papers',16)+'查看原文'+icon('external',14),'btn ghost')}</div></div>
  </section>`;
}
function directory(){
  const num=state.mastered.length;
  return `<div class="dirHead"><h2>${icon('list',20)}章节目录</h2>${btn('expand',icon('expand',18),'icon','title="'+(opened.size===chapters.length?'收起全部':'展开全部')+'" aria-label="'+(opened.size===chapters.length?'收起全部':'展开全部')+'"')}</div>
    <div class="progressText"><span>掌握进度</span><span><b>${num}</b> / ${total}</span></div><div class="bar"><i style="width:${num/total*100}%"></i></div>
    <div class="tree">${chapters.map((ch,c)=>{
      const on=opened.has(c),active=topics[state.current].ch===c;
      return `<div class="branch ${active?'active':''}">
        ${btn('ch:'+c,`<span>${ch}</span><small>${chapterItems[c].length}</small>${icon(on?'up':'down',15)}`,'branchTitle','aria-expanded="'+on+'"')}
        ${on?chapterItems[c].map(i=>`<a class="leaf ${i===state.current?'chosen':''}" href="#read/${i}" ${i===state.current?'aria-current="true"':''}><span>${pad(topics[i].no)}</span><span>${topics[i].title}</span>${state.mastered.includes(i)?icon('done',15):'<i></i>'}</a>`).join(''):''}
      </div>`}).join('')}</div>
    <div class="dirBottom">${btn('guide',icon('help',17)+'标注说明与复习指南'+icon('right',16),'plain')}</div>`;
}
function keepVisible(){
  const parent=$('#directory .tree'),el=parent?.querySelector('.chosen');
  if(!el)return;
  const diff=el.getBoundingClientRect().top-parent.getBoundingClientRect().top;
  if(diff<0||diff+el.offsetHeight>parent.clientHeight)parent.scrollTop+=diff-56;
}
function dates(arr){
  return arr?.length?`<span class="dates" title="原资料标出的历年考次">${icon('clock',13)}${arr.map(d=>esc(d.replace(/^（|）$/g,''))).join(' · ')}</span>`:'';
}
function notes(arr){
  return (arr||[]).map(n=>`<aside class="annotation"><b>${icon('note',15)}原文批注</b><span>${esc(n)}</span></aside>`).join('');
}
function path(t){
  return `<div class="road"><strong>${icon('bulb',18)}背诵思路</strong><div>${t.path.map(esc).join(icon('arrow',15))}</div></div>`;
}
function formatted(r,start=0,end=Infinity){
  let pos=0;
  return r.parts.map(([text,mask])=>{
    const s=text.slice(Math.max(0,start-pos),Math.max(0,end-pos));
    pos+=text.length;
    if(!s)return '';
    return mask?`<span class="${[...mask].map(x=>'m'+x).join(' ')}">${esc(s)}</span>`:esc(s);
  }).join('');
}
function para(r,i){
  if(r.fig)return `<figure id="row${i}"><img src="assets/cycle.png" alt="资本循环从购买生产资料和劳动力，经过生产价值和剩余价值，到出售商品。货币资本转为生产资本、商品资本，再回到货币资本。" loading="lazy"><figcaption>产业资本的循环过程 · 原文第 ${r.p} 页</figcaption></figure>`;
  const txt=rowText(r), first=txt.match(/^（(\d+)）/), seq=txt.match(/^([①-⑳]|[●■]|\d+）)/);
  const prefix=first?.[0]||seq?.[0]||'';
  const start=prefix.length;
  const tail=txt.slice(start);
  const colon=tail.indexOf('：'), punct=tail.search(/[。，；！？]/);
  let end=start;
  if(first)end+=colon>0&&colon<=28&&(punct<0||colon<punct)?colon+1:punct>0&&punct<=32?punct+1:Math.min(32,tail.length);
  else if(colon>0&&colon<=16&&(punct<0||colon<punct))end+=colon+1;
  else if(seq&&punct>0&&punct<7&&tail[punct]==='，')end+=punct+1;
  if(end===start+32&&tail.length>32)end=start;
  const head=first?`<span class="number">${first[1]}</span>`:seq?`<span class="seq">${prefix}</span>`:'';
  const label=end>start?'<strong>'+formatted(r,start,end)+'</strong>':'';
  return `<div class="para ${first?'sub':''} ${seq?'point':''}" id="row${i}">${head}<div class="words">${label}${formatted(r,end)}${dates(r.dates)}</div></div>${notes(r.notes)}`;
}
function blocks(t){
  const groups=[];
  t.rows.forEach((r,i)=>{
    if(!i||/^（\d+）/.test(rowText(r)))groups.push([]);
    groups.at(-1).push(i);
  });
  return groups.map((indices,j)=>{
    const cue=recall[state.current][j];
    const hint=recite?btn('reveal',`<span>${j+1}. ${esc(cue)}</span><span>查看原文 ${icon('down',15)}</span>`,'reveal','aria-expanded="false"'):'';
    return `<section class="unit">${hint}<div ${recite?'hidden':''}>${indices.map(i=>para(t.rows[i],i)).join('')}</div></section>`;
  }).join('');
}
function reader(){
  const id=state.current,t=topics[id],fav=state.favorites.includes(id),done=state.mastered.includes(id);
  app.innerHTML=hero()+`<div class="layout" id="reading"><aside class="card directory" id="directory">${directory()}</aside>
  <article class="card article"><div class="toolbar">
    <div class="crumb">${btn('directory',icon('list',18)+'目录','mobileDir')}${chName(t.ch)}${icon('right',14)}<span>知识点 ${pad(t.no)} <em>/ ${pad(chapterItems[t.ch].length)}</em></span></div>
    <div class="tools">${btn('recite','背诵模式<i class="switch"></i>','mode '+(recite?'on':''),'role="switch" aria-checked="'+recite+'"')}<i class="divider"></i>
    ${btn('fav',icon('star',19)+'<span>'+(fav?'已收藏':'收藏')+'</span>','plain fav '+(fav?'on':''),'aria-label="收藏" aria-pressed="'+fav+'"')}
    ${btn('done',icon('done',18)+(done?'已掌握':'标记掌握'),'plain status '+(done?'on':''),'aria-pressed="'+done+'"')}</div>
  </div>
  <div class="paper">
    <div class="titleLine"><h2>${esc(t.title)}</h2>${t.mark?`<span class="priority ${t.mark}">${icon('flame',15)}重点</span>`:''}${dates(t.times)}</div>
    ${recite?'<details class="memo"><summary>查看背诵思路与批注</summary>'+path(t)+notes(t.notes)+'</details>':path(t)+notes(t.notes)}
    <div class="content">${blocks(t)}</div>
    <div class="reference">${link('复习资料.pdf#page='+(t.page+2),icon('papers',15)+' 原文第 '+t.page+(t.end!==t.page?'–'+t.end:'')+' 页 '+icon('external',13))}${btn('guide','标注说明 '+icon('help',15),'plain')}</div>
    <div class="footActions">${btn('prev',icon('left',16)+'上一节','btn',id?'':'disabled')}${btn('drill',icon('edit',17)+'练习本节','btn primary')}${btn('next','下一节'+icon('right',16),'btn',id===total-1?'disabled':'')}</div>
  </div></article></div>
  <footer>原资料由 zsy &amp; zxy 整理 <span>·</span> ${available?'学习进度保存在当前浏览器':'浏览器无法保存进度'}</footer>`;
}
function updateReader(){
  const y=window.scrollY,st=$('.tree')?.scrollTop||0;
  reader();
  $('.tree').scrollTop=st;
  window.scrollTo(0,y);
}
function help(){
  modal('标注说明与复习指南',`<div class="guide">
  <h3>原资料的复习建议</h3><p>${esc(guide).replace('；2.','</p><p>2.')}</p>
  <h3>如何看标注</h3>
  <p><span class="mb">蓝色底纹</span> 与 <span class="my">黄色底纹</span> 对应原文的高亮，重叠处以蓝色为主。标题旁的火焰表示原题目有底色。<span class="mr">红字</span>和批注沿用原资料的说明，考次徽标保留了原文的学期与 yxb 标记。</p>
  <p>原资料中的“今年”“去年”等表述沿用整理时的说法，历年记录仅供参考。页码按正文印刷页码显示，PDF 前两页为目录。</p>
  <h3>建议的背诵方法</h3><p>先按背诵思路复述各段，再开启背诵模式，逐段展开核对。用“练习本节”检查遗漏，确信能独立复述后再标记掌握。</p>
  <p>简答题按关键词辅助核对，允许对照原文自评。学习记录只保存在本机当前浏览器，清除站点数据会同时清除记录。</p>
  ${link('复习资料.pdf',icon('papers')+'查看完整复习资料','btn primary')}</div>`);
}

function wrongIds(c=-1){
  return Object.keys(state.wrong).filter(id=>qById[id]&&(c<0||topics[qById[id].topic].ch===c)).sort((a,b)=>state.wrong[b].time-state.wrong[a].time);
}
function subhead(title,desc,action=''){
  return `<div class="subhead"><div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`;
}
function empty(key,title,desc,url,label){
  return `<section class="card blank">${icon(key,38)}<h2>${title}</h2><p>${desc}</p><a class="btn primary" href="#${url}">${label}${icon('arrow',17)}</a></section>`;
}
function favorites(){
  app.innerHTML=subhead('我的收藏','已收藏 '+state.favorites.length+' 个知识点')+(state.favorites.length?
    `<section class="card savedList">${state.favorites.map(id=>`<div class="saved"><a href="#read/${id}"><small>${chName(topics[id].ch)} · ${pad(topics[id].no)}</small><h3>${topics[id].title}</h3></a>${btn('unstar:'+id,icon('star',20),'icon on fav','aria-label="取消收藏"')}</div>`).join('')}</section>`:
    empty('star','还没有收藏','阅读时点击星标，就能把要反复看的知识点放在这里。','read','浏览知识点'));
}
function mistakes(){
  const ids=wrongIds(wrongCh),all=wrongIds();
  app.innerHTML=subhead('错题集','共 '+all.length+' 道待巩固题目，重练答对后自动移出。',ids.length?btn('retry',icon('retry',17)+'重练当前错题','btn primary'):'');
  if(!all.length){app.innerHTML+=empty('done','暂无错题','练习中答错或主动标记的题目会自动收录。','quiz','去练习');return;}
  app.innerHTML+=`<div class="choices filters">${[-1,0,1,2,3,4,5].map(i=>btn('filter:'+i,(i===-1?'全部':chName(i))+' '+wrongIds(i).length,'pill '+(i===wrongCh?'selected':''))).join('')}</div>`+
  (ids.length?ids.map(id=>{
    const q=qById[id],w=state.wrong[id],t=topics[q.topic];
    return `<section class="card err"><div class="line"><a href="#read/${q.topic}">${chName(t.ch)} · ${t.title} ${icon('external',14)}</a><span>累计错 ${w.count} 次</span></div>
    <h3><span class="label">${q.type}</span>${esc(q.prompt)}</h3>
    <p>上次回答　${esc(w.answer)||'未作答'}</p>
    <details><summary>查看参考答案</summary><p>${esc(q.answer)} ${esc(q.hint)}</p></details>
    <div class="errFoot">${btn('remove:'+id,'移出错题集','plain')}${btn('single:'+id,icon('retry',16)+'重练此题','btn')}</div></section>`;
  }).join(''):empty('done','本章暂无错题','可以选择其他章节，或继续练习。','quiz','去练习'));
}
function pool(){
  return questions.filter(q=>(scope==='all'||(scope==='fav'?state.favorites.includes(q.topic):
    scope.startsWith('t')?q.topic===+scope.slice(1):topics[q.topic].ch===+scope))&&(kind==='全部'||q.type===kind));
}
function option(value,label,cur){return `<option value="${value}" ${value===cur?'selected':''}>${esc(label)}</option>`;}
function quiz(){
  if(state.round){roundView();return;}
  const size=pool().length;
  const weak=chapters.map((_,c)=>{
    let right=0,sum=0;
    for(const id of chapterItems[c]){const s=state.stats[id];if(s){sum+=s.sum;right+=s.correct;}}
    return {right,sum,c,wrong:wrongIds(c).length};
  });
  const sum=weak.reduce((s,w)=>s+w.sum,0);
  const correct=weak.reduce((s,w)=>s+w.right,0);
  const rows=weak.filter(w=>w.sum).sort((a,b)=>a.right/a.sum-b.right/b.sum);
  app.innerHTML=subhead('答题练习','按章节或知识点抽题，作答后即时核对。',`<a href="#wrong" class="btn">${icon('errors')}错题集 · ${wrongIds().length}</a>`)+
  `<div class="quizLayout"><section class="card setup"><h2>${icon('edit',22)}设置练习</h2>
    <label for="scope">练习范围</label><select id="scope">${option('all','全部章节',scope)}${option('fav','我的收藏',scope)}
    <optgroup label="按章节">${chapters.map((ch,c)=>option(String(c),ch,scope)).join('')}</optgroup>
    ${chapters.map((ch,c)=>`<optgroup label="${ch}">${chapterItems[c].map(i=>option('t'+i,topics[i].no+'. '+topics[i].title,scope)).join('')}</optgroup>`).join('')}</select>
    <h3>题型</h3><div class="choices">${['全部','填空','简答','判断'].map(k=>btn('kind:'+k,k,'pill '+(k===kind?'selected':''))).join('')}</div>
    <h3>练习数量</h3><div class="choices">${[5,10,20,0].map(n=>btn('count:'+n,n?n+' 题':'全部','pill '+(n===count?'selected':''))).join('')}</div>
    <p class="fine">${size?'范围内有 '+size+' 道题，本轮随机抽取 '+Math.min(size,count||size)+' 道。':'当前范围没有可用的练习，请换个范围。'}</p>
    ${btn('start',icon('play',16)+'开始答题','btn primary',size?'':'disabled')}
  </section>
  <aside class="card analytics"><h2>${icon('target',22)}学习统计</h2>
    <div class="numbers"><div><b>${sum}</b>累计作答</div><div><b>${sum?Math.round(correct/sum*100)+'%':'—'}</b>正确率</div><div><b>${wrongIds().length}</b>待巩固</div></div>
    <div class="line"><h3>章节正确率</h3><small>点击专项练习</small></div>
    ${weak.map(({c,sum,right})=>btn('weak:'+c,`<span>${chName(c)}</span><span class="bar"><i style="width:${sum?right/sum*100:0}%"></i></span><span>${sum?Math.round(right/sum*100)+'%':'—'}</span>${icon('right',14)}`,'weak')).join('')}
    ${rows[0]&&rows[0].right<rows[0].sum?`<div class="tip">建议优先巩固${chapters[rows[0].c]}。</div>`:''}
  </aside></div>`;
}
function shuffle(list){
  const arr=list.slice();
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr;
}
let pendingRound=null;
function begin(ids,name){
  if(!ids.length)return;
  if(state.round&&state.round.index<state.round.ids.length){
    pendingRound={ids,name};
    modal('已有练习进行中',`<p>开始新练习会结束上一轮，已提交的记录和错题都会保留。</p><div class="buttons">${btn('resume','继续上一轮','btn')}${btn('replace','开始新练习','btn primary')}</div>`);
    return;
  }
  state.round={ids,name,index:0,answers:[],draft:''};save();go('quiz');
}
function norm(s){return s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');}
function grade(q,value){
  const a=norm(value);
  const hits=q.keys.map(group=>group.some(term=>q.type==='简答'?a.includes(norm(term)):a===norm(term)));
  return {hits,ok:hits.every(Boolean)};
}
function submit(value,skip=false){
  const r=state.round;if(!r||r.answers[r.index])return;
  const q=qById[r.ids[r.index]];
  if(!skip&&!norm(value)){toast('请先输入答案');$('#answer')?.focus();return;}
  const result=grade(q,value);
  const item={value,hits:result.hits,ok:!skip&&result.ok,skip,before:state.wrong[q.id]||null};
  r.answers.push(item);
  const s=state.stats[q.topic]??={sum:0,correct:0};
  s.sum++;
  record(q,item);
}
function record(q,item){
  const s=state.stats[q.topic];
  if(item.ok){s.correct++;delete state.wrong[q.id];}
  else state.wrong[q.id]={count:(item.before?.count||0)+1,answer:item.value,time:Date.now()};
  save();topbar();roundView();
  if($('#feedback'))$('#feedback').scrollIntoView({block:'nearest'});
}
function feedback(q,item){
  const {value,hits,ok,skip,adjusted}=item;
  return `<div id="feedback" class="${ok?'good':'bad'}" role="status">
    <div class="line"><b>${icon(ok?'done':'errors')} ${adjusted?'自评 · ':''}${ok?(q.type==='简答'&&!adjusted?'要点已覆盖':'回答正确'):(skip?'已查看答案':'需巩固')}</b><small>${ok?(item.before?'已移出错题集':''):'已加入错题集'}</small></div>
    ${value?`<p>你的回答　${esc(value)}</p>`:''}
    <p><strong>参考答案</strong>　${esc(q.answer)} ${esc(q.hint)}</p>
    ${q.type==='简答'?`<div class="keylist">${q.keys.map(([k],i)=>`<span class="${hits[i]?'hit':'miss'}">${icon(hits[i]?'check':'close',14)}${esc(k)}</span>`).join('')}</div><p class="fine">匹配到 ${hits.filter(Boolean).length} / ${hits.length} 个要点。关键词匹配无法判断语义和逻辑，请对照参考答案自评。</p>`:''}
    <div class="line"><a href="#read/${q.topic}">回看知识点 ${icon('arrow',16)}</a>${q.type!=='判断'||skip?btn('adjust',ok?'自评未掌握':'自评正确','plain'):''}</div></div>`;
}
function roundView(){
  const r=state.round,i=r.index,sz=r.ids.length;
  if(i>=sz){
    const missed=r.ids.filter((_,i)=>!r.answers[i].ok),correct=sz-missed.length;
    app.innerHTML=`<div class="round"><section class="card result"><div class="score">${Math.round(correct/sz*100)}<small>%</small></div><h1>本轮练习完成</h1><p>共 ${sz} 题，答对 ${correct} 题，${missed.length} 题待巩固。</p>
    <div class="buttons">${btn('stop','返回练习设置','btn')}${missed.length?btn('again',icon('retry')+'再练错题','btn primary'):btn('repeat','再练一次','btn primary')}</div></section>
    <div class="card savedList">${r.ids.map((id,j)=>`<div class="saved"><a href="#read/${qById[id].topic}"><small>${topics[qById[id].topic].title}</small><h3>${j+1}. ${esc(qById[id].prompt)}</h3></a><span class="${r.answers[j].ok?'yes':'no'}">${r.answers[j].ok?'正确':'待巩固'}</span></div>`).join('')}</div></div>`;return;
  }
  const q=qById[r.ids[i]],t=topics[q.topic],item=r.answers[i],judge=q.type==='判断';
  app.innerHTML=`<div class="round"><div class="line roundHead"><h2>${esc(r.name)}</h2>${btn('stop','结束练习 '+icon('close',16),'plain')}</div>
  <section class="card test">
    <div class="line"><span>${chName(t.ch)} · ${t.title}</span><b>${i+1} / ${sz}</b></div>
    <div class="bar"><i style="width:${(i+1)/sz*100}%"></i></div>
    <span class="label">${q.type}题</span><h2>${esc(q.prompt)}</h2>
    ${item?feedback(q,item):judge?`<div class="judge">${btn('true',icon('done')+'正确','btn')}${btn('false',icon('close')+'错误','btn')}</div>`:
    `<textarea aria-label="输入答案" id="answer" maxlength="3000" rows="${q.type==='简答'?5:2}" placeholder="${q.type==='简答'?'用自己的话写下要点，提交后对照关键词自评…':'请输入答案…'}">${esc(r.draft)}</textarea><div class="fine">${q.type==='简答'?'按要点匹配 · Ctrl + Enter 提交':'忽略标点和空格 · Enter 提交'}</div>`}
    <div class="actions">${item?btn('nextq',(i+1===sz?'查看结果':'下一题')+icon('arrow',17),'btn primary'):
      btn('skip','不会，查看答案','plain')+(judge?'':btn('submit','提交答案','btn primary'))}</div>
  </section></div>`;
}
function archive(){
  const p=papers[selectedPaper];
  app.innerHTML=subhead('往年题','按学期和来源查阅原题。回忆和讨论内容仅供参考。',btn('search',icon('search',16)+'搜索往年题','btn'))+
  `<div class="layout archive"><aside class="card archives"><h2>${icon('papers')}资料目录</h2>${papers.map((p,i)=>`<a href="#archive/${i}" class="${i===selectedPaper?'chosen':''}">${esc(p.title)}</a>`).join('')}</aside>
  <section class="card paperView"><select id="paperSelect" aria-label="选择试卷">${papers.map((p,i)=>option(''+i,p.title,''+selectedPaper)).join('')}</select><div class="line"><h2>${esc(p.title)}</h2>${link(p.src,icon('external',15)+'原文件')}</div>
    <p class="fine">${esc(p.note)}</p>
    ${p.lines.length?`<details class="memo" ${state.memos[selectedPaper]?'open':''}><summary>写下我的答题思路</summary><textarea aria-label="本卷答题笔记" rows="5" maxlength="30000" id="memo" placeholder="按题号记下答题要点，自动保存在本机…">${esc(state.memos[selectedPaper])}</textarea></details>`:'<p>原资料中此学期标为“待投稿”，尚无题目。</p>'}
    ${p.lines.map((v,i)=>{
      const heading=/^(?:[一二三四五六七八九十]+[、.．]|辨析（|PART |[a-f]\. |材料：)/.test(v);
      const comment=selectedPaper===1&&i>=14;
      return `${comment&&i===14?'<h3>原帖讨论</h3>':''}<p id="line${i}" class="${heading?'paperH':''} ${comment?'discussion':''} ${v[0]==='#'?'fine':''}">${esc(v)}</p>`;
    }).join('')}
  </section></div>`;
  const current=$('.archives .chosen');
  if(current)current.parentNode.scrollTop=current.offsetTop-current.parentNode.offsetTop-90;
}
function openSearch(){
  modal('搜索资料',`<label class="query">${icon('search',20)}<input id="query" autocomplete="off" placeholder="输入知识点、批注、考次或试题关键词" maxlength="90"></label><div class="choices" id="where">${['知识点','练习题','往年题'].map(s=>btn('where:'+s,s,'pill '+(s===(page==='archive'?'往年题':'知识点')?'selected':''))).join('')}</div><div id="hits"></div>`,'searchModal');
  findText='';search();$('#query').focus();
}
function search(){
  const k=findText.trim().toLowerCase(),tab=$('#where .selected').textContent;
  const list=[];
  function add(label,text,action){
    const pos=text.toLowerCase().indexOf(k);
    if(pos===-1&&!label.toLowerCase().includes(k))return;
    const line=pos<0||!k?esc(text.slice(0,65)):(pos>18?'…':'')+esc(text.slice(Math.max(0,pos-18),pos))+'<mark>'+esc(text.slice(pos,pos+k.length))+'</mark>'+esc(text.slice(pos+k.length,pos+k.length+42));
    list.push(btn(action,'<b>'+esc(label)+'</b><span>'+line+'</span>','hitItem'));
  }
  if(tab==='知识点')topics.forEach((t,i)=>{
    const title=chName(t.ch)+' · '+t.title;
    const head=[t.title,chapters[t.ch],...t.notes,...t.times,...t.path].join(' ');
    const a=t.rows.map(r=>[rowText(r),...(r.notes||[]),...(r.dates||[])].join(' '));
    const j=a.findIndex(x=>x.toLowerCase().includes(k));
    if(head.toLowerCase().includes(k))add(title,k?head:t.path.join(' → '),'read:'+i);
    else if(j>=0)add(title,a[j],'read:'+i+'-'+j);
  });
  if(tab==='练习题')questions.forEach(q=>add(q.type+' · '+topics[q.topic].title,q.prompt,'single:'+q.id));
  if(tab==='往年题')papers.forEach((p,i)=>{
    if(!k||p.title.includes(k))add(p.title,p.note||p.lines[0]||'待投稿','paper:'+i);
    else p.lines.forEach((v,j)=>{if(v.toLowerCase().includes(k))add(p.title,v,'paper:'+i+'-'+j);});
  });
  $('#hits').innerHTML='<p class="fine">'+(list.length?'共 '+list.length+' 项':'没有找到匹配内容，请更换关键词')+'</p>'+list.join('');
}

function toggle(field){
  const arr=state[field],id=state.current;
  if(arr.includes(id))arr.splice(arr.indexOf(id),1);else arr.push(id);
  save();updateReader();
}
function setup(){
  if(state.round){go('quiz');return;}
  scope='all';kind='全部';count=10;go('quiz');
}
function directoryChange(){
  const el=popup.open?$('#popup .dirInner'):$('#directory');
  const scroll=el.querySelector('.tree').scrollTop;
  el.innerHTML=directory();el.querySelector('.tree').scrollTop=scroll;
}
function dispatch(action,el){
  const [key,arg]=action.split(':'),n=Number(arg),r=state.round;
  switch(key){
    case 'theme':state.dark=!state.dark;theme();save();break;
    case 'guide':modalClose();help();break;
    case 'directory':modal('选择知识点','<div class="dirInner">'+directory()+'</div>','drawer');break;
    case 'close':popup.close();break;
    case 'top':window.scrollTo({top:0,behavior:'smooth'});break;
    case 'ch':if(opened.has(n))opened.delete(n);else opened.add(n);directoryChange();break;
    case 'expand':opened=new Set(opened.size===chapters.length?[]:chapters.map((_,i)=>i));directoryChange();break;
    case 'recite':recite=!recite;updateReader();break;
    case 'reveal':{
      const body=el.nextElementSibling;
      body.hidden=!body.hidden;
      el.setAttribute('aria-expanded',!body.hidden);
      el.lastElementChild.innerHTML=body.hidden?'查看原文 '+icon('down',15):'收起原文 '+icon('up',15);
      break;
    }
    case 'done':toggle('mastered');toast(state.mastered.includes(state.current)?'已标记掌握':'已取消掌握');break;
    case 'fav':toggle('favorites');toast(state.favorites.includes(state.current)?'已加入我的收藏':'已取消收藏');break;
    case 'unstar':state.favorites=state.favorites.filter(i=>i!==n);save();favorites();break;
    case 'prev':go('read/'+(state.current-1));break;
    case 'next':go('read/'+(state.current+1));break;
    case 'practice':setup();break;
    case 'drill':begin(questions.filter(q=>q.topic===state.current).map(q=>q.id),'本节练习');break;
    case 'weak':scope=arg;kind='全部';quiz();window.scrollTo(0,0);break;
    case 'kind':kind=arg;quiz();break;
    case 'count':count=n;quiz();break;
    case 'start':begin(shuffle(pool().map(q=>q.id)).slice(0,count||undefined),'章节练习');break;
    case 'single':popup.close();begin([arg],'单题练习');break;
    case 'resume':go('quiz');break;
    case 'replace':state.round=null;begin(pendingRound.ids,pendingRound.name);pendingRound=null;break;
    case 'true':case 'false':submit(key==='true'?'正确':'错误');break;
    case 'submit':submit($('#answer').value.trim());break;
    case 'skip':submit($('#answer')?.value.trim()||'',true);break;
    case 'adjust':{
      const item=r.answers[r.index],q=qById[r.ids[r.index]];
      if(item.ok)state.stats[q.topic].correct--;
      item.ok=!item.ok;item.adjusted=true;
      record(q,item);break;
    }
    case 'nextq':r.index++;r.draft='';save();roundView();window.scrollTo(0,0);break;
    case 'stop':if(r.index<r.ids.length){modal('结束本轮练习？','<p>本轮已提交的答题记录和错题会保留。</p><div class="buttons">'+btn('close','继续练习','btn')+btn('end','结束练习','btn primary')+'</div>');break;}
    case 'end':popup.close();state.round=null;save();quiz();window.scrollTo(0,0);break;
    case 'again':begin(r.ids.filter((_,i)=>!r.answers[i].ok),'本轮错题');break;
    case 'repeat':begin(shuffle(r.ids),r.name);break;
    case 'filter':wrongCh=n;mistakes();break;
    case 'remove':delete state.wrong[arg];save();topbar();mistakes();toast('已移出错题集');break;
    case 'retry':begin(wrongIds(wrongCh),'错题重练');break;
    case 'search':openSearch();break;
    case 'where':$('#where .selected').classList.remove('selected');el.classList.add('selected');search();break;
    case 'read':recite=false;go('read/'+arg.replace('-','/'));break;
    case 'paper':{
      const [i,j]=arg.split('-');archiveLine=j===undefined?-1:+j;go('archive/'+i);break;
    }
  }
}
function modalClose(){if(popup.open)popup.close();}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]');
  if(b){dispatch(b.dataset.do,b);return;}
  const a=e.target.closest('a[href^="#"]');
  if(a){
    popup.close();
    if(a.hash.startsWith('#read/')&&page!=='read')recite=false;
    if(a.hash===location.hash){e.preventDefault();render();}
  }
});
popup.addEventListener('click',e=>{
  if(e.target!==popup)return;
  const rect=popup.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)popup.close();
});
document.addEventListener('change',e=>{
  if(e.target.id==='scope'){scope=e.target.value;quiz();}
  if(e.target.id==='paperSelect')go('archive/'+e.target.value);
});
document.addEventListener('input',e=>{
  if(e.target.id==='query'){findText=e.target.value;search();}
  if(e.target.id==='answer'){state.round.draft=e.target.value;save();}
  if(e.target.id==='memo'){state.memos[selectedPaper]=e.target.value;save();}
});
document.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='/'&&!popup.open&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();openSearch();}
  if(e.key==='Enter'&&e.target.id==='answer'&&(e.target.rows===2||e.ctrlKey||e.metaKey)){e.preventDefault();submit(e.target.value.trim());}
  if(e.key==='Enter'&&e.target.id==='query')$('#hits .hitItem')?.click();
});
window.addEventListener('hashchange',render);
window.addEventListener('scroll',()=>$('#up').classList.toggle('visible',scrollY>520),{passive:true});
if('scrollRestoration' in history)history.scrollRestoration='manual';
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
theme();render();
