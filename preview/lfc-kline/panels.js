// Historical match panels. Input values come from the selected fixture's archived record.
const transferPeople={'Bobby Clark':'鲍比·克拉克','Harvey Davies':'哈维·戴维斯','Joel Matip':'马蒂普','Tyler Morton':'莫顿','Adrián San Miguel':'阿德里安','Thiago Alcántara':'蒂亚戈','Fábio Carvalho':'法比奥·卡瓦略','Rhys Williams':'里斯·威廉斯','Sepp van den Berg':'范登贝尔赫','Giorgi Mamardashvili':'马马尔达什维利','Ben Gannon-Doak':'本·多克','Marcelo Pitaluga':'皮塔卢加','Stefan Bajcetic':'巴伊切蒂奇'};
const injuryNames={'B. Clark':'鲍比·克拉克','C. Jones':'琼斯','F. Chiesa':'基耶萨','H. Elliott':'埃利奥特',Alisson:'阿利松','C. Bradley':'布拉德利','T. Alexander-Arnold':'阿诺德','I. Konate':'科纳特','K. Tsimikas':'齐米卡斯','A. Mac Allister':'麦卡利斯特','D. Szoboszlai':'索博斯洛伊','J. Gomez':'戈麦斯','D. Nunez':'努涅斯','C. Gakpo':'加克波','T. Morton':'莫顿'};
const transferClubs={'Liverpool U21':'利物浦 U21',Liverpool:'利物浦','Without Club':'自由身',Retired:'退役','Real Betis':'皇家贝蒂斯','Morecambe FC':'莫克姆',Valencia:'瓦伦西亚',Juventus:'尤文图斯',Middlesbrough:'米德尔斯堡','Livingston FC':'利文斯顿',Salzburg:'萨尔茨堡',Fluminense:'弗鲁米嫩塞','UD Las Palmas':'拉斯帕尔马斯'};
function personName(name){return players[name]??injuryNames[name]??transferPeople[name]??name;}
function transferBoard(view,rows){
  const board=element('section',undefined,'transfer-board');
  const heading=element('header');heading.append(element('h4','近期转会登记'),element('small',rows.reduce((n,r)=>n+(r.length===3?r[2]:1),0)+' 笔'));
  const filters=element('div',undefined,'flow-filters'),list=element('div');
  filters.setAttribute('role','group');filters.setAttribute('aria-label','转会方向');
  board.append(heading,filters,list);view.append(board);
  const direction=([,key,from,to])=>({internal:'队内',in:'转入',out:'转出'}[key])||([from,to].includes('Liverpool U21')?'队内':to==='Liverpool'?'转入':'转出');
  function draw(filter){
    const picked=rows.filter(r=>filter==='全部'||direction(r)===filter).slice().reverse();
    list.replaceChildren();
    for(const b of filters.children)b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
    for(const [date,name,from,to] of picked){
      const dir=direction([date,name,from,to]),row=element('div',undefined,'flow-row'),label=element('div');
      const team=t=>clubs[t]??transferClubs[t]??t;
      if(to==null) label.append(element('b',deskEnglish?from+' registrations':from+' 笔登记'));
      else label.append(element('b',personName(name)),element('small',team(from)+' → '+team(to)));
      row.append(element('time',date.slice(5)),element('span',dir,dir==='转出'?'flow-out':'flow-in'),label);list.append(row);
    }
  }
  for(const f of ['全部','转入','转出','队内']){
    if(f!=='全部'&&!rows.some(r=>direction(r)===f))continue;
    const b=button(f,()=>draw(f));b.dataset.filter=f;filters.append(b);
  }
  draw('全部');
}
const fmt=n=>Number(n.toFixed(1));
function intervalRail(r,review){
  const rail=element('div',undefined,'range-rail');
  rail.setAttribute('role','img');
  rail.setAttribute('aria-label','预测 '+r.point+' 分，区间 '+r.window.join(' 至 ')+(review?'，实测 '+r.actual+' 分':''));
  const band=element('i',undefined,'range-band');band.style.left=r.window[0]+'%';band.style.width=(r.window[1]-r.window[0])+'%';
  const forecast=element('i',undefined,'range-point');forecast.style.left=r.point+'%';rail.append(band,forecast);
  if(review){const actual=element('i',undefined,'range-actual');actual.style.left=r.actual+'%';rail.append(actual);}
  return rail;
}
function comparison(view,r,title,dates){
  const box=element('section',undefined,'review-comparison'),header=element('header'),[lo,hi]=r.window;
  const delta=r.actual>hi?r.actual-hi:r.actual<lo?lo-r.actual:0;
  const verdict=delta?(r.actual>hi?'高出上限 ':'低于下限 ')+delta.toFixed(1):'落在区间内';
  header.append(element('h4',title),element('span',verdict,delta?'outside':'inside'));box.append(header);
  const labels=element('div',undefined,'range-labels');
  labels.append(element('span','预计 '+fmt(r.point)+' · '+fmt(lo)+'–'+fmt(hi)),element('b','实测 '+fmt(r.actual)));
  box.append(labels,intervalRail(r,true));if(dates)box.append(element('small',dates));view.append(box);
}
function formPanel(view,index,block,r){
  const scope=block?'three':'single',panel=element('section',undefined,'form-panel');
  const stats=element('div',undefined,'form-numbers'),summary=element('div'),interval=element('div');
  summary.append(element('small',block?'未来三场平均状态':'本场状态预测'),element('strong',fmt(r.point)+' 分'));
  interval.append(element('small','预测区间'),element('b',r.window.map(fmt).join('–')+' 分'),intervalRail(r,false));
  const confidence=element('div');confidence.append(element('small','落入区间的概率'),element('b',Number.isFinite(r.confidence)?Math.round(r.confidence*100)+'%':'未提供'));
  stats.append(summary,interval,confidence);panel.append(stats);
  const dates=block?block.dates:[matches[index].date];
  panel.append(element('small',dates.join('　/　'),'fixture-run'));
  view.append(panel);
  observedChart(panel,index,scope,false,r,dates.at(-1));
}
function observedChart(view,index,scope,includeCurrent,forecast,endDate){
  const game=matches[index], end=index+(includeCurrent?1:0);
  const prior=matches.slice(Math.max(0,end-8),end).filter(g=>g.season===game.season);
  const values=prior.map(g=>marketData.pulse[g.date]?.[scope+'Actual']??null);
  if(!forecast&&!values.some(Number.isFinite))return;
  const labels=prior.map(g=>g.date),series=[{
    name:'实测',type:'line',data:values,symbolSize:6,itemStyle:{color:'#157971'},areaStyle:{color:'rgba(21,121,113,.12)'}
  }];
  if(forecast){
    const i=labels.length, prediction=Array(i).fill(null);
    if(i)prediction[i-1]=values[i-1];
    prediction.push(forecast.point);labels.push(endDate);
    series.push({name:'预测',type:'line',data:prediction,symbol:'diamond',symbolSize:9,lineStyle:{type:'dashed'},itemStyle:{color:'#982440'},
      markLine:{silent:true,symbol:'none',label:{show:false},lineStyle:{color:'#982440',width:3,type:'solid'},data:[[{coord:[i,forecast.window[0]]},{coord:[i,forecast.window[1]]}]]}});
  }
  const title=(scope==='three'?'三场平均状态':'单场状态')+(forecast?' · 近期实测与本次预测':' · 近期实测');
  view.append(element('h4',title));
  const graph=element('div',undefined,'history-plot');view.append(graph);
  const chart=echarts.init(graph,null,{renderer:'svg'});
  chart.setOption({animation:false,grid:{left:32,right:32,top:10,bottom:25},tooltip:{trigger:'axis',confine:true,formatter:items=>{
    const i=items[0]?.dataIndex;if(i==null)return '';
    return i===prior.length&&forecast?'预测 '+fmt(forecast.point)+' 分（'+forecast.window.map(fmt).join('–')+'）':club(prior[i])+' · '+(values[i]==null?'无实测':'实测 '+fmt(values[i])+' 分');
  }},xAxis:{type:'category',data:labels.map(d=>d.slice(5)),axisTick:{show:false},axisLabel:{fontSize:10,hideOverlap:true}},
    yAxis:{type:'value',min:0,max:100,interval:50,axisLabel:{fontSize:10},splitLine:{lineStyle:{color:'#e9e4df'}}},series});
  const observer=new ResizeObserver(()=>chart.resize());observer.observe(graph);
  graph.release=()=>{observer.disconnect();chart.dispose();};
  graph.setAttribute('role','img');graph.setAttribute('aria-label',title+' '+values.map((v,i)=>labels[i]+' '+(v==null?'无记录':fmt(v))).join('，')+(forecast?'；预测 '+fmt(forecast.point):''));
}
function playerPanel(view,game,head){
  const contract=marketData.contracts[head],fixture=marketData.core[game.date],records=fixture[head]??{};
  const rows=Object.entries(records).map(([name,[display]])=>{
    const classification=display.match(/^(.*)（([\d.]+)%）$/);
    return {name,display,value:classification?Number(classification[2]):parseFloat(display),category:classification?.[1]};
  });
  const header=element('header',undefined,'ranking-title');header.append(element('h3',contract.title),element('small',contract.condition+' · '+rows.length+' 人有记录'));view.append(header);
  if(rows.length){
    const categorical=Boolean(rows[0].category),groups=new Map();
    for(const row of rows){const k=row.category??'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row);}
    const percent=categorical||contract.kind==='ratio';
    const max=percent?100:Math.max(...rows.map(r=>Math.abs(r.value)),0.01);
    const signed=rows.some(r=>r.value<0);
    for(const [category,items] of groups){
      if(category)view.append(element('h4',category+' · 类别概率','ranking-group'));
      items.sort((a,b)=>b.value-a.value);
      const section=element('div',undefined,'player-ranking');
      if(!signed){
        section.innerHTML=RedsCharts.dvRanked(items.map(r=>({label:personName(r.name),value:percent?r.value/100:r.value})),{probability:percent,unit:contract.unit});
        const read=element('output',undefined,'ranking-read');read.hidden=true;
        [...section.querySelectorAll('.dv-rank')].forEach((btn,i)=>{
          const row=items[i],label=category?row.value+'%':row.display;
          btn.querySelector('.dv-rank-lab b').textContent=label;
          // One common scale for the entire fixture, including zero and rounded source values.
          btn.querySelector('.dv-rank-track i').style.width=(row.value/max*100)+'%';
          btn.onclick=()=>{
            for(const b of section.querySelectorAll('.dv-rank'))b.setAttribute('aria-pressed',String(b===btn));
            read.hidden=false;read.textContent=personName(row.name)+' · '+contract.title+'　'+row.display+'　'+(category?'同类':'有记录球员中')+'第 '+(items.findIndex(item=>item.value===row.value)+1)+' / '+items.length;
          };
        });
        section.append(read);view.append(section);continue;
      }
      for(const row of items){
        const line=element('div',undefined,'ranking-row'),track=element('span',undefined,'ranking-track'),bar=element('i');
        const width=Math.abs(row.value)/max*(signed?50:100);
        track.classList.toggle('signed',signed);bar.style.width=width+'%';
        bar.style.left=(signed?(row.value<0?50-width:50):0)+'%';
        if(row.value<0)bar.className='negative';
        track.append(bar);line.append(element('span',personName(row.name)),track,element('b',category?row.value+'%':row.display));section.append(line);
      }
      view.append(section);
    }
  }

}
function scoreboard(view,g){
  const board=element('div',undefined,'ft-board');
  const left=g.home?'利物浦':club(g),right=g.home?club(g):'利物浦';
  board.append(element('small','全场结束'),element('span',left),element('strong',(g.home?g.score:[...g.score].reverse()).join(' : ')),element('span',right));view.append(board);
}
function eventTimeline(view,g){
  if(g.periods){
    const section=element('section',undefined,'event-timeline');
    section.append(element('h4',deskEnglish?'Match events by half':'半场事件汇总'),
      element('small',deskEnglish?'Both teams combined':'双方合计'));
    g.periods.forEach(([goals,cards],i)=>{
      for(const [kind,label,count] of [['goal',deskEnglish?'Goals':'进球',g.missingGoals?null:goals],
        ['Yellow',deskEnglish?'Cards':'出牌',cards]]){
        const row=element('div',undefined,'event-row');
        row.append(element('time',deskEnglish?(i?'2H':'1H'):(i?'下半场':'上半场')),
          element('i',undefined,'event-marker '+kind),element('span',label),element('small',String(count??'—')));
        section.append(row);
      }
    });
    view.append(section);
    if(g.absenceCount){
      const summary=element('section',undefined,'injury-list');
      summary.append(element('h4',deskEnglish?'Absences':'伤停汇总'),element('b',String(g.absenceCount)));
      view.append(summary);
    }
    return;
  }
  const events=[];
  let gf=0,ga=0;
  for(const [minute,extra,ours] of g.goals){
    if(ours)gf++;else ga++;
    events.push({minute,extra,team:ours?'利物浦':club(g),type:'goal',text:'进球 · '+(g.home?[gf,ga]:[ga,gf]).join('–')});
  }
  for(const [minute,extra,ours,type,name,,after] of g.cards)events.push({minute,extra,after,team:ours?'利物浦':club(g),type,text:personName(name)});
  events.sort((a,b)=>Number(!!a.after)-Number(!!b.after)||a.minute-b.minute||(a.extra||0)-(b.extra||0));
  const section=element('section',undefined,'event-timeline');section.append(element('h4','比赛事件'),element('small',g.missingGoals?(deskEnglish?'Goal times unavailable':'进球时间缺测'):g.goals.length+' 粒进球 · '+g.cards.length+' 条出牌记录'));
  for(const e of events){
    const row=element('div',undefined,'event-row'),marker=element('i',undefined,'event-marker '+e.type);
    const kind={Yellow:'黄牌',Red:'红牌',YellowRed:'两黄变红',goal:'进球'}[e.type];marker.setAttribute('aria-label',kind);marker.setAttribute('role','img');marker.title=kind;
    row.append(element('time',e.after?'终场后':e.minute+(e.extra?'+'+e.extra:'')+'′'),marker,element('span',e.text),element('small',e.team));section.append(row);
  }
  if(!events.length)section.append(element('small','本场未记录进球或红黄牌。'));view.append(section);
  if(g.injuries.length){
    const section=element('section',undefined,'injury-list');section.append(element('h4','伤停档案'));
    for(const [name,reason] of g.injuries){const row=element('div');row.append(element('b',personName(name)),element('span',absenceReasons[reason]??reason));section.append(row);}
    view.append(section);
  }
}
function reviewCore(view,game){
  const head=brief.head,contract=marketData.contracts[head],rows=marketData.core[game.date]?.[head];
  const heading=element('header',undefined,'review-core-head');heading.append(element('small','reds · 赛后对账'),element('h4',contract.title));
  const jump=button('切换项目 ↗',()=>{brief.study='core';renderModel();el('head-options').querySelector('[aria-pressed=true]')?.focus();});
  heading.append(jump);view.append(heading);
  const lock=historyReviews.locks[game.date];
  if(lock)view.append(element('small','赛前锁定 '+lock.at.slice(0,16).replace('T',' ')+' UTC · 对账 '+lock.checked.slice(0,10)),sourceLink(lockLinkLabel(game.date),lockedReportLink(game.date)));
  if(lock?.status==='partial')view.append(element('small',deskEnglish?'Some results are still pending.':'部分项目仍待对账。'));
  if(!rows){
    view.append(element('p',deskEnglish?'No REDS review is available for this fixture and metric.':'这场比赛暂无该项目的 REDS 对账。'));
    return;
  }
  if(head==='match_score'){
    const card=element('div',undefined,'score-check'),[prediction,actual]=rows['利物浦'];
    for(const [label,value] of [['赛前最可能',prediction],['终场',actual]]){
      const cell=element('div');cell.append(element('small',label),element('strong',value));card.append(cell);
    }
    view.append(card,element('small','利物浦进球在前'));return;
  }
  coreComparisonBoard(view,game,head,rows);
}
function styleProfile(view,style){
  if(!style)return;
  const panel=element('section',undefined,'style-profile');panel.append(element('h4','redadv 赛后风格'));
  const grid=element('div');
  for(const label of style.split('、')){
    const name=label.slice(0,-1),up=label.endsWith('多'),row=element('span');
    row.append(element('b',up?'↑':'↓'),element('span',name+'偏'+(up?'多':'少')));grid.append(row);
  }
  panel.append(grid);view.append(panel);
}
function upcomingWindow(view,index){
  const block=element('section',undefined,'horizon-strip');block.append(element('h4','三场预测窗口'));
  const strip=element('div');
  for(let i=0;i<3;i++){
    const g=matches[index+i]?.season===matches[index].season?matches[index+i]:null,cell=element('div',undefined,g?'available':'unavailable');
    cell.append(element('small',g?g.date.slice(5):'—'),element('b',g?club(g):'无已赛记录'));strip.append(cell);
  }
  block.append(strip);view.append(block);
}
function styleAndCards(view,pulse,review){
  const styles=pulse?.styleLocks??[],card=pulse?.cardReview;
  if(styles.length)styleLockBoard(view,styles,review);
  if(card)disciplineBoard(view,card,review);
  return Boolean(styles.length||card);
}
function stylePreview(view,index){
  const group=element('div',undefined,'desk-sources');
  for(const [label,desc,path] of [['比赛风格','球队风格','match-style'],['纪律','红黄牌','discipline'],['关注球员','球员预测','players-to-watch'],['门将','扑救与禁区处理','goalkeepers']]){
    const row=sourceLink('','https://mcp.redhalflab.com/cards/'+path+'?lang='+(deskEnglish?'en':'zh'));
    row.append(element('strong',label),element('small',desc+' ↗'));group.append(row);
  }
  const pulse=marketData.pulse[matches[index].date];
  styleAndCards(view,pulse,false);
  const past=matches.slice(Math.max(0,index-5),index).filter(g=>g.season===matches[index].season&&marketData.pulse[g.date]);
  if(past.length){
    const history=element('section',undefined,'discipline-history');history.append(element('h4','近 '+past.length+' 场 · 风格与纪律'));
    for(const g of past){
      const {discipline,bookingBand,style}=marketData.pulse[g.date],row=element('div',undefined,'discipline-row');
      const id=element('div');id.append(element('small',g.date.slice(5)),element('b',club(g)));
      const markers=element('div',undefined,'discipline-marks');
      if(bookingBand)markers.append(element('i',undefined,'event-marker Yellow'),element('small',bookingBand+(deskEnglish?' cards':' 张牌')));
      if(discipline){
        for(const [type,n] of [['Yellow',discipline.yellow],['Red',discipline.red]])for(let j=0;j<n;j++)markers.append(element('i',undefined,'event-marker '+type));
        markers.append(element('small',discipline.yellow+' 黄 · '+discipline.red+' 红'));
      }
      row.append(id,element('span',style??''),markers);history.append(row);
    }
    view.append(history);
  }
  view.append(group);
}
function fanFacts(view,report){
  // Factual cards come from the published answers. Keep the research result if wording changes.
  const box=element('section',undefined,'fact-card'),text=report.answer.text;
  box.append(element('small',report.id==='question/27'?'样本外检验':'历史记录'));
  let compared=false;
  if(report.id==='question/24'){
    for(const part of text.split('；')){
      const pair=part.match(/(\d+) 个赛季|([0-9]+) 个已结束的赛季/g);
      if(pair?.length!==2)continue;
      const [total,count]=pair.map(s=>parseInt(s,10));
      const row=element('div',undefined,'fact-row'),dots=element('span',undefined,'fact-dots');
      for(let i=0;i<total;i++)dots.append(element('i',undefined,i<count?'on':''));
      row.append(element('b',part.includes('新增伤病')?'新增伤病更多':'场均积分更低'),element('small',count+' / '+total+' 个赛季'),dots);box.append(row);compared=true;
    }
    if(compared)box.append(element('small','3–5 月与赛季前段相比，积分仅统计克洛普时期。'));
  }
  if(report.id==='question/25'&&text.includes('4 任')&&text.includes('只有')){
    const row=element('div',undefined,'fact-row'),dots=element('span',undefined,'fact-dots');
    row.append(element('b','新帅上任前五场不败'),element('small','1 / 4 任'));
    for(let i=0;i<4;i++)dots.append(element('i',undefined,i===0?'on':''));
    row.append(dots,element('small','伊劳拉 · 2012 年以来'));box.append(row);compared=true;
  }
  if(!compared)box.append(element('strong',text));
  if(report.id==='question/27'){
    const archive=marketData.questions[26].answer;
    const values=archive.match(/预测误差是 ([\d.]+)；不知道时 ([\d.]+)，按往季平均猜 ([\d.]+)/);
    if(values){box.append(element('h4','其余轮次场均积分的预测误差'));
      for(const [i,label] of ['用前五轮积分','不用前五轮积分','按往季平均'].entries()){
        const row=element('div',undefined,'error-row'),track=element('span'),bar=element('i');
        bar.style.width=(Number(values[i+1])/Math.max(...values.slice(1).map(Number))*100)+'%';track.append(bar);
        row.append(element('small',label),track,element('b',values[i+1]));box.append(row);
      }box.append(element('small','8 个赛季 · 误差越低越好'));
    }
  }
  view.append(box);
}
