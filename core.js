// 설정, 저장소, 이미지 보관함, 떠 있는 창, 알림. 다른 파일은 모두 CK 를 통해 쓴다.
(() => {
  const { DEFAULTS, apply } = globalThis.Chokgam;
  const CK = globalThis.CK = { S: { ...DEFAULTS }, dark: false, types: {} };
  const tab = Math.random().toString(36).slice(2);
  const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };

  /* 설정 */
  const subs = new Set();
  CK.on = fn => { subs.add(fn); return () => subs.delete(fn); };
  // xdark 는 X 의 화면, dark 는 실제로 칠하는 화면. 사이버펑크는 X 가 밝아도 어둡게 칠한다.
  CK.emit = () => { CK.dark = !!(CK.xdark || CK.styles?.[CK.S.theme]?.dark); paintHost(); subs.forEach(f => f(CK.S)); };
  let saveT;
  CK.set = (k, v) => {
    Object.assign(CK.S, typeof k === 'object' ? k : { [k]: v });
    CK.emit();
    clearTimeout(saveT);
    saveT = setTimeout(() => alive() && chrome.storage.sync.set(CK.S), 200);
  };
  CK.setDark = d => { if (d !== CK.xdark) { CK.xdark = d; CK.emit(); } };

  /* 로컬 저장소 */
  CK.local = {
    get: (k, d) => new Promise(r => chrome.storage.local.get({ [k]: d }, v => r(v[k]))),
    set: (k, v) => new Promise(r => alive() ? chrome.storage.local.set({ [k]: v }, r) : r()),
    del: k => new Promise(r => chrome.storage.local.remove(k, r)),
    watch: (k, fn) => chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c[k]) fn(c[k].newValue); })
  };

  /* DOM 도우미: CK.el('button', { class: 'x', onclick: f, title: '...' }, '글자', 자식) */
  CK.el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') for (const p in v) e.style.setProperty(p, v[p]);
      else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...kids.flat().filter(x => x != null && x !== false));
    return e;
  };

  /* 화면 위층: 그림자 DOM 이라 X 스타일과 섞이지 않는다 */
  const host = document.createElement('div');
  host.id = 'ck-host';
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147482000;pointer-events:none;';
  const root = host.attachShadow({ mode: 'open' });
  const sheet = CK.el('style');
  CK.layer = CK.el('div', { class: 'layer' });
  CK.toasts = CK.el('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
  root.append(sheet, CK.layer, CK.toasts);
  CK.root = root; CK.host = host;
  CK.css = t => { sheet.textContent += t; };
  CK.mount = () => { if (!host.isConnected && document.body) document.body.append(host); };
  // 단축키가 X 로 새지 않게 한다. (X 는 n, l, j 같은 글자 키를 단축키로 쓴다)
  for (const t of ['keydown', 'keypress', 'keyup', 'paste', 'copy', 'cut']) host.addEventListener(t, e => e.stopPropagation());
  function paintHost() {
    apply(host, { ...CK.S, theme: ['off', 'glass'].includes(CK.S.theme) ? 'flat' : CK.S.theme }, CK.dark);
    host.style.setProperty('--ck-font', CK.fontStack()); host.dataset.skin = CK.S.theme; host.toggleAttribute('data-shy', !!CK.S.shy);
    host.style.setProperty('--ck-read', CK.S.fontAll ? CK.fontStack() : 'system-ui, "Pretendard", "Malgun Gothic", "Noto Sans CJK KR", sans-serif');
    host.style.colorScheme = CK.dark ? 'dark' : 'light';
  }
  // 스크롤 중이거나 막 멈췄을 때. 커서 밑으로 지나가는 것에 장난을 걸지 않으려고 쓴다.
  let scrolled = -1e4; addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true, capture: true });
  CK.scrolling = () => performance.now() - scrolled < 320;
  const FONTS = CK.FONTS = { gaegu: 'CK Gaegu', gamja: 'CK Gamja', pen: 'CK Pen', galmuri: 'CK Galmuri' };
  CK.fontStack = () => (FONTS[CK.S.font] ? `"${FONTS[CK.S.font]}", ` : '') + 'system-ui, "Pretendard", "Malgun Gothic", "Noto Sans CJK KR", sans-serif';

  /* 이미지 보관함: 긴 변 2560px, 3MB 까지는 원본 그대로 둔다. 화면에는 짧은 blob 주소로 건네 빨리 풀리게 하고, 목록에는 작은 그림을 따로 쓴다. */
  const cache = new Map(), small = new Map(), BIG = 2560;
  const read = f => new Promise((r, j) => { const x = new FileReader(); x.onload = () => r(x.result); x.onerror = j; x.readAsDataURL(f); });
  const toUrl = d => {
    const m = /^data:([\w/+.-]+);base64,/.exec(d || ''); if (!m) return d || '';
    const s = atob(d.slice(m[0].length)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return URL.createObjectURL(new Blob([u], { type: m[1] }));
  };
  const shrink = async (bmp, k, q) => { const c = new OffscreenCanvas(Math.max(1, Math.round(bmp.width * k)), Math.max(1, Math.round(bmp.height * k))), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height); return read(await c.convertToBlob({ type: 'image/webp', quality: q })); };
  const mini = bmp => shrink(bmp, Math.min(1, 240 / Math.min(bmp.width, bmp.height)), .85);
  CK.images = {
    async add(file) {
      if (!file || !file.type.startsWith('image/')) throw new Error('이미지 파일이 아니에요.');
      let data, w, h;
      const bmp = await createImageBitmap(file).catch(() => null);
      if (file.type === 'image/gif' || !bmp) {
        if (file.size > 4e6) throw new Error('이 파일은 4MB 아래로 줄여 주세요.');
        data = await read(file); w = bmp ? bmp.width : 300; h = bmp ? bmp.height : 300;
      } else {
        const k = Math.min(1, BIG / Math.max(bmp.width, bmp.height));
        w = Math.round(bmp.width * k); h = Math.round(bmp.height * k);
        data = k === 1 && file.size <= 3e6 && /png|jpeg|webp/.test(file.type) ? await read(file) : await shrink(bmp, k, .93);
      }
      const id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      await CK.local.set('img.' + id, data); if (bmp) { const t = await mini(bmp).catch(() => ''); bmp.close(); if (t) await CK.local.set('th.' + id, t); }
      const list = await CK.images.list();
      await CK.local.set('imgs', [...list, { id, name: file.name || '붙여 넣은 그림', w, h }]);
      return id;
    },
    data: id => CK.local.get('img.' + id, ''),
    url(id) {
      if (!id) return Promise.resolve('');
      if (!cache.has(id)) cache.set(id, CK.images.data(id).then(toUrl, () => '').then(u => { if (!u) cache.delete(id); return u; })); // 여럿이 한꺼번에 물어도 한 번만 푼다
      return cache.get(id);
    },
    thumb(id) {
      if (!small.has(id)) small.set(id, (async () => {
        let t = await CK.local.get('th.' + id, '');
        if (!t) { const u = await CK.images.url(id); if (!u) return ''; const im = new Image(); im.src = u; await im.decode(); const b = await createImageBitmap(im); t = await mini(b); b.close(); CK.local.set('th.' + id, t); } // 예전에 올린 그림
        return toUrl(t);
      })().catch(() => CK.images.url(id)));
      return small.get(id);
    },
    list: () => CK.local.get('imgs', []),
    forget: () => { cache.clear(); small.clear(); },
    async info(id) { return (await CK.images.list()).find(i => i.id === id); },
    async remove(id) {
      cache.delete(id); small.delete(id);
      await CK.local.del('img.' + id); await CK.local.del('th.' + id);
      await CK.local.set('imgs', (await CK.images.list()).filter(i => i.id !== id));
    }
  };
  // 보관함을 열어 하나 고르거나 새로 올린다. 취소하면 null.
  CK.pickImage = () => new Promise(async done => {
    let list = await CK.images.list();
    const end = v => { box.remove(); done(v); };
    const input = CK.el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
    const add = async files => {
      let last = null;
      for (const f of files) { try { last = await CK.images.add(f); } catch (e) { CK.toast({ title: e.message }); } }
      if (last) end(last);
    };
    input.addEventListener('change', () => add([...input.files]));
    const grid = CK.el('div', { class: 'pick-grid' });
    const draw = async () => {
      grid.replaceChildren(CK.el('button', { class: 'pick-add', type: 'button', onclick: () => input.click() }, '내 그림 올리기'));
      for (const im of [...list].reverse()) {
        const b = CK.el('button', { type: 'button', class: 'pick-img', title: im.name, 'aria-label': im.name, onclick: () => end(im.id) });
        CK.images.thumb(im.id).then(u => { b.style.backgroundImage = `url("${u}")`; });
        const x = CK.el('button', { type: 'button', class: 'pick-del', 'aria-label': im.name + ' 지우기', onclick: async e => { e.stopPropagation(); await CK.images.remove(im.id); list = await CK.images.list(); draw(); } }, '지우기');
        grid.append(CK.el('div', { class: 'pick-cell' }, b, x));
      }
    };
    draw();
    const box = CK.el('div', {
      class: 'veil', onclick: e => { if (e.target === box) end(null); },
      ondragover: e => e.preventDefault(), ondrop: e => { e.preventDefault(); add([...e.dataTransfer.files]); }
    }, CK.el('div', { class: 'picker', role: 'dialog', 'aria-label': '그림 고르기' },
      CK.el('div', { class: 'picker-top' }, CK.el('b', {}, '그림 고르기'), CK.el('button', { type: 'button', class: 'txt', onclick: () => end(null) }, '닫기')),
      CK.el('p', {}, '끌어다 놓아도 됩니다. 그림은 이 브라우저에만 저장돼요.'), grid, input));
    box.addEventListener('keydown', e => { if (e.key === 'Escape') end(null); });
    CK.layer.append(box);
    grid.firstChild.focus();
  });

  /* 알림 */
  CK.toast = ({ title, body, img, onclick, action, onaction, ms = 6000, key }) => {
    CK.mount();
    if (key) CK.toasts.querySelector(`[data-key="${key}"]`)?.remove();
    const t = CK.el('div', { class: 'toast' + (onclick ? ' go' : '') },
      img && CK.el('img', { src: img, alt: '' }),
      CK.el('div', { class: 'toast-t' }, CK.el('b', {}, title), body && CK.el('span', {}, body)),
      action && CK.el('button', { type: 'button', class: 'txt', onclick: e => { e.stopPropagation(); t.remove(); onaction(); } }, action));
    if (onclick) { t.tabIndex = 0; t.addEventListener('click', () => { t.remove(); onclick(); }); t.addEventListener('keydown', e => { if (e.key === 'Enter') t.click(); }); }
    if (key) t.dataset.key = key;
    CK.toasts.append(t);
    while (CK.toasts.children.length > 4) CK.toasts.firstChild.remove();
    let k = setTimeout(() => t.remove(), ms);
    t.addEventListener('pointerenter', () => clearTimeout(k));
    t.addEventListener('pointerleave', () => { k = setTimeout(() => t.remove(), 1800); });
    return t;
  };

  /* 위젯 등록과 창틀
     CK.register('memo', { name, w, h, bare, make(body, ctx) })
     ctx = { data, save(patch), close(), el, title(text), resize(w, h) }. make 는 정리 함수를 돌려줄 수 있다. */
  CK.register = (type, def) => { CK.types[type] = def; };
  let items = [], live = new Map(), top = 10;
  // 옆칸(서랍): X 오른쪽 칸 자리에 위젯을 차곡차곡 넣는다. it.dock 이 있으면 서랍 안.
  const rack = CK.rack = CK.el('div', { class: 'rack', hidden: true });
  CK.layer.append(rack);
  rack.append(CK.el('div', { class: 'rack-top' }, CK.el('b', {}, '내 서랍'), CK.el('button', { type: 'button', class: 'txt', onclick: () => { CK.toggleDrawer(); CK.panel.open('widget'); } }, '위젯 더하기'), CK.el('button', { type: 'button', class: 'txt', onclick: () => CK.toggleDrawer() }, '닫기')));
  // 옆칸 맨 아래에는 늘 더하기 단추가 있다
  const plus = CK.el('button', { type: 'button', class: 'rack-add', onclick: () => CK.panel.open('widget') }, '위젯 넣기'); rack.append(plus);
  const dockable = d => !d.bare || d.rack;
  const docked = () => items.filter(i => i.dock).sort((a, b) => a.dock - b.dock);
  const reorder = list => { list.forEach((i, n) => { i.dock = n + 1; const l = live.get(i.id); l && rack.append(l.el); }); };
  CK.dockWidget = (id, at = 99) => {
    const it = items.find(i => i.id === id); if (!it) return;
    const list = docked().filter(i => i !== it); list.splice(at, 0, it); it.dock = 1;
    const l = live.get(id); if (l) { l.el.classList.add('in'); }
    reorder(list); l && l.place(); store();
  };
  // 떠 있는 위젯이 X 의 펼친 창과 겹치면 그동안 숨긴다
  CK.avoid = k => { for (const l of live.values()) { if (l.it.dock) continue; const r = l.el.getBoundingClientRect(); l.el.classList.toggle('yield', !!k && r.left < k[2] && r.right > k[0] && r.top < k[3] && r.bottom > k[1]); } };
  CK.placeRack = r => { // r: 옆칸 자리, 없으면 숨긴다
    rack.hidden = !r; if (!r) return;
    for (const k of ['left', 'top', 'width', 'height']) { const v = Math.round(r[k]) + 'px'; if (rack.style[k] !== v) rack.style[k] = v; }
  };
  const store = () => CK.local.set('widgets', { by: tab, items: items.filter(i => !i.temp) }); // 잠깐 연 창은 이 탭에만 있다
  let storeT; const storeSoon = () => { clearTimeout(storeT); storeT = setTimeout(store, 250); };
  const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));

  // 좁은 화면: 옆칸이 없으므로 단추로 여닫는 서랍에 담는다. null 은 서랍을 안 쓰는 넓은 화면.
  CK.drawer = null;
  CK.setDrawer = on => {
    const v = on == null ? null : on ? CK.drawer || 'shut' : 'shut';
    if (v === CK.drawer) return;
    CK.drawer = v; rack.classList.toggle('drawer', v != null);
    if (v) { rack.hidden = v === 'shut'; rack.removeAttribute('style'); }
    CK.drawDock?.();
  };
  CK.toggleDrawer = () => { if (CK.drawer == null) return; CK.drawer = CK.drawer === 'open' ? 'shut' : 'open'; rack.hidden = CK.drawer === 'shut'; CK.relabel(); CK.drawDock?.(); if (!rack.hidden) CK.playAnim?.(rack, 'none'); };
  addEventListener('pointerdown', e => { if (CK.drawer === 'open' && !e.composedPath().includes(host)) CK.toggleDrawer(); }, true);
  const sized = () => { host.dataset.size = innerWidth < 700 ? 'phone' : innerWidth < 1265 ? 'tab' : 'pc'; const w = document.documentElement?.clientWidth; if (w) host.style.setProperty('--vw', w + 'px'); };
  sized(); addEventListener('resize', sized);
  CK.addWidget = (type, data = {}, at = {}) => {
    const d = CK.types[type]; if (!d) return;
    const n = items.length % 6;
    const it = { id: type + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), type, w: at.w || d.w, h: at.h || d.h, x: at.x ?? (d.bare ? (innerWidth - (at.w || d.w)) / 2 + (n - 2) * 24 : innerWidth - (at.w || d.w) - 90 - n * 26), y: at.y ?? (d.bare ? (innerHeight - (at.h || d.h)) / 2 + (n - 2) * 20 : 90 + n * 30), data };
    if (at.dock && dockable(d)) it.dock = docked().length + 1;
    if (at.temp) it.temp = true;
    items.push(it); show(it); store();
    // 처음 띄울 때 몇 픽셀이 모자라 스크롤이 생기면 그만큼 키운다
    if (!d.bare) requestAnimationFrame(() => { const l = live.get(it.id), b = l?.el.querySelector('.w-body'); if (!b) return; const more = b.scrollHeight - b.clientHeight; if (more > 0 && more < 60) { it.h += more + 1; l.place(); store(); } });
    if (it.dock) { if (at.first) CK.dockWidget(it.id, 0); rack.scrollTo({ top: at.first ? 0 : 1e6 }); }
    return it.id;
  };
  CK.widgets = () => items;
  CK.raise = id => { const l = live.get(id); if (l && !l.it.dock) l.el.style.zIndex = ++top; if (l?.it.min) { l.it.min = false; l.el.classList.remove('min'); } };
  CK.moveWidget = (id, p) => { const l = live.get(id); if (!l) return; if (l.it.dock) { l.it.dock = 0; l.el.classList.remove('in'); CK.layer.append(l.el); } Object.assign(l.it, p); CK.raise(id); l.place(); store(); };
  CK.replaceWidgets = list => {
    [...live.keys()].forEach(id => { const l = live.get(id); try { l.clean && l.clean(); } catch {} l.el.remove(); }); live.clear();
    items = list; [...items].sort((a, b) => (a.dock || 0) - (b.dock || 0)).forEach(show); store();
  };
  // 치우되, 적어 둔 것까지 그 자리로 되돌릴 수 있게
  CK.tossWidget = (ids, after) => {
    const kept = items.filter(i => ids.includes(i.id)).map(i => ({ ...i, data: structuredClone(i.data) })); if (!kept.length) return;
    const name = CK.types[kept[0].type].name; ids.forEach(CK.removeWidget); after?.();
    if (kept.every(k => k.temp)) return;
    CK.toast({ key: 'toss', title: kept.length > 1 ? `위젯 ${kept.length}개를 치웠어요.` : `${name}${/[가-힣]$/.test(name) && (name.charCodeAt(name.length - 1) - 44032) % 28 ? '을' : '를'} 치웠어요.`, action: '되돌리기', ms: 9000, onaction: () => { kept.forEach(k => { items.push(k); show(k); }); reorder(docked()); live.forEach(l => l.it.dock && l.place()); store(); after?.(); } });
  };
  // 방금 넣은 위젯이 어디 있는지 보여 준다
  CK.pointWidget = id => { const l = live.get(id); if (!l) return; if (l.it.dock) l.el.scrollIntoView({ block: 'nearest' }); l.el.classList.add('fresh'); setTimeout(() => l.el.classList.remove('fresh'), 1600); };
  CK.removeWidget = id => {
    const l = live.get(id); if (l) { try { l.clean && l.clean(); } catch {} l.el.remove(); live.delete(id); }
    items = items.filter(i => i.id !== id); store();
  };
  function show(it) {
    const d = CK.types[it.type]; if (!d || live.has(it.id)) return;
    CK.mount();
    const body = CK.el('div', { class: 'w-body' });
    const name = CK.el('span', { class: 'w-name' }, d.name);
    const inout = dockable(d) && CK.el('button', { type: 'button', onclick: () => { it.dock ? float(el.getBoundingClientRect()) : CK.dockWidget(it.id); label(); store(); } }, CK.el('i', { class: 'ic-dock' }));
    const label = () => { if (inout) { const t = it.dock ? '옆칸에서 꺼내기' : '옆칸에 넣기'; inout.title = t; inout.setAttribute('aria-label', t); inout.hidden = !it.dock && rack.hidden; } };
    const fold = CK.el('button', { type: 'button', 'aria-label': '접기', title: '접기, 펴기', onclick: () => { it.min = !it.min; el.classList.toggle('min', it.min); fold.setAttribute('aria-label', it.min ? '펴기' : '접기'); store(); } }, CK.el('i', { class: 'ic-fold' }));
    const bar = CK.el('div', { class: 'w-bar' }, name, inout, !d.bare && fold, CK.el('button', { type: 'button', 'aria-label': d.name + ' 닫기', title: '치우기', onclick: () => CK.tossWidget([it.id]) }, CK.el('i', { class: 'ic-x' })));
    const grip = CK.el('div', { class: 'w-grip', 'aria-hidden': 'true' });
    const el = CK.el('section', { class: `w w-${it.type}${d.bare ? ' bare' : ''}${it.min ? ' min' : ''}`, 'aria-label': d.name, 'data-id': it.id }, bar, body, grip);
    const float = r => { it.dock = 0; it.x = r.left; it.y = r.top; el.classList.remove('in'); CK.layer.append(el); el.style.zIndex = ++top; place(); };
    const place = () => {
      label();
      if (it.dock) { el.style.cssText = `height:${clamp(it.h, d.minH || 60, 900)}px`; return; }
      // 테두리가 두꺼운 재질은 그만큼 더 커야 안이 잘리지 않고, 창 이름과 단추 셋은 늘 다 보여야 한다
      const ex = el.offsetWidth - el.clientWidth, ey = el.offsetHeight - el.clientHeight;
      it.w = clamp(it.w, Math.max(d.minW || 120, d.bare ? 0 : 214) + (d.bare ? 0 : ex), innerWidth - 16); it.h = clamp(it.h, (d.minH || 60) + (d.bare ? 0 : ey), innerHeight - 16);
      el.style.width = it.w + 'px'; el.style.height = it.h + 'px';
      // 창은 늘 화면 안에 다 들어오게 보여 준다. 끄는 동안과 스티커는 밖으로 나가도 된다.
      const free = d.bare || el.classList.contains('drag'), high = it.min ? 40 : it.h;
      el.style.transform = `translate(${free ? clamp(it.x, 40 - it.w, innerWidth - 40) : clamp(it.x, 8, innerWidth - it.w - 8)}px, ${free ? clamp(it.y, 0, innerHeight - 36) : clamp(it.y, 8, innerHeight - high - 8)}px)`;
    };
    // 놓은 자리가 화면 끝이나 다른 창의 끝과 거의 맞으면 반듯하게 붙인다
    const settle = () => {
      if (d.bare || it.dock) return; const h = it.min ? 40 : it.h, G = 8, near = 14;
      const xs = [G, innerWidth - it.w - G], ys = [G, innerHeight - h - G], col = document.querySelector('[data-testid="primaryColumn"]')?.getBoundingClientRect(); if (col) xs.push(col.left - it.w - G, col.right + G);
      for (const [id, o] of live) { if (id === it.id || o.it.dock || CK.types[o.it.type].bare) continue; const r = o.el.getBoundingClientRect(); xs.push(r.left, r.right - it.w, r.right + G, r.left - it.w - G); ys.push(r.top, r.bottom - h, r.bottom + G, r.top - h - G); }
      const pull = (v, l, max) => { const best = l.filter(x => x >= G - 1 && x <= max + 1).sort((a, b) => Math.abs(a - v) - Math.abs(b - v))[0]; return best != null && Math.abs(best - v) <= near ? best : v; };
      it.x = Math.round(pull(clamp(it.x, G, innerWidth - it.w - G), xs, innerWidth - it.w - G)); it.y = Math.round(pull(clamp(it.y, G, innerHeight - h - G), ys, innerHeight - h - G));
      el.style.transition = 'transform .14s ease-out'; place(); setTimeout(() => { el.style.transition = ''; }, 180);
    };
    place(); el.classList.toggle('in', !!it.dock); if (!it.dock) el.style.zIndex = ++top;
    el.addEventListener('pointerdown', () => { if (!it.dock) el.style.zIndex = ++top; });
    const drag = (e, fn, moving) => {
      if (e.button) return;
      const sx = e.clientX, sy = e.clientY, o = { ...it }; let moved = false;
      const slot = m => { const n = docked().filter(i => i !== it).findIndex(i => { const r = live.get(i.id)?.el.getBoundingClientRect(); return r && m.clientY < r.top + r.height / 2; }); return n < 0 ? 99 : n; };
      const over = m => { if (rack.hidden) return false; const r = rack.getBoundingClientRect(); return m.clientX > r.left && m.clientX < r.right && m.clientY > r.top - 40; };
      const mv = m => { if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) < 4) return;
        if (!moved && moving && it.dock) { const r = el.getBoundingClientRect(); it.w = el.offsetWidth; float(r); o.x = r.left; o.y = r.top; o.w = it.w; }
        moved = true; if (moving) rack.classList.toggle('drop', dockable(d) && over(m)); el.classList.add('drag'); fn(m.clientX - sx, m.clientY - sy, o); place(); };
      const up = u => { rack.classList.remove('drop'); host.removeAttribute('data-drag'); removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); el.classList.remove('drag'); if (moved && moving && dockable(d) && over(u)) CK.dockWidget(it.id, slot(u)); if (moved && moving) settle(); if (moved) { el.addEventListener('click', c => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true, signal: AbortSignal.timeout(60) }); setTimeout(() => el.dispatchEvent(new CustomEvent('ck-dragend'))); store(); } };
      host.setAttribute('data-drag', ''); addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
    };
    const move = e => { if (e.composedPath().some(n => n.matches && n.matches('button, input, textarea, select, a, [contenteditable], [data-nodrag]'))) return; e.preventDefault(); drag(e, (dx, dy, o) => { it.x = clamp(o.x + dx, 40 - it.w, innerWidth - 40); it.y = clamp(o.y + dy, 0, innerHeight - 36); }, true); };
    bar.addEventListener('pointerdown', move);
    if (d.bare) body.addEventListener('pointerdown', move);
    grip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); drag(e, (dx, dy, o) => { it.w = o.w + dx; it.h = d.ratio && it.data.ratio ? (o.w + dx) / it.data.ratio : o.h + dy; }); });
    const l = { el, place, it };
    const ctx = {
      data: it.data, id: it.id, el,
      save: p => { Object.assign(it.data, p); storeSoon(); },
      close: () => CK.removeWidget(it.id),
      title: t => { name.textContent = t; },
      resize: (w, h) => { it.w = w; it.h = h; place(); storeSoon(); },
      docked: () => !!it.dock,
      // 옆칸에서는 내용만큼만 자리를 차지한다
      fit: (max = 420) => { l.fit = max; if (!it.dock || it.min || !el.isConnected || !el.offsetWidth) return; body.style.flex = 'none'; const mg = e => { const s = getComputedStyle(e); return parseFloat(s.marginTop) + parseFloat(s.marginBottom); }, h = Math.ceil(Math.min(max, bar.offsetHeight + body.scrollHeight + el.offsetHeight - el.clientHeight + mg(bar) + mg(body) + 1)); body.style.flex = ''; if (Math.abs(h - it.h) > 3) { it.h = h; place(); storeSoon(); } }
    };
    (it.dock ? rack : CK.layer).append(el);
    l.ctx = ctx; live.set(it.id, l);
    try { l.clean = d.make(body, ctx); } catch (e) { body.textContent = '이 위젯을 열지 못했어요.'; console.error('[촉감]', it.type, e); }
  }
  // 작은 창이었던 것을 뒤늦게 알았을 때 화면에서만 치운다. 저장된 것은 그대로다.
  let gone = false;
  CK.dropWidgets = () => { gone = true; for (const l of live.values()) { try { l.clean && l.clean(); } catch {} l.el.remove(); } live.clear(); rack.hidden = true; };
  CK.restore = async () => {
    if (!items.length) items = (await CK.local.get('widgets', { items: [] })).items;
    [...items].sort((a, b) => (a.dock || 0) - (b.dock || 0)).forEach(show);
    CK.local.watch('widgets', v => {
      if (!v || v.by === tab || gone) return; // 다른 탭에서 바뀐 것만 따라간다
      const ids = new Set(v.items.map(i => i.id));
      for (const [id, l] of live) if (!ids.has(id) && !l.it.temp) { try { l.clean && l.clean(); } catch {} l.el.remove(); live.delete(id); }
      const old = new Map(items.map(i => [i.id, i]));
      const temps = items.filter(i => i.temp);
      items = v.items.map(n => {
        const o = old.get(n.id); if (!o) return n;
        const changed = JSON.stringify(o.data) !== JSON.stringify(n.data);
        Object.assign(o, n, { data: Object.assign(o.data, n.data) });
        const l = live.get(o.id);
        if (l) { l.el.classList.toggle('in', !!o.dock); if (o.dock) { if (l.el.parentNode !== rack) rack.append(l.el); } else if (l.el.parentNode !== CK.layer) CK.layer.append(l.el); l.place(); if (changed && document.hidden) { try { l.clean && l.clean(); } catch {} l.el.remove(); live.delete(o.id); } }
        return o;
      });
      items.push(...temps);
      // 순서가 달라졌을 때만 다시 꽂는다. 그냥 꽂으면 안쪽 창이 새로 고쳐진다.
      const want = docked().map(i => live.get(i.id)?.el).filter(Boolean); const kids = [...rack.children].filter(e => e.classList.contains('w')); if (want.some((e, i) => kids[i] !== e)) want.forEach(e => rack.append(e));
      items.forEach(show);
    });
    addEventListener('resize', () => live.forEach(l => l.place()));
  };
  // 옆칸이 다시 보일 때, 숨어 있어 재지 못한 높이를 맞춘다
  CK.relabel = () => live.forEach(l => { l.place(); if (l.fit) requestAnimationFrame(() => l.ctx.fit(l.fit)); });
  let vis = true;
  CK.toggleWidgets = v => { vis = v ?? !vis; CK.layer.classList.toggle('hush', !vis); return vis; };

  /* 배경 일꾼에게 부탁하기 (창 열기, 멘션 탭) */
  CK.ask = msg => new Promise(r => { if (!alive()) return r(); chrome.runtime.sendMessage(msg, v => { void chrome.runtime.lastError; r(v); }); });

  // ready: 그려도 되는 때(지난번 모습을 기억해 두었으면 곧바로). synced: 저장된 진짜 설정을 읽은 때.
  CK.ready = new Promise(r => { CK.go = r; });
  CK.synced = new Promise(r => chrome.storage.sync.get(DEFAULTS, v => { const was = JSON.stringify(CK.S); Object.assign(CK.S, v); r(was !== JSON.stringify(CK.S)); }));
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area && area !== 'sync') return;
    let diff = false;
    for (const k in ch) if (k in DEFAULTS && CK.S[k] !== (ch[k].newValue ?? DEFAULTS[k])) { CK.S[k] = ch[k].newValue ?? DEFAULTS[k]; diff = true; }
    if (diff) CK.emit();
  });

  CK.css(`
  *{box-sizing:border-box}
  .layer,.toasts{font:14px/1.45 var(--ck-font);color:var(--ck-text);word-break:keep-all}
  .layer{position:fixed;inset:0;right:auto;width:var(--vw,100%);pointer-events:none}
  .field,.hint,small,.toast-t span,.mn span,.nt p{font-family:var(--ck-read)}
  .rack.dim{opacity:.35}.rack.dim>.w{pointer-events:none}
  .rack.away{opacity:0!important;pointer-events:none!important}.rack.away *{pointer-events:none!important}
  .ck-wait{display:grid;justify-items:center;gap:8px;padding:16px 8px;color:var(--ck-muted);font-size:13px}.ck-wait>i{display:block}
  :host([data-shy]) :is(.fr-img,.st-img,.nt img,.no-i){filter:blur(18px) saturate(.6);transition:filter .15s}:host([data-shy]) :is(.fr-stage,.w-sticker,.nt,.no-i):hover :is(.fr-img,.st-img,img),:host([data-shy]) .no-i:hover{filter:none}
  .layer.hush>.w{display:none}
  button,input,textarea,select{font:inherit;color:inherit}
  button{cursor:pointer}
  :is(button,input,textarea,select,[tabindex]):focus-visible{outline:2px solid var(--ck-ink);outline-offset:2px}
  .txt,.btn{flex:none;white-space:nowrap}
  .txt{border:0;background:none;padding:4px 6px;font-weight:700;color:var(--ck-ink);text-decoration:underline;text-underline-offset:3px}
  .btn{border:0;border-radius:min(var(--ck-round),14px);padding:8px 14px;background:var(--ck-fill);color:var(--ck-onfill);font-weight:700;box-shadow:var(--ck-pill)}
  .btn:active{transform:translateY(1px);box-shadow:var(--ck-sink)}
  .btn.soft{background:var(--ck-well);color:var(--ck-text);box-shadow:var(--ck-sink)}
  .field{width:100%;border:1px solid var(--ck-line);border-radius:min(var(--ck-round),12px);padding:8px 10px;background:var(--ck-well);color:var(--ck-text)}
  .w{position:absolute;left:0;top:0;display:flex;flex-direction:column;pointer-events:auto;background:var(--ck-card);border-radius:min(var(--ck-round),24px);box-shadow:var(--ck-float)}
  :host([data-skin=crayon]) .w:not(.bare){border:8px solid transparent;border-image:var(--ck-crayon) 40/13px/3px round;background-clip:border-box;border-radius:15px;box-shadow:none}
  :host([data-skin=comic]) .w:not(.bare){border:var(--ck-bw) solid var(--ck-frame);box-shadow:var(--ck-raise)}
  :host([data-skin=postit]) .w:not(.bare,.w-memo){background:var(--ck-note0);box-shadow:var(--ck-raise)}
  :host([data-skin=postit]) .w:not(.bare,.w-memo):nth-of-type(3n+1){background:var(--ck-note1)}:host([data-skin=postit]) .w:not(.bare,.w-memo):nth-of-type(3n+2){background:var(--ck-note3)}
  :host([data-skin=retro]) .w:not(.bare),:host([data-skin=pixel]) .w:not(.bare){box-shadow:var(--ck-raise)}
  :host([data-skin=retro]) .w:not(.bare)>.w-bar{height:28px;margin:4px 4px 6px;padding-left:9px;background:var(--ck-ink);color:var(--ck-onink)}
  :host([data-skin=retro]) .w:not(.bare)>.w-bar button::after{content:"";position:absolute;inset:-4px -2px}:host([data-skin=retro]) .w:not(.bare)>.w-bar button{position:relative;width:22px;height:20px;margin-right:3px;border-radius:0;background:var(--ck-card);color:var(--ck-text);box-shadow:var(--ck-raise)}
  :host([data-skin=brutal]) .w:not(.bare){border:var(--ck-bw) solid var(--ck-frame);box-shadow:var(--ck-raise)}
  :host([data-skin=candy]) .w:not(.bare){border:7px solid transparent;background:linear-gradient(var(--ck-card) 0 0) padding-box,repeating-linear-gradient(45deg,var(--ck-soft) 0 9px,var(--ck-card) 9px 18px) border-box}
  :host([data-skin=lace]) .w:not(.bare){border:13px solid transparent;border-image:var(--ck-lace) 24/18px/5px round;background-clip:padding-box;border-radius:0;box-shadow:none}
  :host([data-skin=felt]) .w:not(.bare){outline:2px dashed var(--ck-soft);outline-offset:-6px;box-shadow:var(--ck-raise)}
  :host([data-skin=blueprint]) .w:not(.bare){border:1.5px solid var(--ck-ink);border-radius:0;box-shadow:none}
  :host([data-skin=news]) .w:not(.bare){border-radius:0;border-top:4px double var(--ck-frame);border-bottom:1px solid var(--ck-frame)}
  :host([data-skin=polaroid]) .w:not(.bare),:host([data-skin=ticket]) .w:not(.bare){border-radius:3px;box-shadow:var(--ck-float)}
  :host(:is([data-skin=postit],[data-skin=polaroid],[data-skin=scrap])) .rack:not(.drawer)>.w:not(.bare){rotate:.6deg}:host(:is([data-skin=postit],[data-skin=polaroid],[data-skin=scrap])) .rack:not(.drawer)>.w:not(.bare):nth-of-type(even){rotate:-.5deg}
  .w-bar{display:flex;align-items:center;gap:2px;flex:none;height:36px;padding:0 6px 0 14px;cursor:grab;touch-action:none;user-select:none}
  .w.drag,.w.drag .w-bar{cursor:grabbing}
  .w-name{flex:1;font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .w-bar button{flex:none;width:28px;height:28px;display:grid;place-items:center;border:0;border-radius:9px;background:none;color:var(--ck-muted)}
  @media (hover:hover){.w-bar button,.w-grip{opacity:.38;transition:opacity .12s}.w:is(:hover,:focus-within) :is(.w-bar button,.w-grip){opacity:1}}
  .w.fresh{outline:3px solid var(--ck-ink);outline-offset:3px}
  .w-bar button:hover{background:var(--ck-well);color:var(--ck-text)}
  .ic-x,.ic-fold{display:block;width:12px;height:12px;position:relative}
  .ic-x::before,.ic-x::after,.ic-fold::before{content:"";position:absolute;left:0;top:5px;width:12px;height:2px;border-radius:2px;background:currentColor}
  .ic-x::before{transform:rotate(45deg)}.ic-x::after{transform:rotate(-45deg)}
  .w-body{flex:1;min-height:0;overflow:auto;padding:4px 14px 14px;scrollbar-width:thin;scrollbar-color:var(--ck-line) transparent}
  .w-grip{position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;touch-action:none}
  .w-grip::after{content:"";position:absolute;right:6px;bottom:6px;width:7px;height:7px;border:solid var(--ck-muted);border-width:0 2px 2px 0;opacity:.6}
  .w.min{height:auto!important}.w.min :is(.w-body,.w-grip){display:none}
  .w.bare{background:none;box-shadow:none;border-radius:0}
  .w.bare .w-bar{position:absolute;right:0;top:-34px;height:32px;padding:0 4px;border-radius:10px;background:var(--ck-card);box-shadow:var(--ck-float);opacity:0;transition:opacity .12s;z-index:2}
  .w.bare .w-bar::after{content:"";position:absolute;left:0;right:0;top:100%;height:8px}
  .w.bare .w-name{display:none}
  .w.bare:is(:hover,:focus-within) .w-bar{opacity:1}
  .w.bare .w-body{padding:0;overflow:visible;cursor:grab;touch-action:none}
  .w.bare .w-grip{opacity:0}.w.bare:hover .w-grip{opacity:1}
  .rack{position:absolute;display:flex;flex-direction:column;gap:14px;overflow:auto;padding:2px 6px 24px;margin:0 -6px;box-sizing:content-box;pointer-events:none;scrollbar-width:none}
  .rack[hidden]{display:none}.rack>.w{pointer-events:auto}
  .rack-add{order:999;flex:none;align-self:stretch;min-height:42px;pointer-events:auto;border:1.5px dashed var(--ck-line);border-radius:min(var(--ck-round),16px);background:none;color:var(--ck-muted);font-weight:600}.rack-add:hover{border-color:var(--ck-ink);color:var(--ck-ink)}.rack.drawer .rack-add,.layer.hush .rack-add{display:none}
  .rack.drop{outline:2px dashed var(--ck-ink);outline-offset:-2px;border-radius:min(var(--ck-round),24px)}
  .rack.drawer{inset:16px 16px 16px auto;width:340px;margin:0;padding:14px;box-sizing:border-box;pointer-events:auto;background:var(--ck-page);border-radius:min(var(--ck-round),24px);box-shadow:var(--ck-float);z-index:70000;overscroll-behavior:contain}
  .rack-top{display:none;align-items:center;gap:6px;flex:none;font-size:16px}.rack-top b{flex:1}.rack.drawer .rack-top{display:flex;position:sticky;top:-14px;z-index:3;margin:-14px -14px 0;padding:12px 10px 8px 18px;background:var(--ck-page)}
  :host([data-size=phone]) .rack.drawer{inset:auto 8px 8px 8px;width:auto;height:min(72vh,620px)}
  :host([data-xopen]) .toasts{right:calc(var(--xgap) + 72px)}
  :host([data-size=phone]) .toasts{left:12px;right:12px;bottom:72px;justify-items:center}
  @media (hover:none){.w-bar button{width:38px;height:36px}.w-bar{height:42px}.w-grip{width:32px;height:32px}.w.bare .w-bar{opacity:1}.w.bare .w-grip{opacity:1}}
  .w.yield{opacity:0;pointer-events:none!important}.w.yield *{pointer-events:none!important}
  .w.in{position:relative;flex:none;width:100%;transform:none;box-shadow:var(--ck-raise),0 0 0 1px var(--ck-line)}
  .w.in .w-grip{cursor:ns-resize}
  .w.in.bare{box-shadow:none}.w.in.bare .w-bar{top:4px;right:4px}
  .layer.hush .rack>.w{display:none}
  .ic-dock{display:block;width:14px;height:12px;border:2px solid currentColor;border-right-width:6px;border-radius:3px}
  .toasts{position:fixed;right:calc(var(--dr,44px) + 72px);bottom:20px;display:grid;gap:10px;justify-items:end;pointer-events:none}
  :host([data-panel=right]) .toasts{right:auto;left:20px;justify-items:start}
  .toast{pointer-events:auto;display:flex;align-items:center;gap:12px;width:max-content;max-width:min(360px,calc(100vw - 40px));padding:12px 16px;background:var(--ck-card);color:var(--ck-text);border-radius:min(var(--ck-round),18px);box-shadow:var(--ck-float)}
  .toast.go{cursor:pointer}
  .toast img{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none}
  .toast-t{flex:1;min-width:0;text-wrap:pretty}.toast-t b{display:block}
  .toast-t span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;color:var(--ck-muted);overflow-wrap:anywhere}
  .veil{position:fixed;inset:0;display:grid;place-items:center;pointer-events:auto;background:rgba(20,18,28,.42);z-index:99999}
  .picker{width:min(560px,calc(100vw - 32px));max-height:min(620px,calc(100vh - 32px));display:flex;flex-direction:column;padding:18px;background:var(--ck-page);border-radius:min(var(--ck-round),22px)}
  .picker-top{display:flex;justify-content:space-between;align-items:center;font-size:16px}
  .picker p{margin:2px 0 14px;color:var(--ck-muted)}
  .pick-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:12px;overflow:auto;padding:4px}
  .pick-add,.pick-img{width:100%;aspect-ratio:1;border:0;border-radius:14px}
  .pick-add{border:2px dashed var(--ck-ink);background:none;color:var(--ck-ink);font-weight:700}
  .pick-img{background:var(--ck-well) center/contain no-repeat}
  .pick-del{display:block;margin:4px auto 0;border:0;background:none;font-size:12px;color:var(--ck-muted);text-decoration:underline}
  @media (prefers-reduced-motion:reduce){*{transition:none!important}}
  `);
})();
