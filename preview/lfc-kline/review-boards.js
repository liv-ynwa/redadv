// Match sheets are independent of model labels. Join only unambiguous names or official IDs.
function matchRole(game,name){
  const sheet=matchSheets[game.date]?.lfc;
  if(!sheet||sheet.starters||name==='利物浦')return '';
  const id=officialPlayers[name],same=p=>p[0]===name||(id!=null&&p[4]===id);
  if(sheet.xi.some(same))return '首发';
  const bench=sheet.bench.find(same);
  if(bench)return bench[3]?'替补登场':'替补名单';
  return id!=null?'未入名单':'';
}
function lineupBoard(view,game,sheet,review=false){
  const board=element('section',undefined,'sheet-board'),sides=element('div',undefined,'sheet-teams');
  const header=element('header'),body=element('div');
  const summary=!!sheet.lfc.starters;
  if(summary)header.append(element('h4',deskEnglish?'Squad by position':'位置分布'));
  else header.append(element('h4','官方比赛名单'),sourceLink('英超 ↗','https://www.premierleague.com/match/'+sheet.officialId));
  board.append(header);
  if(!summary&&game.date!==sheet.date)board.append(element('small','英超官方比赛日期 '+sheet.date));
  board.append(sides,body);view.append(board);
  let side='lfc',tab='xi';
  function draw(){
    const raw=sheet[side];
    const slots=counts=>Object.entries(counts).flatMap(([pos,n])=>Array.from({length:n},(_,i)=>[
      (deskEnglish?({G:'Goalkeeper',D:'Defender',M:'Midfielder',F:'Forward'}[pos]||'Player'):
        ({G:'门将',D:'后卫',M:'中场',F:'前锋'}[pos]||'球员'))+' '+(i+1),pos==='?'?'–':pos,pos==='?'?null:pos]));
    const team=summary?{xi:slots(raw.starters),bench:slots(raw.reserves)}:raw,tabs=element('div',undefined,'sheet-tabs');
    for(const b of sides.children)b.setAttribute('aria-pressed',String(b.dataset.side===side));
    body.replaceChildren(tabs);
    for(const [key,title] of [['xi','首发'],['bench','替补']]){
      const b=button(title+' '+team[key].length,()=>{tab=key;draw();tabsFocus();});
      b.dataset.tab=key;b.setAttribute('aria-pressed',String(key===tab));tabs.append(b);
    }
    function tabsFocus(){body.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});}
    if(summary)tabs.append(element('strong',deskEnglish?'Anonymous slots':'匿名位置'));
    if(team.shape)tabs.append(element('strong',team.shape));
    const list=element('div',undefined,'sheet-list');
    const positions={G:'门将',D:'后卫',M:'中场',F:'前锋'};
    for(const pos of ['G','D','M','F',null]){
      const members=team[tab].filter(p=>(p[2]??null)===pos);
      if(!members.length)continue;
      const band=element('section',undefined,'sheet-band');
      band.append(element('h5',positions[pos]??'位置未列'));
      for(const [name,shirt,,entered] of members){
        const row=element('div',undefined,'kit-player');
        row.append(element('span',shirt??'—','kit-number'),element('b',personName(name)));
        if(review&&tab==='bench'&&entered)row.append(element('small','登场'));
        band.append(row);
      }
      list.append(band);
    }
    body.append(list);
  }
  for(const [key,title] of [['lfc','利物浦'],['opp',club(game)]]){
    const b=button(title,()=>{side=key;draw();});b.dataset.side=key;sides.append(b);
  }
  draw();
}
function coreComparisonBoard(view,game,head,records){
  const contract=marketData.contracts[head];
  const rows=Object.entries(records).map(([name,[prediction,outcome,observed]])=>{
    const category=prediction.match(/^(.*)（([\d.]+)%）$/);
    const role=matchRole(game,name);
    let status=outcome;
    if(outcome==='未出场或缺出场记录'&&role)status=role==='首发'||role==='替补登场'?'模型缺实测':'无本项实测';
    return {name:personName(name),key:name,note:[role,status].filter(Boolean).join(' · '),
      pred:category?Number(category[2]):parseFloat(prediction),act:observed==null?null:parseFloat(observed),
      category:category?.[1],prediction,observed,status,role};
  });
  const categorical=rows.some(r=>r.category),unit=categorical||contract.kind==='ratio'?'%':contract.unit;
  rows.sort((a,b)=>Number(b.role==='首发')-Number(a.role==='首发')||b.pred-a.pred);
  const values=rows.flatMap(r=>r.act==null?[r.pred]:[r.pred,r.act]);
  const min=Math.min(0,...values),max=unit==='%'?100:Math.max(0,...values);
  const fraction=v=>(max===min?50:100*(v-min)/(max-min))+'%';
  const board=element('section',undefined,'model-board');
  const legend=element('div',undefined,'model-key');
  legend.append(element('span',categorical?'赛前类别概率':'赛前预测','pred-key'));
  if(rows.some(r=>r.act!=null))legend.append(element('span','赛后实测','act-key'));
  board.append(legend);
  const chart=element('div');
  // REDS supplies the paired marks and per-player controls. Extend its scale below zero for goalkeeper values.
  chart.innerHTML=RedsCharts.rcDumbbell({groups:[{title:'',rows:rows.map((r,i)=>({...r,key:String(i),pending:r.status}))}],
    max:Math.max(max,1),unit,fmt:v=>String(Number(v.toFixed(2))),hint:''});
  const axis=chart.querySelector('.rc-axis');
  axis.replaceChildren(...[min,(min+max)/2,max].map(v=>element('span',String(Number(v.toFixed(2))))));
  chart.querySelector('.rc-head').lastElementChild.textContent=unit;
  chart.querySelector('figcaption')?.remove();
  const read=element('output',undefined,'model-read');read.hidden=true;
  const buttons=[...chart.querySelectorAll('.rc-row')];
  for(const [i,b] of buttons.entries()){
    const r=rows[i],track=b.querySelector('.rc-track'),val=b.querySelector('.rc-val');
    track.style.setProperty('--zero',fraction(0));
    track.querySelector('.rc-pred').style.left=fraction(r.pred);
    if(r.act!=null){
      track.querySelector('.rc-act').style.left=fraction(r.act);
      const line=track.querySelector('.rc-link');
      line.style.left=fraction(Math.min(r.pred,r.act));
      line.style.width=(max===min?0:100*Math.abs(r.act-r.pred)/(max-min))+'%';
    }
    val.replaceChildren(element('b',categorical?r.pred+'%':String(r.pred)));
    if(r.act!=null)val.append(element('small',String(r.act)));
    if(r.category)b.querySelector('.rc-name').append(element('small',r.category));
    const detail=[r.name,r.role,'赛前 '+r.prediction,r.observed==null?'':'实测 '+r.observed,r.status].filter(Boolean).join(' · ');
    b.setAttribute('aria-label',detail);b.setAttribute('aria-pressed','false');
    b.onclick=()=>{
      const active=b.getAttribute('aria-pressed')!=='true';
      for(const x of buttons)x.setAttribute('aria-pressed',String(active&&x===b));
      read.hidden=!active;read.textContent=active?detail:'';
    };
  }
  board.append(chart,read);view.append(board);
}
function styleTokens(labels){
  const tags=element('div',undefined,'style-tokens');
  for(const label of labels.split('、')){
    const token=element('span'),match=label.match(/^(.*)(多|少)$/);
    if(match)token.append(element('i',match[2]==='多'?'↑':'↓'),element('b',match[1]));
    else token.textContent=label;
    token.title=label;token.setAttribute('aria-label',label);tags.append(token);
  }
  return tags;
}
function probabilityBar(value){
  const rail=element('span',undefined,'prob-track'),bar=element('i');
  bar.style.width=100*value+'%';rail.append(bar);rail.setAttribute('aria-hidden','true');return rail;
}
function styleLockBoard(view,items,review){
  const board=element('section',undefined,'style-lock-board');
  board.append(element('h4','比赛风格'));
  const groups=new Map();
  for(const r of items){if(!groups.has(r.label))groups.set(r.label,[]);groups.get(r.label).push(r);}
  for(const [label,locks] of groups){
    board.append(element('small','赛前预测'),styleTokens(label));
    for(const r of [...locks].sort((a,b)=>b.horizon-a.horizon)){
      const row=element('div',undefined,'lock-meter');
      row.append(element('span','提前 '+r.horizon+' 场'),probabilityBar(r.confidence),element('b',Math.round(r.confidence*100)+'%'));
      row.title=r.locked_at;board.append(row);
      if(review&&groups.size>1&&r.hit!=null)row.append(element('small',r.hit?'命中':'未命中'));
    }
  }
  if(review){
    const actual=items.find(r=>r.actual!=null)?.actual;
    const outcome=element('section',undefined,'actual-style');
    outcome.append(element('small','赛后实测'));
    if(actual)outcome.append(styleTokens(actual));
    else outcome.append(element('span','等待风格实测'));
    const settled=items.filter(r=>typeof r.hit==='boolean');
    if(settled.length)outcome.append(element('b',settled.filter(r=>r.hit).length+' / '+settled.length+' 次锁定命中'));
    board.append(outcome);
  }
  view.append(board);
}
function disciplineBoard(view,card,review){
  const board=element('section',undefined,'discipline-board'),head=element('header');
  head.append(element('h4','纪律'),element('small',card.locked_at?'赛前锁定':card.preview?'赛前预测':'历史回放'));board.append(head);
  const f=card.forecast,a=card.actual;
  if(Number.isFinite(f.yellow_count)){
    const pair=element('div',undefined,'booking-pair');
    for(const [label,value] of [['预计黄牌',fmt(f.yellow_count)],...(review?[[card.band?(deskEnglish?'Booking range':'黄牌区间'):'实际黄牌',card.band??a?.yellow_count??'待核对']]:[])]){
      const cell=element('div');cell.append(element('small',label),element('strong',String(value)));pair.append(cell);
    }
    board.append(pair);
  }
  for(const [key,label,hit,yes,no] of [['red','红牌',a?.red,'有红牌','无红牌'],['yellow_zero','零黄牌',a?.yellow_zero,'零黄牌','有黄牌']]){
    if(!Number.isFinite(f[key]))continue;
    const line=element('div',undefined,'discipline-line'),caption=element('div');
    caption.append(element('span',label+'概率'),element('b',Math.round(f[key]*100)+'%'));
    if(review&&a)caption.append(element('small',hit==null?'待核对':hit?yes:no));
    line.append(caption,probabilityBar(f[key]));board.append(line);
  }
  view.append(board);
}
