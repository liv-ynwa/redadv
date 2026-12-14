// Use the historical calendar in the existing match desk.
const primaryFixtures=new Map(matches.map(g=>[g.footId,g]));
for(const fixture of historyFixtures){
  const primary=primaryFixtures.get(fixture.footId);
  if(primary){
    const {shots,shotDetails}=fixture;
    Object.assign(fixture,primary);
    if(shots&&shotDetails)Object.assign(fixture,{shots,shotDetails});
  }
  if(fixture.officialShots&&fixture.fields&&!fixture.verifiedShotMap)fixture.fields.shots=fixture.officialShots;
}
const availableSeasons=[...new Set(historyFixtures.map(g=>g.season))].reverse();
let chosenSeason=availableSeasons[0];
function filterCalendar(){
  const selected=chosenSeason==='all'?historyFixtures:historyFixtures.filter(g=>g.season===chosenSeason);
  matches.splice(0,matches.length,...selected);
}
filterCalendar();
function openingFixture(){return matches.findLastIndex(g=>!g.pending);}
function initSeasonPicker(){
  const trigger=el('season-button'),menu=el('season-menu');
  const label=s=>s==='all'?'全部赛季':s;
  function open(value){menu.hidden=!value;trigger.setAttribute('aria-expanded',String(value));}
  function draw(){
    trigger.textContent=label(chosenSeason);
    menu.replaceChildren();
    for(const s of ['all',...availableSeasons]){
      const b=button(label(s),()=>{
        chosenSeason=s;filterCalendar();trigger.textContent=label(s);
        for(const opt of menu.children)opt.setAttribute('aria-pressed',String(opt===b));
        open(false);trigger.focus({preventScroll:true});
        el('fixture-search').value='';fixtureList();chooseGame(matches.length-1);
        el('main').dispatchEvent(new Event('seasonchange'));
      });
      b.setAttribute('aria-pressed',String(s===chosenSeason));menu.append(b);
    }
  }
  draw();
  menu.addEventListener('calendarupdate',draw);
  trigger.onclick=()=>open(menu.hidden);
  document.addEventListener('click',e=>{if(!e.target.closest('.season-picker'))open(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){open(false);trigger.focus();}});
}
