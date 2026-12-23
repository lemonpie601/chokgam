// 우클릭 미리보기, 작은 창 띄우기, 글 떼어 붙이기, 멘션 알림
(() => {
  const { el } = CK, $ = (s, r = document) => r.querySelector(s);
  const NOT = /^\/(home|explore|notifications|messages|settings|i|compose|search|login|logout|jobs|tos|privacy)(\/|$)/i;
  const handleOf = a => { const m = /^\/([A-Za-z0-9_]{1,15})$/.exec(new URL(a.href, location.href).pathname); return m && !NOT.test('/' + m[1]) ? m[1] : null; };
  const screenAt = e => ({ x: e.clientX + 14, y: Math.max(8, e.clientY - 60) }); // CK.mini 는 frames.js 에 있다

  /* 이름이나 프로필 사진을 우클릭하면 계정 창. Shift 를 누르면 원래 메뉴. */
  addEventListener('contextmenu', e => {
    if (!CK.S.preview || e.shiftKey || !e.target.closest) return;
    const a = e.target.closest('a[href]'); if (!a || a.origin !== location.origin) return;
    const chat = /^\/(i\/chat|messages)\/./.test(a.pathname);
    const who = !chat && a.closest('[data-testid="User-Name"], [data-testid="Tweet-User-Avatar"], [data-testid="UserCell"], [data-testid="tweetText"], [data-testid="UserAvatar-Container-unknown"], [data-testid="socialContext"], [data-testid="HoverCard"], [data-post-avatar], [data-anchor-to-hovered-child], [role="article"], [data-testid^="UserAvatar"]') && handleOf(a);
    if (!chat && !who) return;
    e.preventDefault(); e.stopPropagation();
    // 채팅은 대화마다 창 하나씩, 계정은 창 하나를 돌려쓴다. Ctrl 을 누르면 계정도 새 창.
    CK.mini(chat ? a.pathname : '/' + who, { ...screenAt(e), reuse: chat || e.ctrlKey || e.metaKey ? undefined : 'who' });
  }, true);

  /* 작은 창 띄우기 위젯 */
  CK.register('windows', {
    name: '창 띄우기', w: 270, h: 330, minW: 220,
    make(body, ctx) {
      const go = p => CK.mini(p, { keep: true });
      const b = (t, p) => el('button', { type: 'button', class: 'btn soft', onclick: () => go(p) }, t);
      const inp = el('input', { class: 'field', placeholder: '아이디나 검색어', 'aria-label': '아이디나 검색어', value: '' });
      const open = () => { const v = inp.value.trim(); if (!v) return inp.focus(); go(/^@?[A-Za-z0-9_]{1,15}$/.test(v) && (v[0] === '@' || !/\s/.test(v)) ? '/' + v.replace('@', '') : '/search?f=live&q=' + encodeURIComponent(v)); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) open(); });
      body.append(el('div', { class: 'wn-grid' }, b('홈', '/home'), b('멘션', '/notifications/mentions'), b('채팅', '/i/chat'), b('북마크', '/i/bookmarks')),
        el('div', { class: 'wn-row' }, inp, el('button', { type: 'button', class: 'btn', onclick: open }, '열기')),
        el('button', { type: 'button', class: 'btn soft wn-tile', onclick: async () => {
          const n = CK.S.winMode === 'in' ? CK.tilePages() : await CK.ask({ t: 'tile', left: screen.availLeft || 0, top: screen.availTop || 0, width: screen.availWidth, height: screen.availHeight });
          if (!n) CK.toast({ title: '띄워 둔 창이 없어요.' });
        } }, '띄운 창 나란히 놓기'),
        el('p', { class: 'hint' }, '이름을 우클릭하면 계정 창이, 채팅 목록을 우클릭하면 그 대화 창이 떠요.'));
    }
  });

  /* 단골 트친: 누르면 그 사람 창이 뜬다 */
  CK.register('friends', {
    name: '단골 트친', w: 320, h: 210, minW: 200, minH: 120,
    make(body, ctx) {
      let edit = false;
      const list = () => ctx.data.list || [];
      const add = v => {
        const h = (v.match(/^(?:https:\/\/(?:x|twitter)\.com\/)?@?([A-Za-z0-9_]{1,15})/) || [])[1];
        if (!h) return CK.toast({ title: '아이디를 확인해 주세요.' });
        if (!list().some(f => f.h.toLowerCase() === h.toLowerCase())) ctx.save({ list: [...list(), { h, ...seen(h) }] });
        draw();
      };
      // 화면에 이미 보이는 프로필 사진과 이름을 빌려 온다. 안 보이면 첫 글자로 대신한다.
      const seen = h => {
        const im = document.querySelector(`[data-testid="UserAvatar-Container-${CSS.escape(h)}"] img`);
        const n = [...document.querySelectorAll('[data-testid="User-Name"] a, [data-testid="UserCell"] a')].find(a => a.pathname.toLowerCase() === '/' + h.toLowerCase() && a.textContent.trim() && !a.textContent.startsWith('@'));
        return { av: im?.src.startsWith('https://pbs.twimg.com/') ? im.src : '', n: n ? n.textContent.slice(0, 20) : '' };
      };
      // 아이디를 외워 적게 하는 대신, 지금 화면에 보이는 사람을 눌러 담게 한다
      const hints = () => {
        if (list().length && !edit) return [];
        const have = new Set(list().map(f => f.h.toLowerCase())), me = document.querySelector('[data-testid="AppTabBar_Profile_Link"]')?.pathname.slice(1).toLowerCase(), out = [];
        for (const a of document.querySelectorAll('[data-testid="Tweet-User-Avatar"] a[href]')) {
          const h = handleOf(a), k = h?.toLowerCase(); if (!h || k === me || have.has(k)) continue;
          have.add(k); out.push({ h, ...seen(h) }); if (out.length === 6) break;
        }
        return out.length ? [el('div', { class: 'fr-hint' }, el('b', {}, '지금 보이는 사람'), el('div', { class: 'fr' }, out.map(f => el('button', { type: 'button', class: 'fr-b', title: '@' + f.h, 'aria-label': `${f.n || f.h} 담기`, onclick: () => { ctx.save({ list: [...list(), f] }); draw(); } }, f.av ? el('img', { src: f.av, alt: '' }) : el('i', {}, (f.n || f.h)[0]), el('span', {}, f.n || f.h)))))] : [];
      };
      const draw = () => {
        const inp = el('input', { class: 'field', placeholder: '아이디 넣기', 'aria-label': '트친 아이디' });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && inp.value.trim()) add(inp.value.trim()); });
        body.replaceChildren(el('div', { class: 'fr' }, list().map(f => el('button', { type: 'button', class: 'fr-b', title: '@' + f.h, 'aria-label': edit ? `${f.n || f.h} 빼기` : `${f.n || f.h} 창 열기`,
          onclick: e => { if (edit) { ctx.save({ list: list().filter(x => x.h !== f.h) }); draw(); } else CK.mini('/' + f.h, { ...screenAt(e), reuse: 'who' }); } },
        f.av ? el('img', { src: f.av, alt: '' }) : el('i', {}, (f.n || f.h)[0]), el('span', {}, edit ? '빼기' : f.n || f.h)))),
        el('div', { class: 'wn-row' }, inp, list().length > 0 && el('button', { type: 'button', class: 'btn soft', 'aria-pressed': String(edit), onclick: () => { edit = !edit; draw(); } }, edit ? '다 했어요' : '정리')),
        ...(list().length ? [] : [el('p', { class: 'hint' }, '자주 보는 사람을 넣어 두면 한 번에 계정 창을 열 수 있어요.')]), ...hints());
        requestAnimationFrame(() => ctx.fit());
        body.querySelectorAll(':scope > .fr > .fr-b').forEach((b, i) => {
          const f = list()[i]; if (f.av) return;
          const s = seen(f.h); if (s.av) { ctx.save({ list: list().map(x => x === f ? { ...x, ...s } : x) }); draw(); }
        });
      };
      draw();
      // 처음 열릴 때는 글이 아직 안 떴을 수 있다
      const t = setInterval(() => { if (list().length) return clearInterval(t); if (!document.hidden && !body.querySelector('.fr-hint') && document.querySelector('[data-testid="Tweet-User-Avatar"] img') && !body.contains(CK.root.activeElement)) draw(); }, 1500);
      return () => clearInterval(t);
    }
  });

  /* 글 떼어 붙이기 */
  CK.register('note', {
    name: '떼어 온 글', w: 250, h: 230, bare: true, rack: true, minW: 160, minH: 110,
    make(body, ctx) {
      const { data } = ctx;
      const link = el('a', { href: 'https://x.com' + data.path, target: '_blank', rel: 'noopener', class: 'nt-by' }, data.name || '글 보기');
      body.append(el('div', { class: 'nt', style: { rotate: (data.r || 0) + 'deg', '--n': `var(--ck-note${data.n || 0}, var(--ck-card))` } }, link, data.text && el('p', {}, data.text), data.img && el('img', { src: data.img, alt: '', draggable: false })));
      // 처음 한 번은 내용이 다 보이는 높이로 맞춘다
      const nt = body.firstChild, full = () => { if (data.sized || !nt.offsetWidth) return; ctx.save({ sized: 1 }); nt.style.bottom = 'auto'; const h = nt.offsetHeight; nt.style.bottom = ''; ctx.resize(ctx.el.offsetWidth, Math.max(110, Math.min(560, h + 2))); };
      const im = nt.querySelector('img'); im && !im.complete ? im.addEventListener('load', full, { once: true }) : requestAnimationFrame(full);
    }
  });
  CK.pinPost = art => {
    const path = CK.postPath(art);
    if (!path) return CK.toast({ title: '이 글은 뗄 수 없어요.' });
    const name = $('[data-testid="User-Name"] a', art), text = $('[data-testid="tweetText"]', art);
    const im = $('[data-testid="tweetPhoto"] img', art), box = art.getBoundingClientRect();
    const src = im && im.src.startsWith('https://pbs.twimg.com/') ? im.src : '';
    CK.addWidget('note', { path, name: name ? name.textContent.slice(0, 40) : '', text: text ? text.innerText.slice(0, 400) : '', img: src, n: Math.floor(Math.random() * 5), r: +(Math.random() * 5 - 2.5).toFixed(1) },
      { dock: !CK.rack.hidden, first: true, x: Math.min(innerWidth - 270, box.right + 14), y: Math.max(20, Math.min(innerHeight - 260, box.top)), h: src ? 290 : 190 });
  };
  CK.addPins = () => {
    for (const a of document.querySelectorAll('article[data-testid="tweet"]')) {
      const has = a.querySelector(':scope > .ck-pin');
      if (!CK.S.pin) { has && has.remove(); continue; }
      if (has) continue;
      const b = el('button', { type: 'button', class: 'ck-pin', title: '포스트잇으로 떼기', 'aria-label': '포스트잇으로 떼기' });
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); CK.pinPost(a); });
      a.append(b);
    }
  };

  /* 멘션 모으기: 멘션 화면이 떠 있는 탭이 읽어서 저장하고, 보고 있는 탭이 알린다 */
  let since = Date.now(), reading = false;
  CK.readMentions = async () => {
    if (reading || !CK.S.mention || location.pathname !== '/notifications/mentions') return;
    const now = [...document.querySelectorAll('article[data-testid="tweet"]')].map(a => {
      const path = CK.postPath(a), id = path.split('/')[3]; if (!id) return;
      const n = $('[data-testid="User-Name"] a', a), av = $('[data-testid="Tweet-User-Avatar"] img', a);
      return { id, path, name: n ? n.textContent.slice(0, 40) : '', text: ($('[data-testid="tweetText"]', a)?.innerText || '사진을 보냈어요.').slice(0, 200), av: av?.src.startsWith('https://pbs.twimg.com/') ? av.src : '' };
    }).filter(Boolean);
    if (!now.length) return;
    reading = true;
    const box = await CK.local.get('mentions', null), known = new Set((box?.list || []).map(m => m.id));
    // 처음 켤 때 있던 멘션은 조용히 담고, 지난 목록에서 가장 새것보다 뒤에 온 것만 새 멘션으로 친다.
    const newest = (box?.list || []).reduce((m, x) => BigInt(x.id) > m ? BigInt(x.id) : m, 0n);
    const add = now.filter(m => !known.has(m.id)).map(m => ({ ...m, at: box && BigInt(m.id) > newest ? Date.now() : 0 }));
    if (add.length || !box) await CK.local.set('mentions', { list: [...add, ...(box?.list || [])].sort((a, b) => BigInt(a.id) < BigInt(b.id) ? 1 : -1).slice(0, 40) });
    reading = false;
  };
  const open = m => CK.mini(m.path, { w: 480 });
  CK.local.watch('mentions', v => {
    const fresh = (v?.list || []).filter(m => m.at > since); since = Date.now();
    if (document.hidden || !CK.S.mention) return;
    fresh.slice(0, 3).reverse().forEach(m => {
      CK.toast({ title: `${m.name}님의 멘션`, body: m.text, img: m.av, onclick: () => open(m), ms: 9000 });
      dispatchEvent(new CustomEvent('ck-mention', { detail: { name: m.name } }));
    });
  });
  CK.register('mentions', {
    name: '멘션함', w: 300, h: 380, minW: 220, minH: 110,
    make(body, ctx) {
      const draw = async () => {
        const list = (await CK.local.get('mentions', { list: [] })).list;
        body.replaceChildren(...(!CK.S.mention
          ? [el('p', { class: 'hint' }, '멘션 받기가 꺼져 있어요. 켜면 멘션 화면이 고정 탭으로 하나 열리고, 새 멘션만 골라 알려 드려요.'), el('button', { type: 'button', class: 'btn', onclick: () => CK.set('mention', true) }, '멘션 받기 켜기')]
          : list.length ? list.map(m => el('button', { type: 'button', class: 'mn', onclick: () => open(m) }, m.av && el('img', { src: m.av, alt: '' }), el('span', {}, el('b', {}, m.name), m.text)))
            : [el('p', { class: 'hint' }, '아직 모은 멘션이 없어요. 2분마다 확인해요.')]));
        requestAnimationFrame(() => ctx.fit(380));
      };
      let alive = true, on = CK.S.mention;
      const off = CK.on(() => { if (CK.S.mention !== on) { on = CK.S.mention; draw(); } });
      CK.local.watch('mentions', () => alive && draw());
      draw();
      return () => { alive = false; off(); };
    }
  });

  CK.css(`
  .hint{margin:10px 0;font-size:13px;color:var(--ck-muted)}
  .wn-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .wn-row{display:flex;gap:8px;margin:12px 0}.wn-row .btn{flex:none}.wn-tile{width:100%}
 .fr{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:10px 6px}
  .fr-b{display:grid;justify-items:center;gap:4px;padding:4px 0;border:0;background:none;min-width:0;border-radius:12px}
  .fr-b :is(img,i){width:44px;height:44px;border-radius:50%}.fr-b i{display:grid;place-items:center;background:var(--ck-well);font-style:normal;font-weight:800;color:var(--ck-ink)}
  .fr-b span{max-width:100%;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .fr-b:hover span{text-decoration:underline}.fr-b:hover :is(img,i){scale:1.08}.fr-b :is(img,i){transition:scale .15s}
  .fr-hint{padding-top:10px;border-top:1px solid var(--ck-line)}.fr-hint>b{display:block;margin-bottom:8px;font-size:13px}
  .nt{position:absolute;inset:0;overflow:auto;padding:16px 16px 14px;background:var(--n);color:var(--ck-text);box-shadow:0 1px 2px rgba(20,18,28,.2),0 14px 16px -12px rgba(20,18,28,.5);scrollbar-width:thin}
  .nt-by{font-weight:700;color:inherit;text-decoration:none}.nt-by:hover{text-decoration:underline}
  .nt p{margin:6px 0 10px;white-space:pre-wrap;overflow-wrap:anywhere}
  .nt img{display:block;width:100%;border-radius:2px;user-select:none}
  .mn{display:flex;gap:10px;width:100%;padding:10px 0;border:0;border-bottom:1px solid var(--ck-line);background:none;text-align:left}
  .mn:last-child{border-bottom:0}.mn img{flex:none;width:34px;height:34px;border-radius:50%}
  .mn b{display:block}.mn span{min-width:0;overflow-wrap:anywhere;font-size:13.5px}
  `);
})();
