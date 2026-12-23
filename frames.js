// X 화면을 이 화면 안의 창으로 띄운다. (rules.json 이 x.com 안에서 여는 x.com 만 허락한다)
(() => {
  const { el } = CK, inside = self !== top, MAX = 5, t0 = performance.now();
  const clean = p => { try { const u = new URL(p, location.origin); return u.origin === location.origin && !/^\/(logout|account|oauth|i\/oauth2)/.test(u.pathname) ? u.pathname + u.search : null; } catch { return null; } };
  const pages = () => CK.widgets().filter(w => w.type === 'page');
  const out = (path, at) => CK.ask({ t: 'mini', url: path, w: at.w, h: at.h, reuse: at.reuse, x: screenX + (at.x ?? innerWidth - 460), y: screenY + outerHeight - innerHeight + (at.y ?? 80) });
  CK.mini = (path, at = {}) => {
    path = clean(path); if (!path) return;
    if (inside) return void top.postMessage({ ck: 'page', path, reuse: at.reuse || '' }, location.origin); // 창 속에서 연 창은 바깥 화면이 띄운다
    if (CK.S.winMode === 'out') return out(path, at);
    const old = pages().find(w => at.reuse ? w.data.reuse === at.reuse : w.data.path === path);
    if (old && CK.pageGo.get(old.id)) { CK.pageGo.get(old.id)(path); CK.raise(old.id); return; }
    if (pages().length >= MAX) return void CK.toast({ key: 'many', title: `창은 ${MAX}개까지 띄울 수 있어요.`, body: '하나를 닫고 다시 열어 주세요. 창마다 X가 통째로 돌아서 많으면 느려져요.' });
    const w = Math.min(at.w || 400, innerWidth - 16), h = Math.max(300, Math.round(Math.min(at.h || 580, innerHeight * .78))), n = pages().length;
    // 넓은 화면에서는 읽던 글을 덮지 않게 오른쪽 빈 칸에. 아니면 누른 곳 바로 옆, 자리가 없으면 반대쪽
    const col = document.querySelector('[data-testid="primaryColumn"]')?.getBoundingClientRect(), side = col && innerWidth - col.right > w + 60 ? col.right + 16 + n * 24 : null;
    let x = side ?? at.x ?? innerWidth - w - 110 - n * 34, y = at.y ?? 40 + n * 26; if (x + w > innerWidth - 8) x = side == null && at.x != null ? at.x - w - 30 : innerWidth - w - 8;
    // 누른 곳이 창의 위쪽 3분의 1쯤에 오게 하고, 아래에는 늘 숨 쉴 자리를 남긴다
    y = Math.max(14, Math.min(at.y != null ? at.y - h * .3 : y, innerHeight - h - 60));
    html.toggleAttribute('data-ck-nocard', true); // X 가 같이 띄우는 작은 계정 카드는 접어 둔다
    CK.addWidget('page', { path, reuse: at.reuse || '' }, { temp: !at.keep, x: Math.max(8, x), y, w, h });
  };
  if (!inside) addEventListener('message', e => { if (e.origin === location.origin && e.data?.ck === 'page' && typeof e.data.path === 'string' && [...CK.root.querySelectorAll('.pg-f')].some(f => f.contentWindow === e.source)) CK.mini(e.data.path, { reuse: e.data.reuse ? 'who' : '' }); });
  const html = document.documentElement; let from = null;
  addEventListener('contextmenu', e => { from = [e.clientX, e.clientY]; }, true);
  addEventListener('pointermove', e => { if (html.hasAttribute('data-ck-nocard') && (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 60)) html.removeAttribute('data-ck-nocard'); }, { passive: true, capture: true });
  CK.pageGo = new Map();
  CK.tilePages = () => {
    const l = pages(); if (!l.length) return 0; const W = innerWidth - 90, cols = Math.min(l.length, Math.max(1, Math.floor(W / 330))), rows = Math.ceil(l.length / cols), w = Math.min(460, (W - 8) / cols - 8), h = (innerHeight - 8) / rows - 8;
    l.forEach((p, i) => CK.moveWidget(p.id, { x: 8 + (i % cols) * (w + 8), y: 8 + Math.floor(i / cols) * (h + 8), w, h })); return l.length;
  };
  const ic = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('width', 16); s.setAttribute('height', 16); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', 1.7); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.append(p); return s; };
  CK.register('page', {
    name: 'X 창', w: 400, h: 640, minW: 300, minH: 260,
    make(body, ctx) {
      const d = ctx.data; if (!clean(d.path)) { queueMicrotask(ctx.close); return; }
      const f = el('iframe', { class: 'pg-f', name: 'ck-page', title: 'X 창', allow: 'clipboard-write; fullscreen; autoplay' }), wait = el('div', { class: 'pg-w' }, CK.wait('여는 중')), note = el('p', { class: 'pg-n', role: 'status', hidden: true });
      const b = (t, p, fn) => el('button', { type: 'button', class: 'pg-b', title: t, 'aria-label': t, onclick: fn }, ic(p));
      const doc = () => { try { return f.contentDocument && /^http/.test(f.contentWindow.location.href) ? f.contentDocument : null; } catch { return null; } };
      const win = () => doc() && f.contentWindow;
      const go = p => { d.path = p; ctx.save({ path: p }); wait.hidden = false; f.src = p; };
      body.classList.add('pg'); const tools = el('span', { class: 'pg-t' }, b('뒤로', 'M10 3 5 8l5 5', () => win()?.history.back()), b('새로 고침', 'M13 8a5 5 0 1 1-1.6-3.7M13 2v3h-3', () => win()?.location.reload()), b('새 탭에서 열기', 'M9 3h4v4M13 3 7.500 8.500M7 4H3v9h9V9', () => window.open(d.path, '_blank', 'noopener'))); ctx.el.querySelector('.w-bar .w-name').after(tools); body.append(note, f, wait);
      const fail = () => { wait.hidden = false; wait.replaceChildren(el('p', { class: 'hint' }, 'X가 이 화면을 안쪽 창으로 열어 주지 않았어요.'), el('button', { type: 'button', class: 'btn', onclick: () => { out(d.path, {}); ctx.close(); } }, '따로 띄우기')); };
      f.addEventListener('load', () => { if (!doc()) return fail(); wait.replaceChildren(CK.wait('여는 중')); });
      CK.pageGo.set(ctx.id, go);
      const t = setInterval(() => {
        if (document.hidden) return; const c = doc(); if (!c) return;
        if (!wait.hidden && c.querySelector('[data-testid="primaryColumn"], main')) wait.hidden = true;
        const p = f.contentWindow.location.pathname + f.contentWindow.location.search; if (p !== d.path && clean(p)) ctx.save({ path: p });
        // 정지되거나 없는 계정이면 누구 이야기인지 밝힌다. X 의 안내만 보면 내 계정 일로 오해하기 쉽다.
        const who = /^\/(\w{1,15})$/.exec(f.contentWindow.location.pathname)?.[1], me = document.querySelector('[data-testid="AppTabBar_Profile_Link"]')?.pathname.slice(1), gone = who && !/^(home|explore|notifications|messages)$/.test(who) && who.toLowerCase() !== me?.toLowerCase() && !!c.querySelector('[data-testid="primaryColumn"] [data-testid="empty_state_header_text"], [data-testid="primaryColumn"] [data-testid="emptyState"]') && !c.querySelector('[data-testid="primaryColumn"] :is([data-testid="UserName"], article)');
        const say = gone ? `@${who} 계정의 상태예요. 내 계정과는 상관없어요.` : ''; if (note.textContent !== say) { note.textContent = say; note.hidden = !say; }
        const name = gone ? '@' + who : c.title.replace(/^\(\d+\+?\)\s*/, '').replace(/\s*\/\s*X$/, '').replace(/님$/, '') || 'X 창'; if (name !== d.name) { d.name = name; ctx.title(name.slice(0, 40)); }
      }, 400);
      const start = () => { if (document.hidden) document.addEventListener('visibilitychange', start, { once: true }); else f.src = d.path; };
      setTimeout(start, performance.now() - t0 > 4000 ? 0 : 1500); // 켜 둔 창은 본 화면이 뜬 다음에, 이 탭을 볼 때 연다
      return () => { clearInterval(t); CK.pageGo.delete(ctx.id); };
    }
  });
  // 창 안을 누르면 그 창이 맨 앞으로 온다
  if (!inside) addEventListener('blur', () => { const f = CK.root.activeElement; if (f?.classList?.contains('pg-f')) CK.raise(f.closest('.w')?.dataset.id); });
  CK.css(`
  .w-body.pg{position:relative;display:flex;flex-direction:column;padding:0;overflow:hidden}
  .pg-t{display:flex;gap:2px;flex:none;margin-left:auto}.w-page .w-bar button{opacity:1}
  .pg-f{flex:1;width:100%;min-height:0;border:0;background:var(--ck-page);display:block}
  .pg-w{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:8px;background:var(--ck-page);padding:20px;text-align:center}.pg-w[hidden]{display:none}
  .pg-n{flex:none;margin:0 12px 8px;padding:8px 12px;border-radius:10px;background:var(--ck-well);font-size:13px}.pg-n[hidden]{display:none}
  :host([data-drag]) iframe{pointer-events:none}
  `);
})();
