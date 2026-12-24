// 새로고침 위젯: 새 글이 쌓이면 알려 주고, 누르면 맨 위로 올라가 불러온다
(() => {
  const { el } = CK, $ = (s, r = document) => r.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const home = () => $('[data-testid="AppTabBar_Home_Link"], nav a[href="/home"]');
  // "새 게시물 12개 보기" 칸이나 위쪽 알약
  const fresh = () => {
    const pill = $('[data-testid="pillLabel"]'), cell = [...document.querySelectorAll('[data-testid="cellInnerDiv"]')].slice(0, 3).find(c => !c.querySelector('article') && c.querySelector('button') && /\d/.test(c.textContent) && c.textContent.length < 40);
    const n = cell && /\d+/.exec(cell.textContent.replace(/,/g, ''));
    return { btn: cell?.querySelector('button') || pill?.closest('button, [role="button"]') || null, n: n ? +n[0] : pill ? -1 : 0 };
  };
  CK.refresh = async () => {
    const top = scrollY < 400;
    scrollTo({ top: 0, behavior: top || still.matches ? 'auto' : 'smooth' });
    for (let i = 0; i < 40 && scrollY > 5; i++) await new Promise(r => setTimeout(r, 30));
    const f = fresh(); if (f.btn) f.btn.click(); else if (location.pathname === '/home') home()?.click(); else location.reload();
  };
  CK.register('refresh', {
    name: '새로고침', w: 200, h: 206, minW: 150, minH: 80,
    make(body, ctx) {
      const d = ctx.data, ic = el('span', { class: 'rf-ic' }), num = el('b', { class: 'rf-n' }), lab = el('span', { class: 'rf-l' });
      const btn = el('button', { type: 'button', class: 'rf-b', onclick: go }, ic, num);
      const every = el('select', { class: 'field rf-s', 'aria-label': '저절로 새로고침' }, [[0, '손으로만'], [30, '30초마다'], [60, '1분마다'], [180, '3분마다']].map(([v, t]) => el('option', { value: String(v) }, t)));
      every.value = String(d.sec || 0); every.addEventListener('change', () => { ctx.save({ sec: +every.value }); last = Date.now(); });
      body.classList.add('rf'); body.append(btn, lab, every);
      let last = Date.now(), dead = false, busy = false;
      const shape = () => { const v = CK.S.loader || 'paw'; ic.replaceChildren(CK.shapeEl(CK.shapes[v] ? v : 'paw', 34)); };
      async function go() {
        if (busy) return; busy = true; last = Date.now(); btn.classList.add('busy'); lab.textContent = '불러오는 중';
        const top = () => $('[data-testid="cellInnerDiv"] article')?.closest('[data-testid="cellInnerDiv"]') && CK.postPath($('[data-testid="cellInnerDiv"] article')), a = top();
        await CK.refresh(); // 글이 바뀌거나 X 의 고리가 사라질 때까지, 길어도 4초
        for (let i = 0; i < 40 && !dead; i++) { await new Promise(r => setTimeout(r, 100)); if (i > 5 && (top() !== a || !$('[data-testid="primaryColumn"] [role="progressbar"]:not([data-testid]) svg'))) break; }
        if (dead) return; busy = false; btn.classList.remove('busy'); draw(); CK.playAnim(ic, 'jump');
      }
      const draw = () => {
        if (busy) return; const n = fresh().n, t = n > 0 ? `새 글 ${n}개` : n < 0 ? '새 글이 있어요' : '새 글 기다리는 중';
        if (lab.textContent !== t) { lab.textContent = t; btn.setAttribute('aria-label', t + ', 새로고침'); num.textContent = n > 0 ? (n > 99 ? '99+' : n) : ''; num.hidden = !(n > 0); if (n) CK.playAnim(ic, 'jump'); }
      };
      shape(); draw(); requestAnimationFrame(() => ctx.fit());
      let sh = CK.S.loader; const off = CK.on(() => { if (sh !== CK.S.loader) { sh = CK.S.loader; shape(); } });
      const tick = setInterval(() => {
        if (document.hidden) return; draw();
        // 글을 읽거나 쓰는 중에는 저절로 올라가지 않는다
        if (d.sec && Date.now() - last > d.sec * 1000 && scrollY < 60 && location.pathname === '/home' && !$('[role="dialog"]') && !document.activeElement?.matches('[role="textbox"], textarea, input')) go();
      }, 1500);
      return () => { dead = true; clearInterval(tick); off(); };
    }
  });
  CK.css(`
  .w-body.rf{display:grid;justify-items:center;align-content:start;gap:7px;padding-top:8px}
  .rf-b{position:relative;width:72px;height:72px;display:grid;place-items:center;border:0;border-radius:50%;background:var(--ck-fill);color:var(--ck-onfill);box-shadow:var(--ck-pill)}.rf-b:active{transform:scale(.94)}
  .rf-n{position:absolute;right:-6px;top:-4px;min-width:26px;height:26px;padding:0 6px;border-radius:13px;background:var(--ck-card);color:var(--ck-text);box-shadow:0 0 0 2px var(--ck-ink);font-size:14px;line-height:26px}.rf-n[hidden]{display:none}
  .w.in>.w-body.rf{grid-template-columns:auto 1fr auto;align-items:center;justify-items:start;gap:12px;padding:0 12px 12px 14px}.w.in>.rf .rf-b{width:40px;height:40px;box-shadow:none}.w.in>.rf .rf-ic{scale:.62}.w.in>.rf .rf-n{right:-8px;top:-6px;min-width:22px;height:22px;font-size:12px;line-height:22px}
  .rf-l{font-weight:700}.rf-s{width:auto;padding:5px 8px;font-size:13px}
  `);
})();
