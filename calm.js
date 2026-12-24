// 덜 피곤하게 쓰는 것들: 숫자 가리기, 집중 보기, 지난번에 본 자리. 그리고 예전에 시끄럽게 맞춰진 움직임을 한 번 줄인다.
(() => {
  const html = document.documentElement, first = self === top, $$ = s => [...document.querySelectorAll(s)];
  const attr = (e, k, on, v = '') => { if (on) { if (e.getAttribute(k) !== v) e.setAttribute(k, v); } else if (e.hasAttribute(k)) e.removeAttribute(k); };
  CK.on(() => {
    const S = CK.S, on = !CK.paused;
    attr(html, 'data-ck-quietnum', on && S.quietNum); attr(html, 'data-ck-focus', on && S.focus && first); attr(CK.host, 'data-focus', on && S.focus && first);
    attr(html, 'data-ck-hover', on && S.theme !== 'off' && S.hoverAnim === 'tint', 'tint'); attr(CK.host, 'data-trail', S.barTrail);
  });

  /* 지난번에 본 자리: 끝없는 타임라인에 멈출 곳을 만들어 준다 */
  let old = null, mark = '', done = false; const now = [], dwell = new Map();
  const eye = new IntersectionObserver(es => es.forEach(e => {
    const c = e.target; clearTimeout(dwell.get(c)); dwell.delete(c); if (!e.isIntersecting || document.hidden) return;
    dwell.set(c, setTimeout(() => { const p = CK.postPath(c); if (!p || now.includes(p)) return; now.push(p); clearTimeout(saveT); saveT = setTimeout(save, 1500); }, 600)); // 0.6초는 머물러야 본 것
  }), { threshold: .5 }), watched = new WeakSet();
  let saveT; const save = () => CK.local.set('seen', [...new Set([...now.slice(-120).reverse(), ...(old || [])])].slice(0, 160));
  CK.markSeen = () => {
    if (!first || !old || location.pathname !== '/home') return;
    const cards = $$('[data-ck-card]:not([data-ck-card~="prev"])').filter(c => c.querySelector('article') || c.matches('article')).map(c => ({ c, p: CK.postPath(c), y: c.getBoundingClientRect().top })).filter(x => x.p).sort((a, b) => a.y - b.y);
    for (const x of cards) if (!watched.has(x.c)) { watched.add(x.c); eye.observe(x.c); }
    if (!CK.S.seenMark || CK.paused) { $$('[data-ck-seen]').forEach(e => e.removeAttribute('data-ck-seen')); return; }
    if (!done && cards.length > 1) {
      const set = new Set(old), i = cards.findIndex((x, n) => set.has(x.p) && cards[n + 1] && set.has(cards[n + 1].p)); // 둘이 이어져야 진짜 그 자리다
      if (i === 0) done = true; else if (i > 0) { mark = cards[i].p; done = true; }
    }
    if (mark) for (const x of cards) { const w = x.c.closest('[data-ck-wrap]') || x.c; attr(w, 'data-ck-seen', x.p === mark); }
  };

  CK.toggleFocus = () => {
    const on = !CK.S.focus; CK.set('focus', on);
    if (on) CK.toast({ key: 'focus', title: '글만 남겼어요.', body: '메뉴는 마우스를 올리면 보여요.', action: '끄기', onaction: () => CK.set('focus', false) });
  };

  CK.ready.then(async () => {
    old = await CK.local.get('seen', []); CK.schedule?.();
    await CK.synced; if (!first || CK.S.quiet >= 1) return; await new Promise(r => setTimeout(r, 400));
    // 처음 한 번: 이미 쓰던 사람의 움직임도 조용하게. 되돌릴 수 있다.
    const calm = CK.moods.calm[2], loud = Object.keys(calm).some(k => CK.S[k] !== calm[k]), was = Object.fromEntries(Object.keys(calm).map(k => [k, CK.S[k]]));
    // 메뉴 아이콘이 서로 같으면 무엇이 무엇인지 알 수 없다. 하트만 남기고 원래대로 둔다.
    const S = CK.S, look = S.deco === 'soft' && S.theme !== 'off' ? { icons: S.icons?.like ? { like: S.icons.like } : {}, patStrong: S.pattern === 'none' ? S.patStrong : Math.min(S.patStrong, 18) } : {}, more = Object.keys(S.icons || {}).length > Object.keys(look.icons || S.icons || {}).length || look.patStrong < S.patStrong;
    for (const k in look) was[k] = S[k];
    // 예시 그대로 쓰던 장난감 블록은 제목이 돌기에 가려지지 않는 새 예시로 바꾼다. 손댄 것은 건드리지 않는다.
    const d = CK.design.docs().find(x => x.name === '장난감 블록' && x.css.length === 520 && x.css.includes('0 9px, transparent 10px')); if (d) CK.design.put(d.id, { css: CK.cssSamples.find(x => x[0] === '장난감 블록')[1] });
    CK.set({ ...calm, ...look, quiet: 1 });
    if (loud || more) CK.toast({ key: 'quiet', title: '움직임과 장식을 조용하게 줄였어요.', body: '꾸미기에서 언제든 다시 고를 수 있어요.', action: '되돌리기', onaction: () => CK.set(was), ms: 9000 });
  });
  CK.css(`
  :host([data-focus]) :is(.rack,.w:not(.w-page),.sb-line,.sb-win){opacity:0!important;pointer-events:none!important}:host([data-focus]) .rack *{pointer-events:none!important}
  `);
})();
