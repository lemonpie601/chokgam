// 떠 있는 위젯들. 창틀, 저장, 끌기는 core.js 가 맡고 여기서는 속만 만든다.
(() => {
  const CK = globalThis.CK, el = CK.el;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const btn = (label, onclick, cls = 'btn soft', props = {}) => el('button', { type: 'button', class: cls, onclick, ...props }, label);
  const xbtn = (label, onclick) => el('button', { type: 'button', class: 'wg-x', 'aria-label': label, title: label, onclick }, el('i', { class: 'ic-x' }));
  const visible = n => !document.hidden && n.getClientRects().length > 0;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs = {}, ...kids) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    e.append(...kids.flat());
    return e;
  };

  // 화면이 보일 때만 도는 반복
  function ticker(fn, ms) {
    let t;
    const stop = () => clearInterval(t);
    const sync = () => { stop(); if (!document.hidden) { fn(); t = setInterval(fn, ms); } };
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => { stop(); document.removeEventListener('visibilitychange', sync); };
  }

  async function copy(text, label = '복사했어요') {
    let ok = true;
    try { await navigator.clipboard.writeText(text); }
    catch {
      const a = el('textarea', { 'aria-hidden': 'true', style: 'position:fixed;opacity:0' });
      a.value = text; CK.root.append(a); a.select();
      ok = document.execCommand('copy'); a.remove();
    }
    CK.toast({ title: ok ? label : '복사하지 못했어요', body: text, ms: 2500 });
  }

  /* ---------- 스티커 ---------- */
  CK.register('sticker', {
    name: '스티커', w: 220, h: 220, minW: 48, minH: 48, bare: true, ratio: true,
    make(body, ctx) {
      const d = ctx.data;
      let dead = false;
      const img = el('img', { class: 'st-img', alt: '스티커 그림' }); img.draggable = false;
      const range = (label, key, min, max, def) => {
        const i = el('input', { type: 'range', min: String(min), max: String(max), step: '1', 'aria-label': label });
        i.value = d[key] ?? def;
        i.addEventListener('input', () => { ctx.save({ [key]: +i.value }); paint(); });
        return el('label', { class: 'st-range' }, el('span', {}, label), i);
      };
      const flip = btn('좌우 뒤집기', () => { ctx.save({ flip: !d.flip }); paint(); });
      const tools = el('div', { class: 'st-tools', 'data-nodrag': true },
        range('회전', 'rot', -180, 180, 0), range('투명도', 'op', 10, 100, 100),
        el('div', { class: 'st-row' }, flip, btn('그림 바꾸기', () => choose(false)), btn('고정', () => lock(true), 'btn', { title: '움직이지 않게 붙여 둬요. 뒤에 있는 글도 그대로 눌려요.' })));
      const unlock = el('button', { type: 'button', class: 'st-unlock', 'aria-label': '고정 풀기', title: '고정 풀기', onclick: () => lock(false) },
        svg('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': 'true' },
          svg('path', { d: 'M5 7V5a3 3 0 0 1 6 0v2', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }),
          svg('rect', { x: 3, y: 7, width: 10, height: 7, rx: 2, fill: 'currentColor' })));
      const empty = btn('그림 고르기', () => choose(false), 'btn st-empty');
      body.append(img, empty, tools, unlock);
      ctx.el.tabIndex = 0;

      function paint() {
        img.style.transform = `rotate(${d.rot || 0}deg) scaleX(${d.flip ? -1 : 1})`;
        img.style.opacity = (d.op ?? 100) / 100;
        flip.setAttribute('aria-pressed', !!d.flip);
        ctx.el.classList.toggle('locked', !!d.lock);
      }
      function lock(v) { ctx.save({ lock: v }); paint(); if (v) unlock.focus({ preventScroll: true }); }
      // 도구 줄이 화면 밖으로 나가면 그림 안쪽에 겹쳐 띄운다
      const fit = () => {
        const r = ctx.el.getBoundingClientRect();
        tools.classList.toggle('up', r.bottom + 140 > innerHeight);
        const left = r.left + r.width / 2 - 118;
        tools.style.setProperty('--dx', clamp(left, 8, innerWidth - 244) - left + 'px');
      };
      ctx.el.addEventListener('pointerenter', fit);
      ctx.el.addEventListener('focusin', fit);

      async function show() {
        const url = await CK.images.url(d.img);
        if (dead) return;
        img.hidden = !url; empty.hidden = !!url; map = null;
        if (url) { img.src = url; img.decode().then(scan, () => {}); }
      }
      // 투명한 곳은 뒤에 있는 글이 눌린다. 그림을 작게 줄여 어디가 비었는지 적어 둔다.
      let map = null;
      const scan = () => {
        const c = document.createElement('canvas'), k = 64 / Math.max(img.naturalWidth, img.naturalHeight, 1), x = c.getContext('2d', { willReadFrequently: true });
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); x.drawImage(img, 0, 0, c.width, c.height);
        const p = x.getImageData(0, 0, c.width, c.height).data; map = { w: c.width, h: c.height, on: (i, j) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < c.width && v < c.height && p[(v * c.width + u) * 4 + 3] > 24) return true; } return false; } };
      };
      const near = e => {
        if (ctx.el.classList.contains('drag') || !map && !d.lock) return;
        const r = ctx.el.getBoundingClientRect(), into = e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6;
        if (d.lock) return void ctx.el.classList.toggle('near', into);
        if (!into) return void (ctx.el.classList.contains('thru') && !e.composedPath().includes(ctx.el) && ctx.el.classList.remove('thru'));
        const a = -(d.rot || 0) * Math.PI / 180, dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
        const u = (dx * Math.cos(a) - dy * Math.sin(a)) * (d.flip ? -1 : 1) / r.width + .5, v = (dx * Math.sin(a) + dy * Math.cos(a)) / r.height + .5;
        ctx.el.classList.toggle('thru', !map.on(Math.floor(u * map.w), Math.floor(v * map.h)));
      };
      addEventListener('pointermove', near, { passive: true, capture: true });
      async function choose(first) {
        if (first) ctx.el.style.visibility = 'hidden'; // 고르기 전에는 빈 상자를 띄우지 않는다
        const id = await CK.pickImage();
        ctx.el.style.visibility = '';
        if (dead) return;
        if (!id) { if (first) ctx.close(); return; }
        const info = await CK.images.info(id);
        const ratio = info && info.w && info.h ? info.w / info.h : 1;
        const w = first ? (ratio >= 1 ? 220 : 220 * ratio) : parseFloat(ctx.el.style.width);
        ctx.save({ img: id, ratio });
        ctx.resize(Math.max(48, w), Math.max(48, w / ratio));
        show();
      }
      paint();
      img.hidden = empty.hidden = true;
      if (d.img) show(); else { empty.hidden = false; choose(true); }
      return () => { dead = true; removeEventListener('pointermove', near, true); };
    }
  });

  /* ---------- 자캐 펫 ---------- */
  const LINES = [
    '오늘도 수고했어 (=^･ω･^=)',
    '물 한 잔 마시고 와 ( ´ ▽ ` )',
    '그림 그리는 중이야? (ฅ^•ﻌ•^ฅ)',
    '나 좀 쓰다듬어 줘 (〃ω〃)',
    '타임라인만 보지 말고 (¬‿¬)',
    '기지개 쭉 펴 볼까 (ﾉ´ヮ`)ﾉ',
    '졸려... (￣ρ￣)..zzZ'
  ];
  const PATS = ['헤헤 (〃▽〃)', '더 해 줘 (=^-ω-^=)', '골골골 (ᵔᴥᵔ)', '좋아 (≧◡≦)'];

  // 직접 그린 까만 고양이: 큰 머리, 보랏빛 눈, 라벤더 리본
  function catArt() {
    const fur = { fill: '#27222f', stroke: '#b4a3dc', 'stroke-width': 2.2, 'stroke-linejoin': 'round' };
    const tail = 'M84 101C108 106 119 88 109 76C103 69 95 75 101 81';
    const eye = x => svg('g', {},
      svg('ellipse', { cx: x, cy: 57, rx: 8, ry: 9.5, fill: '#c9b6ff' }),
      svg('ellipse', { cx: x, cy: 58, rx: 3.6, ry: 7, fill: '#1a1622' }),
      svg('circle', { cx: x - 2.5, cy: 53, r: 2.4, fill: '#fff' }));
    const line = d => svg('path', { d, fill: 'none', stroke: '#d9ccff', 'stroke-width': 2.6, 'stroke-linecap': 'round' });
    return svg('svg', { viewBox: '0 0 120 120', class: 'pet-cat', 'aria-hidden': 'true' },
      svg('g', { class: 'pet-tail' },
        svg('path', { d: tail, fill: 'none', stroke: '#b4a3dc', 'stroke-width': 13, 'stroke-linecap': 'round' }),
        svg('path', { d: tail, fill: 'none', stroke: '#27222f', 'stroke-width': 8.6, 'stroke-linecap': 'round' })),
      svg('path', { d: 'M38 76C28 88 24 104 30 113Q34 118 44 117H76Q86 118 90 113C96 104 92 88 82 76Z', ...fur }),
      svg('path', { d: 'M50 116V104M70 116V104', stroke: '#b4a3dc', 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }),
      svg('path', { d: 'M22 52L19 13Q20 8 25 10L49 26Q60 23 71 26L95 10Q100 8 101 13L98 52Q103 85 60 86Q17 85 22 52Z', ...fur }),
      svg('path', { d: 'M27 35L25 19L39 28ZM93 35L95 19L81 28Z', fill: '#a58fd6' }),
      svg('g', { class: 'pet-eyes' }, eye(43), eye(77)),
      svg('g', { class: 'pet-glad' }, line('M35 60Q43 50 51 60'), line('M69 60Q77 50 85 60'),
        svg('ellipse', { cx: 33, cy: 68, rx: 6, ry: 3.2, fill: '#f29bbd' }),
        svg('ellipse', { cx: 87, cy: 68, rx: 6, ry: 3.2, fill: '#f29bbd' })),
      svg('path', { d: 'M57 66H63L60 69.5Z', fill: '#f2a9c4' }),
      line('M54 72Q57 76 60 72Q63 76 66 72'),
      svg('path', { d: 'M60 87L45 80Q42 87 45 95ZM60 87L75 80Q78 87 75 95Z', fill: '#b9a3ee', stroke: '#6d579f', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      svg('circle', { cx: 60, cy: 87, r: 4.5, fill: '#e9e0ff', stroke: '#6d579f', 'stroke-width': 1.5 }));
  }

  CK.register('pet', {
    name: '자캐 펫', w: 150, h: 150, minW: 80, minH: 80, bare: true,
    make(body, ctx) {
      const d = ctx.data;
      let dead = false, idleT, sayT, gladT, walkT, urls = {}, card = null, z = '';
      const say = el('div', { class: 'pet-say', role: 'status' });
      const art = catArt();
      const img = el('img', { class: 'pet-img', alt: '' }); img.draggable = false; img.hidden = true;
      const face = el('div', { class: 'pet-face' }, art, img);
      const hop = el('div', { class: 'pet-hop' }, el('div', { class: 'pet-breathe' }, face));
      const hit = el('div', { class: 'pet-hit', role: 'button', tabindex: '0', 'aria-label': '자캐 펫 쓰다듬기' }, hop);
      const gear = btn('꾸미기', () => settings(), 'pet-gear');
      body.append(say, hit, gear);
      const lines = () => { const l = (d.lines ?? LINES.join('\n')).split('\n').map(s => s.trim()).filter(Boolean); return l.length ? l : LINES; };

      function talk(text, ms = 3600) {
        say.textContent = text; say.classList.add('on');
        // 말풍선이 화면 밖으로 나가지 않게 민다
        const r = ctx.el.getBoundingClientRect(), half = say.offsetWidth / 2, mid = r.left + r.width / 2;
        say.style.setProperty('--dx', clamp(mid - half, 8, innerWidth - 8 - half * 2) - (mid - half) + 'px');
        say.classList.toggle('under', r.top < say.offsetHeight + 8);
        clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove('on'), ms);
      }
      function jump() {
        if (reduced.matches) return;
        hop.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-22px)', offset: .4 }, { transform: 'translateY(0)' }], { duration: 480, easing: 'ease-out' });
      }
      function faceTo(left) { face.style.transform = left ? 'scaleX(-1)' : 'none'; }
      function mood(glad) {
        ctx.el.classList.toggle('glad', glad);
        const u = (glad && urls.happy) || urls.img;
        img.hidden = !u; art.style.display = u ? 'none' : '';
        if (u) img.src = u;
      }
      function happy(text) {
        stopWalk(); mood(true); jump(); talk(text);
        clearTimeout(gladT); gladT = setTimeout(() => mood(false), 2600);
      }
      async function load() {
        urls = { img: await CK.images.url(d.img), happy: await CK.images.url(d.happy) };
        if (!dead) mood(false);
      }

      /* 창 아래를 따라 걷기 */
      const item = () => CK.widgets().find(i => i.id === ctx.id);
      const put = (x, y) => { ctx.el.style.transform = `translate(${x}px, ${y}px)`; };
      function stopWalk() {
        if (!ctx.el.classList.contains('walking')) return;
        const m = new DOMMatrix(getComputedStyle(ctx.el).transform), it = item();
        ctx.el.style.transition = ''; ctx.el.classList.remove('walking');
        clearTimeout(walkT);
        if (it) { it.x = m.m41; it.y = m.m42; put(it.x, it.y); ctx.save({}); }
      }
      function walk() {
        const it = item(); if (!it || reduced.matches || card) return;
        const y = innerHeight - it.h - 4, x = Math.round(Math.random() * Math.max(0, innerWidth - it.w - 16)) + 8;
        const sec = Math.max(.6, Math.hypot(x - it.x, y - it.y) / 60);
        faceTo(x < it.x);
        ctx.el.getBoundingClientRect();
        ctx.el.style.transition = `transform ${sec}s linear`; ctx.el.classList.add('walking');
        it.x = x; it.y = y; put(x, y);
        clearTimeout(walkT);
        walkT = setTimeout(() => { ctx.el.style.transition = ''; ctx.el.classList.remove('walking'); ctx.save({}); }, sec * 1000 + 50);
      }
      function idle() {
        clearTimeout(idleT);
        if (document.hidden || dead) return;
        idleT = setTimeout(() => {
          if (!card && visible(ctx.el) && !ctx.el.matches(':hover')) {
            const n = Math.random();
            if (d.walk && !reduced.matches && n < .55) walk();
            else if (n < .7) talk(pick(lines()));
            else if (n < .85) jump();
            else faceTo(face.style.transform === 'none' || !face.style.transform);
          }
          idle();
        }, 6000 + Math.random() * 9000);
      }
      const onVis = () => { if (document.hidden) { stopWalk(); clearTimeout(idleT); } else idle(); };

      function settings() {
        if (card) { closeCard(); return; }
        stopWalk();
        const slot = (label, key) => {
          const thumb = el('span', { class: 'pet-thumb' });
          CK.images.url(d[key]).then(u => { if (u) thumb.style.backgroundImage = `url("${u}")`; else thumb.textContent = '기본'; });
          const set = async v => { ctx.save({ [key]: v }); await load(); closeCard(); settings(); };
          return el('div', { class: 'pet-slot' }, thumb, el('span', { class: 'pet-label' }, label),
            btn('고르기', async () => { const id = await CK.pickImage(); if (id && !dead) set(id); }, 'txt', { 'aria-label': label + ' 고르기' }),
            d[key] && btn('빼기', () => set(null), 'txt', { 'aria-label': label + ' 빼기' }));
        };
        const ta = el('textarea', { class: 'field', rows: '5', 'aria-label': '한마디 목록' });
        ta.value = d.lines ?? LINES.join('\n');
        ta.addEventListener('input', () => ctx.save({ lines: ta.value }));
        const chk = el('input', { type: 'checkbox', checked: !!d.walk });
        chk.addEventListener('change', () => { ctx.save({ walk: chk.checked }); if (!chk.checked) stopWalk(); });
        card = el('div', { class: 'pet-card', role: 'dialog', 'aria-label': '펫 꾸미기', 'data-nodrag': true },
          el('div', { class: 'pet-head' }, el('b', {}, '펫 꾸미기'), xbtn('설정 닫기', () => closeCard(true))),
          slot('그림(평소)', 'img'), slot('그림(기쁠 때)', 'happy'),
          el('label', { class: 'pet-lines' }, el('span', {}, '한마디 목록 (한 줄에 하나)'), ta),
          el('label', { class: 'wg-check' }, chk, '돌아다니기'));
        card.addEventListener('keydown', e => { if (e.key === 'Escape') closeCard(true); });
        card.addEventListener('dblclick', e => e.stopPropagation());
        body.append(card);
        const r = ctx.el.getBoundingClientRect(), h = card.offsetHeight, w = card.offsetWidth;
        const left = r.left - w - 8 >= 8 ? r.left - w - 8 : clamp(r.right + 8, 8, innerWidth - w - 8);
        card.style.left = left - r.left + 'px';
        card.style.top = clamp(r.bottom - h, 8, innerHeight - h - 8) - r.top + 'px';
        z = ctx.el.style.zIndex; ctx.el.style.zIndex = 9000;
        card.querySelector('button').focus({ preventScroll: true });
      }
      function closeCard(focus) { card?.remove(); card = null; ctx.el.style.zIndex = z; if (focus) gear.focus({ preventScroll: true }); }

      const pat = () => { const l = lines(); happy(Math.random() < .5 ? pick(PATS) : pick(l)); };
      hit.addEventListener('click', pat);
      hit.addEventListener('dblclick', () => { if (!card) settings(); });
      hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pat(); } });
      // 걷는 중에 잡으면 지금 자리에서 끌리게 먼저 멈춘다
      ctx.el.addEventListener('pointerdown', stopWalk, true);
      const onLike = () => happy('마음이다! (ﾉ◕ヮ◕)ﾉ');
      const onMention = e => happy(`${e.detail?.name || '누군가'}님이 불렀어요!`);
      addEventListener('ck-like', onLike);
      addEventListener('ck-mention', onMention);
      document.addEventListener('visibilitychange', onVis);
      load(); idle();
      return () => {
        dead = true;
        [idleT, sayT, gladT, walkT].forEach(clearTimeout);
        removeEventListener('ck-like', onLike);
        removeEventListener('ck-mention', onMention);
        document.removeEventListener('visibilitychange', onVis);
      };
    }
  });

  /* ---------- 메모 ---------- */
  const PAPERS = [['노랑', '#fdf0a2'], ['분홍', '#ffd2df'], ['라벤더', '#e1d5ff'], ['민트', '#ccefdb'], ['하늘', '#cde5ff']];
  CK.register('memo', {
    name: '메모', w: 220, h: 220, minW: 160, minH: 150,
    make(body, ctx) {
      const d = ctx.data;
      const ta = el('textarea', { class: 'memo-text', placeholder: '여기에 적어요', 'aria-label': '메모 내용' });
      ta.value = d.text || '';
      ta.addEventListener('input', () => ctx.save({ text: ta.value }));
      const dots = PAPERS.map(([name, c], i) => el('button', { type: 'button', class: 'memo-dot', 'aria-label': name + ' 종이', title: name, style: { '--c': c }, onclick: () => { ctx.save({ c: i }); paint(); } }));
      function paint() {
        const n = d.c ?? 0;
        ctx.el.style.setProperty('--paper', PAPERS[n][1]);
        dots.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
      }
      body.append(ta, el('div', { class: 'memo-dots' }, dots));
      paint();
      // 다른 탭에서 고친 내용 따라가기
      const sync = () => { if (CK.root.activeElement !== ta && ta.value !== (d.text || '')) ta.value = d.text || ''; paint(); };
      ctx.el.addEventListener('pointerenter', sync);
    }
  });

  /* ---------- 할 일 ---------- */
  CK.register('todo', {
    name: '할 일', w: 240, h: 290, minW: 200, minH: 180,
    make(body, ctx) {
      const d = ctx.data;
      d.list ||= [];
      const ul = el('ul', { class: 'todo-list' });
      const input = el('input', { class: 'field', placeholder: '할 일 적기', 'aria-label': '새 할 일', maxlength: '200' });
      const clear = btn('끝낸 일 지우기', () => { ctx.save({ list: d.list.filter(t => !t.done) }); draw(); }, 'txt');
      const form = el('form', { class: 'wg-row' }, input, el('button', { type: 'submit', class: 'btn' }, '넣기'));
      form.addEventListener('submit', e => {
        e.preventDefault();
        const text = input.value.trim(); if (!text) return;
        ctx.save({ list: [...d.list, { text, done: false }] });
        input.value = ''; draw(); ul.scrollTop = ul.scrollHeight;
      });
      function draw() {
        ul.replaceChildren(...d.list.map(t => {
          const c = el('input', { type: 'checkbox', checked: t.done });
          const li = el('li', { class: t.done ? 'done' : '' }, el('label', {}, c, el('span', {}, t.text)),
            xbtn(t.text + ' 지우기', () => { ctx.save({ list: d.list.filter(x => x !== t) }); draw(); input.focus({ preventScroll: true }); }));
          c.addEventListener('change', () => { t.done = c.checked; ctx.save({ list: d.list }); li.className = t.done ? 'done' : ''; count(); });
          return li;
        }));
        if (!d.list.length) ul.append(el('li', { class: 'wg-none' }, '아직 적은 일이 없어요.'));
        count();
      }
      function count() {
        const n = d.list.filter(t => t.done).length;
        clear.hidden = !n;
        ctx.title(d.list.length ? `할 일 ${n}/${d.list.length}` : '할 일');
      }
      body.append(form, ul, clear);
      draw();
    }
  });

  /* ---------- 시계 ---------- */
  CK.register('clock', {
    name: '시계', w: 200, h: 230, minW: 160, minH: 170,
    make(body, ctx) {
      const d = ctx.data;
      const hand = (len, width, color) => svg('line', { x1: 50, y1: 50, x2: 50, y2: 50 - len, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' });
      const hh = hand(23, 5, 'var(--ck-text)'), mm = hand(33, 3.4, 'var(--ck-text)'), ss = hand(37, 1.4, 'var(--ck-ink)');
      const dial = svg('svg', { viewBox: '0 0 100 100', class: 'clock-dial', 'aria-hidden': 'true' },
        svg('circle', { cx: 50, cy: 50, r: 47, fill: 'var(--ck-well)', stroke: 'var(--ck-line)', 'stroke-width': 1.5 }),
        Array.from({ length: 12 }, (_, i) => svg('line', { x1: 50, y1: 8, x2: 50, y2: i % 3 ? 11 : 14, stroke: i % 3 ? 'var(--ck-muted)' : 'var(--ck-ink)', 'stroke-width': i % 3 ? 1.4 : 3, 'stroke-linecap': 'round', transform: `rotate(${i * 30} 50 50)` })),
        hh, mm, ss, svg('circle', { cx: 50, cy: 50, r: 3, fill: 'var(--ck-ink)' }));
      const ampm = el('span', { class: 'clock-ampm' }), time = el('span', { class: 'clock-time' }), sec = el('span', { class: 'clock-sec' });
      const digital = el('div', { class: 'clock-digital' }, ampm, time, sec);
      const faceBtn = el('button', { type: 'button', class: 'clock-face', onclick: () => { ctx.save({ digital: !d.digital }); mode(); } }, dial, digital);
      const date = el('div', { class: 'clock-date' });
      const fmt = btn('', () => { ctx.save({ h12: !d.h12 }); mode(); }, 'txt');
      body.append(faceBtn, date, el('div', { class: 'clock-foot' }, fmt));
      const pad = n => String(n).padStart(2, '0');
      const dateF = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
      function draw() {
        const t = new Date(), h = t.getHours(), m = t.getMinutes(), s = t.getSeconds();
        hh.setAttribute('transform', `rotate(${(h % 12) * 30 + m / 2} 50 50)`);
        mm.setAttribute('transform', `rotate(${m * 6 + s / 10} 50 50)`);
        ss.setAttribute('transform', `rotate(${s * 6} 50 50)`);
        ampm.textContent = d.h12 ? (h < 12 ? '오전' : '오후') : '';
        time.textContent = `${d.h12 ? h % 12 || 12 : pad(h)}:${pad(m)}`;
        sec.textContent = pad(s);
        date.textContent = dateF.format(t);
        faceBtn.setAttribute('aria-label', `${ampm.textContent} ${time.textContent}, 눌러서 ${d.digital ? '바늘' : '숫자'} 시계로 바꾸기`);
      }
      function mode() {
        dial.style.display = d.digital ? 'none' : '';
        digital.hidden = !d.digital;
        fmt.textContent = d.h12 ? '24시간으로 보기' : '12시간으로 보기';
        fmt.hidden = !d.digital;
        draw();
      }
      mode();
      return ticker(() => { if (visible(body)) draw(); }, 1000);
    }
  });

  /* ---------- 디데이 ---------- */
  const daysTo = s => {
    const [y, m, day] = s.split('-').map(Number), n = new Date();
    return Math.round((Date.UTC(y, m - 1, day) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
  };
  CK.register('dday', {
    name: '디데이', w: 230, h: 190, minW: 200, minH: 160,
    make(body, ctx) {
      const d = ctx.data;
      let dead = false, editing = !d.date;
      const bg = el('div', { class: 'dd-bg' });
      const view = el('div', { class: 'dd-view' });
      const title = el('input', { class: 'field', placeholder: '무슨 날인가요', 'aria-label': '제목', maxlength: '40' });
      const date = el('input', { class: 'field', type: 'date', 'aria-label': '날짜' });
      title.value = d.title || ''; date.value = d.date || '';
      title.addEventListener('input', () => ctx.save({ title: title.value }));
      date.addEventListener('input', () => ctx.save({ date: date.value }));
      const pickBtn = btn('배경 그림', async () => { const id = await CK.pickImage(); if (id && !dead) { ctx.save({ img: id }); paint(); } }, 'txt');
      const dropBtn = btn('그림 빼기', () => { ctx.save({ img: null }); paint(); }, 'txt');
      const form = el('form', { class: 'dd-form' }, title, date, el('div', { class: 'wg-row dd-actions' }, pickBtn, dropBtn, el('button', { type: 'submit', class: 'btn' }, '다 됐어요')));
      form.addEventListener('submit', e => { e.preventDefault(); if (!date.value) return date.focus(); editing = false; paint(); edit.focus({ preventScroll: true }); });
      const edit = btn('바꾸기', () => { editing = true; paint(); title.focus({ preventScroll: true }); }, 'txt dd-edit');
      body.append(bg, view, form, edit);
      function text() {
        if (!d.date) return;
        const n = daysTo(d.date), [y, m, day] = d.date.split('-').map(Number);
        view.replaceChildren(
          el('div', { class: 'dd-title' }, d.title || '그날'),
          el('div', { class: 'dd-num' }, n > 0 ? 'D-' + n : n < 0 ? 'D+' + -n : 'D-DAY'),
          el('div', { class: 'dd-date' }, `${y}년 ${m}월 ${day}일`));
      }
      async function paint() {
        if (!d.date) editing = true;
        view.hidden = edit.hidden = editing; form.hidden = !editing;
        dropBtn.hidden = !d.img;
        text();
        const url = await CK.images.url(d.img);
        if (dead) return;
        bg.style.backgroundImage = url ? `url("${url}")` : '';
        ctx.el.classList.toggle('pic', !!url && !editing);
      }
      paint();
      const stop = ticker(() => { if (!editing) text(); }, 60000);
      return () => { dead = true; stop(); };
    }
  });

  /* ---------- 집중 타이머 ---------- */
  CK.register('timer', {
    name: '집중 타이머', w: 220, h: 300, minW: 200, minH: 260,
    make(body, ctx) {
      const d = ctx.data;
      let endT;
      d.min ||= 25;
      const C = 2 * Math.PI * 44;
      const arc = svg('circle', { cx: 50, cy: 50, r: 44, fill: 'none', stroke: 'var(--ck-ink)', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-dasharray': C, transform: 'rotate(-90 50 50)' });
      const ring = svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, svg('circle', { cx: 50, cy: 50, r: 44, fill: 'none', stroke: 'var(--ck-line)', 'stroke-width': 8 }), arc);
      const time = el('div', { class: 'tm-time', role: 'timer' });
      const go = btn('', () => {
        if (d.end) ctx.save({ left: Math.max(0, d.end - Date.now()), end: null });
        else { const left = d.left || d.min * 60000; ctx.save({ end: Date.now() + left, left: null }); }
        arm();
      }, 'btn');
      const reset = btn('처음으로', () => { ctx.save({ end: null, left: null }); arm(); });
      const setMin = m => { ctx.save({ min: m, end: null, left: null }); arm(); };
      const presets = [25, 5].map(m => btn(m + '분', () => setMin(m), 'btn soft', { 'data-min': String(m) }));
      const custom = el('input', { class: 'field tm-custom', type: 'number', min: '1', max: '999', 'aria-label': '직접 정하기 (분)', placeholder: '분' });
      custom.addEventListener('change', () => { const m = Math.round(+custom.value); if (m >= 1) setMin(Math.min(999, m)); });
      custom.addEventListener('keydown', e => { if (e.key === 'Enter') custom.dispatchEvent(new Event('change')); });
      body.append(el('div', { class: 'tm-ring' }, ring, time), el('div', { class: 'tm-row' }, presets, custom), el('div', { class: 'tm-row' }, go, reset));

      function draw() {
        const total = d.min * 60000, left = d.end ? Math.max(0, d.end - Date.now()) : d.left ?? total;
        const s = Math.ceil(left / 1000);
        time.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        arc.style.strokeDashoffset = C * (1 - Math.min(1, left / total));
        arc.style.opacity = left ? 1 : 0;
        go.textContent = d.end ? '잠깐 멈춤' : d.left ? '이어서' : '시작';
        presets.forEach(b => b.setAttribute('aria-pressed', +b.dataset.min === d.min));
        if (d.min !== 25 && d.min !== 5 && CK.root.activeElement !== custom) custom.value = d.min;
        else if (CK.root.activeElement !== custom) custom.value = '';
      }
      function finish() {
        if (!d.end || d.end > Date.now() + 500) return arm();
        ctx.save({ end: null, left: null });
        draw();
        CK.toast({ title: '시간이 다 됐어요', body: `${d.min}분이 끝났어요. 잠깐 쉬어요.`, ms: 30000 });
      }
      // 끝나는 시각만 저장하므로 새로고침해도 이어진다
      function arm() {
        clearTimeout(endT);
        if (d.end) endT = setTimeout(finish, Math.max(0, d.end - Date.now()));
        draw();
      }
      arm();
      const stop = ticker(() => { if (visible(body)) draw(); }, 500);
      return () => { clearTimeout(endT); stop(); };
    }
  });

  /* ---------- 액자 ---------- */
  CK.register('frame', {
    name: '액자', w: 260, h: 320, minW: 160, minH: 130,
    make(body, ctx) {
      const d = ctx.data;
      let dead = false, last = Date.now(), seq = 0;
      d.imgs ||= [];
      const img = el('img', { class: 'fr-img', alt: '액자 그림' }); img.draggable = false;
      const empty = btn('그림 넣기', () => add(), 'btn');
      const count = el('span', { class: 'fr-count' });
      const prev = btn('이전', () => step(-1)), next = btn('다음', () => step(1));
      const remove = btn('빼기', () => { const i = d.i || 0; ctx.save({ imgs: d.imgs.filter((_, k) => k !== i), i: Math.max(0, i - (i === d.imgs.length - 1 ? 1 : 0)) }); show(); }, 'txt');
      const fit = btn('', () => { ctx.save({ contain: !d.contain }); paint(); }, 'txt');
      const every = el('select', { class: 'field fr-sec', 'aria-label': '넘기는 간격' },
        [[0, '안 넘김'], [5, '5초마다'], [15, '15초마다'], [60, '1분마다']].map(([v, t]) => el('option', { value: String(v) }, t)));
      every.value = String(d.sec ?? 5);
      every.addEventListener('change', () => { ctx.save({ sec: +every.value }); last = Date.now(); });
      const stage = el('div', { class: 'fr-stage' }, img, empty);
      const nav = el('div', { class: 'fr-row' }, prev, count, next);
      const opts = el('div', { class: 'fr-row' }, btn('넣기', () => add(), 'txt'), remove, fit, every);
      const ctl = el('div', { class: 'fr-ctl' }, nav, opts);
      stage.append(ctl); body.append(stage);
      ctl.addEventListener('pointerdown', e => e.stopPropagation());

      async function add() {
        const id = await CK.pickImage();
        if (!id || dead) return;
        ctx.save({ imgs: [...d.imgs, id], i: d.imgs.length });
        show();
      }
      function step(n) { if (!d.imgs.length) return; ctx.save({ i: ((d.i || 0) + n + d.imgs.length) % d.imgs.length }); show(); }
      function paint() {
        img.style.objectFit = d.contain ? 'contain' : 'cover';
        fit.textContent = d.contain ? '꽉 채우기' : '전체 보기';
      }
      async function show() {
        const n = d.imgs.length, mine = ++seq;
        last = Date.now();
        empty.hidden = !!n; img.hidden = !n; remove.hidden = !n;
        prev.disabled = next.disabled = n < 2;
        count.textContent = n ? `${(d.i || 0) + 1} / ${n}` : '0장';
        if (!n) { ctl.hidden = true; if (ctx.docked()) ctx.resize(ctx.el.offsetWidth, 170); return; }
        const url = await CK.images.url(d.imgs[d.i || 0]);
        if (dead || mine !== seq) return;
        img.src = url;
        nav.hidden = n < 2; every.hidden = n < 2; ctl.hidden = false;
        // 옆칸의 한 장짜리 액자는 그림 비율에 맞춰 잘리지 않게 한다
        const id = d.imgs[d.i || 0];
        if (n === 1 && ctx.docked() && d.fit !== id) { await img.decode().catch(() => {}); if (dead || mine !== seq || !img.naturalWidth) return; ctx.save({ fit: id }); ctx.resize(ctx.el.offsetWidth, Math.round(Math.min(560, Math.max(170, (ctx.el.offsetWidth - 20) * img.naturalHeight / img.naturalWidth + 48)))); }
        if (!reduced.matches) img.animate([{ opacity: .2 }, { opacity: 1 }], 350);
      }
      paint(); show();
      const stop = ticker(() => {
        const sec = d.sec ?? 5;
        if (sec && d.imgs.length > 1 && Date.now() - last >= sec * 1000 - 100 && visible(body) && !ctx.el.matches(':hover, :focus-within')) step(1);
      }, 1000);
      return () => { dead = true; stop(); };
    }
  });

  /* ---------- 뽑기 ---------- */
  const NAMES = ['까망', '루네', '모카', '제비', '별하', '유자'];
  CK.register('roulette', {
    name: '뽑기', w: 240, h: 350, minW: 210, minH: 270,
    make(body, ctx) {
      const d = ctx.data;
      let spinT, spinning = false;
      d.list ??= NAMES.join('\n');
      const entries = () => d.list.split('\n').map(s => s.trim()).filter(Boolean);
      const name = el('span', { class: 'rl-name' });
      const win = el('div', { class: 'rl-win', role: 'status' }, name);
      const go = btn('뽑기', draw, 'btn');
      const ta = el('textarea', { class: 'field rl-list', 'aria-label': '뽑기 목록 (한 줄에 하나)' });
      ta.value = d.list;
      ta.addEventListener('input', () => { ctx.save({ list: ta.value }); info(); });
      const out = el('input', { type: 'checkbox', checked: !!d.out });
      out.addEventListener('change', () => ctx.save({ out: out.checked }));
      const head = el('div', { class: 'rl-head' });
      const hist = el('ol', { class: 'rl-hist', 'aria-label': '최근 결과' });
      body.append(win, go, el('label', { class: 'wg-check' }, out, '뽑은 건 목록에서 빼기'), hist, head, ta);
      function info() {
        const n = entries().length;
        head.textContent = `목록 ${n}개 (한 줄에 하나)`;
        go.disabled = !n || spinning;
      }
      function history() {
        hist.replaceChildren(...(d.hist || []).map(t => el('li', {}, t)));
        if (!d.hist?.length) hist.append(el('li', { class: 'wg-none' }, '최근 결과가 여기 남아요.'));
      }
      function draw() {
        const list = entries(); if (!list.length || spinning) return;
        const chosen = pick(list);
        let n = reduced.matches ? 0 : 14;
        spinning = true; win.classList.remove('won'); info();
        const turn = () => {
          if (n-- > 0) {
            name.textContent = pick(list);
            name.animate([{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 80);
            spinT = setTimeout(turn, 60 + (14 - n) ** 2);
            return;
          }
          spinning = false;
          name.textContent = chosen; win.classList.add('won');
          if (!reduced.matches) name.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' });
          const patch = { last: chosen, hist: [chosen, ...(d.hist || [])].slice(0, 5) };
          if (d.out) {
            const lines = d.list.split('\n'), i = lines.findIndex(s => s.trim() === chosen);
            if (i >= 0) lines.splice(i, 1);
            patch.list = ta.value = lines.join('\n');
          }
          ctx.save(patch); history(); info();
        };
        turn();
      }
      name.textContent = d.last || '누가 나올까?';
      history(); info();
      return () => clearTimeout(spinT);
    }
  });

  /* ---------- 카오모지 판 ---------- */
  const KAO = {
    기쁨: ['(＾▽＾)', '(*^‿^*)', '(≧◡≦)', 'ヽ(・∀・)ﾉ', '(ﾉ◕ヮ◕)ﾉ*:・ﾟ✧', '(๑˃ᴗ˂)ﻭ', '(o^▽^o)', '╰(*´︶`*)╯', '(＾ω＾)', '٩(◕‿◕｡)۶', '(★^O^★)', 'ヾ(≧▽≦*)o', '(๑>ᴗ<๑)'],
    부끄: ['(〃ω〃)', '(⁄ ⁄>⁄ω⁄<⁄ ⁄)', '(//▽//)', '(*/ω＼)', '(っ˘ω˘ς)', '(〃▽〃)', '(*ﾉωﾉ)', '(*´艸`*)', '(๑•﹏•)', '(,,>﹏<,,)', '(。・//ε//・。)', '(*ノ▽ノ)', '(◡ ω ◡)'],
    슬픔: ['(╥﹏╥)', '(T_T)', '(っ˘̩╭╮˘̩)っ', '(｡•́︿•̀｡)', '(ಥ﹏ಥ)', '(；ω；)', '(μ_μ)', '( ´•̥̥̥ω•̥̥̥` )', '(｡╯︵╰｡)', '(╯︵╰,)', '.·´¯`(>▂<)´¯`·.', '(ノ_<。)', '(个_个)'],
    화남: ['(╬ Ò﹏Ó)', '(＃`Д´)', '(¬_¬)', '(｀皿´＃)', '(╯°□°)╯︵ ┻━┻', '(ง •̀_•́)ง', 'ヽ(`⌒´)ﾉ', '(；￣Д￣)', '(눈_눈)', '(๑`^´๑)', 'o(>< )o', '(`ε´)', '┬─┬ノ( º _ ºノ)'],
    동물: ['(=^･ω･^=)', 'ฅ^•ﻌ•^ฅ', '(^• ω •^)', '(=｀ω´=)', '₍˄·͈༝·͈˄₎◞', '(ᵔᴥᵔ)', '∪･ω･∪', '(・(ェ)・)', '／(≧ x ≦)＼', '(•ө•)', '<コ:彡', '>°)))彡', 'ʕ•ᴥ•ʔ'],
    인사: ['(^_^)/', 'ヾ(・ω・*)', '(￣▽￣)ノ', '( ´ ▽ ` )ﾉ', '(*・ω・)ﾉ', 'ヾ(＾∇＾)', '(。･∀･)ﾉﾞ', '(⌒▽⌒)ﾉ', 'm(_ _)m', '(｡･ω･)ﾉﾞ', '(^-^)/~~', '(っ´▽`)っ', '(*￣▽￣)b']
  };
  // X 글쓰기 칸을 마지막으로 만졌는지, 커서가 어디였는지 기억해 둔다
  const SEL = '[data-testid^="tweetTextarea_"]';
  let composer = null, caret = null;
  document.addEventListener('focusin', e => {
    if (e.target === CK.host) return;
    const c = e.target.closest?.(SEL) || null;
    if (c !== composer) caret = null;
    composer = c;
  }, true);
  document.addEventListener('selectionchange', () => {
    const s = getSelection();
    if (composer && s.rangeCount && composer.contains(s.anchorNode) && composer.contains(s.focusNode)) caret = s.getRangeAt(0).cloneRange();
  });
  function insert(text) {
    if (composer?.isConnected) {
      composer.focus();
      if (caret && composer.contains(caret.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(caret); }
      if (document.activeElement === composer || composer.contains(document.activeElement))
        if (document.execCommand('insertText', false, text)) return;
    }
    copy(text);
  }
  CK.wg = { btn, xbtn, ticker, copy, insert, svg }; // 다른 위젯 파일도 같은 도구를 쓴다
  CK.register('kaomoji', {
    name: '카오모지 판', w: 310, h: 330, minW: 240, minH: 220,
    make(body, ctx) {
      const d = ctx.data;
      let dead = false, mine = {};
      const cats = Object.keys(KAO);
      const tabs = cats.map(c => btn(c, () => { ctx.save({ cat: c }); draw(); }, 'ka-tab'));
      const grid = el('div', { class: 'ka-grid' });
      const input = el('input', { class: 'field', placeholder: '내 카오모지 넣기', 'aria-label': '새 카오모지', maxlength: '60' });
      const form = el('form', { class: 'wg-row' }, input, el('button', { type: 'submit', class: 'btn soft' }, '넣기'));
      // 새로 넣은 것은 위젯을 닫아도 남도록 따로 저장한다
      const store = () => CK.local.set('kaomoji', mine);
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const t = input.value.trim(), c = d.cat || cats[0];
        if (!t) return;
        mine = await CK.local.get('kaomoji', {});
        if (!KAO[c].includes(t) && !mine[c]?.includes(t)) mine[c] = [...(mine[c] || []), t];
        input.value = ''; await store(); draw(); grid.scrollTop = grid.scrollHeight;
      });
      const item = t => el('button', { type: 'button', class: 'ka', onmousedown: e => e.preventDefault(), onclick: () => insert(t) }, t);
      function draw() {
        const c = d.cat || cats[0];
        tabs.forEach(b => b.setAttribute('aria-pressed', b.textContent === c));
        grid.replaceChildren(...KAO[c].map(item), ...(mine[c] || []).map(t => el('span', { class: 'ka-mine' }, item(t),
          xbtn(t + ' 지우기', async () => { mine[c] = mine[c].filter(x => x !== t); await store(); draw(); }))));
      }
      body.append(el('div', { class: 'ka-tabs', role: 'group', 'aria-label': '기분' }, tabs), grid, form);
      draw();
      CK.local.get('kaomoji', {}).then(v => { if (!dead) { mine = v; draw(); } });
      return () => { dead = true; };
    }
  });

  /* ---------- 색 뽑기 ---------- */
  // k-means: 그림을 작게 줄인 뒤 색을 여섯 묶음으로 나눈다
  function mainColors(px, k = 6) {
    const pts = [];
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) pts.push([px[i], px[i + 1], px[i + 2]]);
    if (!pts.length) return [];
    const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const mean = [0, 1, 2].map(j => pts.reduce((s, p) => s + p[j], 0) / pts.length);
    const cen = [pts.reduce((a, p) => dist(p, mean) < dist(a, mean) ? p : a)];
    const near = pts.map(p => dist(p, cen[0]));
    while (cen.length < k) {
      let far = 0;
      near.forEach((v, i) => { if (v > near[far]) far = i; });
      if (near[far] < 100) break;
      cen.push(pts[far]);
      pts.forEach((p, i) => { near[i] = Math.min(near[i], dist(p, pts[far])); });
    }
    let size = [];
    for (let it = 0; it < 12; it++) {
      const sum = cen.map(() => [0, 0, 0, 0]);
      for (const p of pts) {
        let best = 0;
        for (let c = 1; c < cen.length; c++) if (dist(p, cen[c]) < dist(p, cen[best])) best = c;
        const s = sum[best]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
      }
      size = sum.map(s => s[3]);
      sum.forEach((s, i) => { if (s[3]) cen[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    }
    return cen.map((c, i) => [c, size[i]]).filter(c => c[1]).sort((a, b) => b[1] - a[1])
      .map(([c]) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''));
  }
  const chroma = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };
  CK.register('palette', {
    name: '색 뽑기', w: 260, h: 370, minW: 220, minH: 350,
    make(body, ctx) {
      const d = ctx.data;
      let dead = false;
      const img = el('img', { class: 'pl-img', alt: '색을 뽑은 그림' }); img.draggable = false; img.hidden = true;
      const stage = el('div', { class: 'pl-stage' }, img);
      const sw = el('div', { class: 'pl-swatches' });
      const choose = btn('그림 고르기', async () => {
        const id = await CK.pickImage();
        if (id && !dead) { ctx.save({ img: id, colors: null, sel: null }); load(); }
      });
      const apply = btn('이 색으로 테마 바꾸기', () => { if (d.sel) { CK.set('tint', d.sel); CK.toast({ title: '테마 색을 바꿨어요', body: d.sel, ms: 2500 }); } }, 'btn');
      const hint = el('p', { class: 'pl-hint' });
      body.append(stage, sw, hint, choose, apply);
      function draw() {
        const c = d.colors || [];
        sw.replaceChildren(...c.map(h => el('button', {
          type: 'button', class: 'pl-sw', 'aria-label': h + ' 복사', 'aria-pressed': String(h === d.sel), style: { '--c': h },
          onclick: () => { ctx.save({ sel: h }); draw(); copy(h); sw.children[c.indexOf(h)].focus({ preventScroll: true }); }
        }, el('i'), el('span', {}, h))));
        hint.textContent = c.length ? '색을 누르면 복사돼요.' : '그림에서 주요 색 6개를 뽑아요.';
        apply.disabled = !d.sel;
        choose.textContent = d.img ? '그림 바꾸기' : '그림 고르기';
      }
      async function load() {
        const url = await CK.images.url(d.img);
        if (dead) return;
        img.hidden = !url;
        if (!url) return draw();
        img.src = url;
        if (!d.colors) {
          try { await img.decode(); } catch { return draw(); }
          if (dead) return;
          const k = Math.min(1, 80 / Math.max(img.naturalWidth, img.naturalHeight, 1));
          const c = el('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0, c.width, c.height);
          const colors = mainColors(g.getImageData(0, 0, c.width, c.height).data);
          ctx.save({ colors, sel: colors.length ? colors.reduce((a, b) => chroma(b) > chroma(a) ? b : a) : null });
        }
        draw();
      }
      draw();
      if (d.img) load();
      return () => { dead = true; };
    }
  });

  CK.css(`
  .w [hidden]{display:none!important}
  .wg-row{display:flex;gap:6px;flex:none}.wg-row .field{min-width:0;flex:1}.wg-row .btn{white-space:nowrap}
  .wg-x{flex:none;width:24px;height:24px;display:grid;place-items:center;border:0;border-radius:8px;background:none;color:var(--ck-muted)}
  .wg-x:hover{background:var(--ck-well);color:var(--ck-text)}
  .wg-check{display:flex;align-items:center;gap:7px;font-size:13px;cursor:pointer}
  .w input[type=checkbox]{width:16px;height:16px;flex:none;margin:0;accent-color:var(--ck-ink)}
  .wg-none{color:var(--ck-muted);font-size:13px}
  .w .btn:disabled{opacity:.45;cursor:default}
  .w .btn[aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink)}

  .w-sticker .st-img{width:100%;height:100%;object-fit:contain;display:block;user-select:none}
  .w-sticker .st-empty{width:100%;height:100%}
  .st-tools{position:absolute;left:50%;top:100%;width:236px;margin:0 0 0 -118px;transform:translateX(var(--dx,0));padding:10px 12px;display:grid;gap:6px;background:var(--ck-card);color:var(--ck-text);border-radius:14px;box-shadow:var(--ck-float);cursor:default;opacity:0;visibility:hidden;transition:opacity .15s .5s,visibility 0s .65s;z-index:3}
  .st-tools::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:8px}
  .st-tools.up{top:auto;bottom:6px}
  .w-sticker:is(:hover,:focus-within) .st-tools{opacity:1;visibility:visible;transition:opacity .12s}
  .st-range{display:flex;align-items:center;gap:8px;font-size:12px}.st-range span{width:40px;flex:none}
  .st-range input{flex:1;min-width:0;accent-color:var(--ck-ink);margin:0}
  .st-row{display:flex;gap:4px;justify-content:space-between}.st-row .btn{padding:5px 8px;font-size:12px;white-space:nowrap}
  .st-unlock{display:none;position:absolute;right:0;top:0;width:32px;height:32px;place-items:center;border:0;border-radius:50%;background:none;color:var(--ck-text);filter:drop-shadow(0 0 1px var(--ck-card)) drop-shadow(0 0 1px var(--ck-card));pointer-events:none;opacity:0;transition:opacity .15s}
  .w.w-sticker.locked,.w.w-sticker.thru:not(:focus-within){pointer-events:none}.w-sticker.thru .st-tools{pointer-events:auto}
  .w-sticker.locked.near .st-unlock{opacity:.4;pointer-events:auto}.w-sticker.locked .st-unlock:is(:hover,:focus-visible){opacity:1}@media (hover:none){.w-sticker.locked .st-unlock{opacity:.4;pointer-events:auto}}
  .w-sticker.locked .st-unlock{display:grid}
  .w-sticker.locked>:is(.w-bar,.w-grip),.w-sticker.locked .st-tools{display:none}

  .w.w-pet .w-bar{top:0;right:0;height:28px;padding:0;pointer-events:none}
  .w.w-pet:is(:hover,:focus-within) .w-bar{pointer-events:auto}
  .w.w-pet.walking .w-bar{display:none}
  .w-pet .pet-hit{width:100%;height:100%;border-radius:20px;cursor:pointer;touch-action:none}
  .pet-hop,.pet-breathe,.pet-face{width:100%;height:100%}
  .pet-breathe{transform-origin:50% 100%;animation:pet-breathe 3.2s ease-in-out infinite}
  .walking .pet-hop{animation:pet-step .36s ease-in-out infinite alternate}
  .pet-cat,.pet-img{width:100%;height:100%;display:block;overflow:visible;user-select:none}
  .pet-img{object-fit:contain;object-position:50% 100%}
  .pet-glad{display:none}.glad .pet-glad{display:inline}.glad .pet-eyes{display:none}
  .pet-tail{transform-origin:84px 101px;animation:pet-tail 2.6s ease-in-out infinite alternate}
  @keyframes pet-breathe{50%{transform:scaleY(1.035)}}
  @keyframes pet-tail{from{transform:rotate(-5deg)}to{transform:rotate(7deg)}}
  @keyframes pet-step{to{transform:translateY(-5px)}}
  .pet-say{position:absolute;left:50%;bottom:calc(100% + 6px);width:max-content;max-width:200px;padding:8px 12px;background:var(--ck-card);color:var(--ck-text);border-radius:14px;box-shadow:var(--ck-float);font-size:13px;text-align:center;transform:translateX(calc(-50% + var(--dx,0px)));opacity:0;visibility:hidden;pointer-events:none;z-index:3}
  .pet-say.on{opacity:1;visibility:visible}
  .pet-say.under{bottom:auto;top:calc(100% + 6px)}
  .pet-gear{position:absolute;left:0;top:0;border:0;border-radius:9px;padding:3px 8px;font-size:12px;background:var(--ck-card);color:var(--ck-text);box-shadow:var(--ck-float);opacity:0;pointer-events:none}
  .w-pet:is(:hover,:focus-within) .pet-gear{opacity:1;pointer-events:auto}
  .w-pet.walking .pet-gear{display:none}
  .pet-card{position:absolute;width:250px;max-height:calc(100vh - 16px);overflow:auto;padding:12px 14px;display:grid;gap:8px;background:var(--ck-card);color:var(--ck-text);border-radius:min(var(--ck-round),18px);box-shadow:var(--ck-float);cursor:default;z-index:5}
  .pet-head{display:flex;justify-content:space-between;align-items:center}
  .pet-slot{display:flex;align-items:center;gap:6px;font-size:13px}.pet-label{flex:1}
  .pet-slot .txt{font-size:12px;padding:2px 3px}
  .pet-thumb{width:36px;height:36px;flex:none;display:grid;place-items:center;border-radius:10px;background:var(--ck-well) center/contain no-repeat;font-size:11px;color:var(--ck-muted)}
  .pet-lines{display:grid;gap:4px;font-size:12px}.pet-lines textarea{resize:vertical;font-size:12px}

  .w.w-memo{--ck-text:#2b2533;--ck-muted:#544b63;--ck-ink:#4a3879;--ck-well:rgba(255,255,255,.55);color:var(--ck-text);color-scheme:light;background:color-mix(in srgb,var(--paper,#fdf0a2) 90%,var(--ck-card));border-radius:min(var(--ck-round),12px)}
  .w-memo::before{content:"";position:absolute;left:50%;top:-8px;width:64px;height:17px;margin-left:-32px;background:rgba(150,130,190,.38);transform:rotate(-3deg);pointer-events:none}
  .w-memo .w-body{display:flex;flex-direction:column;gap:6px;overflow:hidden;padding-bottom:10px}
  .memo-text{flex:1;min-height:0;width:100%;border:0;padding:2px;resize:none;background:transparent;color:var(--ck-text);font-size:15px;line-height:1.55}
  .memo-text::placeholder{color:var(--ck-muted)}
  .memo-dots{display:flex;gap:8px;flex:none}
  .memo-dot{position:relative;flex:none;width:20px;height:20px;border-radius:50%;background:var(--c);border:1px solid rgba(43,37,51,.45)}
  .memo-dot::after{content:"";position:absolute;inset:-6px -4px}
  .memo-dot[aria-pressed=true]{border:3px solid #4a3879}

  .w-todo .w-body{display:flex;flex-direction:column;gap:8px;overflow:hidden}
  .todo-list{flex:1;min-height:0;overflow:auto;list-style:none;margin:0;padding:2px;scrollbar-width:thin}
  .todo-list li{display:flex;align-items:flex-start;gap:4px;padding:4px 0}
  .todo-list label{flex:1;min-width:0;display:flex;gap:9px;align-items:flex-start;cursor:pointer;overflow-wrap:anywhere}
  .todo-list input[type=checkbox]{margin-top:2px}
  .todo-list .done span{text-decoration:line-through;color:var(--ck-muted)}
  .w-todo .w-body>.txt{align-self:flex-end;font-size:12px;padding:0}

  .w-clock .w-body{display:flex;flex-direction:column;align-items:center;gap:4px;overflow:hidden}
  .clock-face{flex:1;min-height:0;width:100%;border:0;background:none;padding:2px;display:grid;place-items:center;border-radius:16px;grid-template:minmax(0,1fr)/minmax(0,1fr)}
  .clock-dial{width:100%;height:100%;min-height:0}
  .clock-digital{display:flex;align-items:baseline;justify-content:center;gap:5px;font-variant-numeric:tabular-nums}
  .clock-time{font-size:46px;font-weight:700;line-height:1.1}
  .clock-ampm,.clock-sec{font-size:13px;color:var(--ck-muted);min-width:1.4em}
  .clock-date{font-size:13px;font-weight:700}
  .clock-foot{height:22px;flex:none}.clock-foot .txt{font-size:12px;padding:0 4px}

  .w.w-dday{isolation:isolate}
  .w-dday .dd-bg{position:absolute;inset:0;border-radius:min(var(--ck-round),24px);background:center/cover no-repeat;z-index:-1;display:none}
  .w-dday.pic .dd-bg{display:block}
  .w-dday.pic .dd-bg::after{content:"";position:absolute;inset:0;border-radius:inherit;background:rgba(15,12,22,.62)}
  .w.w-dday.pic{--ck-text:#fff;--ck-muted:#f0ecf7;--ck-ink:#fff;color:#fff}
  .w-dday.pic .w-bar button:hover{background:rgba(255,255,255,.2)}
  .w-dday .w-body{display:flex;flex-direction:column;justify-content:center;text-align:center}
  .dd-title{font-weight:700;overflow-wrap:anywhere}
  .dd-num{font-size:44px;font-weight:800;line-height:1.15;color:var(--ck-ink);font-variant-numeric:tabular-nums}
  .dd-date{font-size:12px;color:var(--ck-muted)}
  .dd-edit{align-self:center;font-size:12px}
  .dd-form{display:grid;gap:6px}.dd-form .field{padding:5px 9px}
  .dd-actions{align-items:center;justify-content:space-between}.dd-actions .txt{font-size:12px;padding:6px 4px}.dd-actions .btn{margin-left:auto;padding:5px 10px;font-size:13px}

  .w-timer .w-body{display:flex;flex-direction:column;gap:8px;overflow:hidden}
  .tm-ring{flex:1;min-height:0;position:relative;display:grid;place-items:center}
  .tm-ring svg{position:absolute;inset:0;width:100%;height:100%}
  .tm-time{font-size:32px;font-weight:700;font-variant-numeric:tabular-nums}
  .tm-row{display:flex;gap:6px;justify-content:center;flex:none}
  .tm-row .btn{flex:1;white-space:nowrap;padding:7px 8px}
  .tm-custom{width:64px;flex:none;text-align:center;padding:6px 4px}

  .w.in.w-frame:has(.fr-img[hidden]){height:auto!important}.w.in.w-frame:has(.fr-img[hidden]) .fr-stage{padding:10px;background:none}
  .w-frame .w-body{display:flex;flex-direction:column;gap:8px;overflow:hidden;padding:0 10px 10px}
  .fr-stage{flex:1;min-height:0;position:relative;display:grid;place-items:center;background:var(--ck-well);border-radius:min(var(--ck-round),14px);overflow:hidden}
  .fr-img{position:absolute;inset:0;width:100%;height:100%}
  .fr-ctl{position:absolute;left:8px;right:8px;bottom:8px;display:grid;gap:4px;padding:7px 10px;background:var(--ck-card);border-radius:min(var(--ck-round),12px);box-shadow:var(--ck-float);z-index:1}.fr-ctl[hidden],.fr-row[hidden],.fr-sec[hidden]{display:none}
  @media (hover:hover){.fr-ctl{opacity:0;translate:0 6px;transition:opacity .13s,translate .13s}.fr-stage:hover .fr-ctl,.fr-ctl:focus-within{opacity:1;translate:0}}
  .fr-row{display:flex;align-items:center;justify-content:space-between;gap:4px;flex:none}
  .fr-row .btn{padding:4px 14px;font-size:13px}
  .fr-row .txt{font-size:12px;padding:2px;white-space:nowrap}
  .fr-count{font-size:12px;color:var(--ck-muted);font-variant-numeric:tabular-nums}
  .fr-sec{width:auto;padding:3px 4px;font-size:12px}

  .w-roulette .w-body{display:flex;flex-direction:column;gap:8px}
  .rl-win{flex:none;height:64px;display:grid;place-items:center;overflow:hidden;padding:0 10px;background:var(--ck-well);border-radius:min(var(--ck-round),16px);box-shadow:var(--ck-sink);border:1px solid var(--ck-line)}
  .rl-name{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:22px;font-weight:800}
  .rl-win.won .rl-name{color:var(--ck-ink)}
  .w-roulette .w-body>.btn{flex:none}
  .rl-hist{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px;flex:none}
  .rl-hist li:not(.wg-none){padding:1px 8px;border:1px solid var(--ck-line);border-radius:20px;font-size:12px}
  .rl-head{font-size:12px;color:var(--ck-muted);flex:none}
  .rl-list{flex:1;min-height:56px;resize:none;margin-top:-4px}

  .w-kaomoji .w-body{display:flex;flex-direction:column;gap:8px;overflow:hidden}
  .ka-tabs{display:flex;flex-wrap:wrap;gap:4px;flex:none}
  .ka-tab{flex:1;border:0;border-radius:10px;padding:4px 6px;background:none;color:var(--ck-muted);font-size:13px;white-space:nowrap}
  .ka-tab[aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink);font-weight:700}
  .ka-grid{flex:1;min-height:0;overflow:auto;display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px;padding:3px;scrollbar-width:thin}
  .ka{flex:1 0 auto;border:1px solid var(--ck-line);border-radius:10px;padding:5px 9px;background:var(--ck-well);color:var(--ck-text);font-size:13px;white-space:nowrap}
  .ka:hover{border-color:var(--ck-ink)}
  .ka-mine{flex:1 0 auto;display:flex;align-items:center}.ka-mine .wg-x{width:18px}

  .w-palette .w-body{display:flex;flex-direction:column;gap:8px}
  .pl-stage{flex:1;min-height:60px;position:relative;background:var(--ck-well);border-radius:min(var(--ck-round),14px)}
  .pl-img{position:absolute;inset:6px;width:calc(100% - 12px);height:calc(100% - 12px);object-fit:contain}
  .pl-swatches{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;flex:none}
  .pl-sw{border:2px solid transparent;border-radius:12px;padding:3px;background:none;display:grid;gap:2px;justify-items:center;font-size:11px;color:var(--ck-muted)}
  .pl-sw i{display:block;width:100%;height:26px;border-radius:8px;background:var(--c);box-shadow:inset 0 0 0 1px rgba(128,128,128,.45)}
  .pl-sw[aria-pressed=true]{border-color:var(--ck-ink);color:var(--ck-text);font-weight:700}
  .pl-hint{margin:0;font-size:12px;color:var(--ck-muted);flex:none}
  .w-palette .w-body>.btn{flex:none;padding:6px 10px}

  @media (prefers-reduced-motion:reduce){.w-pet *{animation:none!important}}
  `);
})();
