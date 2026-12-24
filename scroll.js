// 스크롤바. 페이지는 아이콘이 걸어 다니는 막대, 안쪽 칸은 재질에 맞춘 막대.
(() => {
  const { el } = CK, still = matchMedia('(prefers-reduced-motion: reduce)');
  CK.bars = [['icon', '아이콘'], ['bar', '막대'], ['none', '숨기기']];
  let box = null, thumb, face, trail, win, raf = 0, idle = 0, drag = null, shown = '', awake = false;
  const D = document.documentElement;
  const max = () => Math.max(0, D.scrollHeight - innerHeight);
  const active = () => !CK.paused && host() && CK.S.bar !== 'none';
  const host = () => CK.host.dataset.size !== 'phone' && !D.hasAttribute('data-ck-mini'); // 손가락으로 쓰는 화면은 원래 막대가 없다
  // 고른 아이콘이 없으면 지금 컨셉의 아이콘을 빌린다
  const iconId = () => { const S = CK.S, c = [S.barIcon, S.loader, S.cursor, S.icons?.like, 'paw']; return c.find(v => v && (v.startsWith('img:') || CK.shapes[v])); };

  function build() {
    trail = el('i', { class: 'sb-trail' }); win = el('div', { class: 'sb-win' }, trail); face = el('i', { class: 'sb-face' });
    thumb = el('div', { class: 'sb-thumb', role: 'scrollbar', tabindex: '0', 'aria-label': '페이지 스크롤', 'aria-orientation': 'vertical', 'aria-valuemin': '0', 'aria-valuemax': '100' }, face);
    box = el('div', { class: 'sb' }, el('i', { class: 'sb-line' }), win, thumb);
    box.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault();
      const r = box.getBoundingClientRect(), t = thumb.getBoundingClientRect(), on = e.composedPath().includes(thumb);
      drag = on ? e.clientY - t.top : t.height / 2; box.setPointerCapture(e.pointerId); box.classList.add('hold');
      if (!on) to(e.clientY, r, t.height);
    });
    box.addEventListener('pointermove', e => { if (drag != null) to(e.clientY, box.getBoundingClientRect(), thumb.offsetHeight); });
    const end = () => { drag = null; box.classList.remove('hold'); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end); box.addEventListener('lostpointercapture', end);
    thumb.addEventListener('keydown', e => {
      const k = { ArrowDown: 80, ArrowUp: -80, PageDown: innerHeight * .9, PageUp: -innerHeight * .9, Home: -1e9, End: 1e9 }[e.key]; if (!k) return;
      e.preventDefault(); Math.abs(k) > 1e8 ? scrollTo({ top: k > 0 ? max() : 0 }) : scrollBy({ top: k });
    });
  }
  // 되는 브라우저에서는 손잡이를 스크롤에 직접 묶는다. 스크롤할 때마다 자리를 계산하지 않아 훨씬 가볍다.
  const tied = CSS.supports('animation-timeline: scroll()'), walks = () => CK.S.bar === 'icon' && CK.S.barTrail && !still.matches;
  const to = (y, r, h) => scrollTo({ top: Math.max(0, Math.min(1, (y - r.top - drag) / (r.height - h))) * max(), behavior: 'instant' });
  function place() {
    raf = 0; if (!box || !box.isConnected) return;
    const m = max(); if (box.hidden !== m < 40) box.hidden = m < 40; if (m < 40) return;
    box.classList.toggle('tied', tied); if (tied) { const h = thumb.offsetHeight + 'px'; if (box.style.getPropertyValue('--th') !== h) box.style.setProperty('--th', h); if (!walks()) { thumb.style.transform = ''; return stir(); } }
    const H = box.clientHeight - thumb.offsetHeight, k = Math.min(1, scrollY / m), y = H * k;
    if (!tied) thumb.style.transform = `translateY(${y.toFixed(1)}px)`;
    // 발자국은 두 겹을 반대로 밀어서 보이는 길이만 바꾼다. 높이를 바꾸면 매번 배치를 다시 해서 버벅인다.
    win.style.transform = `translateY(${(y - H - 40).toFixed(1)}px)`; trail.style.transform = `translateY(${(H + 40 - y).toFixed(1)}px)`;
    if (walks()) face.style.rotate = (Math.sin(scrollY / 46) * 13).toFixed(1) + 'deg'; // 걷는 것처럼 뒤뚱
    stir();
  }
  // 스크롤하는 동안만 또렷하게
  function stir() {
    if (!awake) { awake = true; box.classList.add('wake'); }
    clearTimeout(idle); idle = setTimeout(() => { awake = false; box.classList.remove('wake'); face.style.rotate = ''; thumb.setAttribute('aria-valuenow', String(Math.round(Math.min(1, scrollY / (max() || 1)) * 100))); }, 700);
  }
  const ask = () => { if (!raf && box) raf = requestAnimationFrame(place); };
  addEventListener('scroll', () => { if (!box || box.hidden) return; tied && !walks() ? stir() : ask(); }, { passive: true }); addEventListener('resize', () => { paint(); ask(); });

  async function paint() {
    const on = active(), kind = CK.S.bar, id = iconId();
    D.toggleAttribute('data-ck-bars', !CK.paused); D.toggleAttribute('data-ck-nobar', on || kind === 'none' && !CK.paused);
    if (D.dataset.ckBar !== (on ? kind : '')) D.dataset.ckBar = on ? kind : '';
    CK.host.dataset.bar = on ? kind : '';
    // 안쪽 막대의 손잡이에 박는 작은 아이콘 (가면을 쓸 수 없는 자리라 색을 입힌 그림으로 만든다)
    const v = Chokgam.build({ ...CK.S, theme: CK.S.theme === 'off' ? 'flat' : CK.S.theme }, CK.dark), sh = CK.shapes[id] || CK.shapes.paw;
    const uri = c => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${sh[1] || sh[2]}" fill="${sh[1] ? c : 'none'}" fill-rule="evenodd" stroke="${sh[1] ? 'none' : c}" stroke-width="2.6" stroke-linecap="round"/></svg>`)}")`;
    CK.host.style.setProperty('--sbi', uri(v.onfill)); D.style.setProperty('--ck-sbi', uri(v.onfill));
    if (!D.style.getPropertyValue('--ck-fill')) D.style.setProperty('--ck-sbf', v.fill); else D.style.removeProperty('--ck-sbf');
    if (!on) { box?.remove(); return; }
    if (!box) build();
    if (!box.isConnected) { CK.mount(); CK.layer.append(box); }
    const key = kind + id; if (key !== shown) {
      shown = key; face.removeAttribute('style'); trail.removeAttribute('style');
      if (kind === 'icon') {
        if (id.startsWith('img:')) { const u = await CK.images.url(id.slice(4)); face.style.background = `url("${u}") center/contain no-repeat`; trail.style.setProperty('--m', CK.shapeUrl('paw')); }
        else { face.style.background = 'currentColor'; face.style.webkitMask = CK.shapeUrl(id) + ' center/contain no-repeat'; trail.style.setProperty('--m', CK.shapeUrl(id)); }
        box.classList.toggle('pic', id.startsWith('img:'));
      }
    }
    ask();
  }
  CK.on(paint);
  // 글이 이어서 불려 오면 길이가 바뀐다
  CK.ready.then(() => { const w = () => document.body ? new ResizeObserver(ask).observe(document.body) : setTimeout(w, 50); w(); });

  const BAR = (r, f, i) => `${r}::-webkit-scrollbar{width:14px;height:14px}${r}::-webkit-scrollbar-button,${r}::-webkit-scrollbar-corner{display:none;width:0;height:0;background:none}${r}::-webkit-scrollbar-track{background:transparent}${r}::-webkit-scrollbar-thumb{min-height:44px;min-width:44px;border:2px solid transparent;border-radius:9px;background:${i} center/9px no-repeat padding-box,linear-gradient(${f} 0 0) padding-box}`;
  CK.barCss = BAR;
  CK.css(`
  *{scrollbar-color:auto!important}*:not(.rack,.p-tabs,.seg){scrollbar-width:auto!important}
  ${BAR('*', 'var(--ck-fill)', 'var(--sbi)')}.rack::-webkit-scrollbar,.p-tabs::-webkit-scrollbar{display:none}
  :host([data-skin=retro]) *::-webkit-scrollbar-thumb,:host([data-skin=pixel]) *::-webkit-scrollbar-thumb,:host([data-skin=brutal]) *::-webkit-scrollbar-thumb{border-radius:0}
  .sb{position:fixed;right:0;top:0;bottom:0;width:34px;padding:0;pointer-events:auto;z-index:50000;touch-action:none;opacity:.5;transition:opacity .15s;contain:layout style}
  .sb[hidden],:host([data-panel=right]) .sb{display:none}.sb:is(:hover,.wake,.hold,:focus-within){opacity:1}
  .sb-line{position:absolute;left:16px;top:10px;bottom:10px;width:0;border-left:3px dotted var(--ck-line);opacity:0;transition:opacity .15s}.sb:is(:hover,.hold,:focus-within) .sb-line,:host([data-trail]) .sb-line{opacity:1}:host(:not([data-trail])) .sb-win{display:none}
  .sb-win{position:absolute;left:11px;top:0;width:13px;height:100%;overflow:hidden;pointer-events:none;will-change:transform}
  .sb-trail{position:absolute;left:0;top:4px;width:13px;height:100%;will-change:transform;background:var(--ck-ink);opacity:.4;-webkit-mask:var(--m) 0 0/13px 24px repeat-y;pointer-events:none}
  .sb-thumb{position:absolute;left:1px;top:0;width:32px;height:38px;display:grid;place-items:center;cursor:grab;color:var(--ck-onfill);background:var(--ck-fill);border-radius:min(calc(var(--ck-round) + 2px),16px);outline-offset:-4px}
  @keyframes sb-go{to{translate:0 calc(100vh - var(--th,38px))}}.sb.tied .sb-thumb{animation:sb-go linear both;animation-timeline:scroll(root block)}
  .sb.hold .sb-thumb{cursor:grabbing}.sb-thumb:hover .sb-face{scale:1.16}.sb-face{width:21px;height:21px;transition:scale .15s}
  .sb.pic .sb-thumb{background:none;width:34px;height:44px;left:0}.sb.pic .sb-face{width:34px;height:42px}
  :host([data-bar=bar]) .sb{width:18px}:host([data-bar=bar]) :is(.sb-line,.sb-win){display:none}:host([data-bar=bar]) .sb-thumb{left:4px;width:10px;height:76px;border-radius:min(var(--ck-round),6px)}:host([data-bar=bar]) .sb-thumb:hover{left:2px;width:14px}:host([data-bar=bar]) .sb-face{display:none}
  :host([data-skin=comic]) .sb-thumb,:host([data-skin=brutal]) .sb-thumb{border:2.5px solid var(--ck-text)}
  :host([data-skin=clay]) .sb-thumb,:host([data-skin=neu]) .sb-thumb,:host([data-skin=candy]) .sb-thumb{box-shadow:var(--ck-pill)}
  :host([data-skin=crayon]) .sb-line{border-left:3px dashed color-mix(in srgb,var(--ck-ink) 40%,transparent)}:host([data-skin=retro]) .sb-line{left:4px;right:4px;width:auto;border:0;background:var(--ck-well);box-shadow:var(--ck-sink)}
  :host([data-skin=retro]) .sb-thumb{border-radius:0;background:var(--ck-card);color:var(--ck-text);box-shadow:var(--ck-raise)}:host([data-skin=pixel]) .sb-thumb{border-radius:0}
  `);
})();
