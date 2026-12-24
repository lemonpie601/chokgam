// 콕 집어 바꾸기: 화면에서 바꾸고 싶은 곳을 누르면 그 자리에서 고칠 것만 옆에 뜬다.
(() => {
  const { el } = CK, U = CK.parts, D = Chokgam.DEFAULTS;
  const anims = k => U.group('누를 때 움직임', U.pick(CK.anims.map(a => [a.id, a.name]), CK.S[k], v => { CK.set(k, v); setTimeout(() => U.trial(k)); }));
  const burst = (k, t) => U.group(t, U.pick(U.shapes(), CK.S[k], v => CK.set(k, v), 'icons'));
  const icon = (k, n) => U.group('모양', U.iconRow(k, n, true));
  const act = (k, anim, fx) => ({ keys: [anim, fx].filter(Boolean), icon: k, make: () => [anim && U.tryBox(anim), icon(k, CK.iconSlots[k][0]), anim && anims(anim), fx && burst(fx, '누르면 터지는 모양')] });
  const NAVS = { home: 'Home', explore: 'Explore', bell: 'Notifications', chat: 'DirectMessage', profile: 'Profile' };
  const card = { keys: ['theme', 'round', 'depth', 'gap'], make: () => [U.group('모습', U.quick()), U.group('색', U.tints(15)), U.group('', ...U.shape())] };
  const menu = k => ({ keys: ['navStyle', 'navHover'], icon: k, make: () => [k && icon(k, ''), U.group('메뉴 모양', U.pick(CK.navStyles, CK.S.navStyle, v => CK.set('navStyle', v))), U.group('마우스를 올릴 때', U.pick(CK.navHovers, CK.S.navHover, v => CK.set('navHover', v))), U.group('', U.row('꺼낼 메뉴 고르기', '', () => { stop(); CK.openNavSheet(); }))] });
  const t = (...ids) => ids.map(i => `[data-testid="${i}"]`).join();
  // 위에 있는 것일수록 먼저 고른다. [찾는 곳, 이름, 바꿀 것]
  const SPOTS = [
    [t('like', 'unlike'), '마음', act('like', 'likeAnim', 'fxLike')], [t('retweet', 'unretweet'), '재게시', act('retweet', 'rtAnim', 'fxRt')], [t('reply'), '답글', act('reply', 'replyAnim')], [t('bookmark', 'removeBookmark'), '북마크', act('bookmark', 'bmAnim')],
    ['article [role="group"] button[aria-haspopup]', '공유', act('share')],
    ['[data-testid^="UserAvatar-Container"]', '프로필 사진', { keys: ['avatar', 'avHover'], make: () => [U.group('모양', U.avatars()), U.group('마우스를 올릴 때', U.pick(CK.miniHovers, CK.S.avHover, v => CK.set('avHover', v)))] }],
    ['[data-testid="tweetPhoto"],[data-testid="videoPlayer"],[data-testid="card.wrapper"]', '사진', { keys: ['photo', 'sharp', 'shy'], make: () => [U.group('테두리', U.pick(CK.photoStyles, CK.S.photo, v => CK.set('photo', v))), U.group('', U.tog('sharp'), U.tog('shy'))] }],
    ['[data-testid="tweetText"],[data-testid="User-Name"]', '글씨', { keys: ['font', 'fontAll', 'readable'], make: () => [U.group('글꼴', U.pick([['', '원래대로'], ...CK.fonts.list().map(f => [f.id, f.name])], CK.S.font, v => CK.set('font', v))), U.group('', U.tog('fontAll'), U.tog('readable')), U.group('', U.row('내 글꼴 올리기', '', () => { stop(); CK.panel.open('font'); }))] }],
    ['header[role="banner"] h1', '로고', { keys: ['logo'], make: () => [U.group('모양', U.iconRow('logo', '로고', true))] }],
    ['[data-testid="SideNav_NewTweet_Button"],[data-testid^="tweetButton"]', '단추 색', { keys: ['tint'], make: () => [U.group('색', U.tints())] }],
    ...Object.entries(NAVS).map(([k, id]) => [`header [data-testid="AppTabBar_${id}_Link"]`, '메뉴의 ' + CK.iconSlots[k][0], menu(k)]),
    ['header[role="banner"] nav', '왼쪽 메뉴', menu()],
    ['[data-ck-compose]', '글쓰기 상자', card], ['[data-ck-card]', '글 상자', card], ['article', '글 상자', card],
    ['[data-testid="primaryColumn"] .r-6026j,[data-testid="primaryColumn"] [role="tablist"]', '위쪽 탭 색', { keys: ['tint'], make: () => [U.group('색', U.tints())] }],
    ['[data-testid="sidebarColumn"] section,[data-testid="sidebarColumn"] aside', '오른쪽 칸', { keys: ['side', 'hideTrends', 'hideFollow'], make: () => [U.group('', U.tog('side'), U.tog('hideTrends'), U.tog('hideFollow'))] }],
    ['[data-testid="GrokDrawer"],[data-testid="GrokDrawerHeader"],[data-testid="chat-drawer-root"],[data-testid="chat-drawer-main"]', '떠 있는 단추', { keys: ['hideFloat'], make: () => [U.group('', U.tog('hideFloat'))] }]
  ];
  const BACK = { keys: ['pattern', 'patSize', 'patStrong', 'bgImage', 'bgDim', 'bgBlur'], make: () => [U.group('배경', U.bgPick()),
    !CK.S.bgImage && U.group('무늬', U.patTiles()),
    CK.S.bgImage ? U.group('', U.slide('bgDim', '흐리게 덮기', 0, 90), U.slide('bgBlur', '뿌옇게', 0, 30)) : CK.S.pattern !== 'none' && U.group('', U.slide('patSize', '무늬 크기', 40, 260), U.slide('patStrong', '무늬 진하기', 10, 100)), U.group('색', U.tints(15))] };
  const SCROLL = { keys: ['bar', 'barIcon', 'barTrail'], make: () => [U.group('스크롤바', U.pick(CK.bars, CK.S.bar, v => CK.set('bar', v))), CK.S.bar === 'icon' && U.group('모양', U.iconRow('barIcon', '', true), U.tog('barTrail'))] };
  const widget = w => ({ keys: [], make: () => [U.group('모습', U.quick()), U.group('', U.row('이 위젯 치우기', '', () => { shut(); CK.tossWidget([w]); }), U.row('다른 위젯 넣기', '', () => { stop(); CK.panel.open('widget'); }))] });

  let cover = null, ring, tag, tip, pop = null, now = null;
  function under(x, y) {
    const back = { e: null, name: '배경', spot: BACK }, out = []; cover.style.pointerEvents = 'none';
    try {
      const w = CK.root.elementFromPoint(x, y);
      if (w && w !== CK.layer) { const s = w.closest('.sb'); if (s) return [{ e: s, name: '스크롤바', spot: SCROLL }]; const v = w.closest('.w'); if (v) return [{ e: v, name: (v.getAttribute('aria-label') || '') + ' 위젯', spot: widget(v.dataset.id) }, back]; }
      const l = document.elementsFromPoint(x, y).filter(e => e !== CK.host);
      for (const [sel, name, spot] of SPOTS) { const e = l[0]?.closest(sel); if (e && !out.some(o => o.spot === spot || o.e === e)) out.push({ e, name, spot }); }
      out.sort((a, b) => a.e.contains(b.e) ? 1 : b.e.contains(a.e) ? -1 : 0); return [...out, back];
    } finally { cover.style.pointerEvents = ''; }
  }
  const box = h => { const r = h?.e?.getBoundingClientRect(); ring.hidden = tag.hidden = !h; if (!h) return; const b = r ? [r.left - 4, r.top - 4, r.width + 8, r.height + 8] : [6, 6, document.documentElement.clientWidth - 12, innerHeight - 12];
    const top = Math.max(b[1], 4), end = Math.min(b[1] + b[3], innerHeight - 4); Object.assign(ring.style, { left: b[0] + 'px', top: top + 'px', width: b[2] + 'px', height: Math.max(0, end - top) + 'px' });
    tag.textContent = h.name; Object.assign(tag.style, { left: Math.max(b[0], 6) + 'px', top: (top > 34 ? top - 30 : top + 6) + 'px' }); };
  function draw() {
    if (!pop) return; const b = pop.querySelector('.pp-b'), y = b.scrollTop, f = CK.tool.activeElement, l = () => [...b.querySelectorAll('button,input')], i = b.contains(f) ? l().indexOf(f) : -1;
    b.replaceChildren(...now.spot.make().flat().filter(Boolean)); b.scrollTop = y; if (i >= 0) l()[i]?.focus({ preventScroll: true });
    cover.querySelector('.aim-u').disabled = !CK.canUndo();
    if (now.e && !now.e.isConnected) { ring.hidden = tag.hidden = true; } else box(now);
  }
  function shut() { pop?.remove(); pop = null; now = null; if (cover) { box(null); tip.hidden = false; } }
  function show(all, x, y, h = all[0]) {
    shut(); now = h; box(h); tip.hidden = true;
    const reset = () => { const o = Object.fromEntries(h.spot.keys.map(k => [k, D[k]])); if (h.spot.icon) o.icons = { ...CK.S.icons, [h.spot.icon]: '' }; CK.set(o); draw(); };
    pop = el('aside', { class: 'pp', role: 'dialog', 'aria-label': h.name + ' 바꾸기' }, el('div', { class: 'pp-t' }, el('b', {}, h.name), (h.spot.keys.length > 0 || h.spot.icon) && el('button', { type: 'button', class: 'txt', onclick: reset }, '원래대로'), el('button', { type: 'button', class: 'txt', onclick: shut }, '닫기')), all.length > 1 && el('div', { class: 'pp-n', role: 'group', 'aria-label': '겹친 자리 고르기' }, all.map(o => el('button', { type: 'button', 'aria-pressed': String(o === h), onclick: () => show(all, x, y, o) }, o.name))), el('div', { class: 'pp-b' }));
    cover.append(pop); draw();
    // 누른 곳 옆, 고치는 것을 가리지 않는 쪽에
    const W = pop.offsetWidth, vw = document.documentElement.clientWidth, r = h.e?.getBoundingClientRect(), small = r && r.width < vw * .35, col = document.querySelector('[data-testid="primaryColumn"]')?.getBoundingClientRect(), inCol = r && col && r.left >= col.left - 2 && r.right <= col.right + 2;
    // 타임라인 안의 것은 타임라인 바깥 오른쪽에 띄워 글을 가리지 않는다
    let left = inCol && col.right + 10 + W < vw - 10 ? col.right + 10 : small ? r.right + 14 : x + 24; if (left + W > vw - 10) left = small ? r.left - W - 14 : x - W - 24; if (vw < 700) left = (vw - W) / 2;
    const place = () => { const H = pop?.offsetHeight || 0; if (pop) pop.style.top = Math.max(10, Math.min(vw < 700 ? innerHeight : y - 60, innerHeight - H - 74)) + 'px'; };
    pop.style.left = Math.max(10, Math.min(left, vw - W - 10)) + 'px'; place();
    pop.querySelector('.pp-b button,.pp-b input')?.focus({ preventScroll: true });
  }
  function start() {
    if (cover) return; CK.mount(); if (CK.paused) CK.pause(false);
    ring = el('div', { class: 'aim-r', hidden: true }); tag = el('div', { class: 'aim-n', hidden: true }); tip = el('span', {}, '바꾸고 싶은 곳을 누르세요');
    cover = el('div', { class: 'aim-c' }, ring, tag, el('div', { class: 'aim-b', role: 'toolbar', 'aria-label': '콕 집어 바꾸기' }, tip, el('button', { type: 'button', class: 'txt aim-u', disabled: !CK.canUndo(), onclick: () => { CK.undoLook(); draw(); cover.querySelector('.aim-u').disabled = !CK.canUndo(); } }, '되돌리기'), el('button', { type: 'button', class: 'txt', onclick: () => stop() }, '끝내기')));
    const mine = e => e.composedPath().some(n => n.classList?.contains('pp') || n.classList?.contains('aim-b'));
    let raf = 0; cover.addEventListener('pointermove', e => { if (pop || mine(e)) return; const { clientX: x, clientY: y } = e; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => cover && !pop && box(under(x, y)[0])); });
    cover.addEventListener('click', e => { if (mine(e)) return; show(under(e.clientX, e.clientY), e.clientX, e.clientY); });
    CK.tool.append(cover); CK.host.toggleAttribute('data-aim', true); cover.querySelector('.aim-b button:last-child').focus({ preventScroll: true });
    addEventListener('keydown', key, true); addEventListener('scroll', moved, { passive: true });
  }
  const moved = () => { if (pop) { if (now.e && now.e.isConnected) box(now); } else box(null); };
  const key = e => { if (e.key !== 'Escape') return; e.stopPropagation(); e.preventDefault(); pop ? shut() : stop(); };
  function stop() { if (!cover) return; pop = null; now = null; cover.remove(); cover = null; CK.host.removeAttribute('data-aim'); removeEventListener('keydown', key, true); removeEventListener('scroll', moved); }
  CK.pick = { start, stop, draw, on: () => !!cover };

  CK.toolCss(`
  .aim-c{position:fixed;inset:0;pointer-events:auto;cursor:crosshair;z-index:95000}
  .aim-r{position:absolute;border-radius:12px;box-shadow:0 0 0 2.5px #14171a,0 0 0 5px #fff;pointer-events:none}
  .aim-n{position:absolute;padding:3px 10px;border-radius:8px;background:#14171a;color:#fff;font-size:13px;font-weight:600;line-height:20px;pointer-events:none;box-shadow:0 0 0 1.5px #fff;white-space:nowrap}
  .aim-b{position:absolute;left:50%;bottom:18px;translate:-50% 0;display:flex;align-items:center;gap:4px;padding:7px 8px 7px 10px;border-radius:14px;background:var(--ck-page);box-shadow:var(--ck-float);cursor:default;white-space:nowrap}.aim-b span{padding:0 10px 0 8px}
  .pp{position:absolute;width:min(340px,calc(100vw - 20px));max-height:min(520px,calc(100vh - 92px));display:flex;flex-direction:column;border-radius:16px;background:var(--ck-page);box-shadow:var(--ck-float);cursor:default;overflow:hidden}
  .pp-t{display:flex;align-items:center;gap:2px;padding:10px 8px 8px 18px;font-size:16px;border-bottom:1px solid var(--ck-line)}.pp-t b{flex:1}.pp-t .txt{font-size:14px}
  .pp-n{display:flex;flex-wrap:wrap;gap:4px;padding:8px 14px;border-bottom:1px solid var(--ck-line)}.pp-n button{padding:5px 10px;border:0;border-radius:8px;background:none;color:var(--ck-muted);font-size:13px}.pp-n button:hover{background:var(--ck-well)}.pp-n [aria-pressed=true]{background:var(--ck-well);color:var(--ck-text);font-weight:600}
  .pp-b{overflow:auto;padding:16px 18px 6px;scrollbar-width:thin;scrollbar-color:var(--ck-line) transparent}.pp-b .grp{margin-bottom:18px}.pp-b .try{top:-16px;margin:-16px -18px 14px;padding:8px 18px}.pp-b .row input[type=range]{width:170px}.pp-b .tile .smp{height:62px}
  `);
})();
