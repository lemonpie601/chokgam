// 왼쪽 메뉴: 꺼내 둘 것만 남기고 나머지는 햄버거에. 그리고 올려 보는 재미.
(() => {
  const { el } = CK, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NAV = ':is(header[role="banner"] nav, [data-ck-nav])';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const navEl = () => $(NAV);
  const keyOf = a => a.dataset.testid || (a.pathname || '').replace(/^\/i\//, '').replace(/[^a-z0-9_]/gi, '_') || '';
  const items = () => { const n = navEl(); return n ? [...n.querySelectorAll(':scope a[href], :scope button[data-testid="AppTabBar_More_Menu"]')].filter(a => !a.closest('.ck-burger')) : []; };
  const nameOf = a => (a.innerText || '').trim().split('\n').filter(t => !/^\d+\+?$/.test(t)).pop() || (a.getAttribute('aria-label') || '메뉴').slice(0, 14);

  CK.navStyles = [['clear', '투명'], ['card', '한 장으로'], ['chips', '한 칸씩']];
  CK.navHovers = [['none', '없음'], ['tint', '은은한 색'], ['hop', '폴짝'], ['dock', '돋보기'], ['fill', '물들기'], ['slide', '쏙 나오기'], ['wiggle', '도리도리'], ['jelly', '말랑'], ['coin', '동전'], ['burst', '팡팡']];
  CK.miniHovers = [['none', '없음'], ['beat', '두근두근'], ['jelly', '말랑'], ['wiggle', '도리도리'], ['jump', '폴짝'], ['spin', '빙글'], ['coin', '동전'], ['boing', '뽀잉'], ['balloon', '풍선']];

  /* 재질마다 어울리는 메뉴 모양과 호버 */
  const FIT = { clay: ['chips', 'jelly'], neu: ['chips', 'hop'], flat: ['clear', 'hop'], glass: ['card', 'dock'], postit: ['chips', 'wiggle'], crayon: ['card', 'wiggle'], scrap: ['card', 'slide'], comic: ['card', 'burst'], retro: ['card', 'fill'], pixel: ['card', 'hop'], polaroid: ['card', 'slide'], ticket: ['card', 'slide'], felt: ['card', 'jelly'], news: ['card', 'fill'], bubble: ['chips', 'hop'], blueprint: ['card', 'fill'], lace: ['card', 'coin'], aero: ['card', 'dock'], brutal: ['chips', 'burst'], candy: ['chips', 'jelly'], skeuo: ['card', 'tint'], liquid: ['chips', 'tint'], material: ['clear', 'tint'], bento: ['card', 'tint'], swiss: ['clear', 'tint'], minimal: ['clear', 'tint'], raw: ['clear', 'tint'], memphis: ['clear', 'tint'], blob: ['chips', 'tint'], aurora: ['clear', 'tint'], mesh: ['card', 'tint'], holo: ['clear', 'tint'], cyber: ['clear', 'tint'], editorial: ['clear', 'tint'], paper: ['card', 'tint'], deco: ['card', 'tint'], wabi: ['clear', 'tint'] };
  const CARD = { postit: 'wiggle', comic: 'grow', glass: 'tilt', aero: 'tilt', polaroid: 'tilt', crayon: 'wiggle', neu: 'none', retro: 'none', news: 'none', pixel: 'magnet', brutal: 'magnet' };
  Object.values(CK.concepts).forEach((c, i) => {
    const f = FIT[c.set.theme] || FIT.flat, mini = ['beat', 'jelly', 'wiggle', 'jump', 'boing', 'balloon'];
    c.set = { navStyle: f[0], navHover: f[1], iconHover: mini[i % 6], avHover: mini[(i + 3) % 6], bar: 'icon', barIcon: '', css: '', photo: 'auto', loadAnim: 'walk', fxStyle: 'float', ...c.set };
    if (c.set.hoverAnim === 'none') c.set.hoverAnim = CARD[c.set.theme] || 'lift';
  });

  /* 숨길 메뉴와 햄버거 */
  let burger = null, sheet = null;
  const hidden = () => CK.S.navHide || {};
  CK.navMark = () => {
    const n = navEl(); if (!n) return;
    const S = CK.S, themed = S.theme !== 'off';
    n.toggleAttribute('data-ck-navroot', true);
    if (n.dataset.ckNavstyle !== S.navStyle) n.dataset.ckNavstyle = S.navStyle;
    const asCard = themed && S.navStyle === 'card'; if (n.hasAttribute('data-ck-side') !== asCard) n.toggleAttribute('data-ck-side', asCard);
    let away = 0;
    items().forEach((a, i) => {
      const k = keyOf(a), h = !!hidden()[k]; if (h) away++;
      if (a.dataset.ckKey !== k) a.dataset.ckKey = k;
      if (a.hasAttribute('data-ck-away') !== h) a.toggleAttribute('data-ck-away', h);
      const c = String(i % 5); if (a.dataset.ckN !== c) a.dataset.ckN = c;
    });
    if (!S.navBurger && !away) { burger?.remove(); fit(n); return; } // 숨긴 메뉴가 있으면 꺼낼 길은 늘 남겨 둔다
    if (!burger) {
      burger = el('button', { type: 'button', class: 'ck-burger', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': '메뉴 서랍' }, el('span', { class: 'ck-burger-in' }, el('i', { 'aria-hidden': 'true' }), el('span', {}, '서랍')));
      burger.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); sheet ? closeSheet() : openSheet(); });
    }
    if (burger.parentElement !== n) n.append(burger);
    const wide = items().some(a => a.offsetWidth > 90 && a.getBoundingClientRect().width > 90 && a.querySelector('span')?.offsetWidth > 0);
    burger.classList.toggle('slim', n.getBoundingClientRect().width < 120 || !wide);
    fit(n);
  };
  // 창이 낮아 게시 단추가 아래 계정 단추와 겹치면 메뉴를 한 단계씩 촘촘하게 한다
  let fitKey = '', fitT;
  function fit(n) {
    const key = [innerHeight, innerWidth, n.childElementCount, items().filter(a => a.offsetHeight).length, CK.S.navStyle, CK.S.theme, CK.S.font].join();
    if (key === fitKey) return; fitKey = key; measure(n);
    clearTimeout(fitT); fitT = setTimeout(() => n.isConnected && measure(n), 180); // 새 재질의 테두리와 글꼴이 다 입혀진 뒤 한 번 더 잰다
  }
  function measure(n) {
    const acc = $('[data-testid="SideNav_AccountSwitcher_Button"]'), post = $('[data-testid="SideNav_NewTweet_Button"]') || n;
    n.removeAttribute('data-ck-tight');
    // X 는 메뉴가 넘치면 왼쪽 칸 안에 스크롤 막대를 만든다. 넘치지 않을 때까지 줄인다.
    let pan = n.parentElement; while (pan && pan !== document.body && !/auto|scroll/.test(getComputedStyle(pan).overflowY)) pan = pan.parentElement;
    const over = () => (pan && pan !== document.body && pan.scrollHeight > pan.clientHeight + 1) || post.getBoundingClientRect().bottom > (acc ? acc.getBoundingClientRect().top - 4 : innerHeight - 8);
    for (const t of ['1', '2', '3']) { if (!over()) break; n.setAttribute('data-ck-tight', t);
    }
  }
  function closeSheet() { sheet?.remove(); sheet = null; burger?.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', outside, true); }
  const outside = e => { const p = e.composedPath(); if (sheet && !p.includes(sheet) && !p.includes(burger)) closeSheet(); };
  function openSheet() {
    CK.mount(); burger.setAttribute('aria-expanded', 'true');
    const list = el('div', { class: 'ns-list' });
    const draw = () => list.replaceChildren(...items().map(a => {
      const k = keyOf(a), h = !!hidden()[k], n = nameOf(a), svg = a.querySelector('svg')?.cloneNode(true);
      if (svg) { svg.removeAttribute('class'); svg.setAttribute('width', 22); svg.setAttribute('height', 22); svg.setAttribute('fill', 'currentColor'); }
      const sw = el('input', { type: 'checkbox', class: 'sw', 'aria-label': n + ' 꺼내 두기', onchange: () => { const v = { ...hidden() }; sw.checked ? delete v[k] : v[k] = 1; CK.set('navHide', v); CK.navMark(); } }); sw.checked = !h;
      return el('div', { class: 'ns-row' }, el('button', { type: 'button', class: 'ns-go', onclick: () => { closeSheet(); a.click(); } }, svg, el('span', {}, n)), sw);
    }));
    draw();
    sheet = el('div', { class: 'ns', role: 'dialog', 'aria-label': '메뉴 서랍' }, el('div', { class: 'ns-top' }, el('b', {}, '메뉴 서랍'), el('small', {}, '켜 둔 것만 밖에 나와요')), list,
      el('div', { class: 'ns-end' }, el('button', { type: 'button', class: 'txt', onclick: () => { CK.set('navHide', {}); CK.navMark(); draw(); } }, '모두 꺼내기'), el('button', { type: 'button', class: 'txt', onclick: () => { closeSheet(); CK.panel.open(); } }, '꾸미기')));
    sheet.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); burger.focus(); } });
    CK.layer.append(sheet);
    const b = burger.getBoundingClientRect(), h = sheet.offsetHeight;
    sheet.style.left = Math.min(innerWidth - sheet.offsetWidth - 12, b.right + 12) + 'px';
    sheet.style.top = Math.max(12, Math.min(innerHeight - h - 12, b.top + b.height / 2 - h / 2)) + 'px';
    addEventListener('pointerdown', outside, true);
    sheet.querySelector('.ns-go')?.focus({ preventScroll: true });
  }
  CK.openNavSheet = () => { if (!burger?.isConnected) { CK.S.navBurger = true; CK.navMark(); } burger && !sheet && openSheet(); };

  /* 올렸을 때 */
  const enter = (sel, fn) => { let last = null; addEventListener('pointerover', e => { if (e.pointerType === 'touch' || !e.target.closest || CK.scrolling()) return; const t = e.target.closest(sel); if (t !== last) { last = t; t && !e.buttons && !still.matches && fn(t); } }, { passive: true, capture: true }); };
  enter(`${NAV} a, ${NAV} button`, a => {
    const h = CK.S.navHover, ic = a.querySelector('svg, i'); if (h === 'none') return;
    const id = { wiggle: 'wiggle', jelly: 'jelly', coin: 'coin' }[h];
    if (id) CK.playAnim(ic, id);
    if (h === 'burst' && ic) { const r = ic.getBoundingClientRect(); CK.playAnim(ic, 'pop'); CK.fx?.burst(r.left + r.width / 2, r.top + r.height / 2, CK.S.fxLike === 'off' ? 'sparkle' : CK.S.fxLike, 6); }
  });
  enter('article [role="group"] button', b => CK.S.iconHover !== 'none' && CK.playAnim(b.querySelector('svg'), CK.S.iconHover));
  enter('[data-testid^="UserAvatar-Container"], [data-post-avatar]', a => CK.S.avHover !== 'none' && CK.playAnim(a, CK.S.avHover));

  /* 돋보기: 마우스에 가까운 메뉴일수록 커진다. 용수철로 따라오고, 멈추면 고리도 멈춘다. */
  let my = null, raf = 0; const st = new WeakMap();
  const lens = () => {
    raf = 0; let busy = false;
    for (const a of [...items(), burger].filter(Boolean)) {
      const t = a.firstElementChild; if (!t) continue;
      const s = st.get(t) || { x: 0, v: 0 }; st.set(t, s);
      const r = a.getBoundingClientRect(), goal = my == null ? 0 : Math.max(0, 1 - Math.abs(my - (r.top + r.height / 2)) / 120) ** 2;
      s.v += (260 * (goal - s.x) - 22 * s.v) / 60; s.x += s.v / 60;
      if (Math.abs(goal - s.x) < .003 && Math.abs(s.v) < .02) { s.x = goal; s.v = 0; } else busy = true;
      const v = s.x < .002 ? '' : (1 + s.x * .28).toFixed(3); if (t.style.scale !== v) { t.style.scale = v; t.style.transformOrigin = '0 50%'; }
    }
    if (busy) raf = requestAnimationFrame(lens);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(lens); };
  addEventListener('pointermove', e => {
    const on = CK.S.navHover === 'dock' && !still.matches && e.target.closest && e.target.closest(NAV);
    if (on) { my = e.clientY; wake(); } else if (my != null) { my = null; wake(); }
  }, { passive: true });
  CK.on(() => { const n = navEl(); if (n) n.dataset.ckNavhover = still.matches ? 'none' : CK.S.navHover; CK.navMark(); });

  CK.css(`
  .ns{position:absolute;width:270px;max-height:calc(100vh - 24px);display:flex;flex-direction:column;pointer-events:auto;padding:14px 10px 8px;background:var(--ck-card);border-radius:min(var(--ck-round),22px);box-shadow:var(--ck-float);z-index:80000}
  .ns-top{padding:0 8px 8px}.ns-top b{display:block;font-size:16px}.ns-top small{color:var(--ck-muted)}
  .ns-list{overflow:auto;scrollbar-width:thin}
  .ns-row{display:flex;align-items:center;gap:6px;padding-right:8px;border-radius:12px}.ns-row:hover{background:var(--ck-well)}
  .ns-go{flex:1;display:flex;align-items:center;gap:12px;min-width:0;padding:9px 8px;border:0;background:none;text-align:left;font-size:15px}
  .ns-go svg{flex:none}
  .ns-end{display:flex;justify-content:space-between;padding-top:6px;margin-top:4px;border-top:1px solid var(--ck-line)}
  `);
})();
