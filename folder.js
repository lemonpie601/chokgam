// 내 컴퓨터 폴더의 그림을 미리 보고, 눌러서 글에 바로 붙인다.
// 폴더를 여는 열쇠는 이 탭의 기억에만 둔다. x.com 저장소에 두면 X 화면의 코드도 읽을 수 있어서다.
(() => {
  const { el } = CK, IMG = /\.(png|jpe?g|webp|gif|avif|bmp)$/i, ACTS = [['post', '글쓰기'], ['sticker', '스티커'], ['frame', '액자'], ['bg', '배경']];
  // 버린 것은 아예 안 읽고, 밑줄로 시작하는 폴더(백업, 변환본)는 최근 그림에서 뺀다
  const TRASH = /^(\.|\$|_?휴지통|_?trash|_?deleted|recycle)/i, ASIDE = p => /(^|\/)_/.test(p), CAP = 6000;
  let dir = null, files = [], loading = false, name = '', subs = new Set(), dirs = new Map(), fullAt = 0, count = 0;
  const tell = () => subs.forEach(f => f());
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const byNew = (a, b) => b.at - a.at;

  // 폴더 하나를 읽는다. 이미 아는 그림은 다시 열지 않고, 새 이름만 연다.
  async function readDir(path) {
    const h = dirs.get(path); if (!h) return false; const known = new Map(files.filter(f => f.path === path).map(f => [f.name, f])), seen = new Set(), add = []; let more = false;
    for await (const e of h.values()) {
      if (e.kind === 'directory') { const p = path ? path + '/' + e.name : e.name; if (!TRASH.test(e.name) && p.split('/').length <= 4 && !dirs.has(p)) { dirs.set(p, e); more = true; } }
      else if (IMG.test(e.name)) { seen.add(e.name); if (!known.has(e.name)) add.push(e); }
    }
    const old = files.length > 0 && fullAt > 0, got = [];
    for (let i = 0; i < add.length && files.length + got.length < CAP; i += 40) got.push(...await Promise.all(add.slice(i, i + 40).map(async x => { try { const file = await x.getFile(); return { name: x.name, path, at: file.lastModified, file, h: x, fresh: old }; } catch { return null; } })));
    const good = got.filter(Boolean), gone = [...known.keys()].some(n => !seen.has(n));
    if (gone) files = files.filter(f => f.path !== path || seen.has(f.name)); if (good.length) files = [...files, ...good]; count = files.length;
    return more || gone || good.length > 0;
  }
  // 처음과 1분마다는 전부, 그 사이에는 바깥과 새 그림이 생길 만한 폴더 셋만 살핀다
  let scanning = false, toldAt = 0;
  async function scan(open) { if (scanning) return false; scanning = true; try { return await look(open); } finally { scanning = false; } }
  async function look(open) {
    const full = !fullAt || Date.now() - fullAt > 60000; let hit = false; const done = new Set();
    const list = () => full ? [...dirs.keys()] : [...new Set(['', open, ...[...latest()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]), ...[...dirs.keys()].filter(p => dateOf(p.split('/').pop())).sort((a, b) => dateOf(b.split('/').pop()) - dateOf(a.split('/').pop())).slice(0, 2)])].filter(p => dirs.has(p));
    for (let todo = list(); todo.length; todo = [...dirs.keys()].filter(p => !done.has(p) && (full || !files.some(f => f.path === p)))) for (const p of todo) { done.add(p); if (loading && performance.now() - toldAt > 200) { toldAt = performance.now(); tell(); } try { if (await readDir(p)) hit = true; } catch (e) { if (!p) throw e; dirs.delete(p); files = files.filter(f => f.path !== p); hit = true; } }
    if (full) fullAt = Date.now(); if (hit) files.sort(byNew); return hit;
  }
  const latest = () => { const m = new Map(); for (const f of files) if (!(m.get(f.path) > f.at)) m.set(f.path, f.at); return m; };
  const take = list => { dir = null; dirs.clear(); files = [...list].filter(f => IMG.test(f.name) && !f.webkitRelativePath.split('/').slice(1).some(p => TRASH.test(p))).slice(0, CAP).map(f => ({ name: f.name, path: f.webkitRelativePath.split('/').slice(1, -1).join('/'), at: f.lastModified, file: f })).sort(byNew); name = list[0]?.webkitRelativePath.split('/')[0] || '폴더'; };
  const byInput = () => new Promise(done => { const i = el('input', { type: 'file', class: 'fo-in', hidden: true }); i.webkitdirectory = true; i.addEventListener('change', () => { if (i.files.length) take(i.files); i.remove(); tell(); done(files.length > 0); }); i.addEventListener('cancel', () => { i.remove(); done(false); }); CK.root.append(i); i.click(); });

  /* 날짜로 된 폴더 이름은 사람이 읽는 말로 */
  const WEEK = '일월화수목금토', DAY = 864e5, day0 = t => { const x = new Date(t); x.setHours(0, 0, 0, 0); return +x; };
  const dateOf = s => { const m = /^(20\d\d)[-._]?(\d\d)[-._]?(\d\d)$/.exec(s); if (!m) return null; const t = new Date(+m[1], m[2] - 1, +m[3]); return t.getMonth() === m[2] - 1 ? +t : null; };
  const sayDay = t => { const n = Math.round((day0(Date.now()) - day0(t)) / DAY), x = new Date(t); return n === 0 ? '오늘' : n === 1 ? '어제' : `${x.getFullYear() === new Date().getFullYear() ? '' : x.getFullYear() + '년 '}${x.getMonth() + 1}월 ${x.getDate()}일 ${WEEK[x.getDay()]}`; };
  const label = p => { if (!p) return '맨 바깥'; const l = p.split('/').pop(), t = dateOf(l); return t ? sayDay(t) : l.replace(/^_/, ''); };
  const under = p => { const u = p.split('/').slice(0, -1).filter(x => x); return u.length ? label(u.join('/')) : ''; };

  async function connect() {
    if (!window.showDirectoryPicker) return byInput();
    try { dir = await window.showDirectoryPicker({ id: 'chokgam', mode: 'read' }); } catch (e) { return e.name === 'AbortError' ? false : byInput(); }
    name = dir.name; files = []; dirs = new Map([['', dir]]); fullAt = 0; count = 0; loading = true; tell(); try { await scan(); } finally { loading = false; tell(); } return true;
  }

  /* 글쓰기 칸에 그림 붙이기. 올리기만 하고 게시는 하지 않는다. */
  const box = () => { const a = [...document.querySelectorAll('input[data-testid="fileInput"]')]; return a.find(i => i.closest('[role="dialog"]')) || a[0]; };
  CK.attach = async file => {
    let i = box();
    if (!i) { document.querySelector('[data-testid="SideNav_NewTweet_Button"], a[href="/compose/post"]')?.click(); for (let k = 0; k < 40 && !(i = box()); k++) await wait(100); }
    if (!i) return void CK.toast({ title: '글쓰기 칸을 찾지 못했어요.', body: '글쓰기 창을 연 뒤 다시 눌러 주세요.' });
    const dt = new DataTransfer(); dt.items.add(file); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true;
  };
  // 원본을 한꺼번에 다 풀면 버벅여서 셋씩만 풀고, 한 번 푼 것은 다시 쓴다
  let busy = 0; const line = [], kept = [];
  const next = () => { while (busy < 3 && line.length) { const j = line.pop(); busy++; j().finally(() => { busy--; next(); }); } };
  const small = (f, px) => f.cv && f.cv.px >= px * .8 ? Promise.resolve(f.cv) : f.wait ??= new Promise((r, j) => { line.push(() => make(f, px).then(c => { c.px = px; f.cv = c; kept.push(f); while (kept.length > 360) { const o = kept.shift(); if (o.cv && !o.cv.isConnected) o.cv = null; else if (o.cv) { kept.push(o); break; } } r(c); }, j).finally(() => { f.wait = null; })); next(); });
  const make = async (f, px) => { const b = await createImageBitmap(f.file), k = px / Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close(); return c; };

  CK.register('folder', {
    name: '폴더 그림', w: 330, h: 430, minW: 220, minH: 200,
    make(body, ctx) {
      const d = ctx.data; let dead = false, io, tail, find = '', big = null, bigT;
      const beside = w => { const r = ctx.el.getBoundingClientRect(); return { x: Math.round(r.left > w + 24 ? r.left - w - 16 : r.right + 16), y: Math.max(20, Math.round(r.top)) }; };
      const use = async (f, b) => {
        b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 700);
        const act = d.act || 'post'; if (act === 'post') return void CK.attach(f.file);
        try {
          const id = await CK.images.add(f.file), i = await CK.images.info(id);
          if (act === 'bg') { CK.set('bgImage', id); return; }
          act === 'sticker' ? CK.addWidget('sticker', { img: id, ratio: i.w / i.h }, { w: 220, h: Math.round(220 * i.h / i.w), ...beside(220) }) : CK.addWidget('frame', { imgs: [id] }, beside(CK.types.frame.w));
        } catch (e) { CK.toast({ title: e.message }); }
      };
      const acts = () => { const x = el('select', { class: 'field fo-s', 'aria-label': '그림을 누르면 할 일', title: '그림을 누르면 할 일', onchange: e => ctx.save({ act: e.target.value }) }, ACTS.map(([v, t]) => { const o = el('option', { value: v }, t); o.selected = (d.act || 'post') === v; return o; })); return x; };
      const grid = el('div', { class: 'fo-l' });
      // 작은 그림만으로는 비슷한 컷을 구별하기 어려워서, 올려 두면 옆에 크게 보여 준다
      const hideBig = () => { clearTimeout(bigT); if (big) { URL.revokeObjectURL(big.u); big.remove(); big = null; } };
      const showBig = (f, b) => { hideBig(); bigT = setTimeout(() => {
        if (dead || !b.isConnected || !b.matches(':hover, :focus-visible')) return; const u = URL.createObjectURL(f.file), im = el('img', { alt: '' }); im.src = u;
        big = el('div', { class: 'fo-big' }, im, el('p', {}, el('b', {}, label(f.path)), ' ' + new Date(f.at).toLocaleTimeString('ko', { hour: 'numeric', minute: '2-digit' }))); big.u = u; CK.layer.append(big);
        const r = ctx.el.getBoundingClientRect(), q = b.getBoundingClientRect(), put = () => { if (!big) return; const w = big.offsetWidth, h = big.offsetHeight; big.style.left = Math.max(8, r.left > w + 20 ? r.left - w - 12 : Math.min(innerWidth - w - 8, r.right + 12)) + 'px'; big.style.top = Math.max(8, Math.min(innerHeight - h - 8, q.top + q.height / 2 - h / 2)) + 'px'; big.classList.add('on'); };
        im.decode().then(put, hideBig);
      }, 220); };
      const cell = f => {
        const b = el('button', { type: 'button', class: 'fo-i' + (f.fresh ? ' new' : ''), 'aria-label': f.name, draggable: 'true', onclick: () => { hideBig(); use(f, b); }, onpointerenter: e => e.pointerType !== 'touch' && showBig(f, b), onpointerleave: hideBig, onfocus: () => b.matches(':focus-visible') && showBig(f, b), onblur: hideBig }); b.f = f; f.fresh = false; if (f.cv && !f.cv.isConnected) b.append(f.cv);
        b.addEventListener('dragstart', e => { hideBig(); e.dataTransfer.items.add(f.file); e.dataTransfer.effectAllowed = 'copy'; }); return b;
      };
      const tile = (p, list) => { const b = el('button', { type: 'button', class: 'fo-d', title: p || name, onclick: () => { find = ''; ctx.save({ view: 'dir', dir: p }); draw(true); } }, el('i', {}), el('b', {}, label(p)), el('small', {}, `${list.length}장${under(p) ? ', ' + under(p) : ''}`)); b.cover = list[0]; return b; };
      // 많아도 버벅이지 않게 60장씩 이어 붙인다
      const flow = (box, list, heads) => {
        let i = 0, g = null, last = ''; tail?.disconnect(); const end = el('div', { class: 'fo-end' });
        const put = () => { const to = Math.min(list.length, i + 60); for (; i < to; i++) { const f = list[i], k = heads ? sayDay(f.at) : 'x'; if (k !== last || !g) { last = k; if (heads) end.before(el('h4', { class: 'fo-h' }, k)); g = el('div', { class: 'fo-g' }); end.before(g); } const b = cell(f); g.append(b); io.observe(b); } if (i >= list.length) { tail.disconnect(); end.remove(); } };
        box.append(end); tail = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { put(); if (end.isConnected) { tail.unobserve(end); tail.observe(end); } } }, { root: body, rootMargin: '500px' }); put(); if (end.isConnected) tail.observe(end);
      };
      const keep = () => { // 다음에 열었을 때 무엇이 있었는지 보이게 작은 그림만 남긴다
        const l = [...grid.querySelectorAll('.fo-i')].filter(b => b.f && b.firstChild).slice(0, 24).map(b => { try { return { n: b.f.name, p: b.f.path, s: b.firstChild.toDataURL('image/webp', .7) }; } catch { return null; } }).filter(Boolean);
        if (l.length) CK.local.set('foldthumbs', { name, l });
      };
      let kt;
      let skin = '';
      async function draw(top) {
        if (dead) return; hideBig(); io?.disconnect();
        if (!files.length && !dir) {
          const old = await CK.local.get('foldthumbs', null); if (dead || files.length || dir) return;
          const again = async t => { if (await connect() && t) { const f = files.find(x => x.name === t.n && x.path === t.p); if (f) use(f, ctx.el); } };
          body.replaceChildren(el('p', { class: 'hint' }, old ? `${old.name} 폴더를 다시 열어 주세요. 크롬은 화면을 새로 고치면 폴더를 닫아요.` : '그림 폴더를 고르면 새 그림부터 보여 드려요. 폴더에 그림이 생기면 저절로 나타나요.'),
            el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => again() }, old ? '폴더 다시 열기' : '폴더 연결하기'), el('button', { type: 'button', class: 'txt fo-alt', onclick: byInput }, '안 열리면 여기로')),
            old && el('div', { class: 'fo-g old' }, old.l.map(t => { const b = el('button', { type: 'button', class: 'fo-i', title: t.n, 'aria-label': t.n + ', 폴더를 열고 쓰기', onclick: () => again(t) }); if (/^data:image\/webp;base64,[\w+/=]+$/.test(t.s)) b.style.backgroundImage = `url("${t.s}")`; return b; })) || '');
          return;
        }
        if (loading) return void (skin = '', body.replaceChildren(CK.wait(count ? `그림 ${count}장째 찾는 중` : '그림을 찾는 중')));
        const map = new Map(); for (const f of files) { let l = map.get(f.path); l || map.set(f.path, l = []); l.push(f); }
        let view = d.view || 'recent'; if (view === 'dir' && !map.has(d.dir)) view = 'dirs'; if (map.size < 2 && view !== 'recent') view = 'recent';
        io = new IntersectionObserver(es => es.forEach(async x => {
          const b = x.target, f = b.f || b.cover; if (!x.isIntersecting || !f || b.f && b.firstChild) return; io.unobserve(b);
          try {
            const c = await small(f, Math.ceil(Math.max(110, b.offsetWidth) * Math.max(1.25, devicePixelRatio) * 1.1)); if (!b.isConnected) return;
            if (b.cover) { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); b.firstChild.replaceChildren(k); }
            else if (!b.firstChild) { b.append(c); clearTimeout(kt); kt = setTimeout(keep, 900); }
          } catch { if (b.f) b.textContent = '못 읽음'; }
        }), { root: body, rootMargin: '160px' });
        const y = top === true ? 0 : body.scrollTop, q = find.trim().toLowerCase(), box = []; grid.replaceChildren();
        const tiles = (t, ps) => { if (!ps.length) return; if (t) grid.append(el('h4', { class: 'fo-h' }, t)); const g = el('div', { class: 'fo-ds' }, ps.map(p => tile(p, map.get(p)))); grid.append(g); [...g.children].forEach(b => io.observe(b)); };
        const newest = ps => ps.sort((a, b) => map.get(b)[0].at - map.get(a)[0].at), all = [...map.keys()];
        if (q) {
          const ps = newest(all.filter(p => p && (p.toLowerCase().includes(q) || label(p).includes(q)))), im = files.filter(f => f.name.toLowerCase().includes(q)); tiles('폴더', ps.slice(0, 24)); if (im.length) { grid.append(el('h4', { class: 'fo-h' }, `그림 ${im.length}장`)); flow(grid, im); }
          if (!ps.length && !im.length) grid.append(el('p', { class: 'hint' }, `${find.trim()}이(가) 들어간 폴더나 그림이 없어요.`));
        } else if (view === 'recent') { const l = files.filter(f => !ASIDE(f.path)); flow(grid, l.length ? l : files, true); }
        else if (view === 'dir') flow(grid, map.get(d.dir));
        else {
          const dated = p => dateOf(p.split('/').pop()), named = all.filter(p => !ASIDE(p) && !dated(p)), months = new Map();
          tiles('이름 붙인 폴더', newest(named)); for (const p of all.filter(p => !ASIDE(p) && dated(p)).sort((a, b) => dated(b) - dated(a))) { const x = new Date(dated(p)), k = `${x.getFullYear()}년 ${x.getMonth() + 1}월`; months.has(k) || months.set(k, []); months.get(k).push(p); }
          for (const [k, ps] of months) tiles(k, ps); tiles('따로 둔 폴더', newest(all.filter(ASIDE)));
        }
        if (!files.length) grid.append(el('p', { class: 'hint' }, '이 폴더에는 그림이 없어요.'));
        grid.append(el('button', { type: 'button', class: 'txt fo-ch', onclick: connect }, '다른 폴더로 바꾸기'));
        // 찾는 칸은 다시 그려도 커서가 남아 있게 그대로 둔다
        const key = [name, view, d.dir, map.size > 1].join(); if (key !== skin || !body.contains(grid)) {
          skin = key; const tab = (v, t) => el('button', { type: 'button', 'aria-pressed': String(v === 'recent' ? view === 'recent' : view !== 'recent'), onclick: () => { find = ''; skin = ''; ctx.save({ view: v }); draw(true); } }, t);
          const inp = el('input', { class: 'field fo-q', type: 'search', placeholder: '이름 찾기', 'aria-label': '폴더나 그림 이름 찾기', value: find }); let qt; inp.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { find = inp.value; draw(true); }, 180); });
          body.replaceChildren(el('div', { class: 'fo-bar' }, map.size > 1 && el('div', { class: 'fo-r' }, el('div', { class: 'seg fo-a' }, tab('recent', '최근'), tab('dirs', '폴더')), inp),
            el('div', { class: 'fo-r fo-top' }, view === 'dir' ? el('button', { type: 'button', class: 'txt', 'aria-label': '폴더 목록으로', onclick: () => { ctx.save({ view: 'dirs' }); draw(true); } }, '폴더 목록') : null, el('b', { title: view === 'dir' ? d.dir : name }, view === 'dir' ? label(d.dir) : name), el('span', {}), el('em', {}, '누르면'), acts())), grid);
        }
        const n = body.querySelector('.fo-top span'); if (n) n.textContent = `${(view === 'dir' ? map.get(d.dir) : files).length.toLocaleString()}장`;
        body.scrollTop = y;
      }
      subs.add(draw); draw();
      const t = setInterval(async () => { if (!dir || loading || document.hidden || !ctx.el.offsetWidth) return; try { if (await scan(d.dir)) tell(); } catch { dir = null; files = []; dirs.clear(); tell(); } }, 5000); // 새 그림이 생겼는지
      return () => { dead = true; subs.delete(draw); clearInterval(t); io?.disconnect(); tail?.disconnect(); hideBig(); };
    }
  });
  CK.css(`
  .fo-bar{position:sticky;top:0;z-index:2;display:grid;gap:8px;margin:0 -4px 4px;padding:4px 4px 8px;background:var(--ck-card)}.fo-bar::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:40px;background:inherit}.w-folder .w-body{padding-top:0}
  .fo-r{display:flex;align-items:center;gap:8px;min-width:0}.seg.fo-a{margin:0;flex:none;width:132px;padding:3px}.fo-a button{font-size:13px;padding:6px 4px}.fo-q{flex:1;min-width:0;padding:7px 10px;font-size:13px}
  .fo-top b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fo-top :is(span,em){color:var(--ck-muted);font-size:13px;font-style:normal;white-space:nowrap}.fo-top em{margin-left:auto}.fo-top .txt{flex:none}.fo-s{width:auto;flex:none;padding:4px 6px;font-size:13px}
  .fo-h{margin:12px 0 6px;font-size:13px;font-weight:700}.fo-l>.fo-h:first-child{margin-top:2px}.fo-ch{display:block;margin:14px auto 4px}.fo-end{height:1px}
  .fo-ds{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:10px 8px}
  .fo-d{display:grid;gap:1px;min-width:0;padding:0;border:0;background:none;text-align:left;cursor:pointer}.fo-d i{display:block;aspect-ratio:1;margin-bottom:4px;border-radius:10px;overflow:hidden;background:var(--ck-well);box-shadow:4px -4px 0 -1px var(--ck-well),4px -4px 0 0 var(--ck-line)}.fo-d canvas{width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block}
  .fo-d b{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fo-d small{font-size:12px;color:var(--ck-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fo-d:hover b{text-decoration:underline}.fo-d:is(:hover,:focus-visible) i{outline:2px solid var(--ck-ink)}
  .fo-big{position:fixed;z-index:59000;padding:8px 8px 6px;background:var(--ck-card);border-radius:min(var(--ck-round),16px);box-shadow:var(--ck-float);pointer-events:none;opacity:0;transition:opacity .1s}.fo-big.on{opacity:1}.fo-big img{display:block;max-width:min(380px,40vw);max-height:min(520px,72vh);border-radius:min(var(--ck-round),10px)}.fo-big p{margin:6px 2px 0;font-size:13px;color:var(--ck-muted)}.fo-big b{color:var(--ck-text)}
  :host([data-shy]) .fo-big{display:none}:host([data-shy]) :is(.fo-i,.fo-d) canvas{filter:blur(10px)}:host([data-shy]) .fo-i:hover canvas{filter:none}
  .fo-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}.fo-g.old{margin-top:12px;opacity:.6}.fo-g.old:hover{opacity:1}
  .fo-i{aspect-ratio:1;padding:0;border:0;border-radius:10px;overflow:hidden;background:var(--ck-well) center/cover;color:var(--ck-muted);font-size:12px;cursor:pointer}.fo-i canvas{width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block}
.w.w-folder:has(.fo-alt):not(:has(.fo-i)),.w.w-notion:has(.hint):not(:has(.no-i)),.w.w-mentions:has(>.w-body>.hint+.btn){height:auto!important}
  .fo-i:is(:hover,:focus-visible){box-shadow:0 0 0 2px var(--ck-ink)}.fo-i.on{box-shadow:0 0 0 4px var(--ck-fill)}.fo-i.new{animation:fo-new .5s ease-out}@keyframes fo-new{from{opacity:0;transform:scale(.8)}}
  `);
})();
