// 내 컴퓨터 폴더의 그림을 미리 보고, 눌러서 글에 바로 붙인다.
// 폴더를 여는 열쇠는 이 탭의 기억에만 둔다. x.com 저장소에 두면 X 화면의 코드도 읽을 수 있어서다.
(() => {
  const { el } = CK, IMG = /\.(png|jpe?g|webp|gif|avif|bmp)$/i, ACTS = [['post', '글쓰기'], ['sticker', '스티커'], ['frame', '액자'], ['bg', '배경']];
  let dir = null, files = [], loading = false, name = '', subs = new Set();
  const tell = () => subs.forEach(f => f());
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function scan() {
    const found = [];
    const walk = async (h, path, depth) => { for await (const e of h.values()) { if (found.length >= 800) return; if (e.kind === 'file') { if (IMG.test(e.name)) found.push({ h: e, name: e.name, path }); } else if (depth < 2 && !e.name.startsWith('.')) await walk(e, path ? path + '/' + e.name : e.name, depth + 1); } };
    await walk(dir, '', 0);
    const old = new Map(files.map(f => [f.path + '/' + f.name, f])), out = [];
    for (let i = 0; i < found.length; i += 40) out.push(...await Promise.all(found.slice(i, i + 40).map(async f => { const o = old.get(f.path + '/' + f.name); try { const file = await f.h.getFile(); return o && o.at === file.lastModified && o.file.size === file.size ? o : { name: f.name, path: f.path, at: file.lastModified, file, fresh: old.size > 0 }; } catch { return null; } })));
    const next = out.filter(Boolean).sort((a, b) => b.at - a.at), same = next.length === files.length && next.every((f, i) => f === files[i]);
    files = next; return !same;
  }
  const take = list => { dir = null; files = [...list].filter(f => IMG.test(f.name)).slice(0, 800).map(f => ({ name: f.name, path: f.webkitRelativePath.split('/').slice(1, -1).join('/'), at: f.lastModified, file: f })).sort((a, b) => b.at - a.at); name = list[0]?.webkitRelativePath.split('/')[0] || '폴더'; };
  const byInput = () => new Promise(done => { const i = el('input', { type: 'file', class: 'fo-in', hidden: true }); i.webkitdirectory = true; i.addEventListener('change', () => { if (i.files.length) take(i.files); i.remove(); tell(); done(files.length > 0); }); i.addEventListener('cancel', () => { i.remove(); done(false); }); CK.root.append(i); i.click(); });
  async function connect() {
    if (!window.showDirectoryPicker) return byInput();
    try { dir = await window.showDirectoryPicker({ id: 'chokgam', mode: 'read' }); } catch (e) { return e.name === 'AbortError' ? false : byInput(); }
    name = dir.name; files = []; loading = true; tell(); try { await scan(); } finally { loading = false; tell(); } return true;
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
  let busy = 0; const line = [];
  const next = () => { while (busy < 3 && line.length) { const j = line.pop(); busy++; j().finally(() => { busy--; next(); }); } };
  const small = (f, px) => f.cv && f.cv.px >= px * .8 ? Promise.resolve(f.cv) : f.wait ??= new Promise((r, j) => { line.push(() => make(f, px).then(c => { c.px = px; f.cv = c; r(c); }, j).finally(() => { f.wait = null; })); next(); });
  const make = async (f, px) => { const b = await createImageBitmap(f.file), k = px / Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close(); return c; };

  CK.register('folder', {
    name: '폴더 그림', w: 330, h: 430, minW: 220, minH: 200,
    make(body, ctx) {
      const d = ctx.data; let dead = false, sub = '*', io, shown = [];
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
      const acts = () => el('div', { class: 'seg fo-a', role: 'group', 'aria-label': '누르면 할 일' }, ACTS.map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String((d.act || 'post') === v), onclick: e => { ctx.save({ act: v }); e.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, t)));
      const grid = el('div', { class: 'fo-g' });
      const cell = f => {
        const b = el('button', { type: 'button', class: 'fo-i' + (f.fresh ? ' new' : ''), title: f.name, 'aria-label': f.name, draggable: 'true', onclick: () => use(f, b) }); b.f = f; f.fresh = false; if (f.cv) b.append(f.cv);
        b.addEventListener('dragstart', e => { e.dataTransfer.items.add(f.file); e.dataTransfer.effectAllowed = 'copy'; }); return b;
      };
      const keep = () => { // 다음에 열었을 때 무엇이 있었는지 보이게 작은 그림만 남긴다
        const l = [...grid.children].filter(b => b.f && b.firstChild).slice(0, 24).map(b => { try { return { n: b.f.name, p: b.f.path, s: b.firstChild.toDataURL('image/webp', .7) }; } catch { return null; } }).filter(Boolean);
        if (l.length) CK.local.set('foldthumbs', { name, l });
      };
      let kt;
      async function draw() {
        if (dead) return; io?.disconnect();
        if (!files.length && !dir) {
          const old = await CK.local.get('foldthumbs', null); if (dead || files.length || dir) return;
          const again = async t => { if (await connect() && t) { const f = files.find(x => x.name === t.n && x.path === t.p); if (f) use(f, ctx.el); } };
          body.replaceChildren(el('p', { class: 'hint' }, old ? `${old.name} 폴더를 다시 열어 주세요. 크롬은 화면을 새로 고치면 폴더를 닫아요.` : '그림 폴더를 고르면 새 그림부터 보여 드려요. 폴더에 그림이 생기면 저절로 나타나요.'),
            el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => again() }, old ? '폴더 다시 열기' : '폴더 연결하기'), el('button', { type: 'button', class: 'txt fo-alt', onclick: byInput }, '안 열리면 여기로')),
            old && el('div', { class: 'fo-g old' }, old.l.map(t => { const b = el('button', { type: 'button', class: 'fo-i', title: t.n, 'aria-label': t.n + ', 폴더를 열고 쓰기', onclick: () => again(t) }); if (/^data:image\/webp;base64,[\w+/=]+$/.test(t.s)) b.style.backgroundImage = `url("${t.s}")`; return b; })) || '');
          return;
        }
        if (loading) return void body.replaceChildren(CK.wait('그림을 찾는 중'));
        const dirs = [...new Set(files.map(f => f.path))].sort(); if (!dirs.includes(sub)) sub = '*';
        const pick = dirs.length > 1 && el('select', { class: 'field fo-s', 'aria-label': '안쪽 폴더', onchange: e => { sub = e.target.value; draw(); } }, [['*', '전부'], ...dirs.map(p => [p, p || '바깥'])].map(([v, t]) => { const o = el('option', { value: v }, t); o.selected = v === sub; return o; }));
        shown = files.filter(f => sub === '*' || f.path === sub);
        io = new IntersectionObserver(es => es.forEach(async x => { const b = x.target; if (!x.isIntersecting || b.firstChild || !b.f) return; io.unobserve(b); try { const c = await small(b.f, Math.ceil(Math.max(110, b.offsetWidth) * Math.max(1.25, devicePixelRatio) * 1.1)); if (!b.isConnected) return; b.firstChild || b.append(c); clearTimeout(kt); kt = setTimeout(keep, 900); } catch { b.textContent = '못 읽음'; } }), { root: body, rootMargin: '160px' });
        const y = body.scrollTop; grid.replaceChildren(...shown.slice(0, 400).map(cell)); [...grid.children].forEach(b => io.observe(b));
        body.replaceChildren(el('div', { class: 'fo-top' }, el('b', {}, name), el('span', {}, `${shown.length}장`), pick, el('button', { type: 'button', class: 'txt', onclick: connect }, '바꾸기')), acts(), shown.length ? grid : el('p', { class: 'hint' }, '이 폴더에는 그림이 없어요.')); body.scrollTop = y;
      }
      subs.add(draw); draw();
      const t = setInterval(async () => { if (!dir || loading || document.hidden || !ctx.el.offsetWidth) return; try { if (await scan()) tell(); } catch { dir = null; files = []; tell(); } }, 5000); // 새 그림이 생겼는지
      return () => { dead = true; subs.delete(draw); clearInterval(t); io?.disconnect(); };
    }
  });
  CK.css(`
  .fo-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}.fo-top b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fo-top span{color:var(--ck-muted);font-size:13px;white-space:nowrap}.fo-top .txt{margin-left:auto;flex:none}.fo-s{width:auto;max-width:110px;padding:4px 6px;font-size:13px}
  .fo-a{margin-bottom:10px;position:sticky;top:0;z-index:1}.fo-a button{font-size:13px;padding:6px 4px}
  .fo-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}.fo-g.old{margin-top:12px;opacity:.6}.fo-g.old:hover{opacity:1}
  .fo-i{aspect-ratio:1;padding:0;border:0;border-radius:10px;overflow:hidden;background:var(--ck-well) center/cover;color:var(--ck-muted);font-size:12px;cursor:pointer}.fo-i canvas{width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block;transition:scale .15s}.fo-i:hover canvas{scale:1.05}
  .fo-i:is(:hover,:focus-visible){box-shadow:0 0 0 2px var(--ck-ink)}.fo-i.on{box-shadow:0 0 0 4px var(--ck-fill)}.fo-i.new{animation:fo-new .5s ease-out}@keyframes fo-new{from{opacity:0;transform:scale(.8)}}
  `);
})();
