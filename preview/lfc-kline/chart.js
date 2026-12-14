const el=id=>document.getElementById(id);
const deskEnglish=document.documentElement?.lang==='en';
const color=v=>v>=0?'#ac263e':'#167c77';
const line=(x,y,X,Y,stroke)=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${stroke}"/>`;
const label=(x,y,t)=>`<text x="${x}" y="${y}">${t}</text>`;
let omitted="";
const clocks=typeof tails==="undefined"?[]:Object.keys(tails).map(Number).sort((a,b)=>a-b);
function pointMargin(t,gd){
  const distribution=tails[clocks.findLast(k=>k<=t)];
  return distribution.reduce((n,[delta,count])=>n+count*(gd+delta>0?3:gd+delta===0?1:0),0)/114-baseline;
}
function rebuild(source=typeof historyFixtures==="undefined"?matches:historyFixtures,openingValue=0){
if(typeof publishedDesk!=='undefined')return;
let last=openingValue;
for(const m of source){
  if(!m.fields){m.path=null;continue;}
  m.shots.forEach((shot,i)=>shot[6]=m.shotDetails[i]);

  const attempts=m.shots.filter(s=>s[2]).length;
  m.completeShots=m.verifiedShotMap ?? (m.fields.shots?.[0]===attempts && m.fields.shots?.[1]===m.shots.length-attempts);
  const chanceCovered=m.completeShots&&m.shots.every(s=>Number.isFinite(s[6][0]));
  const shots=m.completeShots?m.shots:[];
  const events=[...shots,...m.goals,...m.cards.filter(e=>!e[6]),...(m.corners||[]),[45,m.added[0]],[90,m.added[1]]];
  const momentum=new Map(m.momentum.filter(([minute,v])=>Number.isInteger(minute)&&minute>=1&&minute<=90&&Number.isFinite(v)));
  // A clock and a score alone cannot establish intraday highs or lows.
  const limited=!m.completeShots&&momentum.size!==90;
  m.eventOnly=limited&&!m.intervals;
  m.sparse=limited&&!!m.intervals;
  m.sampled=!!m.frames?.length;
  if(!m.completeShots||momentum.size!==90||!chanceCovered){
    const gaps=new Set((m.coverageNote||'').split('、').filter(Boolean));
    if(!m.completeShots)gaps.add('分钟射门');
    else if(!chanceCovered)gaps.add('射门 xG');
    if(momentum.size!==90)gaps.add('分钟攻势');
    m.coverageNote=[...gaps].join('、');
  }
  const added=Math.max(0,...events.filter(e=>e[0]===45).map(e=>e[1]));
  const tick=e=>e[0]+e[1]+(e[0]>45?added:0);
  const end=1+Math.max(90+added,...events.map(tick));
  m.halfEnd=45+added;
  m.open=last;
  const accumulated=[0,0,0,0,0];
  const accumulatedParts={};
  const frames=new Map(m.frames||[]);
  const latest={};
  let setPlays=0;
  let filteredAttack=0, chanceEvidence=0;
  m.path=Array.from({length:end+1},(_,i)=>{
    const goals=m.goals.filter(e=>tick(e)<=i);
    const gf=goals.filter(e=>e[2]).length,ga=goals.length-gf;
    const inWindow=e=>tick(e)<=i && tick(e)>Math.max(i-5,i>m.halfEnd?m.halfEnd:-1);
    const seenShots=shots.filter(e=>tick(e)<=i);
    const cards=m.cards.filter(e=>e[5]&&tick(e)<=i);
    const reds=cards.filter(e=>e[3]==="Red"||e[3]==="YellowRed");
    const men=[11-reds.filter(e=>e[2]).length,11-reds.filter(e=>!e[2]).length];
    const yellow=cards.filter(e=>e[3]==="Yellow"&&inWindow(e)).reduce((net,e)=>net+(e[2]?-1:1),0);
    const clock=i<=45?i:i>m.halfEnd?i-added:null;
    const attack=momentum.get(clock);
    const frame=frames.get(clock);
    if(frame)Object.assign(latest,frame);
    const corners=(m.corners||[]).filter(e=>tick(e)===i);
    const subs=(m.subs||[]).filter(e=>tick(e)===i);
    // Historical signed movement at corner minutes, checked on two later
    // seasons. Never add this proxy on top of measured pressure.
    const cornerSide=Math.sign(corners.reduce((net,e)=>net+(e[2]?1:-1),0));
    if(!Number.isFinite(attack)&&!m.cornerConflict)setPlays+=cornerSide*0.024680449470711612;
    const regularMinute=i<=m.halfEnd?Math.min(i,45):Math.min(i-added,90);
    const remaining=1-regularMinute/90;
    const live=!m.completeShots?{goals:[gf,ga],conceded:[ga,gf]}:eventPairs(seenShots,gf,ga);
    // Cumulative statistics are successive observations, not increments to
    // sum. A verified event stream takes precedence over the same counter.
    if(i===m.halfEnd)for(const [key,pair] of Object.entries(m.segments[0])){
      if(pair.every(Number.isFinite)&&(!frame||!frame[key]))delete latest[key];
    }
    if(!chanceCovered&&latest.xg)delete live.xg;
    const values=i===end?m.fields:{...(i>=m.halfEnd?m.segments[0]:{}),...latest,...live};
    const observedParts=contributions(values,i===end?'full':'live',!!m.intervals);
    if(omitted)delete observedParts[omitted];
    const stamp=i<=45?100*i:i<=m.halfEnd?4500+i-45:i<=added+90?(i-added)*100:9000+i-added-90;
    const margin=i===end?(gf>ga?3:gf===ga?1:0)-baseline:pointMargin(stamp,gf-ga);
    if(Number.isFinite(attack))filteredAttack=0.8*filteredAttack+0.2*attack;
    const sustained=el('pace').value!=='result';
    const rates=[margin,Math.tanh((gf-ga)/2)*0.15,filteredAttack*0.0015,(men[0]-men[1])*0.35,yellow*0.035];
    if(i>0){
      // A new match opens at the previous close. Persistent observations accumulate;
      // one fresh score, card or stat release enters the state with a fitted response.
      const update=1-pressureModel.keep;
      for(const k of [0,1,3,4]){
        const target=k===0?rates[k]*pressureModel.typicalChance:rates[k];
        accumulated[k]+=update*(target-accumulated[k]);
      }
      if(Number.isFinite(attack)){
        accumulated[2]+=pressureModel.gain*(attack/100-pressureModel.prior);
      }
      const activeShots=shots.filter(s=>tick(s)===i && s[6][0]!=null);
      const chancePulse=activeShots.reduce((net,s)=>{
        const xg=s[6][0]??0;
        return net+(s[2]?1:-1)*xg/(1+xg/pressureModel.typicalChance);
      },0);
      if(chanceCovered && omitted!=='xg'){
        chanceEvidence+=pressureModel.chanceGain*(chancePulse-(Number.isFinite(attack)?pressureModel.chancePrior:0));
      }
      for(const [key,rate] of Object.entries(observedParts)){
        const previous=accumulatedParts[key]??0;
        accumulatedParts[key]=previous+update*(rate-previous);
      }
    }
    const parts=sustained?{...accumulatedParts}:observedParts;
    if(sustained && omitted!=='xg')parts.xg=(parts.xg??0)+chanceEvidence;
    if(setPlays)parts.corners=sustained?setPlays:setPlays*remaining;
    const technical=Object.values(parts).reduce((sum,v)=>sum+v,0);
    const factors=sustained?[...accumulated,technical]:
      [margin,...rates.slice(1).map(rate=>rate*remaining),technical];
    const value=m.open+factors.reduce((a,b)=>a+b,0);
    const minute=i===end?'终场':i>90+added?'90+'+(i-90-added):i>45+added?i-added:i>45?'45+'+(i-45):i;
    return {value,parts,minute,gf,ga,factors,men,attack,corners,subs,frame:!!frame,
      cards:m.cards.filter(e=>!e[6]&&tick(e)===i),shots:shots.filter(e=>tick(e)===i)};
  });
  m.hasHalves=m.segments.every(half=>Object.values(half).some(pair=>pair.every(Number.isFinite)));
  if(m.sparse){
    // Sample the internal index only at releases. An interval without new
    // evidence carries its opening value, with no clock-driven wicks.
    for(let i=1;i<end;i++){
      const p=m.path[i],prev=m.path[i-1];
      p.observed=!!(p.frame||p.corners.length||p.cards.some(c=>c[5])||Number.isFinite(p.attack)||
        p.gf!==prev.gf||p.ga!==prev.ga||(i===m.halfEnd&&m.hasHalves));
      if(!p.observed)Object.assign(p,{value:prev.value,parts:prev.parts,factors:prev.factors});
    }
  }
  m.close=last=m.path.at(-1).value;
  // Keep high and low on the recorded timeline. Neither the match clock
  // nor the model's memory supplies evidence of an unobserved extreme.
  m.samples=m.eventOnly?m.path.filter((p,i)=>{
    const prev=m.path[i-1];
    return !prev||i===end||(i===m.halfEnd&&m.hasHalves)||p.cards.length||
      p.gf!==prev.gf||p.ga!==prev.ga;
  }):m.path;
  m.high=Math.max(...m.samples.map(p=>p.value));m.low=Math.min(...m.samples.map(p=>p.value));
}
}
rebuild();
const factorNames=["临场积分进度","净胜球","分钟攻势","场上人数","近期黄牌","技术表现"];
function scale(values,height){
  const lo=Math.floor(Math.min(...values))-1,hi=Math.ceil(Math.max(...values))+1;
  return v=>12+(hi-v)/(hi-lo)*(height-42);
}
function candle(rows,title,first,lastMatch,start=0,end=0){
  const values=rows.map(p=>p.value);
  return {title,first,lastMatch,start,end,open:values[0],close:values.at(-1),high:Math.max(...values),low:Math.min(...values)};
}
function isIntraday(period){return period==='five'||period==='fifteen'}
let rollingDesk=null;
function series(period){
  const calendar=typeof historyFixtures==='undefined'?matches:historyFixtures;
  const offset=calendar.indexOf(matches[0]);
  const cut=rollingDesk?.start??calendar.length;
  function publishedBars(desk,base,limit){
    if(!desk)return [];
    return desk.candles[el('pace').value][period]
      .filter(r=>r[1]+base>=offset && r[2]+base<Math.min(limit,offset+matches.length))
      .map(([title,first,last,open,high,low,close,story,grain,impact])=>({title,grain,impact,first:first+base-offset,
        lastMatch:last+base-offset,open,high,low,close,story:desk.stories[story],missing:!Number.isFinite(open)}));
  }
  const recent=publishedBars(rollingDesk,cut,calendar.length);
  if(typeof publishedDesk!=='undefined'){
    return publishedBars(publishedDesk,0,cut).concat(recent);
  }
  const bars=[];
  matches.forEach((m,i)=>{
    if(i+offset>=cut)return;
    const key=period==='season'?m.season:period==='month'?m.date.slice(0,7):m.date;
    if(!m.path){const prev=bars.at(-1);if(prev?.title===key){prev.missing=true;prev.lastMatch=i;}else bars.push({title:key,first:i,lastMatch:i,missing:true});return;}
    if(isIntraday(period)){
      if(m.eventOnly){
        if(m.hasHalves){
          const split=m.samples.indexOf(m.path[m.halfEnd]);
          bars.push({...candle(m.samples.slice(0,split+1),m.date+' · 上半场',i,i,0,m.halfEnd),grain:'half'});
          bars.push({...candle(m.samples.slice(split),m.date+' · 下半场',i,i,m.halfEnd,m.path.length-1),grain:'half'});
        }else{
          bars.push({...candle(m.samples,m.date+' · 全场',i,i,0,m.path.length-1),grain:'match'});
        }
        return;
      }
      const width=period==='five'?5:15;
      let start=0;
      while(start<m.path.length-1){
        let end=Math.min(start+width,start<m.halfEnd?m.halfEnd:m.path.length-1);
        // FT is a settlement observation, not a new minute.
        if(m.intervals&&end===m.path.length-2)end++;
        const title=m.date+' · '+(start===m.halfEnd?45:m.path[start].minute)+'–'+m.path[end].minute;
        bars.push(candle(m.path.slice(start,end+1),title,i,i,start,end));
        start=end;
      }
      return;
    }

    const prev=bars.at(-1);
    if(prev?.title===key){
      prev.close=m.close;prev.high=Math.max(prev.high,m.high);prev.low=Math.min(prev.low,m.low);prev.lastMatch=i;
    }else bars.push(candle(m.samples,key,i,i));
  });
  return bars.concat(recent);
}
let bars=[],active=0;
function matchClock(point,english){
  if(point.minute==='终场')return english?'full time':'终场';
  if(point.minute===0)return english?'kick-off':'开球';
  return point.minute+'′';
}
const groupOf=Object.fromEntries(Object.entries(typeof catalogue==="undefined"?{}:catalogue).flatMap(([group,fields])=>
  Object.keys(fields).map(key=>[key,group])));
Object.assign(groupOf,{corners:'角球',duel_pct:'对抗'});
const impactLabels=[
  ['比分前景','Score outlook','赛果'],['射门机会','Shooting'],['创造机会','Creation'],['传球与推进','Progression'],
  ['对抗','Duels'],['夺回球权','Regains'],['后场防守与门将','Defence & keeper'],
  ['分钟攻势','Pressure'],['场上人数','Players on pitch'],['黄牌','Bookings'],['角球估算','Corner estimate','角球']
];
function candleImpact(bar){
  const game=matches[bar.first];
  if(!game?.path||bar.missing||bar.first!==bar.lastMatch||!isIntraday(el('period').value))return;
  const net=new Map();
  for(const [point,sign] of [[game.path[bar.start],-1],[game.path[bar.end],1]]){
    const add=(name,v)=>net.set(name,(net.get(name)||0)+sign*v);
    ['赛果','赛果','分钟攻势','场上人数','黄牌'].forEach((name,i)=>add(name,point.factors[i]));
    for(const [key,value] of Object.entries(point.parts))add(groupOf[key],value);
  }
  return impactLabels.map(([name,,key=name],i)=>[i,net.get(key)||0]).filter(([,n])=>Math.abs(n)>1e-12)
    .sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
}
function showImpact(bar){
  let node=el('candle-impact');
  if(!node){
    node=document.createElement('div');node.id='candle-impact';
    el('drivers').before(node);
  }
  node.replaceChildren();
  const impact=bar.impact??candleImpact(bar);
  node.hidden=!impact?.length;
  if(node.hidden)return;
  node.append(deskEnglish?'Change by factor':'本段涨跌贡献');
  for(const [id,v] of impact){
    const item=document.createElement('span'),number=document.createElement('b');
    item.append(impactLabels[id][deskEnglish?1:0]+' ');
    number.textContent=(v>0?'+':'−')+(Math.abs(v)<0.0001?Math.abs(v).toPrecision(1):Math.abs(v).toFixed(4));
    number.style.color=color(v);item.append(number);node.append(item);
  }
}
function explainMove(rows,english){
  const say=(zh,en)=>english?en:zh;
  const sums={};
  const add=(key,delta)=>{sums[key]=(sums[key]??0)+delta};
  for(const {point,prev} of rows){
    ['赛果','赛果','分钟攻势','场上人数','黄牌'].forEach((group,i)=>add(group,point.factors[i]-prev.factors[i]));
    for(const key of new Set([...Object.keys(point.parts),...Object.keys(prev.parts)])){
      add(groupOf[key],(point.parts[key]??0)-(prev.parts[key]??0));
    }
  }
  const net=Object.values(sums).reduce((a,b)=>a+b,0);
  const direction=Math.sign(net);
  if(Math.abs(net)<1e-8)return say('这段走势基本走平','Form held steady');
  const [driver]=Object.keys(sums).sort((a,b)=>direction*(sums[b]-sums[a]));
  const shots=rows.flatMap(r=>r.point.shots);
  if(driver==='分钟攻势'){
    const observations=rows.filter(r=>Number.isFinite(r.point.attack));
    const opening=rows[0].prev.attack;
    const average=observations.reduce((sum,r)=>sum+r.point.attack,0)/(observations.length||1);
    const quieter=Number.isFinite(opening)&&observations.length&&average<opening;
    const phrase=direction>0?say('利物浦在进攻端逐渐占了上风','Liverpool built attacking pressure'):
      quieter?say('利物浦的攻势缓了下来','Liverpool’s pressure eased'):
        say('利物浦的进攻势头偏弱','Liverpool struggled to sustain attacks');
    return phrase+(shots.length||rows.some(r=>!r.game.completeShots)?'':say('，双方都没再起脚',', and neither side took another shot'));

  }
  if(driver==='射门机会' && rows.every(r=>r.game.completeShots) && shots.length && rows[0].game===rows.at(-1).game){
    const side=direction>0?1:0,attempts=shots.filter(s=>s[2]===side);
    if(attempts.length){
      const team=side?say('利物浦','Liverpool'):rows[0].game.opp;
      const count=attempts.length,targets=attempts.filter(s=>s[4]).length;
      if(english){
        if(count===1)return team+(targets?' had a shot on target':' took a shot');
        const streak=shots.length===count?' in a row':'';
        return `${team} took ${count} shots${streak}, ${targets||'none'} on target`;
      }
      const number=n=>['零','一','两','三','四','五','六','七','八','九','十'][n]??String(n);
      if(count===1)return team+(targets?'有一脚射正':'完成了一脚射门');
      const run=shots.length===count?'连续':'一共';
      return team+run+'打了'+number(count)+'脚门，'+(targets?'其中'+number(targets)+'脚射正':'都没射正');
    }
  }
  if(driver==='赛果'){
    const goal=rows.findLast(r=>r.point.gf!==r.prev.gf||r.point.ga!==r.prev.ga);
    if(goal){
      const own=goal.point.gf>goal.prev.gf,gd=goal.point.gf-goal.point.ga;
      const side=own?say('利物浦','Liverpool'):say('对手',goal.game.opp);
      const previousDifference=(goal.prev.gf-goal.prev.ga)*(own?1:-1);
      const nextDifference=gd*(own?1:-1);
      const action=nextDifference===0?say('扳平比分',' equalised'):
        previousDifference===0?say('取得领先',' took the lead'):
          nextDifference>0?say('扩大领先优势',' extended the lead'):say('追回一球',' pulled a goal back');
      const score=goal.point.gf+'–'+goal.point.ga;
      if(english)return `${side}${action} (${score}) at ${matchClock(goal.point,true)}`;
      return matchClock(goal.point,false)+' '+side+action+'，比分来到 '+score;
    }
    const end=rows.at(-1).point;
    if(english){
      const score=end.gf+'–'+end.ga;
      return end.gf>end.ga?`Liverpool led ${score}`:end.gf<end.ga?`Liverpool trailed ${score}`:`The score was level at ${score}`;
    }
    return '利物浦以 '+end.gf+'–'+end.ga+(end.gf>end.ga?' 领先':end.gf<end.ga?' 落后':' 与对手战平');
  }
  if(driver==='黄牌'||driver==='场上人数'){
    const card=rows.flatMap(r=>r.point.cards).find(c=>c[5]&&(driver==='黄牌'?c[3]==='Yellow':c[3]!=='Yellow'));
    if(card)return card[4]+(driver==='黄牌'?say('领到黄牌',' was booked'):say('被罚下',' was sent off'));
  }
  const phrases={
    '传球与推进':[say('利物浦的传球推进比此前更顺畅','Liverpool moved the ball forward more effectively'),say('利物浦向前推进得不如此前顺畅','Liverpool found it harder to progress the ball')],
    '射门机会':[say('从射门来看，利物浦的机会有所改善','Liverpool had better shooting chances'),say('利物浦在射门机会上的优势有所减弱','Liverpool’s shooting advantage narrowed')],
    '创造机会':[say('利物浦创造机会的表现有所改善','Liverpool created more chances'),say('利物浦创造机会的势头有所减弱','Liverpool created fewer chances')],
    '对抗':[say('利物浦在对抗中表现有所改善','Liverpool won more duels'),say('利物浦在对抗中更吃力了','Liverpool struggled in duels')],
    '夺回球权':[say('利物浦在夺回球权方面有所改善','Liverpool recovered possession more often'),say('利物浦在夺回球权方面有所回落','Liverpool recovered possession less often')],
    '后场防守与门将':[say('利物浦后防和门将的整体表现有所改善','Liverpool’s defence and goalkeeper improved'),say('利物浦后防和门将的整体表现有所回落','Liverpool’s defensive performance slipped')]
  };
  if(phrases[driver])return phrases[driver][direction>0?0:1];
  if(driver==='场上人数')return say('这段走势仍受双方场上人数差的影响','The difference in player numbers continued to affect play');
  return say('此前的黄牌仍在影响这段走势','Earlier bookings continued to affect form');
}
function candleStory(bar,intraday,english){
  if(bar.missing)return '';
  const games=matches.slice(bar.first,bar.lastMatch+1),rows=[];
  if(games.length===1&&games[0].sparse&&intraday){
    const g=games[0],seq=g.path.slice(bar.start+1,bar.end+1),labels=[];
    const note=(yes,zh,en)=>{if(yes)labels.push(english?en:zh)};
    note(seq.some(p=>p.gf!==g.path[bar.start].gf||p.ga!==g.path[bar.start].ga),'进球','Goal');
    note(seq.some(p=>p.cards.length),'出牌','Card');
    note(seq.some(p=>p.corners.length),'角球','Corner');
    note(seq.some(p=>p.subs.length),'换人','Substitution');
    note(seq.some(p=>p.frame),'技术统计更新','Stats update');
    note(bar.end===g.halfEnd&&g.hasHalves,'半场统计','Half-time stats');
    note(bar.end===g.path.length-1,'终场结算','Full-time settlement');
    const held=seq.every(p=>!p.observed&&p.minute!=='终场');
    if(held)return (labels.length?labels.join(' · ')+(english?'. ':'。'):'')+
      (english?'No new scored observations. The previous close carries forward.':'本段没有新的计分记录，沿用上一收盘点位。');
    const at=v=>g.path[bar.start].value===v?(english?'open':'本段开盘'):
      matchClock(g.path.slice(bar.start,bar.end+1).find(p=>p.value===v),english);
    return labels.join(' · ')+(english?'. High at '+at(bar.high)+', low at '+at(bar.low)+'.':
      '。本段最高点在'+at(bar.high)+'，最低点在'+at(bar.low)+'。');
  }
  if(games.some(g=>g.sparse))return english?'Includes event-based candles. Ranges reflect recorded observations.':
    '包含按事件计算的 K 线，振幅仅反映已记录的观测。';
  if(games.some(g=>g.eventOnly)){
    if(games.length>1)return english?'Some matches have limited coverage. Ranges use recorded events only.':'部分比赛缺少分时数据，高低点按已记录的比赛事件和统计计算。';
    const g=games[0],start=intraday?bar.start:0,end=intraday?bar.end:g.path.length-1;
    const at=value=>matchClock(g.path.slice(start,end+1).find(p=>p.value===value&&g.samples.includes(p)),english);
    return english?'Highest recorded value at '+at(bar.high)+', lowest at '+at(bar.low)+'. The range uses available records only.':
      '已记录的最高点在'+at(bar.high)+'，最低点在'+at(bar.low)+'。振幅仅按已有记录计算。';
  }
  for(const game of games){
    const start=intraday?bar.start:0,end=intraday?bar.end:game.path.length-1;
    for(let k=start;k<=end;k++)rows.push({game,point:game.path[k],prev:k>start?game.path[k-1]:null});
  }
  const upper=bar.high-Math.max(bar.open,bar.close),lower=Math.min(bar.open,bar.close)-bar.low;
  const high=upper>=lower,extreme=rows.findIndex(r=>r.point.value===(high?bar.high:bar.low));
  const at=rows[extreme],time=(games.length>1?at.game.date.slice(5)+' · ':'')+matchClock(at.point,english);
  const before=rows.slice(0,extreme+1).filter(r=>r.prev),after=rows.slice(extreme+1).filter(r=>r.prev);
  if(before.length&&after.length&&Math.max(upper,lower)>1e-8){
    const lead=explainMove(before,english),follow=explainMove(after,english);
    if(english)return `${lead}. Form reached its ${high?'high':'low'} at ${time}. ${follow}.`;
    return lead+'，走势在'+time+(high?'达到这段最高点':'落到这段最低点')+'。随后'+follow+'。';
  }
  return explainMove(rows.filter(r=>r.prev),english)+(english?'.':'。');
}
function candleTitle(bar){
  return deskEnglish?bar.title.replace(/终场/g,'FT').replace('上半场','First half').replace('下半场','Second half').replace('全场','Full match'):bar.title;
}
function rangeLabel(bar){
  const label=deskEnglish?'Range':'振幅';
  const diff=bar.high-bar.low;
  return label+' '+(diff>0&&diff<0.0001?'<0.0001':diff.toFixed(4));
}
function coverageText(game){
  if(!game.coverageNote)return '';
  const labels={'分钟射门':'timed shots','分钟攻势':'minute pressure','半场统计':'half-time stats',
    '英超官方事件':'league events','全场技术统计':'full-time stats','射门 xG':'shot xG'};
  return deskEnglish?'Missing '+game.coverageNote.split('、').map(k=>labels[k]??'match data').join(', ')+'.':
    '缺少'+game.coverageNote+'。';
}
function describe(){
  const bar=bars[active],quote=el('quote'),title=candleTitle(bar);
  const date=document.createElement(/^\d{4}-\d{2}-\d{2}/.test(title)?'time':'small');
  date.textContent=title;
  if(date.tagName==='TIME')date.dateTime=title.slice(0,10);
  quote.replaceChildren(date);
  if(bar.first===bar.lastMatch){
    const game=matches[bar.first],opponent=deskEnglish?game.opp:club(game),team=deskEnglish?'Liverpool':'利物浦';
    const fixture=document.createElement('strong');
    fixture.textContent=game.home?`${team} vs ${opponent}`:`${opponent} vs ${team}`;
    quote.append(fixture);
  }
  const drivers=el('drivers'),game=matches[bar.first];
  showImpact(bar);
  if(!bar.missing){
    const range=document.createElement('b');
    range.className='range-value';range.textContent=rangeLabel(bar);quote.append(range);
  }
  if(bar.missing){
    drivers.textContent=deskEnglish?'Performance data is unavailable for this period.':'此时段缺少表现数据。';
  }else if(bar.story){
    drivers.textContent=bar.story[deskEnglish?1:0];
  }else{
    drivers.textContent=candleStory(bar,isIntraday(el('period').value),deskEnglish);
  }
  if(!bar.grain&&bar.first===bar.lastMatch&&game.coverageNote&&!(game.sparse&&isIntraday(el('period').value))){
    drivers.textContent+=' '+coverageText(game);
  }
}
const lengths=[5,10,20,30];
const palette=['#ad7820','#427bbb','#985796','#56774b'];
function movingAverage(source,length,single=false){
  return source.map((bar,i)=>{
    if(i+1<length)return null;
    const window=source.slice(i+1-length,i+1);
    if(single&&window[0].first!==bar.first)return null;
    return window.some(b=>b.missing||b.grain)?null:window.reduce((sum,b)=>sum+b.close,0)/length;
  });
}
function initInteractiveChart(){
  const node=el('main'), chart=echarts.init(node,null,{renderer:'canvas'});
  let averages=[],start=0,end=0,single=false;
  function updateAverages(){
    single=isIntraday(el('period').value)&&bars[start]?.first===bars[end]?.first;
    averages=lengths.map(n=>movingAverage(bars,n,single));
  }
  const notice=document.createElement('p');
  notice.className='coverage-notice';notice.hidden=true;node.before(notice);
  function updateNotice(){
    const visible=bars.slice(start,end+1);
    const coarser=visible.filter(b=>b.grain);
    const sparse=visible.find(b=>matches[b.first]?.sparse);
    if(isIntraday(el('period').value)&&sparse&&!coarser.length){
      const game=matches[sparse.first];
      notice.hidden=false;
      notice.textContent=deskEnglish?'Partial coverage. Candles use recorded events and stats. Gaps carry forward.':
        '分时数据不全，按事件和统计更新 K 线。没有新观测的时段沿用上一收盘。';
      if(visible[0].first===visible.at(-1).first){
        notice.textContent+=' '+coverageText(game);
        if(game.sampled)notice.textContent+=deskEnglish?' Includes in-play stats.':'已计入赛中统计快照。';
        if(game.cornerConflict)notice.textContent+=deskEnglish?' Conflicting corner records excluded.':'角球记录有冲突，已排除。';
      }
      return;
    }
    notice.hidden=!coarser.length;
    if(!coarser.length)return;
    if(visible[0].first!==visible.at(-1).first){
      notice.textContent=deskEnglish?'Matches without minute data use half or full match candles. Moving averages pause at those matches.':
        '缺少分钟数据的比赛显示半场或全场 K 线，均线在这些比赛处断开。';
      return;
    }
    const game=matches[visible[0].first],half=visible[0].grain==='half';
    notice.textContent=game.date+' · '+(deskEnglish?game.opp:club(game))+'　'+coverageText(game)+
      (deskEnglish?(half?' Showing one candle per half.':' Showing one candle for the full match.'):
        (half?'本场按上下半场各绘一根 K 线。':'本场仅显示全场 K 线。'));
  }
  const names=[deskEnglish?'Performance':'K 线',...lengths.map(n=>'MA'+n)];
  const priceCells=[...el('prices').querySelectorAll('dd')];
  const priceLabels=deskEnglish?['Open','High','Low','Close']:['开盘','最高','最低','收盘'];
  function values(bar){
    const digits=bar.high-bar.low<0.1?4:3;
    return [bar.open,bar.high,bar.low,bar.close].map(value=>Number.isFinite(value)?value.toFixed(digits):'—');
  }
  function details(index){
    const bar=bars[index];
    if(bar.missing)return deskEnglish?'No data':'暂无数据';
    return values(bar).map((value,i)=>`${priceLabels[i]} ${value}`).join(' · ')+'<br>'+rangeLabel(bar);
  }
  function select(index){
    if(!Number.isInteger(index)||!bars[index])return;
    active=index;
    values(bars[index]).forEach((value,i)=>{priceCells[i].textContent=value;});
    describe();
  }
  function display(){
    const period=el('period').value;
    updateAverages();
    const intraday=isIntraday(period);
    const axisLabel=v=>intraday?(bars[start]?.first===bars[end]?.first?v.split(' · ').at(-1):v.slice(5).replace(' · ',' / ')):v;
    updateNotice();
    chart.setOption({
      animation:true,animationDuration:350,animationDurationUpdate:160,
      grid:{left:20,right:25,top:54,bottom:85},
      legend:{data:names.slice(1),icon:'rect',left:12,top:10,itemHeight:3,itemWidth:18,textStyle:{fontSize:12}},
      tooltip:{trigger:'axis',confine:true,transitionDuration:0,axisPointer:{type:'cross',label:{show:false}},
        formatter:items=>{
          const index=items[0]?.dataIndex;
          if(!bars[index])return '';
          const header=candleTitle(bars[index])+'<br>'+details(index);
          if(bars[index].missing||bars[index].grain)return header;
          return header+'<br>'+lengths.map((n,j)=>
            'MA'+n+' '+(averages[j][index]?.toFixed(2)??'—')).join(' · ');
        }},
      xAxis:{type:'category',data:bars.map(candleTitle),axisTick:{show:false},axisLine:{lineStyle:{color:'#c5c3ba'}},
        axisLabel:{formatter:axisLabel,hideOverlap:true,color:'#666960'}},
      yAxis:{type:'value',scale:true,axisLabel:{show:false},axisPointer:{label:{show:false}},splitNumber:5,
        splitLine:{lineStyle:{color:'#e9e1e3'}}},
      dataZoom:[{type:'inside',xAxisIndex:0,filterMode:'filter',startValue:start,endValue:end,minValueSpan:intraday?0:Math.min(2,bars.length-1)},
        {type:'slider',xAxisIndex:0,startValue:start,endValue:end,minValueSpan:intraday?0:Math.min(2,bars.length-1),
         bottom:10,height:29,brushSelect:false,showDetail:false,borderColor:'#e5dadd',fillerColor:'rgba(172,38,62,.12)',
         handleStyle:{color:'#ac263e'},moveHandleStyle:{color:'#ab887f'}}],
      series:[{id:'performance',name:names[0],type:'candlestick',data:bars.map(b=>b.missing?['-','-','-','-']:[b.open,b.close,b.low,b.high]),barMaxWidth:36,
        itemStyle:{color:'#ac263e',color0:'#167c77',borderColor:'#ac263e',borderColor0:'#167c77'}},
        ...lengths.map((n,i)=>({name:names[i+1],type:'line',data:averages[i],symbol:'none',showSymbol:false,connectNulls:false,
          itemStyle:{color:palette[i]},lineStyle:{width:1.5,color:palette[i]},emphasis:{focus:'series'}}))]
    },{notMerge:true});
    select(active);
  }
  function change(selected){
    // Keep the notebook's fixture when leaving its month or season candle.
    const bar=bars[active];
    const focus=bar && bar.first<=brief.game && brief.game<=bar.lastMatch ? brief.game : bar?.first;
    const match=Number.isInteger(selected)?selected:(focus??openingFixture());
    bars=series(el('period').value);
    if(!bars.length){
      chart.clear();active=0;notice.hidden=true;
      el('quote').textContent=deskEnglish?'Awaiting the first result':'等待首场完赛';
      el('drivers').textContent='';
      if(el('candle-impact'))el('candle-impact').hidden=true;
      priceCells.forEach(n=>n.textContent='—');
      return;
    }
    const target=Math.min(match,openingFixture());
    active=Math.max(0,bars.findIndex(b=>b.first<=target&&target<=b.lastMatch));
    if(isIntraday(el('period').value)){
      start=active;end=bars.findLastIndex(b=>b.first===target);
      active=end;
    }else{
      start=Math.min(Math.max(0,active-(match===openingFixture()?0:8)),Math.max(0,bars.length-38));
      end=Math.min(bars.length-1,start+37);
    }
    display();
  }
  chart.on('updateAxisPointer',e=>{
    const value=e.axesInfo?.find(axis=>axis.axisDim==='x')?.value;
    if(Number.isInteger(value)&&value!==active)select(value);
  });
  chart.on('click',e=>select(e.dataIndex));
  chart.on('datazoom',()=>{
    const axis=chart.getModel().getComponent('xAxis').axis;
    [start,end]=axis.scale.getExtent().map(Math.round);
    if(isIntraday(el('period').value)&&single!==(bars[start]?.first===bars[end]?.first)){
      updateAverages();
      chart.setOption({series:lengths.map((n,i)=>({name:names[i+1],data:averages[i]}))});
    }
    updateNotice();
    if(active<start||active>end)select(Math.max(start,Math.min(end,active)));
  });
  node.onkeydown=e=>{
    if(!bars.length||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    select(Math.max(start,Math.min(end,active+(e.key==='ArrowLeft'?-1:1))));
    chart.dispatchAction(bars[active].missing?{type:'hideTip'}:{type:'showTip',seriesIndex:0,dataIndex:active});
  };
  new ResizeObserver(()=>chart.resize()).observe(node);
  el('pace').onchange=()=>{rebuild();change()};
  function locateFixture(focus){
    const fixture=brief.game;
    const first=bars.findIndex(b=>b.first<=fixture&&fixture<=b.lastMatch);
    const last=bars.findLastIndex(b=>b.first<=fixture&&fixture<=b.lastMatch);
    if(first<0)return;
    if(isIntraday(el('period').value)){
      chart.dispatchAction({type:'dataZoom',startValue:first,endValue:last});
    }else if(first<start||first>end){
      const span=end-start,left=Math.min(first,bars.length-span-1);
      chart.dispatchAction({type:'dataZoom',startValue:left,endValue:left+span});
    }
    const index=isIntraday(el('period').value)?last:first;
    select(index);
    if(focus){node.focus({preventScroll:true});node.scrollIntoView({block:'center'});}
    if(focus&&!bars[index].missing)chart.dispatchAction({type:'showTip',seriesIndex:0,dataIndex:index});
    else chart.dispatchAction({type:'hideTip'});
  }
  el('locate-fixture').onclick=()=>locateFixture(true);
  node.addEventListener('seasonchange',()=>{bars=[];active=0;change(brief.game);});
  node.addEventListener('fixtureselected',()=>brief.game>openingFixture()?change(brief.game):locateFixture(false));
  el('period').onchange=change;
  change();
}
if(typeof initFixtureBrief==='function')initFixtureBrief();
if(typeof echarts!=='undefined')initInteractiveChart();
