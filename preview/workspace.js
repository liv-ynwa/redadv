(() => {
  let tools = document.createElement('div'),
    hint = document.createElement('p'),
    sync = document.createElement('button'),
    en = deskEnglish,
    view = 'all';
  tools.id = 'worktools';
  hint.id = 'hint';
  sync.id = 'applybar';
  const send = (type, extra = {}) =>
    parent.postMessage(
      {
        type,
        date: gameAtSelection().date,
        view,
        period: el('period').value,
        pace: el('pace').value,
        section: brief.section,
        ...extra,
      },
      location.origin,
    );
  document.querySelector('.workbench').before(tools, hint);
  document.querySelector('.plot-title').append(sync);
  sync.textContent = en ? 'Open selected match →' : '同步选中场次 →';
  sync.onclick = () => {
    let b = bars[active];
    if (b && b.first === b.lastMatch) {
      el('fixture-search').value = '';
      fixtureList();
      chooseGame(b.first);
      if (view === 'plot') show('all');
      update();
    }
  };
  tools.innerHTML =
    ['all', 'plot', 'models', 'brief']
      .map(
        (k, i) =>
          `<button data-v="${k}">${(en ? ['All', 'Chart', 'Models', 'Notes'] : ['全景', '图表', '模型预测', '比赛手记'])[i]}</button>`,
      )
      .join('') +
    `<button class="over"></button><button class="lng" hreflang="${en?'zh-CN':'en'}">${en ? '中文' : 'EN'}</button>`;
  tools.onclick = (e) => {
    if (e.target.dataset.v) show(e.target.dataset.v);
    if (e.target.classList.contains('over')) {
      el('fixture-search').focus();
      el('fixture-search').select();
      el('fixture-search').scrollIntoView({ block: 'nearest' });
    }
  };
  const intro = document.querySelector('.intro');
  const title = intro.querySelector('h1');
  const nav = document.createElement('div');
  nav.className = 'desk-switch';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', en ? 'Workspace view' : '操作台视图');
  nav.append(...tools.querySelectorAll('[data-v]'));
  tools.prepend(title);
  tools.append(nav);
  const language = tools.querySelector('.lng');
  language.setAttribute('aria-label', en ? '中文' : 'English');
  language.onclick = () => send('language');
  intro.append(language);
  const selector = tools.querySelector('.over');
  selector.setAttribute('title', en ? 'Search fixtures' : '搜索比赛');
  const head = intro.firstElementChild;
  head.classList.add('league-title');
  head.insertAdjacentHTML(
    'afterbegin',
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18v16H3zM7 3v4m10-4v4M3 10h18"/></svg>',
  );
  function show(v, section) {
    view = ['plot', 'models', 'brief'].includes(v) ? v : 'all';
    document.body.dataset.view = view;
    tools
      .querySelectorAll('[data-v]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === view));
    if (section) brief.section = section;
    if (view === 'models' || view === 'all') renderModel();
    renderSection();
    scrollTo(0, 0);
    requestAnimationFrame(() => {
      echarts.getInstanceByDom(el('main'))?.resize();
      update();
    });
  }
  function update() {
    const g = gameAtSelection();
    tools.querySelector('.over').textContent =
      g.date + '　·　' + (en ? g.opp : club(g)) + ' ⌄';
    hint.hidden = !g.pending || !['all', 'plot'].includes(view);
    hint.textContent = en
      ? `Upcoming · ${g.opp}. The chart ends on ${matches[openingFixture()]?.date}.`
      : `${club(g)}尚无赛果，图表截至 ${matches[openingFixture()]?.date}。预测和手记对应${club(g)}。`;
    sync.disabled = bars[active]?.first !== bars[active]?.lastMatch;
    sync.title = en
      ? sync.disabled
        ? 'Choose a match or minute interval first'
        : 'Use this selection for forecasts and notes'
      : sync.disabled
        ? '请先切换至逐场或分钟周期'
        : '将图表选中的比赛用于手记与预测';
    sync.style.opacity = sync.disabled ? '.45' : '1';
    send('picked', { opponent: en ? g.opp : club(g) });
  }
  function go(o) {
    let target = historyFixtures.find((f) => f.date === o.date);
    if (target && !matches.includes(target)) {
      chosenSeason = target.season;
      filterCalendar();
      el('season-menu').dispatchEvent(new Event('calendarupdate'));
      el('main').dispatchEvent(new Event('seasonchange'));
    }
    if (target) {
      el('fixture-search').value = '';
      fixtureList();
      chooseGame(matches.indexOf(target), true);
    }
    for (let k of ['period', 'pace'])
      if (o[k] && o[k] !== el(k).value)
        el(k + '-buttons')
          .querySelector(`[data-key="${o[k]}"]`)
          ?.click();
    if (o.check === 'yes') brief.reviewTab = 'core';
    show(o.view, o.section);
  }
  window.addEventListener('message', (e) => {
    if (
      e.origin === location.origin &&
      e.source === parent &&
      e.data?.type === 'seek'
    )
      go(e.data);
    if (
      e.origin === location.origin &&
      e.source === parent &&
      e.data?.type === 'resume'
    )
      echarts.getInstanceByDom(el('main'))?.resize();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.target.matches('input,textarea,select')) {
      e.preventDefault();
      send('search');
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('#locate-fixture') && view === 'brief') {
      show('plot');
      requestAnimationFrame(() => el('locate-fixture').click());
    }
    requestAnimationFrame(update);
  });
  new MutationObserver(() => {
    sync.disabled = bars[active]?.first !== bars[active]?.lastMatch;
    sync.style.opacity = sync.disabled ? '.45' : '1';
  }).observe(el('quote'), { childList: true, subtree: true });
  const initial = Object.fromEntries(new URLSearchParams(location.search));
  if (initial.date && !historyFixtures.some((g) => g.date === initial.date))
    window.addEventListener('calendarready', () => go(initial), { once: true });
  else go(initial);
})();
(() => {
  const list = el('fixtures');
  let request;
  function center() {
    cancelAnimationFrame(request);
    request = requestAnimationFrame(() => {
      const selected = list.querySelector('[aria-pressed=true]');
      if (!selected) return;
      const item = selected.getBoundingClientRect(),
        bounds = list.getBoundingClientRect();
      if (list.scrollWidth > list.clientWidth) {
        list.scrollLeft +=
          item.left - bounds.left - (bounds.width - item.width) / 2;
      } else if (list.scrollHeight > list.clientHeight) {
        const top = item.top - bounds.top;
        if (
          top < 4 ||
          top + item.height > bounds.height - 4 ||
          list.children.length <= 18
        )
          list.scrollTop += top - (bounds.height - item.height) / 2;
      }
    });
  }
  new ResizeObserver(center).observe(list);
  new MutationObserver(center).observe(list, {
    attributes: true,
    attributeFilter: ['aria-pressed'],
    subtree: true,
    childList: true,
  });
  document.fonts.ready.then(center);
})();
