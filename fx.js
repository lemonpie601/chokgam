// 화면 효과: 마음, 재게시, 클릭, 커서 꼬리, 떨어지는 것, 게시할 때 종이비행기.
// 캔버스 한 장에 모두 그린다. X 의 DOM 은 읽기만 한다.
(() => {
  const CK = globalThis.CK;
  const CAP = 400;
  const BURST = 0, FALL = 1, TRAIL = 2, DOT = 3, STILL = 4;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const opt = (k, d) => CK.S[k] ?? d;
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- 모양: 100x100 칸에 그린다 ---------- */
  const P = d => new Path2D(d);
  const HEART = P('M50 88C20 68 6 52 6 33C6 19 17 10 29 10C38 10 46 15 50 24C54 15 62 10 71 10C83 10 94 19 94 33C94 52 80 68 50 88Z');
  const STAR = P('M50 5L62 35L95 38L70 60L78 93L50 75L22 93L30 60L5 38L38 35Z');
  const PAD = P('M50 48C66 48 82 68 78 81C74 94 60 86 50 86C40 86 26 94 22 81C18 68 34 48 50 48Z');
  const TOES = P('M10 48a10 12 -25 1 0 18 -8a10 12 -25 1 0 -18 8ZM30 24a10 13 -8 1 0 19 -3a10 13 -8 1 0 -19 3ZM52 21a10 13 8 1 0 19 3a10 13 8 1 0 -19 -3ZM72 40a10 12 25 1 0 18 8a10 12 25 1 0 -18 -8Z');
  const PETAL = P('M50 94C22 76 14 44 28 18C34 8 44 8 50 20C56 8 66 8 72 18C86 44 78 76 50 94Z');
  const SNOW = P('M50 8V92M14 29L86 71M14 71L86 29M38 13L50 24L62 13M38 87L50 76L62 87M13 44L28 41L24 26M87 56L72 59L76 74M13 56L28 59L24 74M87 44L72 41L76 26');
  const BAT = P('M50 36L57 25L60 38C68 40 76 26 96 24C92 34 95 48 90 62C85 54 76 54 72 66C68 57 60 58 57 70L50 78L43 70C40 58 32 57 28 66C24 54 15 54 10 62C5 48 8 34 4 24C24 26 32 40 40 38L43 25Z');
  const LEAF = P('M14 86C10 42 40 12 90 10C92 56 64 90 14 86Z');
  const SPARK = P('M50 4C55 34 66 45 96 50C66 55 55 66 50 96C45 66 34 55 4 50C34 45 45 34 50 4Z');
  const BOW = P('M46 44C30 24 8 18 8 36C4 56 26 66 46 52ZM54 44C70 24 92 18 92 36C96 56 74 66 54 52ZM45 52L26 86L40 82L46 92L54 56ZM55 52L74 86L60 82L54 92L46 56Z');
  const PLANE = P('M96 50L8 14L28 50L8 86Z');

  // 테마색에 맞춰 바뀌는 색
  let ink = '#8b7bc0';
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const tints = base => [base, mix(base, ink, .35), mix(base, '#ffffff', .28)];

  const fill = (g, path, c, edge, w = 4) => {
    g.fillStyle = c; g.fill(path);
    if (edge) { g.strokeStyle = edge; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(path); }
  };
  const line = (g, path, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(path); };
  const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  const SHAPES = {
    heart: { name: '하트', colors: () => tints('#f4557f'), draw(g, c) { fill(g, HEART, c, mix(c, '#3a1030', .3)); dot(g, 29, 29, 7, 'rgba(255,255,255,.75)'); } },
    star: { name: '별', colors: () => tints('#ffc933'), draw(g, c) { fill(g, STAR, c, mix(c, '#6b3d00', .4), 5); dot(g, 42, 44, 5, 'rgba(255,255,255,.8)'); } },
    paw: { name: '발바닥', colors: () => [mix('#2b2238', ink, .1), mix('#2b2238', ink, .45), ink], draw(g, c) { const e = mix(c, '#ffffff', .6); for (const p of [PAD, TOES]) fill(g, p, c, e, 4); g.save(); g.translate(21, 30); g.scale(.58, .58); g.fillStyle = '#ff9dbb'; g.fill(PAD); g.restore(); } },
    petal: { name: '꽃잎', colors: () => tints('#ffb1cc'), draw(g, c) { fill(g, PETAL, c, mix(c, '#a02860', .35), 3); line(g, P('M50 86Q46 60 50 36'), mix(c, '#a02860', .3), 3); } },
    snow: { name: '눈', colors: () => tints('#a9cdf5'), draw(g, c) { line(g, SNOW, mix(c, '#24508f', .45), 13); line(g, SNOW, mix(c, '#ffffff', .7), 6); } },
    bubble: { name: '비눗방울', colors: () => tints('#72bdea'), draw(g, c) { g.globalAlpha = .2; dot(g, 50, 50, 42, c); g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.arc(50, 50, 42, 0, 7); g.stroke(); line(g, P('M24 46Q27 27 46 23'), '#ffffff', 7); dot(g, 69, 70, 4, '#ffffff'); } },
    confetti: { name: '색종이', colors: () => [ink, '#ff6f9c', '#ffc531', '#4cc2a4', '#6f9fff'], draw(g, c) { g.fillStyle = c; g.fillRect(26, 12, 48, 76); } },
    ribbon: { name: '리본', colors: () => [mix('#b49be8', ink, .4), mix('#ff9dbb', ink, .2), mix('#4a3a68', ink, .25)], draw(g, c) { const e = mix(c, '#1c1030', .4); fill(g, BOW, c, e); dot(g, 50, 48, 10, c); g.strokeStyle = e; g.lineWidth = 4; g.beginPath(); g.arc(50, 48, 10, 0, 7); g.stroke(); } },
    bat: { name: '박쥐', colors: () => [mix('#33254d', ink, .1), mix('#33254d', ink, .45), mix('#33254d', ink, .7)], draw(g, c) { fill(g, BAT, c, mix(c, '#ffffff', .55), 3); dot(g, 45, 47, 3, '#ffd84d'); dot(g, 55, 47, 3, '#ffd84d'); } },
    note: { name: '음표', colors: () => [ink, mix('#f4557f', ink, .4), mix('#3fae95', ink, .25)], draw(g, c) { const e = mix(c, '#ffffff', .65); const p = P('M36 20L84 8V68A14 11 -20 1 1 74 58V30L46 37V80A14 11 -20 1 1 36 70Z'); line(g, p, e, 9); fill(g, p, c); } },
    sparkle: { name: '반짝이', colors: () => tints('#ffd85c'), draw(g, c) { fill(g, SPARK, c, mix(c, '#8a5200', .55), 6); dot(g, 50, 50, 8, '#ffffff'); } },
    leaf: { name: '나뭇잎', colors: () => ['#6dbb62', '#e8a23a', mix('#d9663a', ink, .2)], draw(g, c) { const e = mix(c, '#1d3a14', .45); fill(g, LEAF, c, e); line(g, P('M8 94Q40 60 76 24M38 62L36 40M54 46L72 50'), e, 4); } },
    image: { name: '내 그림', colors: () => ['#000000'], draw(g) { if (pic) { const k = 100 / Math.max(pic.width, pic.height), w = pic.width * k, h = pic.height * k; g.drawImage(pic, (100 - w) / 2, (100 - h) / 2, w, h); } else fill(g, P('M14 18H86V82H14Z M22 74L42 50L54 64L66 54L78 74Z'), mix(ink, '#ffffff', .3), ink); } }
  };
  CK.fxShapes = Object.entries(SHAPES).map(([id, s]) => ({ id, name: s.name }));

  // 모양마다 미리 그려 둔 그림. 색이나 내 그림이 바뀌면 비운다.
  const sprites = new Map();
  function paintShape(shape, color, px) {
    const c = document.createElement('canvas'); c.width = c.height = px;
    const g = c.getContext('2d');
    g.translate(px / 2, px / 2); g.scale(px / 108, px / 108); g.translate(-50, -50);
    SHAPES[shape].draw(g, color);
    return c;
  }
  function spritesOf(shape) {
    let s = sprites.get(shape);
    if (!s) sprites.set(shape, s = SHAPES[shape].colors().map(c => paintShape(shape, c, 96)));
    return s;
  }
  let planeSprite = null;
  function plane() {
    if (planeSprite) return planeSprite;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.scale(1.28, 1.28);
    fill(g, PLANE, '#ffffff', mix(ink, '#1c1030', .25), 5);
    fill(g, P('M96 50L28 50L8 86Z'), mix(ink, '#ffffff', .55), mix(ink, '#1c1030', .25), 5);
    return planeSprite = c;
  }

  /* 내 그림 */
  let pic = null, picId = '';
  function loadPic() {
    const id = opt('fxImage', '');
    if (id === picId) return;
    picId = id; pic = null; sprites.delete('image');
    if (!id) return;
    CK.images.url(id).then(src => {
      if (!src || id !== picId) return;
      const im = new Image();
      im.onload = () => { if (id === picId) { pic = im; sprites.delete('image'); } };
      im.src = src;
    });
  }
  // 쓸 수 있는 모양 이름으로 바꾼다. 꺼짐이면 null.
  const resolve = id => !id || id === 'off' ? null : id === 'image' && !opt('fxImage', '') ? 'heart' : SHAPES[id] ? id : null;

  function readInk() {
    const v = (getComputedStyle(CK.host).getPropertyValue('--ck-ink') || CK.host.style.getPropertyValue('--ck-ink')).trim();
    const next = /^#[0-9a-f]{6}$/i.test(v) ? v : '#8b7bc0';
    if (next !== ink) { ink = next; sprites.clear(); planeSprite = null; }
  }

  /* 설정 화면에 쓰는 작은 그림 */
  CK.fxIcon = (id, size = 24) => {
    readInk();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(size * dpr);
    c.style.cssText = `width:${size}px;height:${size}px;display:block`;
    c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d');
    const put = src => g.drawImage(src, 0, 0, c.width, c.height);
    if (id === 'image') {
      put(paintShape('image', ink, c.width));
      const want = opt('fxImage', '');
      if (want) CK.images.url(want).then(src => {
        if (!src) return;
        const im = new Image();
        im.onload = () => { const k = c.width / Math.max(im.width, im.height), w = im.width * k, h = im.height * k; g.clearRect(0, 0, c.width, c.height); g.drawImage(im, (c.width - w) / 2, (c.height - h) / 2, w, h); };
        im.src = src;
      });
    } else if (id === 'confetti') {
      const colors = SHAPES.confetti.colors(), k = c.width / 100;
      [[28, 30, -.5], [68, 24, .7], [50, 54, .2], [24, 72, .9], [76, 70, -.6]].forEach(([x, y, a], i) => {
        g.setTransform(k, 0, 0, k, 0, 0); g.translate(x, y); g.rotate(a);
        g.fillStyle = colors[i]; g.fillRect(-10, -15, 20, 30);
      });
    } else if (SHAPES[id]) put(paintShape(id, SHAPES[id].colors()[0], c.width));
    else { // 끄기
      g.strokeStyle = ink; g.lineWidth = c.width * .09;
      g.beginPath(); g.arc(c.width / 2, c.width / 2, c.width * .36, 0, 7); g.moveTo(c.width * .25, c.width * .75); g.lineTo(c.width * .75, c.width * .25); g.stroke();
    }
    return c;
  };

  /* ---------- 캔버스와 알갱이 ---------- */
  let cv = null, g = null, W = 0, H = 0, dpr = 1;
  const pool = Array.from({ length: CAP }, () => ({ mode: 0, shape: '', v: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, rot: 0, vr: 0, size: 0, age: 0, life: 0, ph: 0, vph: 0, sway: 0, turn: 0, fade: 0, grow: 0 }));
  let n = 0, falling = 0, raf = 0, last = 0;
  const flights = [], rains = [];
  let fallShape = null, fallAmount = 30, fallDebt = 0;

  function fit() {
    if (!cv) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  function ensure() {
    CK.mount();
    if (cv) return;
    cv = CK.el('canvas', { class: 'ck-fx', 'aria-hidden': 'true' });
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none';
    CK.root.insertBefore(cv, CK.layer); // 위젯보다 아래
    g = cv.getContext('2d');
    readInk(); fit();
    addEventListener('resize', () => { fit(); wake(); });
  }
  function add(mode, shape) {
    if (n >= CAP) return null;
    const p = pool[n++];
    p.mode = mode; p.shape = shape; p.v = (Math.random() * 15) | 0; // 3 과 5 로 나눠도 고르게
    p.x = p.y = p.vx = p.vy = p.g = p.drag = p.rot = p.vr = p.age = p.vph = p.sway = p.turn = p.fade = p.grow = 0;
    p.ph = Math.random() * 6.28; p.size = 16; p.life = 1;
    if (mode === FALL) falling++;
    return p;
  }
  function drop(i) {
    if (pool[i].mode === FALL) falling--;
    const p = pool[i]; pool[i] = pool[--n]; pool[n] = p;
  }
  const flips = s => s === 'confetti' || s === 'petal' || s === 'leaf';

  function fallInit(p, fromY) {
    const up = p.shape === 'bubble';
    p.size = p.shape === 'bat' ? rand(22, 36) : p.shape === 'snow' ? rand(10, 20) : p.shape === 'confetti' ? rand(9, 15) : p.shape === 'image' ? rand(26, 42) : rand(14, 26);
    p.x = rand(-20, W + 20);
    p.y = up ? H + 30 + fromY : -30 - fromY;
    p.vy = (up ? -1 : 1) * rand(45, 95) * (p.shape === 'snow' ? .7 : 1);
    p.vx = rand(-12, 12);
    p.sway = rand(8, 40); p.vph = rand(.8, 2.2);
    p.rot = p.shape === 'bat' || up || p.shape === 'image' ? rand(-.25, .25) : rand(0, 6.28);
    p.vr = p.shape === 'bat' || up ? 0 : rand(-1.2, 1.2) * (p.shape === 'image' ? .3 : 1);
    p.life = 1e9;
  }
  function burst(x, y, shape, count = 14) {
    shape = resolve(shape);
    if (!shape || document.hidden) return;
    ensure();
    if (still.matches) {
      const p = add(STILL, shape); if (!p) return;
      p.x = x; p.y = y; p.size = 34; p.life = .7;
      return wake();
    }
    const small = count < 10, way = opt('fxStyle', 'float'), sp = opt('fxSpread', 100) / 100;
    for (let i = 0; i < count; i++) {
      const p = add(BURST, shape); if (!p) break;
      const a = (i + Math.random() * .8) / count * 6.283, s = rand(small ? 60 : 120, small ? 170 : 300) * opt('fxSpread', 100) / 100;
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - (small ? 40 : 110);
      p.g = shape === 'bubble' ? -90 : shape === 'snow' || shape === 'petal' || shape === 'leaf' ? 220 : 460;
      p.drag = 2.2;
      p.size = rand(small ? 9 : 13, small ? 16 : 25) * (shape === 'image' ? 1.4 : 1) * opt('fxSize', 100) / 100;
      p.rot = rand(-.5, .5); p.vr = shape === 'bat' || shape === 'bubble' ? 0 : rand(-4, 4);
      p.vph = rand(6, 14);
      p.life = rand(.65, 1.1);
      if (way === 'float') { // 둥실: 하나씩 피어나 흔들리며 떠오른다
        p.vx = rand(-92, 92) * sp; p.vy = -rand(40, 185) * sp; p.size *= rand(.5, 1.12); p.g = -12; p.drag = 1.05; p.sway = rand(3, 11); p.vph = rand(2, 4.2);
        p.vr = rand(-.9, .9); p.life = rand(1.15, 2); p.age = -i / count * .26 - rand(0, .05); p.fade = .75; p.grow = .3; p.x += rand(-9, 9);
      } else if (way === 'fountain') { p.vx = rand(-95, 95) * sp; p.vy = -rand(250, 400) * Math.sqrt(sp); p.g = 640; p.drag = .5; p.life = rand(1.05, 1.4); p.age = -rand(0, .16); p.fade = .35; p.grow = .14; }
      else if (way === 'swirl') { const q = i / count * 6.283; p.vx = Math.cos(q) * 210 * sp; p.vy = Math.sin(q) * 210 * sp; p.g = -10; p.drag = 1.7; p.turn = 4.4; p.life = rand(1, 1.35); p.fade = .5; p.grow = .2; }
    }
    wake();
  }
  function fly(x, y) {
    if (document.hidden) return;
    ensure();
    if (still.matches) {
      const p = add(STILL, 'plane'); if (!p) return;
      p.x = x; p.y = y; p.size = 40; p.life = .9; p.rot = -.6;
      return wake();
    }
    const d = x > W / 2 ? -1 : 1;
    flights.push({ x0: x, y0: y, x1: x + d * W * .24, y1: y + 70, x2: x - d * W * .02, y2: y * .3, x3: x + d * W * .3, y3: -90, t: 0, gone: 0, px: x, py: y });
    wake();
  }
  function rain(shape, seconds = 3) {
    shape = resolve(shape);
    if (!shape || document.hidden) return;
    ensure();
    if (still.matches) return burst(W / 2, H / 3, shape, 1);
    rains.push({ shape, left: Math.min(seconds, 30), debt: 0 });
    wake();
  }

  function wake() { if (!raf && cv && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = last ? Math.min((now - last) / 1000, .05) : .016;
    last = now;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, cv.width, cv.height);

    // 계속 떨어지는 것: 정해진 수가 될 때까지 조금씩 채운다
    if (fallShape && falling < fallAmount) {
      fallDebt += dt * fallAmount / 3;
      while (fallDebt >= 1 && falling < fallAmount) {
        fallDebt--;
        const p = add(FALL, fallShape); if (!p) break;
        fallInit(p, rand(0, 60));
      }
    }
    for (let i = rains.length - 1; i >= 0; i--) {
      const r = rains[i];
      r.left -= dt; r.debt += dt * 45;
      for (; r.debt >= 1; r.debt--) {
        const p = add(BURST, r.shape); if (!p) continue;
        fallInit(p, rand(0, 80));
        p.vy *= 3; p.life = 8; p.g = r.shape === 'bubble' ? -40 : 40;
      }
      if (r.left <= 0) rains.splice(i, 1);
    }

    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.t = Math.min(1, f.t + dt / 1.5);
      const t = f.t * f.t * (1.6 - .6 * f.t), u = 1 - t; // 천천히 떠서 빨라진다
      const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      const x = a * f.x0 + b * f.x1 + c * f.x2 + d * f.x3, y = a * f.y0 + b * f.y1 + c * f.y2 + d * f.y3;
      const dx = x - f.px, dy = y - f.py, step = Math.hypot(dx, dy);
      for (let s = 16 - f.gone; s <= step; s += 16) {
        const p = add(DOT, ''); if (!p) break;
        p.x = f.px + dx * s / step; p.y = f.py + dy * s / step; p.size = 5; p.life = .9;
      }
      f.gone = (f.gone + step) % 16;
      f.px = x; f.py = y;
      const ang = Math.atan2(u * u * (f.y1 - f.y0) + 2 * u * t * (f.y2 - f.y1) + t * t * (f.y3 - f.y2), u * u * (f.x1 - f.x0) + 2 * u * t * (f.x2 - f.x1) + t * t * (f.x3 - f.x2));
      const cs = Math.cos(ang) * dpr, sn = Math.sin(ang) * dpr, m = Math.cos(ang) < 0 ? -1 : 1;
      g.setTransform(cs, sn, -sn * m, cs * m, x * dpr, y * dpr);
      g.drawImage(plane(), -22, -22, 44, 44);
      if (f.t >= 1) flights.splice(i, 1);
    }

    for (let i = n - 1; i >= 0; i--) {
      const p = pool[i];
      p.age += dt;
      if (p.age >= p.life) { drop(i); continue; }
      if (p.age < 0) continue; // 조금 늦게 피어나는 조각
      if (p.turn) { const c = Math.cos(p.turn * dt), s = Math.sin(p.turn * dt), vx = p.vx; p.vx = vx * c - p.vy * s; p.vy = vx * s + p.vy * c; }
      if (p.drag) { const k = 1 - p.drag * dt; p.vx *= k; p.vy *= k; }
      p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt; p.ph += p.vph * dt;
      let x = p.x, alpha = 1, size = p.size;
      if (p.mode === FALL) {
        x += Math.sin(p.ph) * p.sway;
        if (p.shape === 'bubble' ? p.y < -40 : p.y > H + 40) {
          if (falling > fallAmount) { drop(i); continue; }
          fallInit(p, rand(0, 60));
        }
      } else if (p.mode === BURST) {
        if (p.sway) x += Math.sin(p.ph) * p.sway; // 소나기
        if (p.y > H + 60) { drop(i); continue; }
        alpha = Math.min(1, (p.life - p.age) / (p.fade || .3));
        if (p.grow && p.age < p.grow) { const u = p.age / p.grow - 1; size *= 1 + 2.2 * u * u * u + 1.2 * u * u; } // 살짝 넘쳤다 제 크기로
      } else if (p.mode === TRAIL) {
        const left = 1 - p.age / p.life; alpha = left; size *= .5 + left / 2;
      } else {
        alpha = Math.min(1, (p.life - p.age) / p.life * 1.5);
      }
      g.globalAlpha = alpha;
      if (p.mode === DOT) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.fillStyle = ink;
        g.fillRect(x - 2, p.y - 2, 4, 4);
        continue;
      }
      let sx = 1, sy = 1;
      if (flips(p.shape) && p.mode !== STILL) sy = .25 + .75 * Math.abs(Math.cos(p.ph * 2));
      else if (p.shape === 'bat' && p.mode !== STILL) sx = .6 + .4 * Math.abs(Math.sin(p.ph * 6));
      else if (p.shape === 'sparkle') sx = sy = .65 + .35 * Math.abs(Math.sin(p.ph * 3));
      const cs = Math.cos(p.rot) * dpr, sn = Math.sin(p.rot) * dpr;
      g.setTransform(cs * sx, sn * sx, -sn * sy, cs * sy, x * dpr, p.y * dpr);
      const img = p.shape === 'plane' ? plane() : p.shape === 'image' && !pic ? null : spritesOf(p.shape);
      if (img) g.drawImage(p.shape === 'plane' ? img : img[p.v % img.length], -size / 2, -size / 2, size, size);
    }

    if (n || flights.length || rains.length || fallShape) raf = requestAnimationFrame(frame);
  }

  /* 설정 반영 */
  function refresh() {
    readInk(); loadPic();
    const want = still.matches ? null : resolve(opt('fxFall', 'off'));
    fallAmount = Math.min(100, Math.max(5, Number(opt('fxFallAmount', 30)) || 30));
    if (want !== fallShape) {
      for (let i = n - 1; i >= 0; i--) if (pool[i].mode === FALL) drop(i);
      fallShape = want; fallDebt = 0;
      if (want) ensure();
    }
    wake(); // 지운 것도 한 번 다시 그린다
  }
  CK.fx = { burst, fly, refresh, rain };

  /* ---------- X 화면 살피기 (읽기만) ---------- */
  const centre = el => { const r = (el.querySelector('svg') || el).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  let rtAt = null;

  const POST = '[data-testid="tweetButton"], [data-testid="tweetButtonInline"]';
  let watching = null;
  function watchPost(btn, x, y) {
    watching && watching();
    const modal = btn.closest('[role="dialog"]');
    const old = new Set(document.querySelectorAll('[data-testid="toast"]'));
    const done = ok => { mo.disconnect(); clearTimeout(t); watching = null; if (ok && opt('fxPost', true)) fly(x, y); };
    const check = () => {
      if ((modal && !modal.isConnected) || [...document.querySelectorAll('[data-testid="toast"]')].some(e => !old.has(e))) done(true);
    };
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    const t = setTimeout(() => done(false), 8000);
    watching = () => done(false);
  }
  // X 의 버튼은 누름을 위로 올려 보내지 않아서 캡처 단계에서 듣고, defaultPrevented 는 처리가 끝난 뒤에 본다.
  function post(e, btn) {
    if (!opt('fxPost', true) || !btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
    const [x, y] = centre(btn);
    watchPost(btn, x, y); // 창이 바로 닫혀도 놓치지 않게 먼저 지켜본다
    const cancel = watching;
    setTimeout(() => { if (e.defaultPrevented && watching === cancel) cancel(); });
  }

  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target : null;
    if (!el) return;
    const like = el.closest('[data-testid="like"]');
    if (like) {
      burst(...centre(like), opt('fxLike', 'heart'), opt('fxCount', 14));
      window.dispatchEvent(new CustomEvent('ck-like'));
    }
    const rt = el.closest('[data-testid="retweet"]');
    if (rt) rtAt = centre(rt);
    const ok = el.closest('[data-testid="retweetConfirm"]');
    if (ok) burst(...(rtAt || centre(ok)), opt('fxRt', 'star'), opt('fxCount', 14));
    const btn = el.closest(POST);
    if (btn) post(e, btn);
    const click = opt('fxClick', 'off');
    if (click !== 'off') {
      // 키보드로 누르면 좌표가 없다
      const at = e.clientX || e.clientY ? [e.clientX, e.clientY] : centre(e.composedPath()[0]);
      burst(at[0], at[1], click, 7);
    }
  }, true);

  // Ctrl+Enter 로 게시
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.repeat || !e.target.matches?.('[data-testid^="tweetTextarea_"]')) return;
    const root = e.target.closest('[role="dialog"]') || document.querySelector('[data-testid="primaryColumn"]') || document;
    const btn = root.querySelector(POST);
    if (btn && btn.getAttribute('aria-disabled') !== 'true' && !btn.disabled) watchPost(btn, ...centre(btn));
  }, true);

  /* 커서 꼬리 */
  let tAt = 0, tx = 0, ty = 0;
  document.addEventListener('pointermove', e => {
    const shape = opt('fxTrail', 'off');
    if (shape === 'off' || still.matches || e.timeStamp - tAt < 45 || Math.abs(e.clientX - tx) + Math.abs(e.clientY - ty) < 14) return;
    tAt = e.timeStamp; tx = e.clientX; ty = e.clientY;
    const s = resolve(shape); if (!s) return;
    ensure();
    const p = add(TRAIL, s); if (!p) return;
    p.x = tx + rand(-4, 4); p.y = ty + rand(6, 14);
    p.vx = rand(-18, 18); p.vy = rand(5, 40);
    p.size = rand(14, 22) * (s === 'image' ? 1.5 : 1);
    p.rot = rand(-.5, .5); p.vr = rand(-2, 2); p.vph = rand(3, 8);
    p.life = .7;
    wake();
  }, { capture: true, passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else wake();
  });
  still.addEventListener('change', () => { if (still.matches) { n = falling = 0; flights.length = rains.length = 0; fallShape = null; } refresh(); });
  CK.on(refresh);
  CK.ready.then(() => {
    if (document.body) refresh();
    else addEventListener('DOMContentLoaded', refresh, { once: true });
  });
})();
