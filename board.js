// 꾸미기 판: '배경'(X 내용 뒤)과 '화면 위' 두 층에 그림, 낙서, 도장, 글자를 놓는다.
// 층마다 캔버스 하나에 전부 그리고, 편집 중이 아닐 때는 아무 반복도 돌지 않는다.
(() => {
  const CK = globalThis.CK;
  const { build } = globalThis.Chokgam;
  const html = document.documentElement;
  const tab = Math.random().toString(36).slice(2);
  const el = CK.el;
  const LAYERS = [['back', '배경'], ['front', '화면 위']];
  const MAX_UNDO = 60;
  let state = { back: [], front: [] };
  let on = true;
  let ed = null; // 편집 중일 때만 있다
  let undo = [], redo = [];
  const pref = { layer: 'front', tool: 'crayon', color: '', size: 12, stamp: '' };

  /* ---------- 작은 계산 ---------- */
  const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  const r1 = v => Math.round(v * 10) / 10;
  const clone = v => JSON.parse(JSON.stringify(v));
  const newId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const rng = seed => () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const rad = d => (d || 0) * Math.PI / 180;
  const view = () => [html.clientWidth || innerWidth, Math.min(innerHeight, html.clientHeight || innerHeight) || innerHeight];
  const dpr = () => Math.min(devicePixelRatio || 1, 2);

  // 위치는 가까운 가장자리에서 잰다. 창 크기가 바뀌어도 구석에 둔 것은 구석에 남는다.
  const center = it => { const [W, H] = view(); return [it.ax === 'r' ? W - it.x : it.x, it.ay === 'b' ? H - it.y : it.y]; };
  const place = (it, cx, cy) => {
    const [W, H] = view();
    cx = clamp(cx, 0, W); cy = clamp(cy, 0, H); // 중심은 화면 안에 둬서 다시 잡을 수 있게 한다
    it.ax = cx > W / 2 ? 'r' : 'l'; it.ay = cy > H / 2 ? 'b' : 't';
    it.x = r1(it.ax === 'r' ? W - cx : cx); it.y = r1(it.ay === 'b' ? H - cy : cy);
    return it;
  };

  /* ---------- 선 ---------- */
  // 중간점을 잇는 곡선을 촘촘한 꺾은선으로 바꾼다. 앞부분은 점이 늘어도 그대로다.
  function curve(p) {
    const n = p.length / 2, out = [[p[0], p[1]]];
    let ax = p[0], ay = p[1];
    for (let i = 1; i < n; i++) {
      const cx = p[i * 2], cy = p[i * 2 + 1], last = i === n - 1;
      const bx = last ? cx : (cx + p[i * 2 + 2]) / 2, by = last ? cy : (cy + p[i * 2 + 3]) / 2;
      const steps = Math.max(1, Math.ceil((Math.hypot(cx - ax, cy - ay) + Math.hypot(bx - cx, by - cy)) / 3));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps, u = 1 - t;
        out.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]);
      }
      ax = bx; ay = by;
    }
    return out;
  }
  function simplify(p, eps = .8) {
    const n = p.length / 2;
    if (n < 3) return p.map(r1);
    const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
    const stack = [[0, n - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      let far = 0, at = 0;
      for (let i = a + 1; i < b; i++) {
        const d = segDist(p[i * 2], p[i * 2 + 1], p[a * 2], p[a * 2 + 1], p[b * 2], p[b * 2 + 1]);
        if (d > far) { far = d; at = i; }
      }
      if (far > eps) { keep[at] = 1; stack.push([a, at], [at, b]); }
    }
    const out = [];
    for (let i = 0; i < n; i++) if (keep[i]) out.push(r1(p[i * 2]), r1(p[i * 2 + 1]));
    return out;
  }
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  // 크레용: 거친 점무늬 도장을 선을 따라 찍고, 종이 결 모양으로 다시 파낸다. 씨앗이 같으면 늘 같은 그림.
  function crayon(g, pts, color, size, seed, res, ox, oy) {
    const r = rng(seed);
    const D = Math.max(4, size * res);
    const dabs = [0, 1, 2, 3].map(() => {
      const c = canvas(D + 2, D + 2), x = c.getContext('2d'), R = D / 2, dot = Math.max(1, res * 1.1);
      x.fillStyle = color;
      for (let i = 0, n = Math.ceil(D * D / (dot * dot) * .55); i < n; i++) {
        const a = r() * Math.PI * 2, q = Math.sqrt(r()) * R;
        x.globalAlpha = .35 + r() * .65;
        x.fillRect(R + 1 + Math.cos(a) * q - dot / 2, R + 1 + Math.sin(a) * q - dot / 2, dot, dot);
      }
      return c;
    });
    // 왁스가 눌린 가운데 심. 그 위에 거친 가장자리를 찍는다.
    g.save(); g.scale(res, res);
    g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; g.lineWidth = size * .72; g.globalAlpha = .88;
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    g.restore();
    const step = Math.max(.8, size * .2), j = size * .1;
    const stamp = (x, y) => {
      g.globalAlpha = .3 + r() * .45;
      const d = dabs[r() * 4 | 0];
      g.drawImage(d, (x + (r() - .5) * j) * res - d.width / 2, (y + (r() - .5) * j) * res - d.height / 2);
    };
    stamp(pts[0][0], pts[0][1]); stamp(pts[0][0], pts[0][1]);
    let left = step;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
      let d = left;
      for (; d <= L; d += step) stamp(ax + (bx - ax) * d / L, ay + (by - ay) * d / L);
      left = d - L;
    }
    // 종이 결: 작은 덩어리와 잔점이 섞인 빈 자리
    const tile = canvas(96, 96), t = tile.getContext('2d'), img = t.createImageData(96, 96), q = rng(seed ^ 0x5f3759df);
    const coarse = Array.from({ length: 48 * 48 }, q);
    const at = (x, y) => coarse[(y % 48) * 48 + x % 48];
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const i = x >> 1, k = y >> 1, u = (x & 1) / 2, v = (y & 1) / 2;
      const soft = (at(i, k) * (1 - u) + at(i + 1, k) * u) * (1 - v) + (at(i, k + 1) * (1 - u) + at(i + 1, k + 1) * u) * v;
      img.data[(y * 96 + x) * 4 + 3] = clamp((soft * .65 + q() * .35 - .58) * 1500, 0, 235);
    }
    t.putImageData(img, 0, 0);
    const pat = g.createPattern(tile, 'repeat');
    pat.setTransform(new DOMMatrix().translate(ox * res, oy * res).scale(Math.max(1, res * .8)));
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.fillStyle = pat;
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  }
  function penSprite(it, res) {
    const c = canvas(it.bw * res, it.bh * res), g = c.getContext('2d');
    const p = it.pts.map((v, i) => v + (i % 2 ? it.bh : it.bw) / 2);
    const pts = curve(p);
    if (it.tool === 'crayon') { crayon(g, pts, it.c, it.s, it.seed, res, p[0], p[1]); return c; }
    g.scale(res, res);
    g.lineJoin = 'round'; g.lineCap = it.tool === 'hi' ? 'butt' : 'round';
    g.strokeStyle = g.fillStyle = it.c; g.lineWidth = it.s;
    if (p.length < 4) { g.beginPath(); g.arc(p[0], p[1], it.s / 2, 0, 7); g.fill(); return c; }
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    return c;
  }
  // 화면 좌표 점들(p)로 선 하나를 만든다.
  function penItem(tool, p, color, size, seed) {
    const s = tool === 'hi' ? size * 1.8 : tool === 'crayon' ? size * 1.15 : size;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    const pad = s / 2 + 3, w = r1(x1 - x0 + pad * 2), h = r1(y1 - y0 + pad * 2), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return place({ id: newId(), k: 'pen', tool, c: color, s: r1(s), seed, w, h, bw: w, bh: h, pts: p.map((v, i) => r1(v - (i % 2 ? cy : cx))) }, cx, cy);
  }

  /* ---------- 도장 ---------- */
  const OWN = {
    heart: ['하트', 'M12 21C5 16 2 12.6 2 8.8 2 5.8 4.3 3.5 7.2 3.5c2 0 3.7 1 4.8 2.7 1.1-1.7 2.8-2.7 4.8-2.7 2.9 0 5.2 2.3 5.2 5.3 0 3.800-3 7.2-10 12.200Z'],
    star: ['별', 'M12 1.8l3 6.4 6.9.9-5 4.800 1.3 6.900L12 17.400l-6.200 3.400 1.3-6.900-5-4.800 6.9-.9Z'],
    paw: ['발바닥', 'M12 11c3.2 0 6.500 4.3 6.500 7.3 0 2-1.500 2.9-3.200 2.9-1.300 0-2.100-.7-3.300-.7s-2 .7-3.300.7c-1.700 0-3.200-.9-3.200-2.900C5.500 15.300 8.800 11 12 11ZM4.200 8a2.300 2.900 0 1 0 .01 0ZM9 2.8a2.300 3 0 1 0 .01 0ZM15 2.8a2.300 3 0 1 0 .01 0ZM19.800 8a2.300 2.900 0 1 0 .01 0Z']
  };
  // fx.js 가 있으면 그 모양(색이 정해져 있다)을 쓰고, 없으면 고른 색으로 칠하는 기본 모양을 쓴다.
  const fx = () => !!(CK.fxIcon && CK.fxShapes?.length);
  // 'image'(내 그림)는 '그림 넣기'가 따로 있어서 뺀다.
  const shapes = () => fx() ? CK.fxShapes.map(s => s.id).filter(id => id !== 'image') : Object.keys(OWN);
  const shapeName = n => (fx() ? CK.fxShapes.find(s => s.id === n)?.name : OWN[n]?.[0]) || n;
  const themeInk = () => CK.host.style.getPropertyValue('--ck-ink');
  function stampSprite(it, px) {
    if (fx() && CK.fxShapes.some(s => s.id === it.sh)) return CK.fxIcon(it.sh, px / Math.min(devicePixelRatio || 1, 2));
    const c = canvas(px, px), g = c.getContext('2d');
    g.scale(c.width / 24, c.height / 24); g.fillStyle = it.c;
    g.fill(new Path2D((OWN[it.sh] || OWN.heart)[1]));
    return c;
  }

  const loads = new Map(); // 그림 주소 -> Image
  function load(src) {
    let im = loads.get(src);
    if (!im) {
      im = new Image();
      im.onload = () => repaint();
      im.src = src; loads.set(src, im);
    }
    return im.complete && im.naturalWidth ? im : null;
  }

  /* ---------- 글자 ---------- */
  const font = s => `700 ${s}px ${CK.fontStack()}`;
  const measure = document.createElement('canvas').getContext('2d');
  function textSize(t, s) {
    measure.font = font(s);
    const lines = t.split('\n');
    return [Math.ceil(Math.max(...lines.map(l => measure.measureText(l).width)) + s * .4), Math.ceil(lines.length * s * 1.3)];
  }
  function textSprite(it, res) {
    const c = canvas(it.bw * res, it.bh * res), g = c.getContext('2d');
    g.scale(res, res); g.font = font(it.s); g.fillStyle = it.c; g.textBaseline = 'middle'; g.textAlign = 'center';
    it.t.split('\n').forEach((l, i) => g.fillText(l, it.bw / 2, it.s * 1.3 * (i + .5)));
    return c;
  }

  /* ---------- 그리기 ---------- */
  const sprites = new Map(); // id -> { key, c }
  const pictures = new Map(); // 그림 id -> data URL ('' 이면 지워진 그림)
  function sprite(it) {
    if (it.k === 'img') {
      if (!pictures.has(it.img)) {
        pictures.set(it.img, null);
        CK.images.url(it.img).then(u => { pictures.set(it.img, u || ''); if (u) load(u); repaint(); });
      }
      const u = pictures.get(it.img);
      return u ? load(u) : null;
    }
    const scale = it.bw ? Math.min(3, Math.max(it.w / it.bw, it.h / it.bh)) : 1;
    const res = Math.round(dpr() * Math.max(.5, scale) * 4) / 4;
    const px = Math.min(1024, Math.ceil(it.w * dpr() / 32) * 32);
    const key = [res, it.c, it.s, it.bw, it.bh, it.t, it.sh, it.k === 'stamp' ? px + themeInk() : '', it.k === 'text' ? CK.fontStack() : ''].join('|');
    const hit = sprites.get(it.id);
    if (hit && hit.key === key) return hit.c;
    const c = it.k === 'pen' ? penSprite(it, res) : it.k === 'text' ? textSprite(it, res) : stampSprite(it, px);
    // 캐시는 3천만 픽셀까지만. 넘치는 것은 그릴 때마다 새로 만든다.
    let used = c?.width * c?.height || 0;
    for (const [id, v] of sprites) if (id !== it.id) used += v.c.width * v.c.height;
    if (c && used < 3e7) sprites.set(it.id, { key, c }); else sprites.delete(it.id);
    return c;
  }
  function drawItem(g, it) {
    const s = sprite(it);
    const [cx, cy] = center(it);
    g.save();
    g.translate(cx, cy); g.rotate(rad(it.r)); if (it.f) g.scale(-1, 1);
    g.globalAlpha = it.o ?? 1;
    if (it.tool === 'hi') { g.globalAlpha *= .45; g.globalCompositeOperation = 'multiply'; }
    if (s) g.drawImage(s, -it.w / 2, -it.h / 2, it.w, it.h);
    else if (it.k === 'img' && pictures.get(it.img) === '') { g.setLineDash([6, 6]); g.strokeStyle = '#888'; g.strokeRect(-it.w / 2, -it.h / 2, it.w, it.h); }
    g.restore();
  }
  function fit(c) {
    const [W, H] = view(), k = dpr(), w = Math.round(W * k), h = Math.round(H * k);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; c.style.width = W + 'px'; c.style.height = H + 'px'; }
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, 0, 0);
    return g;
  }
  const paintList = (c, list) => { const g = fit(c); list.forEach(it => drawItem(g, it)); };

  /* ---------- 층 ---------- */
  const backCanvas = canvas(1, 1), frontCanvas = canvas(1, 1);
  const backBox = el('div', { id: 'ck-board-back', 'aria-hidden': 'true' }, backCanvas);
  backBox.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;';
  const frontBox = el('div', { class: 'bd-front', 'aria-hidden': 'true' }, frontCanvas);
  backCanvas.style.display = frontCanvas.style.display = 'block';

  // 배경 층이 가려지지 않게: 바탕색은 <html> 에 칠하고 body 는 비우고, 가운데 칸은 살짝 비친다.
  const pageCss = document.createElement('style');
  const opaque = c => c && c !== 'transparent' && !/,\s*0\)$/.test(c);
  function syncPage() {
    pageCss.textContent = '';
    const need = on && state.back.length > 0 && document.body;
    html.toggleAttribute('data-ck-board-back', !!need);
    if (!need) return;
    if (!pageCss.isConnected) (document.head || html).append(pageCss);
    const b = getComputedStyle(document.body).backgroundColor, h = getComputedStyle(html).backgroundColor;
    const color = opaque(b) ? b : opaque(h) ? h : CK.dark ? '#000' : '#fff';
    const q = 'html[data-ck-board-back]';
    const bare = q + ':not([data-ck-theme])';
    pageCss.textContent = `${bare}{background-color:${color}!important}${q} body{background-color:transparent!important}${bare} body [data-testid="primaryColumn"]{background-color:color-mix(in srgb,${color} 72%,transparent)!important}`;
  }
  const watcher = new MutationObserver(() => syncPage());

  let queued = 0;
  function repaint() {
    if (queued) return;
    queued = requestAnimationFrame(() => { queued = 0; render(); });
  }
  function render() {
    if (!document.body) return;
    if (!backBox.isConnected) document.body.append(backBox);
    CK.mount();
    if (!frontBox.isConnected) CK.root.insertBefore(frontBox, CK.layer);
    backBox.hidden = frontBox.hidden = !on;
    backBox.style.display = on ? '' : 'none';
    if (on) {
      // 편집 중인 층은 편집 화면에서 그린다.
      paintList(backCanvas, ed?.layer === 'back' ? [] : state.back);
      paintList(frontCanvas, ed?.layer === 'front' ? [] : state.front);
    }
    if (ed) { paintList(ed.canvas, state[ed.layer]); drawSelection(); }
  }

  /* ---------- 저장 ---------- */
  let saveT = 0;
  const flush = () => { if (!saveT) return; clearTimeout(saveT); saveT = 0; CK.local.set('board', { back: state.back, front: state.front, by: tab }); };
  const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 200); };
  addEventListener('pagehide', flush);
  const tidy = v => ({ back: Array.isArray(v?.back) ? v.back : [], front: Array.isArray(v?.front) ? v.front : [] });

  /* ---------- 되돌리기 ---------- */
  const snap = () => JSON.stringify(state);
  function remember(before = snap()) {
    undo.push(before); if (undo.length > MAX_UNDO) undo.shift();
    redo = [];
  }
  function changed() {
    save();
    const need = state.back.length > 0 && on;
    if (need !== html.hasAttribute('data-ck-board-back')) syncPage();
    const alive = new Set([...state.back, ...state.front].map(i => i.id));
    for (const id of sprites.keys()) if (!alive.has(id)) sprites.delete(id);
    syncButtons(); render();
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(snap()); state = JSON.parse(from.pop());
    if (ed) { ed.sel = null; ed.nudge = null; }
    changed();
  }

  /* ---------- 아이콘 ---------- */
  const ICONS = {
    select: 'M5 3l13 8-6 1.500L9 19Z',
    crayon: 'M4 20l1-4L15 6l3 3L8 19ZM13.500 7.500l3 3M16 5l2-2 3 3-2 2',
    marker: 'M5 19v-3l9-9 3 3-9 9ZM14 7l3-3 3 3-3 3M5 21h8',
    hi: 'M9 15l-1-4 8-8 5 5-8 8ZM9 15l-3 3h5l1-2M4 21h16',
    eraser: 'M4 15l9-10 7 6-8 9H9ZM8.500 10l7 7M12 20h9',
    stamp: 'M9 4h6l-1 8h4v4H6v-4h4ZM5 20h14',
    text: 'M5 7V4h14v3M12 4v16M9 20h6',
    image: 'M4 5h16v14H4ZM4 16l5-5 4 4 2-2 5 5M15.500 9h.01',
    undo: 'M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',
    redo: 'M15 5l5 5-5 5M20 10H10a6 6 0 0 0 0 12h3',
    clear: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
    flip: 'M12 3v18M9 7l-6 10h6ZM15 7l6 10h-6Z',
    copy: 'M9 9h11v11H9ZM5 15H4V4h11v1'
  };
  function icon(name) {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', ICONS[name]); s.append(p);
    return s;
  }
  const shapeIcon = (name, color) => {
    const c = stampSprite({ sh: name, c: color }, 52);
    c.style.cssText = 'width:26px;height:26px;display:block';
    return c;
  };

  /* ---------- 색 ---------- */
  function swatches() {
    const v = build({ ...CK.S, theme: 'flat' }, CK.dark);
    return [['테마 색', CK.S.tint], ['진한 테마 색', v.ink], ['먹색', '#24202c'], ['흰색', '#ffffff'], ['분홍', '#f26d9c'], ['노랑', '#ffd23f'], ['민트', '#46c9a0'], ['하늘', '#4aa8f0']];
  }

  /* ---------- 선택 ---------- */
  const selected = () => ed?.sel && state[ed.layer].find(i => i.id === ed.sel);
  function toLocal(it, x, y) {
    const [cx, cy] = center(it);
    const [lx, ly] = rot(x - cx, y - cy, -rad(it.r));
    return [it.f ? -lx : lx, ly];
  }
  function onStroke(it, x, y, extra) {
    const [lx, ly] = toLocal(it, x, y), kx = it.w / it.bw, ky = it.h / it.bh;
    const reach = it.s * Math.min(kx, ky) / 2 + extra;
    if (Math.abs(lx) > it.w / 2 + extra || Math.abs(ly) > it.h / 2 + extra) return false;
    const p = it.pts;
    if (p.length < 4) return Math.hypot(lx - p[0] * kx, ly - p[1] * ky) <= reach;
    const line = curve(p);
    return line.some((a, i) => i && segDist(lx, ly, line[i - 1][0] * kx, line[i - 1][1] * ky, a[0] * kx, a[1] * ky) <= reach);
  }
  function hit(x, y) {
    const list = state[ed.layer];
    for (let i = list.length - 1; i >= 0; i--) {
      const it = list[i];
      if (it.k === 'pen') { if (onStroke(it, x, y, 6)) return it; continue; }
      const [lx, ly] = toLocal(it, x, y);
      if (Math.abs(lx) <= it.w / 2 && Math.abs(ly) <= it.h / 2) return it;
    }
  }
  function drawSelection() {
    const it = selected();
    ed.box.hidden = ed.bar.hidden = !it;
    if (!it) return;
    const [cx, cy] = center(it), [W, H] = view();
    Object.assign(ed.box.style, { width: it.w + 'px', height: it.h + 'px', transform: `translate(${cx - it.w / 2}px,${cy - it.h / 2}px) rotate(${it.r || 0}deg)` });
    ed.opacity.value = Math.round((it.o ?? 1) * 100);
    ed.bar.hidden = !!ed.drag;
    if (ed.bar.hidden) return;
    const bw = ed.bar.offsetWidth, bh = ed.bar.offsetHeight;
    const reach = Math.abs(it.w / 2 * Math.sin(rad(it.r))) + Math.abs(it.h / 2 * Math.cos(rad(it.r)));
    const limit = H - ed.tools.offsetHeight - 24;
    let y = cy + reach + 14;
    if (y + bh > limit) y = cy - reach - bh - 40;
    ed.bar.style.transform = `translate(${clamp(cx - bw / 2, 8, W - bw - 8)}px,${clamp(y, 8, limit - bh)}px)`;
  }
  function removeSel() {
    const it = selected(); if (!it) return;
    remember(); state[ed.layer] = state[ed.layer].filter(i => i !== it); ed.sel = null; changed();
  }
  function duplicate() {
    const it = selected(); if (!it) return;
    remember();
    const c = clone(it), [x, y] = center(it);
    c.id = newId(); place(c, x + 18, y + 18);
    state[ed.layer].push(c); ed.sel = c.id; changed();
  }
  function reorder(d) {
    const it = selected(); if (!it) return;
    const l = state[ed.layer], i = l.indexOf(it), j = clamp(i + d, 0, l.length - 1);
    if (i === j) return;
    remember(); l.splice(i, 1); l.splice(j, 0, it); changed();
  }
  function flip() {
    const it = selected(); if (!it) return;
    remember(); it.f = it.f ? 0 : 1; changed();
  }

  /* ---------- 넣기 ---------- */
  function add(item) {
    remember(); state[ed.layer].push(item); changed();
  }
  async function addImage(id, x, y) {
    const info = await CK.images.info(id);
    if (!ed) return;
    const [W, H] = view(), iw = info?.w || 300, ih = info?.h || 300;
    const k = Math.min(1, Math.min(360, W * .5) / iw, Math.min(360, H * .5) / ih);
    const it = place({ id: newId(), k: 'img', img: id, w: r1(iw * k), h: r1(ih * k) }, x ?? W / 2, y ?? H / 2 - 40);
    add(it); setTool('select'); ed.sel = it.id; render();
  }
  async function addFiles(files, x, y) {
    let n = 0;
    for (const f of files) {
      try { const id = await CK.images.add(f); await addImage(id, x == null ? undefined : x + n * 24, y == null ? undefined : y + n * 24); n++; }
      catch (e) { CK.toast({ title: e.message || '그림을 넣지 못했어요.' }); }
    }
  }
  async function pick() {
    const id = await CK.pickImage();
    if (id && ed) addImage(id);
    else ed?.root.focus();
  }
  function typeText(x, y, old) {
    finishText();
    const s = old ? old.s : Math.round(12 + pref.size * 1.6), color = old ? old.c : pref.color;
    const area = el('textarea', { class: 'bd-type', 'aria-label': '넣을 글자', rows: 1, spellcheck: 'false', placeholder: '글자' });
    if (old) area.value = old.t;
    Object.assign(area.style, { font: font(s), lineHeight: '1.3', color, left: x + 'px', top: y + 'px' });
    const grow = () => {
      const [w, h] = textSize(area.value || '글자', s);
      area.style.width = w + 24 + 'px'; area.style.height = h + 10 + 'px';
    };
    area.addEventListener('input', grow);
    area.addEventListener('blur', () => finishText());
    area.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); finishText(); ed?.root.focus(); }
    });
    ed.typing = { area, x, y, s, color, old };
    ed.root.append(area); grow(); area.focus();
  }
  function finishText() {
    const t = ed?.typing; if (!t) return;
    ed.typing = null;
    const value = t.area.value.replace(/\s+$/, '');
    t.area.remove();
    const list = state[ed.layer], old = t.old && list.find(i => i.id === t.old.id);
    if (old) {
      if (value === old.t) return;
      remember();
      if (!value) state[ed.layer] = list.filter(i => i !== old);
      else { const [w, h] = textSize(value, old.s), k = old.w / old.bw, ky = old.h / old.bh; Object.assign(old, { t: value, bw: w, bh: h, w: r1(w * k), h: r1(h * ky) }); }
      changed();
    } else if (value) {
      const [w, h] = textSize(value, t.s);
      add(place({ id: newId(), k: 'text', t: value, c: t.color, s: t.s, w, h, bw: w, bh: h }, t.x + w / 2 + 12, t.y + h / 2 + 5));
    }
  }

  /* ---------- 마우스, 터치 ---------- */
  function follow(e, move, end) {
    const id = e.pointerId;
    const mv = m => { if (m.pointerId === id) move(m); };
    const up = u => {
      if (u.pointerId !== id) return;
      removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true);
      if (ed) ed.stop = null;
      end(u);
    };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
    ed.stop = () => up({ pointerId: id, type: 'pointercancel' });
  }
  function down(e) {
    if (e.button || !ed || ed.stop) return;
    e.preventDefault();
    if (ed.typing) { finishText(); if (pref.tool === 'text') return; }
    ed.root.focus({ preventScroll: true });
    const x = e.clientX, y = e.clientY, tool = pref.tool;
    if (tool === 'crayon' || tool === 'marker' || tool === 'hi') return stroke(e);
    if (tool === 'eraser') return erase(e);
    if (tool === 'text') return typeText(x - 12, y - (12 + pref.size * 1.6) * .65);
    if (tool === 'stamp') {
      const d = Math.round(32 + pref.size * 4);
      return add(place({ id: newId(), k: 'stamp', sh: pref.stamp, c: pref.color, w: d, h: d }, x, y));
    }
    const it = hit(x, y);
    ed.sel = it?.id || null; ed.nudge = null;
    if (!it) return render();
    const before = snap(), [cx, cy] = center(it);
    let moved = false;
    render();
    follow(e, m => {
      if (!moved && Math.hypot(m.clientX - x, m.clientY - y) < 3) return;
      moved = true; ed.drag = true;
      place(it, cx + m.clientX - x, cy + m.clientY - y); repaint();
    }, () => { ed.drag = false; if (moved) { remember(before); changed(); } else render(); });
  }
  function stroke(e) {
    const tool = pref.tool, color = pref.color, size = pref.size, seed = Math.random() * 2 ** 31 | 0;
    let lx = e.clientX, ly = e.clientY, raw = [lx, ly], frame = 0;
    const pts = [lx, ly];
    const show = () => {
      frame = 0; if (!ed) return;
      const it = penItem(tool, pts, color, size, seed);
      paintList(ed.live, [it]); sprites.delete(it.id);
    };
    show();
    follow(e, m => {
      for (const c of (m.getCoalescedEvents?.().length ? m.getCoalescedEvents() : [m])) {
        raw = [c.clientX, c.clientY];
        lx += (c.clientX - lx) * .55; ly += (c.clientY - ly) * .55; // 손떨림을 눌러 준다
        if (Math.hypot(lx - pts[pts.length - 2], ly - pts[pts.length - 1]) >= 1.5) pts.push(lx, ly);
      }
      if (!frame) frame = requestAnimationFrame(show);
    }, () => {
      cancelAnimationFrame(frame);
      if (!ed) return;
      if (Math.hypot(raw[0] - pts[pts.length - 2], raw[1] - pts[pts.length - 1]) >= 1) pts.push(...raw);
      fit(ed.live);
      add(penItem(tool, simplify(pts), color, size, seed));
    });
  }
  function erase(e) {
    const before = snap();
    let gone = false, px = e.clientX, py = e.clientY;
    const rub = (x, y) => {
      const R = Math.max(6, pref.size / 2), n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / R));
      for (let i = 1; i <= n; i++) {
        const qx = px + (x - px) * i / n, qy = py + (y - py) * i / n;
        const left = state[ed.layer].filter(it => it.k !== 'pen' || !onStroke(it, qx, qy, R));
        if (left.length !== state[ed.layer].length) { state[ed.layer] = left; gone = true; repaint(); }
      }
      px = x; py = y;
    };
    rub(px, py);
    follow(e, m => rub(m.clientX, m.clientY), () => { if (gone) { remember(before); changed(); } });
  }
  function handle(e, kind) {
    const it = selected(); if (!it || e.button || ed.stop) return;
    e.preventDefault(); e.stopPropagation();
    const before = snap(), a = rad(it.r), [cx, cy] = center(it), w0 = it.w, h0 = it.h;
    const [ox, oy] = rot(-w0 / 2, -h0 / 2, a), tx = cx + ox, ty = cy + oy; // 왼쪽 위 모서리는 고정
    let moved = false;
    follow(e, m => {
      moved = true; ed.drag = true;
      if (kind === 'turn') {
        let d = Math.atan2(m.clientY - cy, m.clientX - cx) * 180 / Math.PI + 90;
        d = m.shiftKey ? Math.round(d / 15) * 15 : Math.round(d);
        it.r = (d + 360) % 360;
      } else {
        const [vx, vy] = rot(m.clientX - tx, m.clientY - ty, -a);
        let w, h;
        if (it.k !== 'pen') {
          const k = Math.max(20 / Math.min(w0, h0), (vx * w0 + vy * h0) / (w0 * w0 + h0 * h0));
          w = w0 * k; h = h0 * k;
        } else { w = Math.max(12, vx); h = Math.max(12, vy); }
        const [nx, ny] = rot(w / 2, h / 2, a);
        it.w = r1(w); it.h = r1(h); place(it, tx + nx, ty + ny);
      }
      repaint();
    }, () => { ed.drag = false; if (moved) { remember(before); changed(); } else render(); });
  }

  /* ---------- 키보드, 붙여넣기 ---------- */
  const inField = e => { const t = e.composedPath()[0]; return t?.matches?.('textarea, input:not([type=range]):not([type=color]), [contenteditable]'); };
  function key(e) {
    if (!ed || CK.root.querySelector('.veil')) return;
    if (inField(e)) return;
    // 크기, 돌리기 손잡이의 화살표 키는 손잡이가 직접 받는다.
    if (e.key.startsWith('Arrow') && ed.box.contains(e.composedPath()[0])) return;
    const t = e.composedPath()[0], k = e.key, mod = e.ctrlKey || e.metaKey;
    const done = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === 'Escape') { done(); return close(); }
    if (mod && e.code === 'KeyZ') { done(); return e.shiftKey ? travel(redo, undo) : travel(undo, redo); }
    if (mod && e.code === 'KeyY') { done(); return travel(redo, undo); }
    const it = selected(), onRange = t?.type === 'range';
    if (it) {
      if (mod && e.code === 'KeyD') { done(); return duplicate(); }
      if (k === 'Delete' || k === 'Backspace') { done(); return removeSel(); }
      if (e.code === 'BracketLeft' || e.code === 'BracketRight') { done(); return reorder(e.code === 'BracketLeft' ? -1 : 1); }
      if (k.startsWith('Arrow') && !onRange) {
        done();
        const n = e.shiftKey ? 10 : 1, [x, y] = center(it);
        const last = ed.nudge;
        if (!last || last.id !== it.id || Date.now() - last.at > 800) remember();
        ed.nudge = { id: it.id, at: Date.now() };
        place(it, x + (k === 'ArrowLeft' ? -n : k === 'ArrowRight' ? n : 0), y + (k === 'ArrowUp' ? -n : k === 'ArrowDown' ? n : 0));
        return changed();
      }
      if (k === 'Enter' && it.k === 'text' && t === ed.root) { done(); return editText(it); }
    }
    // 편집 중에는 X 단축키가 함께 눌리지 않게 한다. Tab, Enter, Space 의 기본 동작은 남는다.
    e.stopPropagation();
  }
  function editText(it) {
    const [cx, cy] = center(it);
    ed.sel = null; render();
    typeText(cx - it.bw / 2 - 12, cy - it.bh / 2 - 5, it);
  }
  function paste(e) {
    if (!ed || inField(e)) return;
    const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault(); e.stopPropagation();
    if (!CK.root.querySelector('.veil')) addFiles(files);
  }

  /* ---------- 편집 화면 ---------- */
  const tb = (name, label, onclick, extra = {}) => el('button', { type: 'button', class: 'bd-b', title: label, 'aria-label': label, onclick, ...extra }, icon(name));
  function setTool(t) {
    if (!ed) return;
    finishText();
    pref.tool = t;
    if (t !== 'select') ed.sel = null;
    syncButtons(); render();
  }
  function setLayer(l) {
    if (!ed || ed.layer === l) return;
    finishText(); ed.stop?.();
    ed.layer = pref.layer = l; ed.sel = null;
    syncButtons(); render();
  }
  function setColor(c) {
    pref.color = c;
    const it = ed && pref.tool === 'select' && selected();
    if (it && it.k !== 'img' && !(it.k === 'stamp' && fx())) { remember(); it.c = c; changed(); }
    else syncButtons();
    if (ed?.typing) { ed.typing.color = c; ed.typing.area.style.color = c; }
  }
  function syncButtons() {
    if (!ed) return;
    const press = (b, v) => b.setAttribute('aria-pressed', String(v));
    ed.tools.querySelectorAll('[data-layer]').forEach(b => press(b, b.dataset.layer === ed.layer));
    ed.tools.querySelectorAll('[data-tool]').forEach(b => press(b, b.dataset.tool === pref.tool));
    ed.tools.querySelectorAll('[data-color]').forEach(b => press(b, b.dataset.color === pref.color));
    ed.own.value = pref.color;
    ed.size.value = pref.size;
    ed.undo.disabled = !undo.length; ed.redo.disabled = !redo.length;
    ed.clear.disabled = !state[ed.layer].length;
    ed.canvas.style.cursor = pref.tool === 'select' ? 'default' : pref.tool === 'text' ? 'text' : 'crosshair';
    const stamping = pref.tool === 'stamp';
    ed.stamps.hidden = !stamping;
    if (stamping) {
      const key = shapes().join() + pref.color;
      if (ed.stampKey !== key) {
        ed.stampKey = key;
        const focused = ed.stamps.contains(CK.root.activeElement) && CK.root.activeElement.dataset.shape;
        ed.stamps.replaceChildren(...shapes().map(n => el('button', { type: 'button', class: 'bd-b', 'data-shape': n, title: shapeName(n) + ' 도장', 'aria-label': shapeName(n) + ' 도장', onclick: () => { pref.stamp = n; syncButtons(); } }, shapeIcon(n, pref.color))));
        if (focused) ed.stamps.querySelector(`[data-shape="${focused}"]`)?.focus();
      }
      ed.stamps.querySelectorAll('[data-shape]').forEach(b => press(b, b.dataset.shape === pref.stamp));
    }
  }
  function fillSwatches() {
    const list = swatches();
    ed.colors.replaceChildren(...list.map(([name, c]) => el('button', { type: 'button', class: 'bd-sw', 'data-color': c, title: name, 'aria-label': name, style: { '--c': c }, onclick: () => setColor(c) })), ed.own);
  }
  function clearAll() {
    const l = ed.layer;
    if (!state[l].length) return;
    const items = state[l];
    remember(); state[l] = []; ed.sel = null; changed();
    CK.toast({
      title: (l === 'back' ? '배경' : '화면 위') + ' 층을 모두 지웠어요.', action: '되돌리기', ms: 8000,
      onaction: () => {
        remember();
        const have = new Set(state[l].map(i => i.id));
        state[l] = [...items.filter(i => !have.has(i.id)), ...state[l]];
        changed();
      }
    });
  }

  function open(layer) {
    if (!CK.types || ed) { if (ed && layer in state) setLayer(layer); return; }
    if (!document.body) return;
    if (!on) { on = true; CK.set('boardOn', true); syncPage(); }
    if (layer in state) pref.layer = layer;
    if (!pref.color) pref.color = CK.S.tint;
    if (!shapes().includes(pref.stamp)) pref.stamp = shapes()[0];
    const before = CK.root.activeElement || document.activeElement;
    const main = canvas(1, 1), live = canvas(1, 1);
    main.className = 'bd-main'; live.className = 'bd-live';
    const box = el('div', { class: 'bd-sel', hidden: true },
      el('button', { type: 'button', class: 'bd-turn', 'aria-label': '돌리기 (왼쪽, 오른쪽 키)', title: '돌리기', onpointerdown: e => handle(e, 'turn'), onkeydown: e => nudgeHandle(e, 'turn') }),
      el('button', { type: 'button', class: 'bd-size', 'aria-label': '크기 바꾸기 (화살표 키)', title: '크기 바꾸기', onpointerdown: e => handle(e, 'size'), onkeydown: e => nudgeHandle(e, 'size') }));
    let fading = null;
    const opacity = el('input', {
      type: 'range', min: 10, max: 100, step: 5, 'aria-label': '진하기', title: '진하기',
      oninput: e => { const it = selected(); if (!it) return; fading ??= snap(); it.o = e.target.value / 100; repaint(); },
      onchange: () => { if (fading) { remember(fading); fading = null; changed(); } }
    });
    const bar = el('div', { class: 'bd-pop', role: 'toolbar', 'aria-label': '고른 것', hidden: true },
      el('label', { class: 'bd-range' }, el('span', {}, '진하기'), opacity),
      tb('flip', '좌우 뒤집기', flip), tb('copy', '복제 (Ctrl+D)', duplicate), tb('clear', '지우기 (Delete)', removeSel));
    const own = el('input', { type: 'color', class: 'bd-own', 'aria-label': '색 직접 고르기', title: '색 직접 고르기', onchange: e => setColor(e.target.value) });
    const colors = el('div', { class: 'bd-group bd-colors', role: 'group', 'aria-label': '색' });
    const size = el('input', { type: 'range', min: 2, max: 40, 'aria-label': '굵기', title: '굵기', oninput: e => { pref.size = +e.target.value; } });
    const stamps = el('div', { class: 'bd-pop bd-stamps', role: 'group', 'aria-label': '도장 모양', hidden: true });
    const undoB = tb('undo', '되돌리기 (Ctrl+Z)', () => travel(undo, redo));
    const redoB = tb('redo', '다시 (Ctrl+Shift+Z)', () => travel(redo, undo));
    const clearB = tb('clear', '모두 지우기', clearAll);
    const tool = (t, label) => tb(t, label, () => setTool(t), { 'data-tool': t });
    const tools = el('div', { class: 'bd-tools', role: 'toolbar', 'aria-label': '꾸미기 도구' },
      el('div', { class: 'bd-group bd-layers', role: 'group', 'aria-label': '층 고르기' },
        LAYERS.map(([l, name]) => el('button', { type: 'button', class: 'bd-layer', 'data-layer': l, onclick: () => setLayer(l) }, name))),
      el('div', { class: 'bd-group' },
        tool('select', '선택'), tool('crayon', '크레용'), tool('marker', '마커'), tool('hi', '형광펜'), tool('eraser', '지우개 (선 통째로)'),
        tool('stamp', '도장'), tool('text', '글자'), tb('image', '그림 넣기', pick)),
      colors,
      el('label', { class: 'bd-group bd-range' }, el('span', {}, '굵기'), size),
      el('div', { class: 'bd-group' }, undoB, redoB, clearB),
      el('button', { type: 'button', class: 'btn bd-done', onclick: close }, '완료'));
    const dock = el('div', { class: 'bd-dock' }, stamps, tools);
    const root = el('div', { class: 'bd-edit', tabindex: -1, role: 'dialog', 'aria-label': '화면 꾸미기' }, main, live, box, bar, dock);
    main.addEventListener('pointerdown', down);
    main.addEventListener('dblclick', e => { if (pref.tool === 'select') { const it = hit(e.clientX, e.clientY); if (it?.k === 'text') editText(it); } });
    root.addEventListener('dragover', e => e.preventDefault());
    root.addEventListener('drop', e => {
      e.preventDefault(); e.stopPropagation();
      addFiles([...e.dataTransfer.files].filter(f => f.type.startsWith('image/')), e.clientX, e.clientY);
    });
    ed = { root, canvas: main, live, box, bar, opacity, tools: dock, stamps, colors, own, size, undo: undoB, redo: redoB, clear: clearB, layer: pref.layer, sel: null, before };
    CK.mount(); CK.layer.append(root);
    fillSwatches();
    addEventListener('keydown', key, true); addEventListener('paste', paste, true);
    syncButtons(); render();
    tools.querySelector(`[data-tool="${pref.tool}"]`)?.focus();
  }
  // 손잡이에 초점이 있을 때 화살표로 크기와 각도를 바꾼다.
  function nudgeHandle(e, kind) {
    const it = selected();
    const dir = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!it || !dir) return;
    e.preventDefault();
    remember();
    if (kind === 'turn') it.r = ((it.r || 0) + dir * (e.shiftKey ? 15 : 3) + 360) % 360;
    else { const k = Math.max(20 / Math.min(it.w, it.h), 1 + dir * (e.shiftKey ? .2 : .05)); it.w = r1(it.w * k); it.h = r1(it.h * k); }
    changed();
  }
  function close() {
    if (!ed) return;
    finishText(); ed.stop?.();
    const { root, before } = ed;
    ed = null;
    removeEventListener('keydown', key, true); removeEventListener('paste', paste, true);
    root.remove();
    flush(); syncPage(); render();
    if (before?.isConnected) before.focus?.({ preventScroll: true });
  }

  CK.board = { open, close, isOpen: () => !!ed };

  CK.css(`
  .bd-front{position:fixed;inset:0;overflow:hidden;pointer-events:none}
  .bd-edit{position:fixed;inset:0;z-index:90000;pointer-events:auto;background:rgba(20,18,28,.24);outline:0!important;user-select:none}
  .bd-main,.bd-live{position:absolute;left:0;top:0;touch-action:none}
  .bd-live{pointer-events:none}
  .bd-dock{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px);display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}
  .bd-tools,.bd-pop{pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;background:var(--ck-card);color:var(--ck-text);box-shadow:var(--ck-float);border-radius:min(var(--ck-round),20px)}
  .bd-tools{gap:8px 16px;padding:10px 14px;max-width:min(880px,100%)}
  .bd-pop{gap:4px;padding:6px 8px}
  .bd-pop[hidden],.bd-sel[hidden]{display:none}
  .bd-stamps{max-width:100%;max-height:132px;overflow:auto}
  .bd-edit>.bd-pop{position:absolute;left:0;top:0;width:max-content}
  .bd-group{display:flex;align-items:center;gap:2px}
  .bd-b{flex:none;width:36px;height:36px;display:grid;place-items:center;padding:0;border:0;border-radius:min(var(--ck-round),11px);background:none;color:var(--ck-text)}
  .bd-b svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .bd-b:hover{background:var(--ck-well)}
  .bd-b[aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink)}
  .bd-stamps .bd-b[aria-pressed=true]{background:var(--ck-well);box-shadow:inset 0 0 0 2px var(--ck-ink)}
  .bd-b:disabled{opacity:.35;cursor:default;background:none}
  .bd-layers{gap:0;padding:3px;border-radius:min(var(--ck-round),14px);background:var(--ck-well)}
  .bd-layer{border:0;background:none;padding:6px 12px;border-radius:min(var(--ck-round),11px);font-weight:700;white-space:nowrap;color:var(--ck-text)}
  .bd-layer[aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink)}
  .bd-colors{gap:6px}
  .bd-sw{width:24px;height:24px;padding:0;border:0;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(128,128,128,.55)}
  .bd-sw[aria-pressed=true]{outline:3px solid var(--ck-ink);outline-offset:2px}
  .bd-own{width:30px;height:28px;padding:0;border:1px solid var(--ck-line);border-radius:8px;background:var(--ck-well);cursor:pointer}
  .bd-range{gap:8px;display:flex;align-items:center;font-size:13px;font-weight:700;white-space:nowrap}
  .bd-range input{width:96px;accent-color:var(--ck-ink)}
  .bd-done{white-space:nowrap}
  .bd-sel{position:absolute;left:0;top:0;pointer-events:none;outline:2px dashed var(--ck-ink);box-shadow:0 0 0 1px var(--ck-card)}
  .bd-sel button{position:absolute;width:18px;height:18px;padding:0;pointer-events:auto;touch-action:none;background:var(--ck-card);border:3px solid var(--ck-ink)}
  .bd-size{right:-10px;bottom:-10px;border-radius:5px;cursor:nwse-resize}
  .bd-turn{left:50%;top:-34px;margin-left:-9px;border-radius:50%;cursor:grab}
  .bd-turn::after{content:"";position:absolute;left:5px;top:15px;width:2px;height:16px;background:var(--ck-ink);pointer-events:none}
  .bd-type{position:absolute;padding:3px 10px;margin:0;border:2px dashed var(--ck-ink);border-radius:8px;background:color-mix(in srgb,var(--ck-card) 55%,transparent);resize:none;overflow:hidden;white-space:pre;text-align:center}
  `);

  /* ---------- 시작 ---------- */
  CK.on(S => {
    const next = S.boardOn !== false;
    const flipped = next !== on;
    on = next;
    if (!on && ed) close();
    if (ed) { fillSwatches(); ed.stampKey = ''; syncButtons(); }
    if (flipped || ed || state.back.length) syncPage();
    repaint();
  });

  const ready = async () => {
    await CK.ready;
    if (!document.body) await new Promise(r => addEventListener('DOMContentLoaded', r, { once: true }));
    on = CK.S.boardOn !== false;
    const stored = await CK.local.get('board', null);
    if (stored) state = tidy(stored);
    CK.local.watch('board', v => {
      if (v && v.by === tab) return; // 내가 쓴 것은 무시
      ed?.stop?.();
      state = tidy(v); undo = []; redo = [];
      if (ed) { ed.sel = null; syncButtons(); }
      syncPage(); repaint();
    });
    addEventListener('resize', repaint);
    watcher.observe(html, { attributes: true, attributeFilter: ['style', 'data-ck-theme', 'data-theme'] });
    watcher.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] });
    document.fonts?.addEventListener?.('loadingdone', () => { sprites.clear(); repaint(); });
    syncPage(); render();
  };
  ready();
})();
