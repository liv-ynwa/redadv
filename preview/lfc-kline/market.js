Object.assign(marketData.core,historyReviews.core);
Object.assign(marketData.team,historyReviews.team);
for(const [date,review] of Object.entries(historyReviews.pulse)){
  marketData.pulse[date]={...marketData.pulse[date],...review};
}
const forecastKind=kind=>({preview:'赛前预测',lock:'赛前锁定',validation:'历史验证',replay:'模型回放'}[kind]??'历史验证');
// Transfer dates are registry dates. Injury snapshots identify fixtures, not injury onset.
const absenceReasons = {
  'Ankle Injury':'脚踝受伤','Back Injury':'背伤','Broken ankle':'脚踝骨折','Chest Injury':'胸部受伤',
  Concussion:'脑震荡','Hamstring Injury':'腿筋受伤',Illness:'生病',Inactive:'未参赛',Injury:'受伤',
  'Knee Injury':'膝伤',Knock:'碰撞受伤','Lacking Match Fitness':'比赛体能不足','Muscle Injury':'肌肉受伤',
  'Red Card':'红牌停赛',Rest:'轮休','Shoulder Injury':'肩伤','Thigh Injury':'大腿受伤','Yellow Cards':'累计黄牌停赛'
};
const matchDiscussions={
  '2025-01-05':[['曼联一再攻向利物浦右路，为什么阿诺德还留在场上？','https://www.reddit.com/r/LiverpoolFC/comments/1huaua1/match_thread_liverpool_vs_manchester_united/']],
  '2025-01-14':[['若塔和齐米卡斯上场就参与扳平，换人能不能再早一点？','https://www.reddit.com/r/LiverpoolFC/comments/1i1hkyn/nottingham_forest_vs_liverpool_ft_thread/']]
};
function element(tag,content,className){
  const node=document.createElement(tag);
  if(content!==undefined)node.textContent=content;
  if(className)node.className=className;
  return node;
}
function sourceLink(text,url){
  const link=element('a',text,'source');link.href=url;link.target='_blank';link.rel='noopener';return link;
}
const clubNews={
  '2024-08-17':['2024-08-16','斯洛特赛前表示，揭幕战可以从完整阵容中选人。','https://www.liverpoolfc.com/es/news/team-news-arne-slot-liverpool-squad-fitness-ahead-ipswich'],
  '2025-01-05':['2025-01-04','戈麦斯因腿筋伤缺阵。科纳特和布拉德利已恢复合练，斯洛特还要决定两人能否进入名单。','https://www.liverpoolfc.com/news/liverpool-v-manchester-united-team-news-2'],
  '2025-01-14':['2025-01-13','努涅斯累计五张黄牌，本场停赛。戈麦斯仍因腿筋伤缺席合练。','https://www.liverpoolfc.com/news/nottingham-forest-v-liverpool-team-news-2']
};
const prematchQuestions={
  '2025-01-05':['2025-01-04','萨拉赫之外，加克波、迪亚斯、若塔和努涅斯，谁来搭档首发？','https://www.reddit.com/r/LiverpoolFC/comments/1ht86aq/prematch_thread_liverpool_vs_manchester_united/'],
  '2025-01-14':['2025-01-13','中锋让若塔首发，还是让迪亚斯先踢、留若塔替补冲击？','https://www.reddit.com/r/LiverpoolFC/comments/1i07knx/prematch_thread_nottingham_forest_vs_liverpool/']
};
function note(parent,title,text,source){
  const section=element('div',undefined,'brief-note');
  section.append(element('strong',title),element('p',text));
  if(source)section.append(sourceLink(source[0],source[1]));
  parent.append(section);
}
function gameAtSelection(){return matches[brief.game];}
function venue(game){return game.home?'主场':'客场';}
function showBriefNews(index){
  const game=matches[index], previous=matches.slice(0,index).findLast(m=>!m.pending), view=el('brief-news');
  view.replaceChildren();
  const official=clubNews[game.date],fan=prematchQuestions[game.date];
  const earlier=matches.slice(0,index).findLast(m=>!m.pending&&m.season===game.season&&m.opp===game.opp);
  const last=earlier??previous;
  if(last?.score){
    const context=element('section',undefined,'last-fixture');
    context.append(element('small',(earlier?'本赛季上次交手':'上一场英超')+' · '+last.date.slice(5)));
    const row=element('div');row.append(element('span',last.home?'利物浦':club(last)),element('b',(last.home?last.score:[...last.score].reverse()).join('–')),element('span',last.home?club(last):'利物浦'));context.append(row);view.append(context);
  }
  // Date-only registrations enter the first brief strictly after the registration day.
  const transfers=marketData.transfers.filter(([date])=>date<game.date&&(!previous||date>=previous.date));
  const header=element('div',undefined,'news-tabs'),body=element('div',undefined,'news-slot');view.append(header,body);
  const tabs=[['阵容',matchSheets[game.date]||official],['转会',transfers.length],['球迷',fan]].filter(([,available])=>available);
  function select(key){
    for(const b of header.children)b.setAttribute('aria-pressed',String(b.dataset.key===key));
    body.replaceChildren();
    if(key==='转会'&&transfers.length){transferBoard(body,transfers);return;}
    const hasSheet=key==='阵容'&&matchSheets[game.date];
    if(hasSheet)lineupBoard(body,game,hasSheet);
    const entry=key==='阵容'?official:key==='球迷'?fan:null;
    if(entry){
      const story=element('article',undefined,'news-story');
      story.append(element('small',key==='阵容'?'利物浦官网 · 赛前消息':'球迷赛前提问'),element('p',entry[1]),sourceLink(entry[0]+' · 原文 ↗',entry[2]));body.append(story);return;
    }

  }
  for(const [key] of tabs){const b=button(key,()=>select(key));b.dataset.key=key;header.append(b);}
  select(tabs.find(([,data])=>data)?.[0]??'阵容');
}
function threeFrom(index){
  const start=matches[index], lock=historyReviews.threeLocks[start.date];
  if(lock)return {window:lock,dates:lock.dates};
  const end=matches[index+2];
  const window=end?.season===start.season&&marketData.pulse[end.date]?.three;
  return window?.start===start.date?{window,dates:matches.slice(index,index+3).map(g=>g.date)}:null;
}
const redsHeads={match_score:'m03',team_dominance:'m14',player_attack_level:'m15',player_pass_share:'m12',player_progress_vs_loss:'m16',player_ball_regains:'m09',player_aerial_balance:'m17',player_cross_success:'m18',player_match_best:'m19',player_box_protection:'m20',player_box_touch_share:'m21',goalkeeper_xgot_faced:'m22',goalkeeper_goals_prevented:'m23',goalkeeper_box_claim_rate:'m24',player_starter_given_appearance:'m04'};
function teamCharts(view,game,head){
  const forecast=marketData.team[game.date][head],score=head==='match_score';
  const labels=score?['利物浦胜','平局',club(game)+'胜']:['利物浦占优','互有来回',club(game)+'占优'];
  const values=score?forecast.outcomes:[...forecast].reverse();
  const colors=['#a61e3d','#bbafa8','#197a73'];
  const grid=element('div',undefined,'forecast-grid'),outcomes=element('section');
  outcomes.append(element('h3',score?'胜平负概率':'谁更占优势'));
  outcomes.insertAdjacentHTML('beforeend',RedsCharts.dvDonut(labels.map((label,i)=>({label,color:colors[i],value:values[i]})),score?'赛果概率':'场面概率'));
  grid.append(outcomes);
  if(score){
    const scores=element('section');scores.append(element('h3','最可能的三个比分'),element('small','利物浦进球在前'));
    scores.insertAdjacentHTML('beforeend',RedsCharts.dvRanked(forecast.scores.map(([gf,ga,value])=>({label:gf+' – '+ga,value})),{probability:true}));
    grid.append(scores);
  }
  view.append(grid);
  const donut=outcomes.querySelector('.dv-donut');
  const highlight=e=>{const item=e.target.closest('[data-i]');if(item)RedsCharts.hoverOn(donut,item);};
  for(const event of ['pointerover','focusin','click'])donut.addEventListener(event,highlight);
  donut.addEventListener('pointerleave',()=>RedsCharts.hoverOff(donut));
  donut.addEventListener('focusout',e=>{if(!donut.contains(e.relatedTarget))RedsCharts.hoverOff(donut);});
}
function showForecast(){
  const index=brief.game,game=matches[index],study=brief.study,head=brief.head;
  const view=el('study-view'),link=el('study-source');
  view.querySelector('.history-plot')?.release();
  view.replaceChildren();
  link.hidden=false;link.target='_blank';link.rel='noopener';
  if(study==='core'){
    const locked=historyReviews.locks[game.date];
    if(!marketData.core[game.date]?.[head]){
      view.append(element('p',deskEnglish?'No REDS forecast is available for this fixture and metric.':'这场比赛暂无该项目的 REDS 预测。'));
      link.hidden=true;return;
    }
    link.href=redsLink('match/'+redsHeads[head]);link.textContent='reds 同项最新预测 ↗';
    if(locked){
      link.href=lockedReportLink(game.date);link.textContent=lockLinkLabel(game.date);
      view.append(element('small','赛前锁定 · '+locked.at.slice(0,16).replace('T',' ')+' UTC'));
    }else if(game.pending){
      view.append(element('small',game.lockedAt?'赛前锁定 · '+game.lockedAt.slice(0,16).replace('T',' ')+' UTC':'reds · 赛前预测'));
    }else view.append(element('small','reds 历史验证'));
    if(head==='match_score'||head==='team_dominance'){
      teamCharts(view,game,head);
    }else{
      playerPanel(view,game,head);
    }
    return;
  }
  if(study==='desk'){
    link.hidden=true;
    stylePreview(view,index);
    return;
  }
  link.href='https://mcp.redhalflab.com/cards/team-form?scope='+study;link.textContent='MCP 最新状态预测 ↗';
  const block=study==='three'?threeFrom(index):null;
  const r=study==='single'?marketData.pulse[game.date]?.single:block?.window;
  if(!r){
    if(study==='three')upcomingWindow(view,index);
    observedChart(view,index,study,false);
    return;
  }
  view.append(element('small','redadv · '+forecastKind(r.kind)+(r.locked_at?' · '+r.locked_at.slice(0,16).replace('T',' ')+' UTC':'')));
  formPanel(view,index,block,r);
  if(block&&historyReviews.threeLocks[game.date]?.kind==='lock'&&!marketData.pulse[block.dates.at(-1)]?.three)
    view.append(element('small','已锁定，等待三场全部完赛。'));
}
function showReview(){
  const game=gameAtSelection(),view=el('review-body'),pulse=marketData.pulse[game.date];
  view.querySelector('.history-plot')?.release();
  view.replaceChildren();
  if(brief.section!=='review')return;
  if(game.pending){
    view.append(element('p',deskEnglish?'The review will appear after full time.':'完赛后更新复盘和 K 线。'));
    return;
  }
  scoreboard(view,game);
  const nav=element('div',undefined,'review-tabs');nav.id='review-sections';nav.setAttribute('role','group');nav.setAttribute('aria-label','复盘内容');view.append(nav);
  options(nav.id,[['summary','状态'],['core','模型对账'],['events','事件与伤停']],brief.reviewTab,key=>{brief.reviewTab=key;showReview();el('review-sections').querySelector('[aria-pressed=true]').focus({preventScroll:true});});
  if(brief.reviewTab==='core'){reviewCore(view,game);return;}
  if(brief.reviewTab==='events'){
    eventTimeline(view,game);
    if(matchSheets[game.date])lineupBoard(view,game,matchSheets[game.date],true);
    return;
  }
  if(!pulse)return;
  if(pulse.single)for(const r of pulse.singleRecords??[pulse.single])comparison(view,r,'单场 · '+forecastKind(r.kind));
  else if(Number.isFinite(pulse.singleActual))note(view,'redadv 单场实测',pulse.singleActual.toFixed(1)+' 分 · 此场仅有实测');
  for(const record of pulse.earlierLocks??[]){
    if(Number.isFinite(record.actual))comparison(view,record,'提前 '+record.horizon+' 场的单场锁定');
    else note(view,'提前 '+record.horizon+' 场的单场锁定','预计 '+fmt(record.point)+' 分（'+record.window.map(fmt).join('–')+'），原锁定档案尚无对账值。');
  }
  if(!pulse.single&&Number.isFinite(pulse.singleActual))observedChart(view,brief.game,'single',true);
  if(pulse.three)for(const r of pulse.threeRecords??[pulse.three])comparison(view,r,'三场 · '+forecastKind(r.kind),r.start+' 至 '+game.date);
  else if(Number.isFinite(pulse.threeActual))note(view,'截至本场的三场实测',pulse.threeActual.toFixed(1)+' 分 · 此窗口仅有实测');
  styleAndCards(view,pulse,true);
  if(!pulse.styleLocks?.length)styleProfile(view,pulse.style);
  for(const [question,url] of matchDiscussions[game.date]??[])note(view,'比赛日球迷讨论',question,['原讨论 ↗',url]);
}
const clubs={'Leeds United':'利兹联','Hull City':'赫尔城','Coventry City':'考文垂','Sunderland':'桑德兰','AFC Bournemouth':'伯恩茅斯','Arsenal':'阿森纳','Aston Villa':'阿斯顿维拉','Brentford':'布伦特福德','Brighton & Hove Albion':'布莱顿','Chelsea':'切尔西','Crystal Palace':'水晶宫','Everton':'埃弗顿','Fulham':'富勒姆','Ipswich Town':'伊普斯维奇','Leicester City':'莱斯特城','Manchester City':'曼城','Manchester United':'曼联','Newcastle United':'纽卡斯尔联','Nottingham Forest':'诺丁汉森林','Southampton':'南安普顿','Tottenham Hotspur':'热刺','West Ham United':'西汉姆联','Wolverhampton Wanderers':'狼队'};
function club(game){return clubs[game.opp]??game.opp;}
const players={'Freddie Woodman':'伍德曼','Giorgi Mamardashvili':'马马尔达什维利','Mohamed Salah':'萨拉赫','Virgil van Dijk':'范戴克','Alexis Mac Allister':'麦卡利斯特','Trent Alexander-Arnold':'阿诺德','Ryan Gravenberch':'赫拉芬贝赫','Cody Gakpo':'加克波','Luis Díaz':'迪亚斯','Dominik Szoboszlai':'索博斯洛伊','Diogo Jota':'若塔','Ibrahima Konaté':'科纳特','Andrew Robertson':'罗伯逊','Curtis Jones':'琼斯','Darwin Nunez':'努涅斯','Joseph Gomez':'戈麦斯','Conor Bradley':'布拉德利','Konstantinos Tsimikas':'齐米卡斯','Wataru Endo':'远藤航','Harvey Elliott':'埃利奥特','Federico Chiesa':'基耶萨','Jarell Quansah':'宽萨','Jayden Danns':'丹斯','Alisson Becker':'阿利松','Caoimhín Kelleher':'凯莱赫','Vítezslav Jaroš':'雅罗什'};
const groups={team:['match_score','team_dominance'],player:['player_pass_share',...Object.keys(marketData.contracts).filter(h=>h.startsWith('player_')&&h!=='player_pass_share')],keeper:Object.keys(marketData.contracts).filter(h=>h.startsWith('goalkeeper_'))};
const brief={game:0,section:'preview',study:'core',group:'team',head:'match_score',reviewTab:'summary',question:0,questionPage:0};
function button(text,click){
  const b=element('button',text);b.type='button';b.onclick=click;return b;
}
function options(id,entries,current,pick){
  const group=el(id),focused=group.contains(document.activeElement);
  group.replaceChildren(...entries.map(([id,label])=>{
    const b=button(label,()=>pick(id));b.dataset.key=id;b.setAttribute('aria-pressed',String(id===current));return b;
  }));
  if(focused)group.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}
function paging(parent,page,count,change,subject){
  const row=element('div',undefined,'pagination'),prev=button('上一页',()=>change(page-1)),next=button('下一页',()=>change(page+1));
  prev.disabled=page===0;next.disabled=page>=count-1;
  prev.setAttribute('aria-label',subject+'上一页');next.setAttribute('aria-label',subject+'下一页');
  row.append(prev,element('small',(page+1)+' / '+count),next);parent.append(row);
}
const reportsEndpoint='https://mcp.redhalflab.com/cards/data/units/';
const loadedReports=new Map();
let latestReportDate=Object.keys(historyReviews.locks).sort().at(-1);
function lockLinkLabel(date){return date===latestReportDate?'reds 最新对账 ↗':'reds 本场对账 ↗';}
function lockedReportLink(date){
  return redsLink(date===latestReportDate?'recon':'recon/'+historyReviews.locks[date].id);
}
function redsLink(unit){return 'https://redhalflab.com/en/reds?show='+encodeURIComponent(unit)+'&lang='+(deskEnglish?'en':'zh');}
function archivePicker(open){
  el('fan-picker').hidden=!open;el('fan-detail').hidden=open;
  el('fan-browse').textContent=open?'返回图表':'选题';
  el('fan-browse').setAttribute('aria-expanded',String(open));
  if(open){renderFanList(true);el('fan-search').focus({preventScroll:true});}
}
function renderFanList(reset=false){
  if(reset)brief.questionPage=0;
  const query=el('fan-search').value.trim().toLowerCase();
  const results=fanReports.filter(r=>(r.title+' '+r.sub).toLowerCase().includes(query));
  const list=el('fan-list'),pages=el('fan-pages');
  list.replaceChildren();pages.replaceChildren();
  if(!results.length){list.textContent='没有找到相关问题';return;}
  const size=5;
  for(const r of results.slice(brief.questionPage*size,(brief.questionPage+1)*size)){
    const b=button(r.title,()=>{
      brief.question=fanReports.indexOf(r);archivePicker(false);renderArchive();el('fan-browse').focus({preventScroll:true});
    });
    b.setAttribute('aria-pressed',String(r===fanReports[brief.question]));list.append(b);
  }
  if(results.length>size)paging(pages,brief.questionPage,Math.ceil(results.length/size),p=>{brief.questionPage=p;renderFanList();},'问答');
}
function drawFanReport(report){
  el('fan-title').textContent=report.title;
  const evidence=el('fan-evidence');evidence.replaceChildren();
  const chart=report.blocks.find(b=>b.chart?.fn==='rcClaims');
  const claims=chart?.chart.args[0]??[];
  if(claims.length){
    const groups=new Map();
    for(const c of claims){
      const sep=c.label.indexOf('：');
      const group=c.group||(sep>0?c.label.slice(0,sep):'');
      const label=!c.group&&sep>0?c.label.slice(sep+1):c.label;
      if(!groups.has(group))groups.set(group,[]);
      groups.get(group).push({...c,label,group:null});
    }
    if(['question/6','question/12','question/15','question/22','question/23'].includes(report.id)){
      evidence.append(element('p',report.answer.text.split(/[。；]/)[0]+'。'));
    }
    for(const [group,rows] of groups){
      const common=group&&rows.length>1&&rows.every(c=>c.decided&&c.verdict===rows[0].verdict);
      if(group)evidence.append(element('h4',group+(common?' · 均'+rows[0].verdict:'')));
      const host=element('div');host.innerHTML=RedsCharts.rcClaims(rows);
      const figure=host.firstElementChild;
      // Keep the compact report legible. Full claims are available on focus or tap.
      figure.querySelectorAll('.rc-claims-bar,.rc-claims-sum,.rc-claim-body p,.dv-read').forEach(n=>n.remove());
      for(const [i,row] of [...figure.querySelectorAll('.rc-claim')].entries()){
        if(common)row.querySelector('.rc-chip').hidden=true;
        row.setAttribute('role','button');
        row.setAttribute('aria-expanded','false');
        const detail=element('small',rows[i].claim,'claim-text');detail.hidden=true;row.append(detail);
        const toggle=()=>{detail.hidden=!detail.hidden;row.setAttribute('aria-expanded',String(!detail.hidden));};
        row.onclick=toggle;
        row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}};
      }
      evidence.append(figure);
    }
  }else fanFacts(evidence,report);
  const refs=marketData.questions[brief.question]?.refs??[];
  el('fan-refs').replaceChildren(element('small',report.updated?'数据截至 '+report.updated:'2026 年归档'),sourceLink('reds 完整报告 ↗',redsLink(report.id)),
    ...refs.map(([date,url],i)=>sourceLink('讨论 '+(i+1)+' ↗',url)));
}
function renderArchive(){
  const cached=fanReports[brief.question];
  drawFanReport(loadedReports.get(cached.id)??cached);
  if(loadedReports.has(cached.id))return;
  fetch(reportsEndpoint+cached.id,{signal:AbortSignal.timeout(6000)}).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(report=>{
    if(report.id!==cached.id||report.status!=='ok'||!Array.isArray(report.blocks)||(report.updated&&!report.updated.startsWith('2026-')))return;
    loadedReports.set(cached.id,report);
    if(brief.section==='archive'&&fanReports[brief.question].id===report.id&&
      (report.updated!==cached.updated||JSON.stringify(report.blocks)!==JSON.stringify(cached.blocks)||report.answer.text!==cached.answer.text||report.title!==cached.title))drawFanReport(report);
  }).catch(()=>{}); // The bundled published report stays available offline.
}
function renderModel(){
  const core=brief.study==='core';
  el('model-fixture').textContent=gameAtSelection().date+' · '+club(gameAtSelection())+(gameAtSelection().pending?' · 赛前预测':' · 赛前回放');
  options('models',[['core','reds'],['pulse','redadv']],core?'core':'pulse',id=>{brief.study=id==='core'?'core':'single';renderModel();});
  options('model-groups',core?[['team','球队'],['player','球员'],['keeper','门将']]:[['single','单场状态'],['three','三场走向'],['desk','风格与纪律']],core?brief.group:brief.study,id=>{
    if(core){brief.group=id;brief.head=groups[id][0];}else brief.study=id;
    renderModel();
  });
  el('head-options').hidden=!core;
  if(core)options('head-options',groups[brief.group].map(h=>[h,marketData.contracts[h].title]),brief.head,h=>{brief.head=h;renderModel();});
  el('predictions').classList.toggle('player-mode',core&&brief.group!=='team');
  showForecast();showReview();
}
function renderSection(){
  options('sections',[['preview','赛前看点'],['review','赛后复盘'],['archive','球迷问答']],brief.section,key=>{brief.section=key;renderSection();});
  el('preview-panel').hidden=brief.section!=='preview';el('match-review').hidden=brief.section!=='review';el('fan-archive').hidden=brief.section!=='archive';
  if(brief.section==='archive')renderArchive();
  showReview();
}
function fixtureList(){
  const query=el('fixture-search').value.trim().toLowerCase(),list=el('fixtures');
  list.replaceChildren();
  matches.forEach((g,i)=>{
    if(![club(g),g.opp.toLowerCase(),g.date].some(field=>field.includes(query)))return;
    const b=button('',()=>chooseGame(i,true));b.dataset.index=i;b.setAttribute('aria-pressed',String(i===brief.game));
    b.append(element('time',g.date.slice(5).replace('-','/')),element('strong',club(g)),element('small',g.home?'主':'客'));list.append(b);
  });
  if(!list.childElementCount)list.append(element('small','没有找到这场比赛'));
}
function chooseGame(index,locate=false){
  brief.game=index;brief.section='preview';
  const g=gameAtSelection();
  const seasonGames=matches.filter(m=>m.season===g.season&&!m.pending),last=seasonGames.at(-1);
  document.querySelector('.intro small').textContent='英格兰超级联赛　/　';
  document.querySelector('.season').setAttribute('aria-label',g.season+' 赛季统计');
  document.querySelectorAll('.season dd').forEach((n,i)=>n.textContent=[seasonGames.length,last?.points??0,last?.rank??'—'][i]);
  document.querySelector('.season div:last-child dt').textContent=seasonGames.length===38?'最终排名':'当前排名';
  el('locate-fixture').disabled=Boolean(g.pending);
  el('fixture-date').textContent=g.pending?g.date+' · '+(g.kickoff*1000<=Date.now()?
    (deskEnglish?'Awaiting result':'等待赛果'):(deskEnglish?'Next league match':'下一场英超')):g.date+'　·　第 '+(seasonGames.indexOf(g)+1)+' 场';
  el('fixture-title').textContent=g.home?'利物浦 vs '+club(g):club(g)+' vs 利物浦';
  el('prev-game').disabled=!index;el('next-game').disabled=index===matches.length-1;
  const list=el('fixtures');
  for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.index)===index));
  const selected=list.querySelector('[aria-pressed="true"]');
  if(selected){
    const rect=selected.getBoundingClientRect(),bounds=list.getBoundingClientRect();
    if(rect.left<bounds.left)list.scrollLeft+=rect.left-bounds.left;
    else if(rect.right>bounds.right)list.scrollLeft+=rect.right-bounds.right;
    const dy=rect.top-bounds.top;
    if(dy<0||dy+selected.offsetHeight>list.clientHeight)list.scrollTop+=dy;
  }
  showBriefNews(index);renderModel();renderSection();
  if(locate)el('main').dispatchEvent(new Event('fixtureselected'));
}
function initFixtureBrief(){
  const chartChoices={period:[['match','逐场'],['five','5 分钟'],['fifteen','15 分钟'],['month','月 K'],['season','赛季 K']],pace:[['sustained','持续表现'],['result','赛果结算']]};
  for(const [id,entries] of Object.entries(chartChoices)){
    const input=el(id);
    function draw(){options(id+'-buttons',entries,input.value,v=>{input.value=v;draw();input.dispatchEvent(new Event('change'));});}
    draw();
  }
  el('fixture-search').oninput=fixtureList;
  for(const [id,step] of [['prev-game',-1],['next-game',1]])el(id).onclick=()=>{el('fixture-search').value='';fixtureList();chooseGame(brief.game+step,true);};
  el('fan-search').oninput=()=>renderFanList(true);
  el('fan-browse').onclick=()=>archivePicker(el('fan-picker').hidden);
  initSeasonPicker();fixtureList();chooseGame(matches.length-1);
}
