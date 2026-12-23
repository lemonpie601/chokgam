// 노션 그림: 연결한 노션 페이지의 그림을 불러와 바로 쓴다. 토큰은 배경 일꾼만 알고 있다.
(() => {
  const { el } = CK;
  const ask = (op, o = {}) => CK.ask({ t: 'notion', op, ...o }).then(r => { if (!r) throw new Error('노션에 닿지 못했어요. 잠시 뒤에 다시 해 주세요.'); if (r.error) throw new Error(r.error); return r; });
  const toFile = async (data, name) => { const [h, b] = data.split(','), bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], name, { type: /data:([^;]+)/.exec(h)[1] }); };
  CK.register('notion', {
    name: '노션 그림', w: 320, h: 400, minW: 240, minH: 200,
    make(body, ctx) {
      let dead = false, io; const say = t => body.replaceChildren(el('p', { class: 'hint' }, t));
      const fail = e => !dead && body.replaceChildren(el('p', { class: 'hint' }, e.message), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: start }, '다시 해 보기'), el('button', { type: 'button', class: 'btn soft', onclick: () => CK.ask({ t: 'options' }) }, '연결 설정')));
      async function start() {
        ctx.title('노션 그림'); say('노션을 확인하고 있어요.');
        try {
          if (!(await ask('status')).ok) return body.replaceChildren(el('p', { class: 'hint' }, '노션을 한 번만 연결하면 페이지 속 그림을 여기서 바로 꺼내 쓸 수 있어요.'), el('button', { type: 'button', class: 'btn', onclick: () => CK.ask({ t: 'options' }) }, '노션 연결하기'), el('button', { type: 'button', class: 'txt', onclick: start }, '연결했어요'));
          ctx.data.page ? show(ctx.data.page) : find('');
        } catch (e) { fail(e); }
      }
      async function find(q) {
        ctx.save({ page: null }); ctx.title('노션 그림');
        const list = el('div', { class: 'no-list' }), inp = el('input', { class: 'field', placeholder: '페이지 이름 찾기', 'aria-label': '노션 페이지 이름', value: q });
        let t; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 350); });
        const load = async () => {
          const want = inp.value; list.replaceChildren(el('p', { class: 'hint' }, '찾고 있어요.'));
          try {
            const r = await ask('search', { q: want }); if (dead || want !== inp.value) return;
            list.replaceChildren(...(r.items.length ? r.items.map(p => el('button', { type: 'button', class: 'no-p', onclick: () => show(p) }, p.title, el('small', {}, p.kind === 'page' ? '페이지' : '표')))
              : [el('p', { class: 'hint' }, '보이는 페이지가 없어요. 노션 페이지의 연결 메뉴에서 만든 연결을 추가했는지 확인해 주세요.')]));
          } catch (e) { list.replaceChildren(el('p', { class: 'hint' }, e.message)); }
        };
        body.replaceChildren(inp, list); load();
      }
      async function show(p) {
        ctx.save({ page: p }); ctx.title(p.title); say('그림을 모으고 있어요.');
        let r; try { r = await ask('images', { id: p.id, kind: p.kind }); } catch (e) { return fail(e); }
        if (dead) return;
        io && io.disconnect();
        io = new IntersectionObserver(es => es.forEach(async x => {
          if (!x.isIntersecting) return; io.unobserve(x.target);
          const d = await ask('file', { url: x.target.dataset.u, thumb: true }).catch(() => null);
          if (d) x.target.style.backgroundImage = `url("${d.data}")`; else x.target.textContent = '못 불러옴';
        }), { root: body, rootMargin: '200px' });
        const grid = el('div', { class: 'no-grid' }, r.items.map(i => { const b = el('button', { type: 'button', class: 'no-i', 'data-u': i.url, 'aria-label': i.name + ' 쓰기', title: i.name, onclick: () => use(i, b) }); io.observe(b); return b; }));
        body.replaceChildren(el('div', { class: 'no-top' }, el('button', { type: 'button', class: 'txt', onclick: () => find('') }, '다른 페이지'), el('button', { type: 'button', class: 'txt', onclick: () => show(p) }, '새로 고침')), grid,
          ...(r.items.length ? [] : [el('p', { class: 'hint' }, '이 페이지에는 그림이 없어요.')]), ...(r.skipped ? [el('p', { class: 'hint' }, `노션에 직접 올리지 않은 링크 그림 ${r.skipped}장은 건너뛰었어요.`)] : []));
      }
      // 새 위젯이 이 위젯을 가리지 않게 옆에 놓는다
      const beside = w => { const r = ctx.el.getBoundingClientRect(); return { x: Math.round(r.left > w + 24 ? r.left - w - 16 : r.right + 16), y: Math.max(20, Math.round(r.top)) }; };
      function use(i, b) {
        body.querySelector('.no-use')?.remove();
        const go = async fn => { menu.replaceChildren('가져오는 중이에요.'); try { const d = await ask('file', { url: i.url }), id = await CK.images.add(await toFile(d.data, i.name)); await fn(id); menu.remove(); } catch (e) { menu.replaceChildren(e.message); } };
        const it = (t, fn) => el('button', { type: 'button', class: 'btn soft', onclick: () => go(fn) }, t);
        const menu = el('div', { class: 'no-use' },
          it('스티커로', async id => { const f = await CK.images.info(id); const w = 220; CK.addWidget('sticker', { img: id, ratio: f.w / f.h }, { w, h: Math.round(w * f.h / f.w), ...beside(w) }); }),
          it('액자로', async id => CK.addWidget('frame', { imgs: [id] }, beside(CK.types.frame.w))),
          it('배경으로', async id => CK.set('bgImage', id)),
          it('보관함에', async () => CK.toast({ title: '보관함에 담았어요.' })));
        const row = [...b.parentElement.children], n = row.indexOf(b), cols = getComputedStyle(b.parentElement).gridTemplateColumns.split(' ').length;
        (row[Math.min(row.length - 1, Math.floor(n / cols) * cols + cols - 1)]).after(menu); menu.scrollIntoView({ block: 'nearest' }); menu.querySelector('button').focus();
      }
      start();
      return () => { dead = true; io && io.disconnect(); };
    }
  });
  CK.css(`
  .no-list{margin-top:10px}.no-p{display:flex;justify-content:space-between;gap:10px;width:100%;padding:10px 4px;border:0;border-bottom:1px solid var(--ck-line);background:none;text-align:left}.no-p:hover{background:var(--ck-well)}.no-p small{flex:none;color:var(--ck-muted)}
  .no-top{display:flex;justify-content:space-between;margin:0 -6px 6px}
  .no-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px}
  .no-i{aspect-ratio:1;border:0;border-radius:10px;background:var(--ck-well) center/cover no-repeat;font-size:12px;color:var(--ck-muted)}
  .no-use{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:2px 0 8px}
  `);
})();
