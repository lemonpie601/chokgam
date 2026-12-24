// X 화면에 재질, 배경, 아이콘을 입히고 옆칸 자리를 잡는다
(() => {
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const setAttr = (e, k, v) => { if (v == null) { if (e.hasAttribute(k)) e.removeAttribute(k); } else if (e.getAttribute(k) !== v) e.setAttribute(k, v); };
  const themed = () => CK.S.theme !== 'off';
  let mini = false, watch = false;

  /* 바뀌는 규칙은 style 하나에 모은다 */
  const dyn = document.createElement('style');
  const put = css => { if (!dyn.isConnected) (document.head || html).append(dyn); if (dyn.textContent !== css) dyn.textContent = css; };
  // X 에서 고른 강조색. 마음, 재게시 색과 같은 분홍과 초록은 건드리지 않는다.
  let accent = '', sure = false; CK.accent = () => accent;
  const ACCENTS = ['29, 155, 240', '255, 212, 0', '120, 86, 255', '255, 122, 0'];
  function findAccent() {
    if (sure) return;
    const e = $('[role="tablist"] [style*="background-color: rgb("]') || $('[data-testid="tweetText"] a[style*="color: rgb("]');
    const m = e && e.getAttribute('style').match(/color: rgb\(([^)]+)\)/);
    if (m && ACCENTS.includes(m[1])) { sure = true; if (accent !== m[1]) { accent = m[1]; paint(); } CK.keepLast(); }
  }
  let turn = 0, shown = false;
  async function paint() {
    const S = CK.S, my = ++turn;
    Chokgam.apply(html, S, CK.dark);
    setAttr(html, 'data-ck-theme', themed() ? S.theme : null);
    setAttr(html, 'data-ck-font', S.font || null); setAttr(html, 'data-ck-fontall', S.font && S.fontAll ? '' : null); setAttr(html, 'data-ck-shy', S.shy ? '' : null);
    if (S.font) html.style.setProperty('--ck-font', CK.fontStack()); else html.style.removeProperty('--ck-font');
    const hide = [S.hideTrends && 'trends', S.hideFollow && 'follow', S.hideFloat && 'float', S.hidePremium && 'premium', S.side && !mini && 'side'].filter(Boolean).join(' ');
    setAttr(html, 'data-ck-hide', hide || null);
    setAttr(html, 'data-ck-mini', mini ? '' : null);
    setAttr(html, 'data-ck-avatar', CK.avatars[S.avatar] ? S.avatar : null);
    // 내 그림을 꺼내 오는 동안 나머지 꾸밈까지 기다리게 하지 않는다
    if (!shown) { shown = true; const p = themed() && !S.bgImage && CK.patternCss(S.pattern), q = await CK.iconCss(true); if (my === turn) { if (p) setAttr(html, 'data-ck-bg', 'pattern'); put((p ? `body::before{background:${p.image} 0 0/${p.size}}` : '') + (CK.avatars[S.avatar] ? `html{--ck-avatar:${CK.avatarUrl(S.avatar)}}` : '') + q); } }
    let css = CK.avatars[S.avatar] ? `html{--ck-avatar:${CK.avatarUrl(S.avatar)}}` : '';
    if (CK.shapes[S.cursor]) css += CK.cursorCss();
    const img = await CK.images.url(S.bgImage), p = themed() && CK.patternCss(S.pattern), icons = await CK.iconCss();
    if (my !== turn) return; // 그 사이 설정이 또 바뀌었다
    setAttr(html, 'data-ck-bg', img ? 'image' : p ? 'pattern' : null);
    const page = themed() ? 'var(--ck-page)' : 'Canvas';
    if (img) css += `body::before{background:linear-gradient(color-mix(in srgb,${page} ${S.bgDim}%,transparent) 0 100%),url("${img}") center/cover no-repeat;inset:-${S.bgBlur * 2}px!important;filter:blur(${S.bgBlur}px)}`;
    else if (p) css += `body::before{background:${p.image} 0 0/${p.size}}`;
    if (accent && themed()) css += `#react-root [style*="color: rgb(${accent})"]:not([data-testid="icon-verified"]):not([style*="background-color: rgb(${accent})"]){color:var(--ck-ink)!important}[role="tablist"] [style*="background-color: rgb(${accent})"]{background-color:var(--ck-ink)!important}`;
    put(css + icons);
    slowAt = 0; schedule();
  }
  // 그림을 삐뚤빼뚤하게 만드는 데 쓰는 배경 밝기 판단
  function readMode() {
    const t = html.dataset.theme || html.style.colorScheme;
    if (t === 'dark' || t === 'light') CK.setDark(t === 'dark');
  }

  /* 자리 표시 */
  CK.composerRoot = bar => {
    if (bar.closest('[role="dialog"], [data-testid="cellInnerDiv"]')) return null;
    let e = bar;
    while (e.parentElement && !e.parentElement.matches('[data-testid="primaryColumn"], main, body') && !$('[data-testid="cellInnerDiv"], [data-testid="ScrollSnap-List"] [role="tab"]', e.parentElement)) e = e.parentElement;
    return e;
  };
  const offset = c => { const m = /translateY\(([-\d.]+)px/.exec(c.style.transform); return m ? +m[1] : 0; };
  // 아래 선이 있는지는 X 의 클래스 이름마다 늘 같으므로 한 번만 재고 기억한다
  const lines = new Map();
  const noLine = f => { const k = f.className + '|' + f.parentElement.className; if (!lines.has(k)) { if (lines.size > 300) lines.clear(); lines.set(k, parseFloat(getComputedStyle(f).borderBottomWidth) === 0); } return lines.get(k); };
  function markCells() {
    let open = false, n = 0, shut = null;
    for (const c of $$('[data-testid="cellInnerDiv"]').sort((a, b) => offset(a) - offset(b))) {
      const f = c.firstElementChild;
      if (!f || f.offsetHeight < 20 && !f.dataset.ckShut || !f.firstElementChild) { setAttr(c, 'data-ck-cell', null); continue; }
      // 여백을 주는 상자와 종이처럼 보일 상자. 신형은 한 겹 얕다.
      const wrap = c.tagName === 'LI' ? c : f, card = c.tagName === 'LI' ? f : f.firstElementChild;
      const next = noLine(f); // X 는 이어진 글 사이에만 선을 긋지 않는다
      if (!open) { // 글마다 늘 같은 색이 나오게 글 번호로 정한다
        const id = CK.postPath(c).split('/')[3] || c.textContent.slice(0, 20);
        shut = CK.S.theme === 'retro' && !CK.paused && CK.shut.get(CK.postPath(c)) || null;
        n = [...id].reduce((s, x) => (s * 31 + x.charCodeAt(0)) >>> 0, 7) % 5;
      }
      const kind = ['card', open && 'prev', next && 'next'].filter(Boolean).join(' ');
      setAttr(c, 'data-ck-cell', kind); setAttr(wrap, 'data-ck-wrap', kind); setAttr(card, 'data-ck-card', kind); setAttr(card, 'data-ck-n', String(n)); setAttr(card, 'data-ck-shut', shut); setAttr(wrap, 'data-ck-shut', shut);
      if (CK.S.theme === 'retro') { const w = $('[data-testid="User-Name"] a', c); setAttr(card, 'data-ck-name', (w ? w.textContent.trim().slice(0, 24) : '모음') + '.txt'); }
      open = next;
    }
  }
  function markPage() {
    const roots = new Set($$('[data-testid="toolBar"]').map(CK.composerRoot).filter(Boolean));
    $$('[data-ck-compose]').forEach(e => roots.has(e) || e.removeAttribute('data-ck-compose'));
    roots.forEach(e => setAttr(e, 'data-ck-compose', ''));
    $$(':is(header[role="banner"] nav, [data-ck-nav]) a').forEach(a => setAttr(a, 'data-ck-here', new URL(a.href).pathname === location.pathname ? '' : null));
  }
  /* 떠 있는 창: 글쓰기, 확인, 공유 창의 몸통을 찾아 같은 재질을 입힌다 */
  const popped = new WeakSet();
  function markPops() {
    for (const d of $$('[role="dialog"], [data-testid="sheetDialog"], [data-testid="confirmationSheetDialog"]')) {
      if (popped.has(d)) continue;
      for (const e of [d, ...[...d.querySelectorAll('div')].slice(0, 45)]) {
        const w = e.offsetWidth; if (w < 220 || w > innerWidth * .96 || e.offsetHeight < 60) continue;
        const s = getComputedStyle(e);
        if (parseFloat(s.borderTopLeftRadius) < 8 || s.backgroundColor === 'rgba(0, 0, 0, 0)') continue;
        popped.add(d); setAttr(e, 'data-ck-pop', ''); setAttr(e, 'data-ck-side', '');
        setAttr(e, 'data-ck-name', $('[data-testid^="tweetTextarea_"]', e) ? '새 글.txt' : '알림.txt');
        if (CK.S.widgetAnim !== 'none' && CK.spring && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const k = CK.spring(380, 24, .07).map(x => ({ scale: 1 - x })); e.animate(k, { duration: k.length * 1000 / 60 / (CK.S.animSpeed / 100) }); }
        break;
      }
    }
  }
  let bar = null, sform = null;
  function markSide() {
    for (const s of $$('[data-testid="sidebarColumn"] :is(section, aside)'))
      for (let e = s.parentElement, i = 0; e && i < 4; e = e.parentElement, i++)
        if (parseFloat(getComputedStyle(e).borderTopWidth) > 0) { setAttr(e, 'data-ck-side', ''); break; }
    if (html.hasAttribute('data-ck-new')) for (const e of $$('[data-testid="sidebarColumn"] :is(div, section):not(form *)')) {
      const s = getComputedStyle(e);
      if (e.offsetWidth > 300 && parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderTopLeftRadius) >= 10) setAttr(e, 'data-ck-side', '');
    }
    const f = $('[data-testid="sidebarColumn"] form[role="search"]');
    bar = null;
    for (let e = f && f.parentElement, i = 0; e && i < 5; e = e.parentElement, i++)
      if (/fixed|sticky/.test(getComputedStyle(e).position)) { bar = e; setAttr(e, 'data-ck-searchbar', ''); break; }
    sform = f; placeRack(f);
  }
  // X 의 채팅이나 Grok 창이 펼쳐지면 우리 것이 비켜난다
  let xbox = null, spot = '';
  function yieldTo() {
    // 검색 목록이 펼쳐지면 그 자리를 덮고 있던 옆칸이 잠깐 사라진다
    CK.rack.classList.toggle('away', !!$('[data-testid="sidebarColumn"] form[role="search"] [role="listbox"]'));
    // 고양이 단추를 X 의 떠 있는 단추와 같은 줄, 같은 크기로
    const f = $$('[data-testid="GrokDrawerHeader"], [data-testid="chat-drawer-main"]').map(e => e.getBoundingClientRect()).filter(b => b.width > 40 && b.width < 90 && b.height > 40 && b.height < 90).sort((a, b) => a.top - b.top)[0];
    const v = f ? [html.clientWidth - f.right, innerHeight - f.top + 12, f.width].map(x => Math.round(x * 4) / 4) : null, vk = String(v);
    if (vk !== spot && !$('#layers [aria-modal="true"]')) { spot = vk; ['--dr', '--db', '--ds'].forEach((n, i) => v ? CK.host.style.setProperty(n, v[i] + 'px') : CK.host.style.removeProperty(n)); }
    let r = null;
    for (const e of $$('[data-testid="chat-drawer-root"], [data-testid="GrokDrawer"]')) { const b = e.getBoundingClientRect(); if (b.height > 200 && b.width > 200 && (!r || b.top < r.top)) r = b; }
    const k = r && [r.left, r.top, r.right, r.bottom].map(Math.round), same = String(k) === String(xbox); xbox = k;
    if (same && !r) return;
    CK.host.toggleAttribute('data-xopen', !!k);
    CK.host.style.setProperty('--xgap', k ? innerWidth - k[0] + 12 + 'px' : '0px');
    CK.avoid(k); if (!same) placeRack(sform);
  }
  function placeRack(f) {
    const col = $('[data-testid="sidebarColumn"]'), was = CK.rack.hidden;
    // 검색 화면은 옆칸에 거르기 설정이 있고, 사진이나 창이 떠 있을 때는 그 위를 가리면 안 된다.
    const busy = /^\/(search|explore)/.test(location.pathname) || /\/(photo|video)\/\d/.test(location.pathname) || false;
    const modal = !!$('#layers [aria-modal="true"]'); CK.rack.classList.toggle('dim', modal && !busy);
    // 창이 열리면 X 가 스크롤 막대를 없애 폭이 바뀐다. 그때는 재지 않아 우리 것이 옆으로 튀지 않게 한다.
    if (!modal) { const w = html.clientWidth + 'px'; if (CK.host.style.getPropertyValue('--vw') !== w) CK.host.style.setProperty('--vw', w); }
    const own = !!(CK.S.side && !mini && col && !/^\/(search|explore)/.test(location.pathname));
    setAttr(html, 'data-ck-own-side', own ? '' : null);
    const cr = col && col.getBoundingClientRect();
    if (CK.S.side && !mini && (!cr || cr.width < 200)) { CK.setDrawer(!busy); if (was !== CK.rack.hidden) CK.relabel(); return; } // 옆칸이 없는 좁은 화면에서는 서랍으로
    CK.setDrawer(null);
    if (!own || busy) CK.placeRack(null);
    else {
      if (modal && !CK.rack.hidden) return;
      const inner = (f || col).getBoundingClientRect(), top = Math.max((bar || f)?.getBoundingClientRect().bottom ?? 8, 8) + 10;
      const w = f ? inner.width : Math.min(350, inner.width);
      if (w < 200) CK.placeRack(null); else {
        // 펼쳐진 창과 겹치면 그 위까지만 쓰고, 남는 자리가 너무 좁으면 접는다
        const hit = xbox && xbox[0] < inner.left + w && xbox[2] > inner.left, room = (hit ? xbox[1] - 12 : innerHeight) - top;
        CK.placeRack(room < 230 ? null : { left: inner.left, top, width: w, height: room });
      }
    }
    if (was !== CK.rack.hidden) CK.relabel();
  }

  let queued = false;
  // 글 칸과 떠 있는 창은 바로, 잘 안 바뀌는 메뉴와 옆칸은 0.4초에 한 번만 살핀다
  let pressed = false; // 신형은 마음을 눌러도 이 값만 바뀐다
  let slowAt = 0, path = '', later = 0;
  // 우리 색으로 칠하는 단추에 이름표를 단다. 긴 이름 네 개를 모든 요소와 맞춰 보는 것보다 훨씬 싸다.
  const BTN = '[data-testid="SideNav_NewTweet_Button"],[data-testid="tweetButton"],[data-testid="tweetButtonInline"],button[data-testid$="-follow"]';
  function run() {
    queued = false; if (!document.body || (document.hidden && !watch)) return;
    if (themed()) for (const b of document.querySelectorAll(BTN)) if (!b.hasAttribute('data-ck-b')) b.setAttribute('data-ck-b', '');
    const now = performance.now(), slow = now - slowAt > 400 || path !== location.pathname;
    CK.adapt(); if (!pressed && html.hasAttribute('data-ck-new')) { pressed = true; new MutationObserver(schedule).observe(html, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] }); }
    if (themed()) { markCells(); markPops(); CK.markMedia(); CK.markSeen?.(); }
    CK.markChat();
    CK.watchMedia?.(); if (!mini) yieldTo();
    if (slow) {
      slowAt = now; path = location.pathname; readMode();
      setAttr(html, 'data-ck-home', path === '/home' ? '' : null);
      if (!mini) { CK.mount(); markSide(); CK.navMark(); }
      if (themed()) { findAccent(); CK.accentSweep(accent); }
      markPage(); CK.addPins();
      if (CK.S.mention) CK.readMentions();
    } else { clearTimeout(later); later = setTimeout(schedule, 420); }
  }
  // 새 글과 새로 생긴 메뉴는 기다리지 않고, 화면에 그려지기 전에 바로 입힌다
  const PART = 'header[role="banner"], [data-testid="sidebarColumn"], [data-testid="toolBar"], [data-testid="AppTabBar_Home_Link"]';
  function urgent(ms) {
    if (!themed() || CK.paused || !document.body) return;
    let cells = false, part = false;
    for (const m of ms) for (const n of m.addedNodes) {
      if (n.nodeType !== 1 || n.id === 'ck-host') continue;
      if (!cells) { const c = n.closest('[data-testid="cellInnerDiv"]'); cells = c ? !c.hasAttribute('data-ck-cell') : !!n.querySelector('[data-testid="cellInnerDiv"]'); }
      if (!part) part = n.matches(PART) || !!n.querySelector(PART);
    }
    if (part) { slowAt = 0; if (!document.hidden) return run(); }
    if (cells) { CK.adapt(); markCells(); CK.markMedia(); }
  }
  function schedule() { if (!queued) { queued = true; setTimeout(run, 60); } }
  // 글자만 바뀐 것과 우리가 넣은 단추는 무시한다
  const real = ms => { for (const m of ms) { for (const n of m.addedNodes) if (n.nodeType === 1 && !n.classList.contains('ck-pin') && !n.classList.contains('ck-burger') && n.id !== 'ck-host') return true; for (const n of m.removedNodes) if (n.nodeType === 1) return true; } return false; };
  CK.schedule = schedule; CK.ACCENT_OK = a => ACCENTS.includes(a);
  const first = async () => {
    // 처음 깔았을 때 옆칸을 채워 둔다
    if (await CK.local.get('seeded', false)) {
      // 쓰던 사람에게 바뀐 조작을 딱 한 번 알린다
      if (!await CK.local.get('hello2', false)) { await CK.local.set('hello2', true); setTimeout(() => CK.toast({ key: 'hello', title: '이제 화면에서 바로 바꿔요.', body: '바꾸고 싶은 곳을 콕 누르면 그 자리에서 고칠 수 있어요.', action: '해 보기', ms: 12000, onaction: () => CK.pick.start() }), 1500); }
      return;
    }
    await CK.local.set('hello2', true);
    await CK.local.set('seeded', true);
    for (const [t, h] of [['refresh', 84], ['folder', 380]]) if (CK.types[t]) CK.addWidget(t, {}, { dock: true, h });
  };
  CK.ready.then(async () => {
    readMode();
    // 작은 창인지는 확장 뒤편이 알지만, 잠들어 있으면 답이 늦다. 먼저 짐작으로 시작하고 답이 다르면 고친다.
    const asked = Promise.race([CK.ask({ t: 'who' }), new Promise(r => setTimeout(r, 1500))]);
    let hint = null; try { hint = sessionStorage.getItem('ck-mini'); } catch {}
    if (CK.ACCENT_OK(CK.lastAccent)) accent = CK.lastAccent;
    mini = self !== top || (hint ? hint === '1' : window.toolbar?.visible === false);
    let skin = '', set = false; CK.on(() => { paint(); if (!mini && !watch && (set || hint || innerWidth >= 700)) CK.drawDock(); const k = CK.S.theme + CK.S.font + CK.S.round; if (k !== skin) { skin = k; setTimeout(CK.relabel, 60); } });
    const open = () => { if (set) return; set = true; CK.drawDock(); CK.mount(); first().then(() => mini || CK.restore()); };
    CK.emit();
    asked.then(who => {
      const m = self !== top || !!who?.mini; watch = !!who?.watch; if (self === top) try { sessionStorage.setItem('ck-mini', m ? '1' : '0'); } catch {} // 안에 든 X 창도 같은 서랍을 쓰므로 바깥 화면만 적는다
      if (m === mini) { if (!mini && !watch && document.body) open(); return; }
      mini = m; setAttr(html, 'data-ck-mini', m ? '' : null); // 먼저 적어 두어야 스크롤바 같은 것들이 다시 붙지 않는다
      if (m) { CK.dropDock(); CK.dropWidgets(); } else if (document.body) open(); slowAt = 0; CK.emit();
    });
    const go = () => {
      run(); if (!mini && !document.hidden && (hint || innerWidth >= 700)) open(); // 뒤에 숨은 탭은 무슨 탭인지 알고 나서 연다
      new MutationObserver(ms => { if (real(ms)) { urgent(ms); schedule(); } }).observe(html, { childList: true, subtree: true });
      new MutationObserver(schedule).observe(html, { attributes: true, attributeFilter: ['data-theme', 'style'] });
      addEventListener('resize', () => { slowAt = 0; schedule(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { slowAt = 0; schedule(); } });
      let lastY = scrollY; addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) > 24) { CK.host.toggleAttribute('data-down', y > lastY && y > 200); lastY = y; } }, { passive: true });
      let tick = false; // 검색창은 맨 위 근처에서만 움직인다
      addEventListener('scroll', () => { if (tick || !CK.S.side || mini || scrollY > 300 && !CK.rack.hidden) return; tick = true; requestAnimationFrame(() => { tick = false; placeRack(sform); }); }, { passive: true });
    };
    document.body ? go() : new MutationObserver((_, o) => { if (document.body) { o.disconnect(); go(); } }).observe(html, { childList: true });
  });
  chrome.runtime.onMessage?.addListener((m, _, reply) => { if (m?.t === 'panel' && self === top) { CK.panel.open(); reply(true); } });
})();
