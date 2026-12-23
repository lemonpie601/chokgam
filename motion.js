// 화면 움직임: 글 등장, 마우스 올림, 단추, 화면 전환, 배경 흐름, 위젯 등장.
// 모두 용수철과 중력을 풀어 만든 키프레임이고, 끝나면 X 의 요소에 아무것도 남기지 않는다.
(() => {
  const DEF = { enterAnim: 'none', hoverAnim: 'tint', btnAnim: 'press', pageAnim: 'none', bgMove: 'none', widgetAnim: 'fade' };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const opt = k => CK.S[k] ?? DEF[k];
  const speed = () => (CK.S.animSpeed || 100) / 100;
  const themed = () => CK.S.theme !== 'off';
  const spring = CK.spring, drop = CK.drop;
  const clip = v => Math.max(0, Math.min(1, v));
  const list = o => Object.entries(o).map(([id, name]) => ({ id, name }));
  CK.motions = {
    enter: list({ none: '없음', fade: '조용히', rise: '떠오르기', unfold: '펼치기', pop: '톡', drop: '떨어지기', slide: '미끄러지기', flip: '뒤집기', swing: '흔들', zoom: '다가오기' }),
    hover: list({ none: '없음', tint: '은은한 색', lift: '들어 올리기', tilt: '기울기', grow: '커지기', wiggle: '도리도리', magnet: '자석' }),
    btn: list({ none: '없음', press: '꾹', jelly: '말랑', bounce: '통통', shake: '절레절레' }),
    page: list({ none: '없음', fade: '스르륵', slide: '옆에서', zoom: '다가오기', curtain: '커튼' }),
    bg: list({ none: '멈춤', drift: '흘러가기', rise: '떠오르기', sway: '살랑살랑' }),
    widget: list({ none: '없음', fade: '조용히', pop: '톡', drop: '떨어지기', swing: '흔들', unfold: '펼치기' })
  };
  // 키프레임 한 벌을 틀어 준다. fill 이 없으므로 끝나면(또는 실패하면) 원래 모습이다.
  function play(el, k, { delay = 0, add = false, limit = 0 } = {}) {
    if (!el || !k || still.matches) return;
    let ms = k.length * 1000 / 60 / speed();
    if (limit) ms = Math.min(ms, limit);
    if (delay) { // 기다리는 동안은 첫 모양을 붙들어 둔다 (fill 을 쓰지 않으려고)
      const all = ms + delay, at = delay / all;
      k = [{ ...k[0], offset: 0 }, ...k.map((f, i) => ({ ...f, offset: at + (1 - at) * i / (k.length - 1) }))];
      ms = all;
    }
    try { return el.animate(k, { duration: ms, easing: 'linear', composite: add ? 'add' : 'replace' }); } catch (e) { console.error('[촉감]', e); }
  }

  /* 글 등장 */
  const T = (x, o) => ({ transform: x, ...(o == null ? {} : { opacity: clip(o) }) });
  const ENTER = {
    fade: () => spring(420, 41, 1).map(x => T(`translateY(${6 * x}px)`, 1 - x)),
    rise: () => spring(230, 26, 1).map(x => T(`translateY(${18 * x}px)`, 1 - x * .85)),
    unfold: h => spring(240, 22, 1).map(x => { const s = 1 - .7 * x; return T(`translateY(${-h * (1 - s) / 2}px) scale(1,${s})`, 1 - x * .9); }),
    pop: () => spring(360, 19, 1).map(x => T(`scale(${1 - .06 * x})`, 1 - x * .85)),
    drop: () => drop(46).map((y, i) => T(`translateY(${y}px)`, .2 + i / 8)),
    slide: () => spring(240, 23, 1).map(x => T(`translateX(${-90 * x}px)`, 1 - x * .85)),
    flip: () => spring(160, 16, 1).map(x => T(`perspective(1100px) rotateX(${-55 * x}deg)`, 1 - x * .85)),
    swing: h => spring(190, 11, 1).map(x => T(`translateY(${-h / 2}px) perspective(1100px) rotateX(${-22 * x}deg) rotate(${3 * x}deg) translateY(${h / 2}px)`, 1 - x * .85)),
    zoom: () => spring(240, 24, 1).map(x => T(`scale(${1 - .22 * x})`, 1 - x * .9))
  };
  const seen = new Set(), watched = new WeakSet(), entering = new WeakMap();
  const enter = (el, id, delay) => ENTER[id] && play(el, ENTER[id](el.offsetHeight), { delay });
  const io = new IntersectionObserver(entries => {
    const id = opt('enterAnim');
    let n = 0;
    for (const { target: card } of entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)) {
      const key = CK.postPath(card);
      if (!key) continue;
      io.unobserve(card);
      if (seen.has(key)) continue;
      seen.add(key);
      if (seen.size > 800) seen.delete(seen.values().next().value);
      if (!themed() || document.hidden || !card.hasAttribute('data-ck-card')) continue;
      if (!CK.S.enterScroll && CK.scrolling()) continue; // 읽으며 내리는 중에는 조용히 나타난다
      const a = enter(card, id, Math.min(n++, 6) * 40);
      if (!a) continue;
      entering.set(card, a);
      // 어떤 이유로든 멈춰 있으면 걷어 낸다
      setTimeout(() => a.cancel(), a.effect.getTiming().duration + 1500);
    }
  });
  const watch = card => { if (!watched.has(card)) { watched.add(card); io.observe(card); } };
  new MutationObserver(ms => { for (const m of ms) if (m.target.hasAttribute('data-ck-card')) watch(m.target); })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-ck-card'] });
  document.querySelectorAll('[data-ck-card]').forEach(watch);

  /* 마우스 올림: 값 다섯 개(x, y, 가로축 기울기, 세로축 기울기, 커진 %)를 용수철로 따라간다 */
  const hov = new Map(); // card -> { p, v, t, anim }
  let cur = null, raf = 0, last = 0, down = false, px = 0, py = 0, box = null;
  const tick = now => {
    raf = 0;
    const dt = Math.min(.034, (now - last) / 1000 || .016) * speed(); last = now;
    if (cur && box && (opt('hoverAnim') === 'tilt' || opt('hoverAnim') === 'magnet')) aim();
    let busy = false;
    for (const [card, s] of hov) {
      if (!card.isConnected) { s.anim.cancel(); hov.delete(card); continue; }
      let moving = false;
      for (let i = 0; i < 5; i++) {
        for (let n = 0; n < 8; n++) { s.v[i] += (-300 * (s.p[i] - s.t[i]) - 26 * s.v[i]) * dt / 8; s.p[i] += s.v[i] * dt / 8; }
        if (Math.abs(s.p[i] - s.t[i]) > .02 || Math.abs(s.v[i]) > .1) moving = true; else { s.p[i] = s.t[i]; s.v[i] = 0; }
      }
      if (!moving && s.t.every(x => !x)) { s.anim.cancel(); hov.delete(card); continue; }
      const [x, y, rx, ry, g] = s.p;
      const tf = `${rx || ry ? `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) ` : ''}translate(${x}px,${y}px)${g ? ` scale(${1 + g / 100})` : ''}`;
      s.anim.effect.setKeyframes([{ transform: tf }, { transform: tf }]);
      busy ||= moving;
    }
    if (busy && !down && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf && !down) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function aim() {
    const s = hov.get(cur), id = opt('hoverAnim'); if (!s) return;
    const r = box.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, (px - r.left - r.width / 2) / (r.width / 2 || 1)));
    const ny = Math.max(-1, Math.min(1, (py - r.top - r.height / 2) / (r.height / 2 || 1)));
    s.t = id === 'lift' ? [0, -2, 0, 0, 0] : id === 'grow' ? [0, 0, 0, 0, 1.2] : id === 'tilt' ? [0, 0, -ny * 1.8, nx * 1.8, 0] : id === 'magnet' ? [nx * 3.5, ny * 3.5, 0, 0, 0] : [0, 0, 0, 0, 0];
  }
  const release = () => {
    if (!cur) return;
    const s = hov.get(cur); if (s) s.t = [0, 0, 0, 0, 0];
    cur = box = null; kick();
  };
  const drain = () => { cur = box = null; cancelAnimationFrame(raf); raf = 0; hov.forEach(s => s.anim.cancel()); hov.clear(); };
  addEventListener('pointermove', e => {
    const id = opt('hoverAnim');
    if (CK.scrolling()) return release(); // 가만둔 커서 밑으로 글이 지나갈 때는 반응하지 않는다
    if (id === 'none' || id === 'tint' || down || e.buttons || e.pointerType === 'touch' || still.matches || !themed()) return;
    // 움직이지 않는 바깥 상자로 판단해야 카드가 밀려나도 떨리지 않는다
    const wrap = e.target.closest?.('[data-ck-wrap]');
    const card = wrap && (wrap.matches('[data-ck-card]') ? wrap : wrap.querySelector('[data-ck-card]'));
    if (!card) return release();
    px = e.clientX; py = e.clientY;
    if (card !== cur) {
      release(); cur = card; box = wrap;
      if (id === 'wiggle') { play(card, spring(520, 12, 0, 12).map(x => T(`rotate(${x * 1.8}deg)`)), { add: true }); return; }
      if (!hov.has(card)) hov.set(card, { p: [0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0], t: [0, 0, 0, 0, 0], anim: card.animate([{ transform: 'none' }, { transform: 'none' }], { duration: 1, fill: 'forwards', composite: 'add' }) });
      aim();
    }
    kick();
  }, { capture: true, passive: true });
  addEventListener('scroll', release, { capture: true, passive: true });
  document.documentElement.addEventListener('pointerleave', release);

  /* 단추 */
  const Q = (s, fn) => s.map(fn);
  const BTN = {
    press: () => Q(spring(520, 24, 0, -2.6), x => ({ scale: `${1 + x}` })),
    jelly: () => Q(spring(380, 10, 0, 4), x => ({ scale: `${1 + x * .8} ${1 - x * .8}` })),
    bounce: () => Q([0, -4, -6.5, -8, -8.5, ...drop(8.5).slice(1)], y => ({ translate: `0px ${y}px` })),
    shake: () => Q(spring(1500, 15, 0, 190), x => ({ translate: `${x}px 0px` }))
  };
  const XBTN = '[data-testid="SideNav_NewTweet_Button"], [data-testid="tweetButton"], [data-testid="tweetButtonInline"], [data-testid$="-follow"], [data-testid$="-unfollow"], header[role="banner"] nav a, [data-ck-nav] a, [role="tab"]';
  const pressed = new WeakMap();
  let rescue = null, held = null;
  const press = b => {
    const id = opt('btnAnim'); if (!BTN[id] || still.matches || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    // 메뉴와 탭은 안쪽만 움직여 누르는 자리를 그대로 둔다
    const inner = b.matches('nav a, [role="tab"]') && b.firstElementChild;
    if (!inner) rescue = { b, r: b.getBoundingClientRect() };
    pressed.get(b)?.cancel();
    const a = play(inner || b, BTN[id]()); if (a) pressed.set(b, a);
  };
  const onDown = e => {
    if (e.button) return;
    down = true; cancelAnimationFrame(raf); raf = 0; rescue = null;
    // 등장 중인 글은 누르는 동안 세워 둔다. 그래야 뗄 때도 같은 곳이 눌린다.
    const card = e.target.closest?.('[data-ck-card]'), a = card && entering.get(card);
    if (a && a.playState === 'running') { a.pause(); held = a; }
  };
  addEventListener('pointerdown', e => {
    onDown(e);
    if (!e.button) { const b = e.target.closest?.(XBTN); if (b) press(b); }
  }, true);
  CK.root.addEventListener('pointerdown', e => { if (!e.button) { const b = e.target.closest?.('button, [role="tab"]'); if (b) press(b); } }, true);
  const onUp = e => {
    down = false;
    if (held) { if (held.playState === 'paused') held.play(); held = null; }
    const q = rescue; rescue = null;
    // 줄어든 단추의 가장자리에서 손을 뗐어도 눌린 것으로 친다
    if (q && e?.type === 'pointerup' && q.b.isConnected && !e.composedPath().includes(q.b) && e.clientX >= q.r.left && e.clientX <= q.r.right && e.clientY >= q.r.top && e.clientY <= q.r.bottom) q.b.click();
    if (hov.size) kick();
  };
  for (const t of ['pointerup', 'pointercancel', 'dragend']) addEventListener(t, onUp, true);
  addEventListener('blur', () => onUp());

  /* 화면 전환 */
  const PAGE = {
    fade: () => spring(300, 34, 1).map(x => ({ opacity: clip(1 - x * .85) })),
    slide: () => spring(300, 30, 1).map(x => T(`translateX(${48 * x}px)`, 1 - x * .9)),
    zoom: () => spring(300, 30, 1).map(x => ({ ...T(`scale(${1 - .06 * x})`, 1 - x * .9), transformOrigin: `50% ${Math.round(scrollY + innerHeight / 2)}px` }))
  };
  // 커튼은 X 를 건드리지 않고 위에 덮은 판이 중력처럼 점점 빠르게 올라간다
  function curtain(r, limit) {
    const c = CK.el('div', { class: 'ck-curtain', 'aria-hidden': 'true', style: { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' } }, CK.el('i'));
    CK.mount(); CK.layer.prepend(c);
    const a = play(c.firstChild, Array.from({ length: 22 }, (_, i) => T(`translateY(${-101 * (i / 21) ** 2}%)`)), { limit });
    if (!a) return c.remove();
    a.onfinish = a.oncancel = () => c.remove();
    setTimeout(() => c.remove(), 800);
    return a;
  }
  CK.css('.ck-curtain{position:absolute;overflow:hidden;pointer-events:none}.ck-curtain i{display:block;width:100%;height:100%;background:var(--ck-page);border-bottom:4px solid var(--ck-ink)}');
  const skip = p => /\/(compose|photo|video)(\/|$)|^\/i\/foundmedia/.test(p);
  let base = location.pathname, turning = null;
  function turn() {
    const id = opt('pageAnim');
    const col = document.querySelector('[data-testid="primaryColumn"]') || document.querySelector('main');
    if (!col || document.hidden || still.matches || id === 'none') return;
    turning?.cancel();
    if (id === 'curtain') { const r = col.getBoundingClientRect(); turning = curtain({ left: r.left, top: 0, width: r.width, height: innerHeight }, 400); }
    else turning = PAGE[id] && play(col, PAGE[id](), { limit: 400 });
  }
  const route = () => {
    const p = location.pathname;
    if (p === base || skip(p)) return; // 사진이나 글쓰기 창을 닫고 돌아온 것은 전환이 아니다
    base = p; setTimeout(turn, 30);
  };
  new MutationObserver(route).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('popstate', route);
  globalThis.navigation?.addEventListener('currententrychange', route);

  /* 배경 흐름: 무늬 한 칸만큼 옮기고 되돌아오면 이음새가 없다 */
  const sheet = document.createElement('style');
  function background() {
    const id = opt('bgMove'), p = id !== 'none' && !still.matches && themed() && CK.patternCss(CK.S.pattern);
    let css = '';
    if (p) {
      const [w, h] = p.size.split(' ').map(parseFloat), far = Math.max(w, h);
      let frames, sec;
      if (id === 'drift') { frames = `from{transform:translate(0,0)}to{transform:translate(${w}px,${h}px)}`; sec = far / 7; }
      else if (id === 'rise') { frames = `from{transform:translate(0,0)}to{transform:translate(0,${-h}px)}`; sec = h / 7; }
      else if (id === 'sway') { // 추처럼 좌우로 (단진동)
        frames = Array.from({ length: 33 }, (_, i) => `${i * 100 / 32}%{transform:translate(${(Math.sin(i * Math.PI / 16) * w / 2).toFixed(2)}px,0)}`).join('');
        sec = Math.max(14, w / 5);
      }
      if (frames) css = `@keyframes ck-bgmove{${frames}}html[data-ck-bg="pattern"] body::before{inset:${-h}px ${-w}px!important;animation:ck-bgmove ${(Math.max(sec, 6) / speed()).toFixed(2)}s linear infinite}html[data-ck-still] body::before{animation-play-state:paused!important}`;
    }
    if (css && !sheet.isConnected) document.documentElement.append(sheet);
    if (sheet.textContent !== css) sheet.textContent = css;
  }
  const rest = () => document.documentElement.toggleAttribute('data-ck-still', document.hidden);
  document.addEventListener('visibilitychange', () => { rest(); if (document.hidden) drain(); });

  /* 위젯, 설정 창, 알림, 그림 고르기 */
  // 위젯의 transform 은 자리를 뜻하므로 그 뒤에 덧붙인다 (composite add)
  const WIDGET = {
    fade: () => spring(500, 45, 1).map(x => T(`translateY(${5 * x}px)`, 1 - x)),
    pop: () => spring(380, 27, 1).map(x => T(`scale(${1 - .07 * x})`, 1 - x)),
    drop: () => drop(30).map((y, i) => T(`translateY(${y}px)`, i / 6)),
    swing: h => spring(260, 13, 1).map(x => T(`translateY(${-h / 2}px) rotate(${9 * x}deg) translateY(${h / 2}px)`, 1 - x)),
    unfold: h => spring(300, 24, 1).map(x => { const s = 1 - .85 * x; return T(`translateY(${-h * (1 - s) / 2}px) scale(1,${s})`, 1 - x); })
  };
  const shown = new WeakSet();
  const widget = (el, id) => WIDGET[id] && play(el, WIDGET[id](el.offsetHeight), { add: true });
  const added = ms => {
    for (const m of ms) for (let n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.classList.contains('veil')) n = n.querySelector('.picker') || n;
      if (!n.matches('.w, .panel, .toast, .picker') || shown.has(n)) continue;
      shown.add(n); // 옆칸을 드나들며 다시 붙는 것은 건너뛴다
      if (!document.hidden) widget(n, opt('widgetAnim'));
    }
  };
  const mo = new MutationObserver(added);
  for (const root of [CK.layer, CK.toasts]) { root.querySelectorAll('.w, .panel, .toast, .picker').forEach(n => shown.add(n)); mo.observe(root, { childList: true, subtree: true }); }

  /* 설정 창에서 미리 보기 */
  const before = new WeakMap(); // 견본의 원래 모양
  CK.previewMotion = (kind, id, el) => {
    if (!el || still.matches) return;
    el.getAnimations().forEach(a => a.cancel());
    if (kind === 'enter') return enter(el, id, 0);
    if (kind === 'btn') return BTN[id] && play(el, BTN[id]());
    if (kind === 'widget') return widget(el, id);
    if (kind === 'page') return id === 'curtain' ? curtain(el.getBoundingClientRect()) : PAGE[id] && play(el, id === 'zoom' ? PAGE.zoom().map(f => ({ ...f, transformOrigin: '50% 50%' })) : PAGE[id]());
    if (kind === 'hover') {
      const up = [...spring(300, 26, 1).map(x => 1 - x), ...Array(20).fill(1), ...spring(300, 26, 1)];
      const F = { lift: v => `translateY(${-6 * v}px)`, grow: v => `scale(${1 + .05 * v})`, tilt: v => `perspective(500px) rotateX(${7 * v}deg) rotateY(${-9 * v}deg)`, magnet: v => `translate(${6 * v}px,${-4 * v}px)` };
      if (id === 'wiggle') return play(el, spring(520, 12, 0, 12).map(x => T(`rotate(${x * 7}deg)`)));
      return F[id] && play(el, up.map(v => T(F[id](v))));
    }
    if (kind === 'bg') {
      // 견본 안에 더 큰 무늬 판을 잠깐 깔아 움직인다
      const p = CK.patternCss(CK.S.pattern) || CK.patternCss('dot');
      const [w, h] = p.size.split(' ').map(parseFloat);
      el.querySelector(':scope > .ck-bgtry')?.remove();
      const i = CK.el('i', { class: 'ck-bgtry', style: { position: 'absolute', inset: `${-h}px ${-w}px`, 'pointer-events': 'none', background: `${p.image} 0 0/${p.size}` } });
      const old = before.get(el) || [el.style.position, el.style.overflow]; before.set(el, old);
      el.style.position = 'relative'; el.style.overflow = 'hidden'; el.append(i);
      const end = () => { i.remove(); if (!el.querySelector(':scope > .ck-bgtry')) { [el.style.position, el.style.overflow] = old; before.delete(el); } };
      const n = 240; // 4초, 견본은 알아보기 쉽게 조금 빠르게
      const at = { drift: t => [w * t, h * t], rise: t => [0, -h * t], sway: t => [Math.sin(t * Math.PI * 2) * w / 2, 0] }[id];
      if (!at) return end();
      const a = play(i, Array.from({ length: n + 1 }, (_, k) => T(`translate(${at(k / n)[0]}px,${at(k / n)[1]}px)`)));
      if (!a) return end();
      a.onfinish = end; return a;
    }
  };

  let prev = '';
  const sync = () => {
    background();
    // 고른 것이 바뀌면 남은 움직임을 걷어 낸다
    const now = opt('hoverAnim') + themed();
    if (now !== prev) { prev = now; drain(); }
  };
  still.addEventListener('change', sync);
  CK.on(sync);
  CK.ready.then(() => { rest(); sync(); });
})();
