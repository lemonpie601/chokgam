// 글 속에 든 것(사진, 영상, 투표, 인용, 링크)과 불러오는 화면, 옛날 창의 제목 단추
(() => {
  const html = document.documentElement, { el } = CK;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const setAttr = (e, k, v) => { if (v == null) { if (e.hasAttribute(k)) e.removeAttribute(k); } else if (e.getAttribute(k) !== v) e.setAttribute(k, v); };

  CK.photoStyles = [['auto', '재질에 맞춤'], ['none', '그대로'], ['line', '얇은 선'], ['bold', '굵은 테두리'], ['soft', '둥글게'], ['print', '인화지'], ['tape', '마스킹 테이프'], ['stamp', '우표'], ['film', '필름'], ['mat', '액자'], ['corner', '사진 모서리']];
  const BY = { flat: 'line', clay: 'line', candy: 'soft', neu: 'line', bubble: 'soft', postit: 'tape', scrap: 'tape', comic: 'bold', brutal: 'bold', pixel: 'bold', retro: 'bold', polaroid: 'print', ticket: 'stamp', lace: 'mat', felt: 'mat', crayon: 'corner', blueprint: 'corner', liquid: 'soft', bento: 'soft', blob: 'soft', mesh: 'soft', memphis: 'bold', raw: 'line', paper: 'print', deco: 'line' };
  CK.loadAnims = [['walk', '발자국'], ['hop', '통통'], ['spin', '빙글'], ['beat', '두근'], ['swing', '흔들흔들'], ['x', '원래 X 모양']];
  CK.loadShape = () => { const S = CK.S; for (const v of [S.loader, S.barIcon, S.logo]) if (CK.shapes[v]) return v; return 'paw'; };

  /* 불러오는 모양. X 의 도는 고리와 우리 위젯이 같은 그림을 쓴다. */
  const FRAMES = `@keyframes ck-l-walk{0%{clip-path:inset(0 100% 0 0)}20%{clip-path:inset(0 75% 0 0)}40%{clip-path:inset(0 50% 0 0)}60%{clip-path:inset(0 25% 0 0)}80%,100%{clip-path:inset(0)}}
@keyframes ck-l-hop{0%,100%{transform:translateY(3px) scale(1.12,.86)}18%{transform:translateY(0) scale(.95,1.06)}50%{transform:translateY(-9px) scale(1)}82%{transform:translateY(0) scale(.95,1.06)}}
@keyframes ck-l-spin{to{transform:rotate(360deg)}}@keyframes ck-l-beat{0%,60%,100%{transform:scale(.86)}18%{transform:scale(1.1)}36%{transform:scale(.94)}48%{transform:scale(1.05)}}@keyframes ck-l-swing{0%,100%{transform:rotate(-22deg)}50%{transform:rotate(22deg)}}`;
  const TIMING = { walk: '1.5s steps(1)', hop: '.72s ease-in-out', spin: '1.3s linear', beat: '1.2s ease-in-out', swing: '1.1s ease-in-out' };
  function loadCss(sel) {
    const a = TIMING[CK.S.loadAnim] ? CK.S.loadAnim : 'walk', u = CK.shapeUrl(CK.loadShape()), w = a === 'walk';
    return `${sel}{width:${w ? 96 : 28}px!important;height:${w ? 20 : 28}px!important;background:var(--ck-ink,currentColor)!important;-webkit-mask:${u} 0 50%/${w ? '24px 18px repeat-x' : 'contain no-repeat'}!important;transform-origin:50% ${a === 'swing' ? '0' : a === 'hop' ? '100%' : '50%'};animation:ck-l-${a} ${TIMING[a]} infinite!important}@media (prefers-reduced-motion:reduce){${sel}{animation-duration:4s!important}}`;
  }
  const RING = '[role="progressbar"]:not([data-testid])';
  CK.loaderCss = () => {
    if (CK.S.theme === 'off' && !CK.S.loader || CK.S.loadAnim === 'x') return '';
    return `${FRAMES}${RING} svg>*{display:none!important}${RING} div:has(>svg){animation:none!important;width:auto!important;height:auto!important;display:flex;align-items:center;justify-content:center;overflow:visible!important}${loadCss(RING + ' svg')}`;
  };
  const waitEl = el('style'); CK.root.append(waitEl);
  CK.wait = text => el('div', { class: 'ck-wait', role: 'status' }, el('i', {}), text && el('span', {}, text));
  // 첫 화면(커다란 X 로고)도 지난번 색과 내 모양으로
  const SPLASH = '#placeholder', ALSO = '#ScriptLoadFailure'; // 묶지 않고 하나씩 적어야 브라우저가 빨리 건너뛴다
  let bootT;
  const boot = () => { clearTimeout(bootT); bootT = setTimeout(() => {
    if (CK.paused) return; if (CK.S.theme === 'off') return globalThis.ckBoot?.('');
    const c = getComputedStyle(html), page = c.getPropertyValue('--ck-page').trim(), ink = c.getPropertyValue('--ck-ink').trim(); if (!page || /[<>{}]/.test(page + ink)) return;
    const own = CK.S.loadAnim !== 'x';
    const each = f => f(SPLASH) + f(ALSO);
    globalThis.ckBoot?.(`html{background-color:${page};--ck-ink:${ink}}html body{background-color:transparent}${own ? FRAMES : ''}${each(SPLASH => `${SPLASH}{background-color:${page}!important}${own ? `${SPLASH} svg>*{display:none!important}${loadCss(SPLASH + ' svg')}` : `${SPLASH} svg{color:${ink}!important;fill:${ink}!important}`}`)}`);
  }, 600); };
  let was = '';
  CK.on(() => {
    const bs = document.getElementById('ck-boot'); if (bs) bs.media = CK.paused ? 'not all' : ''; // 원래 X 를 볼 때는 바탕색도 벗긴다
    const S = CK.S; setAttr(html, 'data-ck-deco', S.theme === 'off' ? null : S.deco); setAttr(html, 'data-ck-photo', S.theme === 'off' && S.photo === 'auto' ? null : S.photo === 'auto' ? BY[S.theme] || 'line' : S.photo);
    const k = [S.loader, S.barIcon, S.logo, S.loadAnim, S.theme, S.tint, CK.dark].join(); if (k === was) return; was = k;
    waitEl.textContent = FRAMES + loadCss('.ck-wait>i') + loadCss('.rf-b.busy .rf-ic>*').replace(/width:96px/g, 'width:48px').replace(/24px 18px/g, '12px 11px'); CK.toolWait(FRAMES + loadCss('.ck-wait>i')); boot();
  });

  /* X 에서 고른 강조색은 클래스마다 박혀 있다. 그 규칙을 찾아 지금 색으로 다시 칠한다. */
  const acc = document.createElement('style'); acc.id = 'ck-accent'; let seen = '', at = 0;
  // 밝은 X 를 어둡게 칠할 때 바꿀 색: 글자, 흐린 글자, 선, 흰 바탕, 옅은 회색
  const FLIP = { '15, 20, 25': ['var(--ck-text)', 'var(--ck-fill)'], '83, 100, 113': ['var(--ck-muted)', 'var(--ck-well)'], '239, 243, 244': ['var(--ck-line)', 'var(--ck-well)'], '207, 217, 222': ['var(--ck-line)', 'var(--ck-well)'], '247, 249, 249': ['var(--ck-line)', 'var(--ck-well)'], '255, 255, 255': ['var(--ck-text)', 'var(--ck-card)'] };
  CK.accentSweep = accent => {
    const flip = CK.dark && !CK.xdark; if (!accent && !flip && !acc.textContent || performance.now() - at < (seen.startsWith(accent + flip) ? 2500 : 0)) return; at = performance.now();
    const sheets = [...document.styleSheets].filter(s => !s.href && !/^ck-/.test(s.ownerNode?.id || '')); let n = 0; const lists = [];
    for (const s of sheets) { try { const r = s.cssRules; n += r.length; if (r.length > 200) lists.push(r); } catch {} }
    const k = accent + flip + n; if (k === seen) return; seen = k;
    const solid = `rgb(${accent})`, thin = `rgba(${accent}, `, out = [];
    const walk = rules => { for (const r of rules) {
      if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; }
      if (!r.style || r.style.length > 4 || !/^\.r-[\w-]+$/.test(r.selectorText)) continue;
      for (const p of r.style) { const v = r.style.getPropertyValue(p), bg = p === 'background-color'; let c = '';
        if (accent && v === solid) c = bg ? 'var(--ck-mark)' : 'var(--ck-ink)'; else if (accent && v.startsWith(thin)) c = 'color-mix(in srgb,var(--ck-ink) 12%,transparent)';
        else if (flip) { const m = /^rgba?\((\d+, \d+, \d+)(?:, ([\d.]+))?\)$/.exec(v), f = m && FLIP[m[1]]; if (f && !(m[1] === '255, 255, 255' && !bg)) c = m[2] ? `color-mix(in srgb,${f[bg && m[1] !== '15, 20, 25' ? 1 : 0]} ${Math.round(m[2] * 100)}%,transparent)` : f[bg ? 1 : 0]; }
        if (c) out.push(`html[data-ck-theme] ${r.selectorText}:not([data-testid="icon-verified"]){${p}:${c}!important}`); }
    } };
    lists.forEach(walk); const css = out.join(''); if (!acc.isConnected) document.head.append(acc); if (acc.textContent !== css) acc.textContent = css;
  };

  /* 글 속 사진, 카드, 인용, 투표에 이름표를 단다 */
  const done = new WeakSet(), tries = new WeakMap(); // 처음엔 테두리 상자가 아직 없을 수 있어 몇 번 더 본다
  const boxed = (e, stop, max = 12) => { for (let i = 0; e && e !== stop && i < max; e = e.parentElement, i++) { const c = getComputedStyle(e); if (parseFloat(c.borderTopLeftRadius) >= 4 && parseFloat(c.borderTopWidth) > 0) return e; } return null; };
  CK.markMedia = () => {
    if (CK.S.sharp) for (const p of $$('article [data-testid="tweetPhoto"]')) if (!seenPic.has(p) && p.querySelector('img')) { seenPic.add(p); eye.observe(p); }
    for (const p of $$('article :is([data-testid="tweetPhoto"],[data-testid="videoPlayer"],[data-testid="card.wrapper"]), [data-testid="attachments"] :is(img,video)')) {
      if (done.has(p)) continue; const w = p.getBoundingClientRect().width; if (w < 60) continue; const n = tries.get(p) || { c: 0, t: performance.now() }; tries.set(p, n); if (++n.c > 5 && performance.now() - n.t > 3000) done.add(p); // 테두리가 늦게 생기기도 한다
      const box = boxed(p, p.closest('article, [data-testid="attachments"]')); if (box) { done.add(p); setAttr(box, 'data-ck-media', box.dataset.testid === 'card.wrapper' && !box.querySelector('[data-testid="videoPlayer"]') ? 'card' : 'photo'); }
    }
    for (const q of $$('article [role="link"][tabindex="0"]')) if (!done.has(q)) { done.add(q); if (q.querySelector('[data-testid="User-Name"]')) setAttr(boxed(q, q.closest('article'), 3) || q, 'data-ck-quote', ''); }
    for (const b of $$('[data-testid="removePollButton"]')) if (!done.has(b)) { done.add(b); const box = boxed(b.parentElement, null, 6) || b.parentElement; setAttr(box, 'data-ck-poll', ''); }
  };

  /* 사진 선명하게: X 는 타임라인 사진을 긴 변 680 으로 줄여 보내고 늘려서 보여 준다. 화면에 필요한 크기만큼만 큰 것을 받아 바꿔 끼운다. */
  const STEP = [['small', 680], ['medium', 1200], ['large', 2048]], seenPic = new WeakSet();
  async function sharpen(box) {
    const img = box.querySelector('img'); if (!img || !CK.S.sharp || CK.paused || navigator.connection?.saveData || img.dataset.ckSharp === img.src) return;
    if (!img.complete) return void img.addEventListener('load', () => sharpen(box), { once: true });
    let u; try { u = new URL(img.src); } catch { return; } if (u.hostname !== 'pbs.twimg.com' || !u.pathname.startsWith('/media/') || !img.naturalWidth) return;
    const r = box.getBoundingClientRect(), k = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight) * devicePixelRatio, now = Math.max(img.naturalWidth, img.naturalHeight); if (k < 1.06) return;
    const want = STEP.find(s => s[1] >= now * k * .96) || STEP[2]; if (want[1] <= now || u.searchParams.get('name') === want[0]) return;
    const was = img.src; u.searchParams.set('name', want[0]); const big = new Image(); big.src = u.href;
    try { await big.decode(); } catch { return; } if (!img.isConnected || img.src !== was) return;
    const bg = box.querySelector('[style*="background-image"]'); if (bg) bg.style.backgroundImage = `url("${u.href}")`; img.src = u.href; img.dataset.ckSharp = img.src;
  }
  const eye = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); sharpen(e.target); } }), { rootMargin: '700px 0px' });

  /* 옛날 창: 제목 줄의 단추는 그림이 아니라 진짜로 눌린다. 접기, 크게 열기, 치우기. */
  CK.shut = new Map();
  const where = e => {
    if (CK.S.theme !== 'retro' || CK.paused || e.button) return null;
    const card = e.target.closest?.('[data-ck-card]'); if (!card || card.dataset.ckCard.includes('prev') || !card.closest('[data-testid="cellInnerDiv"], li')) return null;
    const r = card.getBoundingClientRect(), x = r.right - e.clientX, y = e.clientY - r.top; if (y < 0 || y > 34) return null;
    return { card, i: x > 78 ? -1 : x > 48 ? 0 : x > 28 ? 1 : 2 };
  };
  addEventListener('click', e => {
    const w = where(e); if (!w) return; const id = CK.postPath(w.card), shut = CK.shut.get(id); if (w.i < 0 && !shut || !id) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (w.i === 2) { CK.shut.set(id, 'gone'); CK.toast({ key: 'gone', title: '글을 치웠어요.', body: '이 탭을 닫을 때까지만 안 보여요.', action: '되돌리기', onaction: () => { CK.shut.delete(id); CK.schedule(); } }); }
    else if (w.i === 1 && !shut) { (w.card.querySelector(`a[href="${id}"]`) || w.card.querySelector('[data-testid="tweetText"]'))?.click(); return; }
    else shut ? CK.shut.delete(id) : CK.shut.set(id, 'fold');
    CK.schedule();
  }, true);
})();
