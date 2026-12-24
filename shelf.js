// 모아 두고 이어 가는 위젯들: 자주 쓰는 말, 프롬프트, 검색, 머문 시간, 달력, 매일 하기, 작업 시간, 자캐 카드, 화분
// 적은 것은 위젯을 치워도 남는다. 종류마다 한 곳(shelf)에 모아 두고 여러 탭이 같이 본다.
(() => {
  const { el } = CK, { btn, xbtn, ticker, copy, insert, svg } = CK.wg;
  const pad = n => String(n).padStart(2, '0'), day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, shift = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return day(d); };
  const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s), txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';

  /* 보관함: 읽어 올 때 아는 모양만 받는다 */
  let shelf = null; const subs = new Map();
  const ready = CK.local.get('shelf', {}).then(v => { shelf = v && typeof v === 'object' ? v : {}; });
  CK.local.watch('shelf', v => { if (!v || JSON.stringify(v) === JSON.stringify(shelf)) return; shelf = v; subs.forEach(s => s.forEach(f => f())); });
  // 쓰기 직전에 다시 읽어, 다른 탭이 방금 적은 것을 덮지 않는다
  async function put(k, v) { shelf[k] = v; const now = await CK.local.get('shelf', {}); shelf = { ...now, [k]: v }; await CK.local.set('shelf', shelf); subs.get(k)?.forEach(f => f()); }
  const keep = (k, tidy) => ({ get: () => tidy(shelf?.[k]), set: v => put(k, v), on(f) { if (!subs.has(k)) subs.set(k, new Set()); subs.get(k).add(f); ready.then(f); return () => subs.get(k).delete(f); } });
  const list = (v, f) => (Array.isArray(v) ? v : []).map(f).filter(Boolean);
  const none = t => el('p', { class: 'wg-none' }, t);
  const undoable = (box, was, title) => CK.toast({ key: 'shelf', title, action: '되돌리기', onaction: () => box.set(was) });
  const form = (go, ...kids) => { const f = el('form', { class: 'wg-row' }, ...kids); f.addEventListener('submit', e => { e.preventDefault(); go(); }); return f; };
  const send = t => el('button', { type: 'submit', class: 'btn' }, t);

  /* ---------- 자주 쓰는 말 ---------- */
  const says = keep('says', v => list(v, s => txt(s, 1000)));
  CK.register('says', {
    name: '자주 쓰는 말', w: 280, h: 280, minW: 220, minH: 170,
    make(body, ctx) {
      const ul = el('div', { class: 'sh-list' }), input = el('textarea', { class: 'field sh-ta', rows: '1', placeholder: '해시태그나 인사말', 'aria-label': '새로 넣을 말', maxlength: '1000' });
      const add = () => { const t = input.value.trim(); if (!t) return input.focus(); const now = says.get(); if (!now.includes(t)) says.set([...now, t]); input.value = ''; };
      input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); add(); } });
      const draw = () => { const l = says.get(); ul.replaceChildren(...(l.length ? l.map(t => el('div', { class: 'sh-r' }, el('button', { type: 'button', class: 'sh-go', title: '글쓰기 칸에 넣기', onmousedown: e => e.preventDefault(), onclick: () => insert(t) }, t), xbtn('이 말 지우기', () => { says.set(l.filter(x => x !== t)); undoable(says, l, '적어 둔 말을 지웠어요.'); }))) : [none('넣어 두고 누르면 글쓰기 칸에 바로 들어가요. 글쓰기 칸이 없으면 복사돼요.')])); };
      body.append(ul, form(add, input, send('넣기'))); return says.on(draw);
    }
  });

  /* ---------- 프롬프트 꽂이 ---------- */
  const prompts = keep('prompts', v => list(v, p => p && txt(p.t, 6000) ? { n: txt(p.n, 60) || '이름 없음', t: txt(p.t, 6000) } : null));
  CK.register('prompts', {
    name: '프롬프트 꽂이', w: 300, h: 330, minW: 230, minH: 210,
    make(body, ctx) {
      let open = false, edit = -1;
      const ul = el('div', { class: 'sh-list' }), q = el('input', { class: 'field', type: 'search', placeholder: '찾기', 'aria-label': '프롬프트 찾기', oninput: () => draw() });
      const n = el('input', { class: 'field', placeholder: '이름', 'aria-label': '프롬프트 이름', maxlength: '60' }), t = el('textarea', { class: 'field sh-big', rows: '4', placeholder: '1girl, solo, ...', 'aria-label': '프롬프트 내용', maxlength: '6000', spellcheck: 'false' });
      const save = () => { const v = t.value.trim(); if (!v) return t.focus(); const l = prompts.get(), it = { n: n.value.trim() || v.slice(0, 24), t: v }; if (edit >= 0) l[edit] = it; else l.push(it); shut(); prompts.set(l); };
      const shut = () => { open = false; edit = -1; n.value = t.value = ''; draw(); };
      const pane = el('form', { class: 'sh-form' }, n, t, el('div', { class: 'wg-row sh-end' }, btn('그만두기', shut), send('저장'))); pane.addEventListener('submit', e => { e.preventDefault(); save(); });
      const more = btn('새 프롬프트', () => { open = true; draw(); n.focus(); });
      const draw = () => {
        const all = prompts.get(), w = q.value.trim().toLowerCase(), l = all.map((p, i) => [p, i]).filter(([p]) => !w || (p.n + p.t).toLowerCase().includes(w));
        pane.hidden = !open; ul.hidden = more.hidden = open; q.hidden = open || all.length < 5;
        ul.replaceChildren(...(l.length ? l.map(([p, i]) => el('div', { class: 'sh-r' }, el('button', { type: 'button', class: 'sh-go two', title: '눌러서 복사하기', onclick: () => copy(p.t, `${p.n} 복사했어요`) }, el('b', {}, p.n), el('span', {}, p.t)),
          el('button', { type: 'button', class: 'txt', 'aria-label': p.n + ' 고치기', onclick: () => { open = true; edit = i; n.value = p.n; t.value = p.t; draw(); t.focus(); } }, '고치기'), xbtn(p.n + ' 지우기', () => { prompts.set(all.filter((_, k) => k !== i)); undoable(prompts, all, '프롬프트를 지웠어요.'); }))) : [none(all.length ? '맞는 프롬프트가 없어요.' : '자주 쓰는 프롬프트를 꽂아 두고 눌러서 복사하세요.')]));
      };
      body.append(q, ul, pane, more); return prompts.on(draw);
    }
  });

  /* ---------- 검색 꽂이 ---------- */
  const finds = keep('finds', v => list(v, s => txt(s, 200)));
  CK.register('finds', {
    name: '검색 꽂이', w: 260, h: 240, minW: 214, minH: 160,
    make(body, ctx) {
      const ul = el('div', { class: 'sh-chips' }), input = el('input', { class: 'field', placeholder: '#NovelAI', 'aria-label': '새로 꽂을 검색어', maxlength: '200' });
      const add = () => { const t = input.value.trim(); if (!t) return input.focus(); const l = finds.get(); if (!l.includes(t)) finds.set([...l, t]); input.value = ''; };
      const draw = () => { const l = finds.get(); ul.replaceChildren(...(l.length ? l.map(t => el('span', { class: 'sh-chip' }, el('button', { type: 'button', title: '최신 글을 작은 창으로 보기', onclick: () => CK.mini('/search?f=live&q=' + encodeURIComponent(t), { keep: true }) }, t), xbtn(t + ' 지우기', () => { finds.set(l.filter(x => x !== t)); undoable(finds, l, '검색어를 지웠어요.'); }))) : [none('자주 찾는 말을 꽂아 두면 한 번에 최신 글을 열어요.')])); };
      body.append(ul, form(add, input, send('꽂기'))); return finds.on(draw);
    }
  });

  /* ---------- 오늘 머문 시간 ---------- */
  const spent = keep('spent', v => list(v, x => Array.isArray(x) && isDay(x[0]) && Number.isFinite(x[1]) ? [x[0], Math.max(0, x[1])] : null));
  const hm = m => { m = Math.round(m); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`; };
  // 이 위젯을 켜 둔 동안만, 실제로 보고 있는 탭 하나만 센다
  let counting = 0, stopCount = null;
  const count = () => { if (counting++) return; let last = Date.now(); const t = setInterval(() => { const now = Date.now(), gap = Math.min(now - last, 45e3); last = now; if (document.hidden || !document.hasFocus()) return; const l = spent.get(), d = day(), i = l.findIndex(x => x[0] === d); if (i < 0) l.push([d, gap / 6e4]); else l[i][1] += gap / 6e4; spent.set(l.slice(-60)); }, 30e3); stopCount = () => clearInterval(t); };
  CK.register('spent', {
    name: '오늘 머문 시간', w: 250, h: 230, minW: 214, minH: 190,
    make(body, ctx) {
      const d = ctx.data, big = el('b', { class: 'sp-n' }), bars = el('div', { class: 'sp-bars', role: 'img' });
      const lim = el('select', { class: 'field sp-s', 'aria-label': '알려 줄 시간' }, [[0, '알리지 않기'], [30, '30분 넘으면 알리기'], [60, '1시간 넘으면 알리기'], [120, '2시간 넘으면 알리기'], [180, '3시간 넘으면 알리기']].map(([v, t]) => el('option', { value: String(v) }, t))); lim.value = String(d.lim || 0);
      lim.addEventListener('change', () => { ctx.save({ lim: +lim.value, told: '' }); draw(); });
      const draw = () => {
        const m = new Map(spent.get()), days = [-6, -5, -4, -3, -2, -1, 0].map(shift), now = m.get(day()) || 0, top = Math.max(30, ...days.map(x => m.get(x) || 0));
        big.textContent = hm(now); bars.setAttribute('aria-label', '지난 7일: ' + days.map(x => hm(m.get(x) || 0)).join(', '));
        bars.replaceChildren(...days.map((x, i) => el('i', { title: `${+x.slice(5, 7)}월 ${+x.slice(8)}일 ${hm(m.get(x) || 0)}`, class: i === 6 ? 'now' : '' }, el('span', { style: { height: Math.max(3, (m.get(x) || 0) / top * 100) + '%' } }), el('small', {}, '일월화수목금토'[new Date(x + 'T12:00').getDay()]))));
        if (d.lim && now >= d.lim && d.told !== day()) { ctx.save({ told: day() }); CK.toast({ key: 'spent', title: `오늘 X에 ${hm(now)} 있었어요.`, body: '여기까지 보고 쉬어도 좋아요.', ms: 12000 }); }
      };
      body.append(big, bars, lim); count(); const off = spent.on(draw);
      return () => { off(); if (!--counting) stopCount?.(); };
    }
  });

  /* ---------- 달력 ---------- */
  const notes = keep('notes', v => list(v, x => Array.isArray(x) && isDay(x[0]) && txt(x[1], 200) ? [x[0], txt(x[1], 200)] : null));
  CK.register('calendar', {
    name: '달력', w: 270, h: 330, minW: 236, minH: 290,
    make(body, ctx) {
      const t0 = new Date(); let y = t0.getFullYear(), m = t0.getMonth(), at = day();
      const head = el('b', { class: 'cal-h', 'aria-live': 'polite' }), grid = el('div', { class: 'cal-g' }), note = el('input', { class: 'field', maxlength: '200' });
      const go = n => { const d = new Date(y, m + n, 1); y = d.getFullYear(); m = d.getMonth(); draw(); };
      const save = () => { const v = note.value.trim(), l = notes.get().filter(x => x[0] !== at); if (v) l.push([at, v]); notes.set(l); }; note.addEventListener('change', save); note.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) note.blur(); });
      const draw = () => {
        const has = new Map(notes.get()), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(), today = day();
        head.textContent = `${y}년 ${m + 1}월`;
        grid.replaceChildren(...[...'일월화수목금토'].map(w => el('span', {}, w)), ...Array.from({ length: first }, () => el('i')), ...Array.from({ length: n }, (_, i) => { const k = `${y}-${pad(m + 1)}-${pad(i + 1)}`; return el('button', { type: 'button', class: (k === today ? 'now ' : '') + (has.has(k) ? 'has' : ''), 'aria-pressed': String(k === at), 'aria-label': `${m + 1}월 ${i + 1}일${has.has(k) ? ', ' + has.get(k) : ''}`, title: has.get(k) || '', onclick: () => { at = k; draw(); note.focus({ preventScroll: true }); } }, String(i + 1)); }));
        const label = `${+at.slice(5, 7)}월 ${+at.slice(8)}일에 적기`; note.placeholder = label; note.setAttribute('aria-label', label); if (document.activeElement !== CK.host || CK.root.activeElement !== note) note.value = has.get(at) || '';
      };
      body.append(el('div', { class: 'cal-t' }, btn('이전', () => go(-1), 'txt'), head, btn('다음', () => go(1), 'txt')), grid, note); return notes.on(draw);
    }
  });

  /* ---------- 매일 하기 ---------- */
  const habits = keep('habits', v => list(v, h => h && txt(h.n, 60) ? { n: txt(h.n, 60), days: list(h.days, x => isDay(x) && x) } : null));
  const run = days => { const s = new Set(days); let n = 0, i = s.has(shift(0)) ? 0 : -1; while (s.has(shift(i))) { n++; i--; } return n; };
  CK.register('habits', {
    name: '매일 하기', w: 270, h: 240, minW: 230, minH: 160,
    make(body, ctx) {
      const ul = el('div', { class: 'sh-list' }), input = el('input', { class: 'field', placeholder: '그림 한 장 그리기', 'aria-label': '매일 할 일', maxlength: '60' });
      const add = () => { const n = input.value.trim(); if (!n) return input.focus(); const l = habits.get(); if (!l.some(h => h.n === n)) habits.set([...l, { n, days: [] }]); input.value = ''; };
      const draw = () => { const l = habits.get(), week = [-6, -5, -4, -3, -2, -1, 0].map(shift); ul.replaceChildren(...(l.length ? l.map((h, i) => { const r = run(h.days); return el('div', { class: 'hb' }, el('div', {}, el('b', {}, h.n), el('small', {}, r > 1 ? `${r}일째` : ''), xbtn(h.n + ' 지우기', () => { habits.set(l.filter((_, k) => k !== i)); undoable(habits, l, '매일 할 일을 지웠어요.'); })),
        el('div', { class: 'hb-d' }, week.map(d => { const on = h.days.includes(d); return el('button', { type: 'button', 'aria-pressed': String(on), 'aria-label': `${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${on ? '했음' : '안 함'}`, title: `${+d.slice(5, 7)}월 ${+d.slice(8)}일`, class: d === week[6] ? 'now' : '', onclick: () => { const c = habits.get(); c[i].days = on ? c[i].days.filter(x => x !== d) : [...c[i].days, d].sort(); habits.set(c); } }, '일월화수목금토'[new Date(d + 'T12:00').getDay()]); }))); }) : [none('매일 하고 싶은 일을 적고, 한 날을 눌러 칠해요.')])); };
      body.append(ul, form(add, input, send('넣기'))); return habits.on(draw);
    }
  });

  /* ---------- 작업 시간 재기 ---------- */
  CK.register('stopwatch', {
    name: '작업 시간', w: 230, h: 180, minW: 214, minH: 150,
    make(body, ctx) {
      const d = ctx.data, num = el('b', { class: 'sw-n', role: 'timer' }), go = btn('시작', () => { d.at ? ctx.save({ sum: total(), at: 0 }) : ctx.save({ at: Date.now() }); sync(); }, 'btn'), re = btn('처음으로', () => { const was = { sum: total(), at: 0 }; ctx.save({ sum: 0, at: 0 }); sync(); if (was.sum > 6e4) CK.toast({ key: 'sw', title: '잰 시간을 지웠어요.', action: '되돌리기', onaction: () => { ctx.save(was); sync(); } }); });
      const total = () => (+d.sum || 0) + (d.at ? Math.max(0, Date.now() - d.at) : 0);
      const draw = () => { const s = Math.floor(total() / 1000); num.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
      let stop = null; const sync = () => { stop?.(); stop = null; go.textContent = d.at ? '멈추기' : d.sum ? '이어서' : '시작'; re.disabled = !d.at && !d.sum; num.classList.toggle('on', !!d.at); d.at ? stop = ticker(draw, 1000) : draw(); };
      body.append(num, el('div', { class: 'wg-row sw-r' }, go, re)); sync(); return () => stop?.();
    }
  });

  /* ---------- 자캐 카드 ---------- */
  CK.register('oc', {
    name: '자캐 카드', w: 260, h: 380, minW: 214, minH: 240,
    make(body, ctx) {
      const d = ctx.data; let open = !d.n && !d.img;
      const draw = () => {
        if (open) {
          const n = el('input', { class: 'field', placeholder: '이름', 'aria-label': '캐릭터 이름', maxlength: '40', value: txt(d.n, 40) }), t = el('textarea', { class: 'field sh-big', rows: '6', placeholder: '나이: 20\n키: 178\n좋아하는 것: 홍차', 'aria-label': '캐릭터 소개', maxlength: '2000' }); t.value = txt(d.t, 2000);
          body.replaceChildren(btn(d.img ? '그림 바꾸기' : '그림 고르기', async () => { const id = await CK.pickImage(); if (id) { ctx.save({ img: id, n: n.value, t: t.value }); draw(); } }), n, t, btn('다 됐어요', () => { ctx.save({ n: n.value.trim(), t: t.value.trim() }); open = false; draw(); }, 'btn')); return;
        }
        const im = el('div', { class: 'oc-i', role: 'img', 'aria-label': txt(d.n, 40) || '캐릭터' }); if (d.img) CK.images.url(String(d.img)).then(u => { if (u) im.style.backgroundImage = `url("${u}")`; });
        // "이름: 값" 으로 적은 줄은 표처럼 나란히, 나머지는 그대로
        const rows = txt(d.t, 2000).split('\n').filter(x => x.trim()).map(x => { const m = /^([^:：]{1,12})[:：]\s*(.+)$/.exec(x.trim()); return m ? el('div', { class: 'oc-r' }, el('span', {}, m[1]), el('b', {}, m[2])) : el('p', {}, x.trim()); });
        body.replaceChildren(...[d.img && im, el('b', { class: 'oc-n' }, txt(d.n, 40) || '이름 없음'), rows.length && el('div', { class: 'oc-t' }, rows), btn('고치기', () => { open = true; draw(); }, 'txt oc-e')].filter(Boolean));
      };
      draw();
    }
  });

  /* ---------- 화분 ---------- */
  const pot = keep('pot', v => ({ days: list(v?.days, x => isDay(x) && x), n: txt(v?.n, 20) }));
  const STAGE = [0, 1, 3, 6, 10, 15], NAMES = ['빈 화분', '새싹', '잎이 났어요', '쑥쑥 크는 중', '꽃봉오리', '활짝 피었어요'];
  function plant(s, dry) {
    const g = svg('g', { transform: dry ? 'rotate(9 60 104)' : '' }), leaf = (x, y, r, k = 1) => svg('path', { d: 'M0 0C7-9 20-9 24 0 18 8 6 8 0 0z', transform: `translate(${x} ${y}) rotate(${r}) scale(${k})`, fill: 'var(--leaf)' });
    const h = [0, 14, 26, 42, 52, 56][s]; if (h) g.append(svg('path', { d: `M60 104C58 ${104 - h * .4} 62 ${104 - h * .7} 60 ${104 - h}`, fill: 'none', stroke: 'var(--leaf)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    if (s === 1) g.append(leaf(60, 91, -28, .7), leaf(60, 91, 208, .7)); if (s >= 2) g.append(leaf(60, 92, -22, .9), leaf(60, 88, 204, .9)); if (s >= 3) g.append(leaf(60, 76, -30, 1), leaf(60, 72, 212, 1));
    if (s === 4) g.append(svg('path', { d: 'M60 54c-9-5-8-16 0-21 8 5 9 16 0 21z', fill: 'var(--ck-ink)' }));
    if (s === 5) { for (let i = 0; i < 6; i++) g.append(svg('ellipse', { cx: 60, cy: 33, rx: 7.5, ry: 12, transform: `rotate(${i * 60} 60 46)`, fill: 'var(--ck-ink)', opacity: i % 2 ? .82 : 1 })); g.append(svg('circle', { cx: 60, cy: 46, r: 7, fill: '#f3c94b' })); }
    return svg('svg', { viewBox: `10 ${[84, 66, 58, 42, 24, 14][s]} 100 ${[62, 80, 88, 104, 122, 132][s]}`, class: 'pot-s', 'aria-hidden': 'true' }, g, svg('path', { d: 'M36 108h48l-6 34H42z', fill: '#b9745a' }), svg('rect', { x: 32, y: 102, width: 56, height: 10, rx: 3, fill: '#cc8468' }));
  }
  CK.register('pot', {
    name: '화분', w: 214, h: 270, minW: 214, minH: 230,
    make(body, ctx) {
      const draw = () => {
        const { days } = pot.get(), n = new Set(days).size, s = STAGE.reduce((a, v, i) => n >= v ? i : a, 0), done = days.includes(day()), last = [...days].sort().pop(), dry = n > 0 && last < shift(-3), left = STAGE[s + 1] - n;
        body.replaceChildren(plant(s, dry), el('b', {}, NAMES[s]), el('small', {}, dry ? '목이 말라요. 물을 주면 다시 일어나요.' : s < 5 ? `${left}번 더 주면 자라요` : `${n}번 물을 줬어요`), btn(done ? '오늘은 물을 줬어요' : '물 주기', () => { const p = pot.get(); if (!p.days.includes(day())) pot.set({ ...p, days: [...p.days, day()] }); CK.playAnim?.(body.querySelector('.pot-s'), 'soft'); }, 'btn' + (done ? ' soft' : ''), { disabled: done }));
      };
      return pot.on(draw);
    }
  });

  CK.css(`
  :is(.w-says,.w-prompts,.w-finds,.w-habits,.w-calendar,.w-spent,.w-oc) .w-body{display:flex;flex-direction:column;gap:9px;overflow:hidden}
  .sh-list{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:2px}.sh-list>.wg-none,.sh-chips>.wg-none{margin:2px 0;font-family:var(--ck-read)}
  .sh-r{display:flex;align-items:center;gap:2px;flex:none}.sh-go{flex:1;min-width:0;padding:8px 9px;border:0;border-radius:9px;background:none;text-align:left;white-space:pre-line;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.sh-go:hover{background:var(--ck-well)}
  .sh-go.two{display:block}.sh-go.two :is(b,span){display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sh-go.two span{font-size:12.5px;color:var(--ck-muted);font-family:var(--ck-read)}.sh-r .txt{font-size:12.5px}
  .sh-ta{resize:none;line-height:1.4;height:36px}.sh-big{flex:1;min-height:60px;resize:none;line-height:1.5;font-family:var(--ck-read)}.sh-form{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px}.sh-end{justify-content:flex-end}
  .sh-chips{flex:1;min-height:0;overflow:auto;display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px}.sh-chip{display:flex;align-items:center;max-width:100%;border-radius:min(var(--ck-round),12px);background:var(--ck-well)}.sh-chip>button:first-child{min-width:0;padding:7px 2px 7px 11px;border:0;background:none;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sp-n{font-size:28px;line-height:1.2;text-align:center}.sp-bars{flex:1;min-height:64px;display:flex;gap:8px;align-items:stretch}.sp-bars i{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;font-style:normal;min-height:0}.sp-bars span{width:100%;max-width:22px;border-radius:5px;background:var(--ck-soft);box-shadow:inset 0 0 0 1px var(--ck-line)}.sp-bars .now span{background:var(--ck-ink)}.sp-bars small{flex:none;font-size:11.5px;color:var(--ck-muted)}.sp-s{font-size:13px;flex:none}
  .cal-t{display:flex;align-items:center;justify-content:space-between;flex:none}.cal-t .txt{font-size:13px}.cal-g{flex:1;display:grid;grid-template-columns:repeat(7,1fr);align-content:start;gap:2px;text-align:center}.cal-g span{font-size:12px;color:var(--ck-muted);padding:2px 0}
  .cal-g button{position:relative;height:30px;padding:0;border:0;border-radius:9px;background:none;font-size:13px}.cal-g button:hover{background:var(--ck-well)}.cal-g .now{font-weight:800;box-shadow:inset 0 0 0 1.5px var(--ck-ink)}.cal-g [aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink)}.cal-g .has::after{content:"";position:absolute;left:50%;bottom:3px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:currentColor}
  .hb{flex:none;padding:4px 0 8px}.hb>div:first-child{display:flex;align-items:center;gap:6px}.hb b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hb small{flex:1;color:var(--ck-ink);white-space:nowrap}.hb-d{display:flex;gap:5px}.hb-d button{flex:1;height:28px;padding:0;border:0;border-radius:8px;background:var(--ck-well);color:var(--ck-muted);font-size:12px}.hb-d .now{box-shadow:inset 0 0 0 1.5px var(--ck-ink)}.hb-d [aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink);font-weight:700}
  .w-stopwatch .w-body{display:grid;align-content:center;justify-items:stretch;gap:12px}.sw-n{font-size:34px;line-height:1.2;text-align:center;font-variant-numeric:tabular-nums;color:var(--ck-muted)}.sw-n.on{color:var(--ck-text)}.sw-r .btn{flex:1}
  .oc-i{flex:1;min-height:90px;border-radius:min(var(--ck-round),14px);background:var(--ck-well) center 20%/cover no-repeat}.oc-n{flex:none;font-size:18px;overflow-wrap:anywhere}.oc-t{flex:0 1 auto;min-height:0;overflow:auto;font-family:var(--ck-read);font-size:13.5px}.oc-t p{margin:3px 0}.oc-r{display:flex;gap:10px;padding:3px 0}.oc-r span{flex:none;min-width:64px;color:var(--ck-muted)}.oc-r b{font-weight:600;overflow-wrap:anywhere}.oc-e{align-self:flex-end;font-size:12.5px}:host([data-shy]) .oc-i{filter:blur(18px) saturate(.6)}:host([data-shy]) .w-oc:hover .oc-i{filter:none}
  .w-pot .w-body{--leaf:#5f9a63;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;overflow:hidden}.pot-s{flex:1;min-height:80px;width:100%}.w-pot small{color:var(--ck-muted);font-size:13px}.w-pot .btn{margin-top:5px}
  `);
})();
