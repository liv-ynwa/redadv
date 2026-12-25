// The bundled seasons stay usable offline. Refresh only the rolling calendar.
(()=>{
  const url=new URL('../../data/performance.json',document.currentScript.src);
  const baseSeason=historyFixtures.at(-1).season;
  const start=historyFixtures.findIndex(g=>g.season===baseSeason);
  const sources={core:marketData.core,team:marketData.team,pulse:marketData.pulse,
    locks:historyReviews.locks,threeLocks:historyReviews.threeLocks,sheets:matchSheets};
  const saved=Object.fromEntries(Object.entries(sources).map(([key,rows])=>[key,{...rows}]));
  let previous='',loading=false;

  function apply({version,season,desk,reviews,sheets}){
    if(Object.values(sheets||{}).some(sheet=>!sheet.lfc?.starters||!sheet.opp?.starters) && typeof officialPlayers==='undefined')return false;
    if(version!==1||season!==baseSeason||!desk?.fixtures?.length||!reviews||!sheets)return false;
    const played=desk.fixtures.filter(g=>!g.pending);
    if(!played.length||played.at(-1).date<historyFixtures.findLast(g=>!g.pending).date||
       desk.fixtures.some((g,i)=>!g.date||!g.opp||!g.season||(i>0&&g.date<=desk.fixtures[i-1].date)||
          (g.pending?i<played.length:!Array.isArray(g.score))))return false;
    for(const pace of ['sustained','result']){
      const sets=desk.candles[pace];
      if(sets.match.length!==played.length||sets.match.some((bar,i)=>bar[0]!==played[i].date))return false;
      for(const period of ['match','five','fifteen','month','season']){
        if(!sets[period]?.length||sets[period].some(b=>!desk.stories[b[7]]||
            (b[8]&&!['match','half'].includes(b[8]))||
            (b[9]&&(!Array.isArray(b[9])||b[9].some(([id,value])=>!impactLabels[id]||!Number.isFinite(value))||
              Math.abs(b[9].reduce((sum,[,v])=>sum+v,0)-(b[6]-b[3]))>1e-9))||
            (b[3]!==null&&(!b.slice(3,7).every(Number.isFinite)||b[4]<Math.max(b[3],b[6])||b[5]>Math.min(b[3],b[6])))))return false;
      }
    }
    const selected=gameAtSelection(),section=brief.section;
    const follow=selected===historyFixtures.at(-1)&&section==='preview';
    const chartChanged=!rollingDesk||JSON.stringify(rollingDesk.candles)!==JSON.stringify(desk.candles)||
      JSON.stringify(rollingDesk.stories)!==JSON.stringify(desk.stories)||
      JSON.stringify(rollingDesk.fixtures)!==JSON.stringify(desk.fixtures);
    for(const [key,rows] of Object.entries(sources)){
      // Remove provisional predictions (including a rescheduled match) before merging.
      for(const game of historyFixtures.slice(start)){
        if(saved[key][game.date])rows[game.date]=saved[key][game.date];
        else delete rows[game.date];
      }
      for(const [date,row] of Object.entries(key==='sheets'?sheets:reviews[key])){
        rows[date]=key==='pulse'?{...saved.pulse[date],...row}:row;
      }
    }
    latestReportDate=Object.keys(historyReviews.locks).sort().at(-1);
    if(desk.fixtures.at(-1).pending)desk.fixtures.at(-1).lockedAt=reviews.lockedAt;
    historyFixtures.splice(start,historyFixtures.length-start,...desk.fixtures);
    rollingDesk={...desk,start};
    availableSeasons.splice(0,availableSeasons.length,...new Set(historyFixtures.map(g=>g.season).reverse()));
    if(chosenSeason!=='all'&&(follow||!availableSeasons.includes(chosenSeason))){
      chosenSeason=availableSeasons[0];
    }
    el('season-menu').dispatchEvent(new Event('calendarupdate'));
    if(chosenSeason!=='all'&&chosenSeason<baseSeason)return true;
    filterCalendar();
    const retained=matches.findIndex(g=>g.date===selected.date&&g.opp===selected.opp);
    fixtureList();
    chooseGame(follow||retained<0?matches.length-1:retained);
    if(section!=='preview'){brief.section=section;renderSection();}
    if(chartChanged)el('main').dispatchEvent(new Event('seasonchange'));
    return true;
  }

  async function refresh(){
    if(document.hidden||loading)return;
    loading=true;
    try{
      let body;
      if(url.protocol==='file:'){
        const script=document.createElement('script');
        script.src=new URL('../.redadv-sync/performance.js',url);
        try{
          await new Promise((resolve,reject)=>{
            script.onload=resolve;script.onerror=reject;
            document.head.append(script);
          });
          body=JSON.stringify(window.performanceEdition);
        }finally{script.remove();delete window.performanceEdition;}
      }else{
        url.searchParams.set('interval',Math.floor(Date.now()/120000));
        const response=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(15000)});
        if(!response.ok)return;
        body=await response.text();
      }
      if(body!==previous&&apply(JSON.parse(body))){
        previous=body;
        window.dispatchEvent(new Event('calendarready'));
      }
      const game=gameAtSelection();
      if(game.pending&&game.kickoff*1000<=Date.now()){
        el('fixture-date').textContent=game.date+' · '+(deskEnglish?'Awaiting result':'等待赛果');
      }
    }catch(error){
      console.warn('League calendar refresh deferred',error);
    }finally{loading=false;}
  }
  refresh();
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,60000);
})();
