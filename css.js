// 내 디자인: 쉬운 이름(.window, .post ...)으로 쓴 CSS 를 실제 자리로 옮겨 입힌다.
// 붙여 넣은 CSS 는 남이나 AI 가 만든 것일 수 있어, 아는 이름만 통과시키고 바깥 주소는 지운다.
(() => {
  const BTN = ':is([data-testid="SideNav_NewTweet_Button"], [data-testid="tweetButton"], [data-testid="tweetButtonInline"], [data-testid$="-follow"])';
  const PAGE = {
    page: 'html', post: '[data-ck-card]', 'post-name': '[data-ck-card] [data-testid="User-Name"]', 'post-text': '[data-ck-card] [data-testid="tweetText"]', 'post-photo': '[data-ck-card] [data-testid="tweetPhoto"]',
    'post-photo-frame': '[data-ck-media]', quote: '[data-ck-quote]', poll: ':is([data-ck-poll], [data-testid="cardPoll"])', 'poll-option': '[data-testid="cardPoll"] [role="radio"]', loader: '[role="progressbar"]:not([data-testid]) svg',
    composer: '[data-ck-compose]', popup: '[data-ck-pop]', 'context-menu': '[role="menu"]', menu: '[data-ck-navroot]', 'menu-item': '[data-ck-navroot] > :is(a, button) > :is(div, span)', 'menu-item-on': '[data-ck-navroot] > a[data-ck-here] > :is(div, span)', search: 'form[role="search"] > div:first-child > div', button: BTN
  };
  const SHADOW = { window: '.w:not(.bare)', 'window-title': '.w:not(.bare) > .w-bar', 'window-body': '.w:not(.bare) > .w-body', toast: '.toast', button: '.w .btn', 'scroll-thumb': '.sb-thumb', 'scroll-line': '.sb-line' };
  const VARS = { page: '바탕', card: '글과 창의 바탕', well: '입력칸 바탕', ink: '강조 글자', fill: '단추 바탕', onfill: '단추 글자', text: '글자', muted: '흐린 글자', line: '선', round: '둥글기' };
  const HEAD = 'html[data-ck-css][data-ck-css][data-ck-css][data-ck-css][data-ck-css]', HOST = ':host([data-css][data-css][data-css])';

  const splitTop = (t, ch) => { const o = []; let d = 0, q = '', s = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') d++; else if (c === ')') d--; else if (c === ch && !d) { o.push(t.slice(s, i)); s = i + 1; } } o.push(t.slice(s)); return o.map(x => x.trim()).filter(Boolean); };
  // 선언 하나씩: 바깥 주소가 있으면 버리고, 내 그림 자리는 실제 그림으로 바꾼다
  function decls(text, pics, note) {
    return splitTop(text, ';').map(d => {
      let bad = false;
      const v = d.replace(/url\(\s*(["']?)(.*?)\1\s*\)/gi, (m, q, u) => {
        const my = /^my:([\w-]{1,40})$/i.exec(u); if (my) { note.slots.add(my[1]); return pics[my[1]] ? `url("${pics[my[1]]}")` : 'none'; }
        if (/^data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/i.test(u)) return `url("${u.replace(/"/g, '%22')}")`;
        bad = true; return '';
      });
      if (bad || /image-set\(|expression\(|@import/i.test(v)) { note.cut++; return ''; }
      return /!important$/i.test(v) ? v : v + ' !important';
    }).filter(Boolean).join(';');
  }
  function selector(sel, map, head, both) {
    if (/[[\]#\\]|(^|[^-\w.])(html|body)\b|:host|:root/i.test(sel)) return null;
    let hit = null, bad = false;
    const s = sel.replace(/\.([a-z][\w-]*)/gi, (m, n) => { if (!hit && map[n]) { hit = n; return map[n]; } bad = true; return m; });
    if (!hit || bad || !new RegExp('^\\.' + hit).test(sel)) return null;
    // 글쓰기 칸은 따로 정하지 않았으면 글과 같은 옷을 입는다
    if (both && hit === 'post' && !/[\s>+~]/.test(sel.trim())) return `${head} ${s.replace(PAGE.post, `:is(${PAGE.post}, ${PAGE.composer})`)}`;
    return hit === 'page' ? head + s.slice(4) : `${head} ${s}`;
  }
  CK.compileCss = (css, pics = {}) => {
    const note = { cut: 0, ok: 0, slots: new Set() }, page = [], shadow = [], both = !/\.composer\b/.test(String(css).replace(/\/\*[^]*?\*\//g, ''));
    let sheet; try { sheet = new CSSStyleSheet(); sheet.replaceSync(String(css).slice(0, 60000)); } catch { return { page: '', shadow: '', cut: 1, ok: 0, slots: [] }; }
    const walk = (rules, P, S) => {
      for (const r of rules) {
        if (r.type === CSSRule.STYLE_RULE) {
          const body = decls(r.style.cssText, pics, note);
          if (r.selectorText.trim() === '.theme') { // 색과 둥글기 한꺼번에
            const v = body.split(';').map(x => /^\s*--(\w+)\s*:\s*(.+)$/.exec(x)).filter(m => m && VARS[m[1]]).map(m => `--ck-${m[1]}:${m[2]}`).join(';');
            if (v) { P.push(`${HEAD}{${v}}`); S.push(`${HOST}{${v}}`); note.ok++; } else note.cut++; continue;
          }
          let used = false;
          for (const [map, out, head] of [[PAGE, P, HEAD], [SHADOW, S, HOST]]) { const list = splitTop(r.selectorText, ',').map(s => selector(s, map, head, both && map === PAGE)).filter(Boolean); if (list.length && body) { out.push(`${list.join(',')}{${body}}`); used = true; } }
          used ? note.ok++ : note.cut++;
        } else if (r.type === CSSRule.KEYFRAMES_RULE && /^[\w-]+$/.test(r.name)) {
          const k = [...r.cssRules].map(f => `${f.keyText}{${decls(f.style.cssText, pics, note).replace(/ !important/g, '')}}`).join(''); P.push(`@keyframes ${r.name}{${k}}`); S.push(`@keyframes ${r.name}{${k}}`); note.ok++;
        } else if (r.type === CSSRule.MEDIA_RULE) { const p = [], s = []; walk(r.cssRules, p, s); if (p.length) P.push(`@media ${r.conditionText}{${p.join('')}}`); if (s.length) S.push(`@media ${r.conditionText}{${s.join('')}}`); }
        else note.cut++;
      }
    };
    walk(sheet.cssRules, page, shadow);
    // 이어진 글은 한 장으로 보이게 사이의 선과 그림자를 걷고, 두꺼운 그림자가 다음 글에 닿지 않게 틈을 준다
    if (page.length) page.push(`${HEAD} [data-ck-card~="next"]{border-bottom-width:0 !important;border-bottom-left-radius:0 !important;border-bottom-right-radius:0 !important;box-shadow:none !important}${HEAD} [data-ck-card~="prev"]{border-top:1px solid var(--ck-line) !important;border-top-left-radius:0 !important;border-top-right-radius:0 !important}${HEAD} [data-ck-wrap]:not([data-ck-wrap~="next"]):not([data-ck-shut]){padding-bottom:calc(var(--ck-gap) + 8px) !important}${HEAD} [data-ck-compose]{margin-bottom:calc(var(--ck-gap) + 8px) !important}`);
    return { page: page.join('\n'), shadow: shadow.join('\n'), cut: note.cut, ok: note.ok, slots: [...note.slots] };
  };

  /* 저장: 만든 디자인 여러 벌과, 창마다 깔 그림 */
  let docs = [], arts = {};
  const pageEl = document.createElement('style'), shEl = CK.el('style'); CK.root.append(shEl);
  const saveDocs = () => CK.local.set('cssdocs', docs);
  let turn = 0, state = { ok: 0, cut: 0, slots: [] };
  async function wear() {
    const my = ++turn, d = docs.find(x => x.id === CK.S.css), off = CK.paused || CK.S.theme === 'off';
    let css = '', pics = {};
    for (const k of ['window', 'post', 'menu', 'popup']) {
      const a = arts[k]; if (!a?.img) continue;
      pics['art-' + k] = await CK.images.url(a.img); const dim = a.dim ?? 60;
      css += `.${k}{background-image:linear-gradient(color-mix(in srgb,var(--ck-card) ${dim}%,transparent) 0 100%),url("my:art-${k}");background-size:cover;background-position:center}`;
      
    }
    if (d) for (const [n, id] of Object.entries(d.imgs || {})) pics[n] = await CK.images.url(id);
    if (my !== turn) return;
    const own = d ? CK.compileCss(d.css, pics) : { page: '', shadow: '', ok: 0, cut: 0, slots: [] }, art = CK.compileCss(css, pics);
    state = own;
    if (!pageEl.isConnected) (document.head || document.documentElement).append(pageEl);
    const p = off ? '' : art.page + own.page, s = off ? '' : art.shadow + own.shadow;
    if (pageEl.textContent !== p) pageEl.textContent = p; if (shEl.textContent !== s) shEl.textContent = s;
    document.documentElement.toggleAttribute('data-ck-css', !!p); CK.host.toggleAttribute('data-css', !!s);
    CK.relabel?.();
  }
  let last = ''; CK.on(() => { const k = [CK.S.css, CK.S.theme === 'off', !!CK.paused].join(); if (k !== last) { last = k; wear(); } });
  const load = async () => { docs = await CK.local.get('cssdocs', []); arts = await CK.local.get('arts', {}); wear(); };
  CK.ready.then(() => { load(); CK.local.watch('cssdocs', v => { if (JSON.stringify(v) !== JSON.stringify(docs)) { docs = v || []; wear(); } }); CK.local.watch('arts', v => { if (JSON.stringify(v) !== JSON.stringify(arts)) { arts = v || {}; wear(); } }); });

  CK.design = {
    docs: () => docs, arts: () => arts, state: () => state, wear,
    get: id => docs.find(d => d.id === id),
    add(name, css) { const d = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name.slice(0, 30), css: css.slice(0, 60000), imgs: {} }; docs = [...docs, d]; saveDocs(); return d; },
    async put(id, p) { const d = docs.find(x => x.id === id); if (!d) return; Object.assign(d, p); saveDocs(); await wear(); return state; },
    del(id) { docs = docs.filter(d => d.id !== id); saveDocs(); if (CK.S.css === id) CK.set('css', ''); },
    back(d) { docs = [...docs, d]; saveDocs(); },
    async art(k, p) { arts = { ...arts, [k]: p ? { ...arts[k], ...p } : undefined }; if (!p) delete arts[k]; await CK.local.set('arts', arts); await wear(); },
    async restore(d, a) { if (Array.isArray(d)) { for (const x of d.slice(0, 40)) if (x && typeof x.css === 'string' && !docs.some(o => o.id === x.id)) docs.push({ id: /^c[a-z0-9]{4,20}$/.test(x.id) ? x.id : 'c' + Math.random().toString(36).slice(2, 10), name: String(x.name || '받은 디자인').slice(0, 30), css: x.css.slice(0, 60000), imgs: Object.fromEntries(Object.entries(x.imgs || {}).filter(([k, v]) => /^[\w-]{1,40}$/.test(k) && /^[\w-]{1,40}$/.test(v))) }); saveDocs(); }
      if (a && typeof a === 'object') { arts = Object.fromEntries(['window', 'post', 'menu', 'popup'].filter(k => /^[\w-]{1,40}$/.test(a[k]?.img || '')).map(k => [k, { img: a[k].img, dim: Math.min(100, Math.max(0, +a[k].dim || 0)) }])); await CK.local.set('arts', arts); } await wear(); }
  };

  CK.cssSamples = [
    ['편지지', `.theme { --page: #e9dfe6; --card: #fffdf9; --ink: #7a3550; --fill: #7a3550; --onfill: #ffffff; --round: 6px; }
.post, .popup { background: repeating-linear-gradient(#fffdf9 0 29px, #e6cfd8 29px 30px); border: 1px solid #d9b8c5; box-shadow: 0 5px 0 -1px #f4e7ec, 0 6px 0 -1px #d9b8c5; }
.window { background: #fffdf9; border: 1px solid #d9b8c5; }
.window-title { background: #7a3550; color: #ffffff; margin: 6px 6px 8px; border-radius: 4px; }
.menu-item:hover { background: #f3d9e3; }`],
    ['장난감 블록', `.theme { --page: #dfeaf0; --card: #ffffff; --ink: #1f4f8f; --fill: #ffce3a; --onfill: #2a2100; --round: 10px; }
.post, .composer, .window, .popup { border: 2px solid #1f4f8f; box-shadow: 0 4px 0 #1f4f8f; }
.window-title { background: radial-gradient(circle, #ff8a7a 0 5px, transparent 6px) 100% 50% / 18px 18px repeat-y, #ff6b57; color: #2b0a05; }
.button { border: 2px solid #1f4f8f; box-shadow: 0 3px 0 #1f4f8f; }
.button:active { transform: translateY(2px); box-shadow: 0 1px 0 #1f4f8f; }`],
    ['얇은 종이', `.theme { --page: #eceeef; --card: #fbfbf9; --ink: #37464f; --fill: #37464f; --onfill: #ffffff; --round: 3px; }
.post, .composer, .window { border: 1px solid #d5d9da; border-bottom-color: #b9c0c2; box-shadow: none; }
.window-title { border-bottom: 1px solid #d5d9da; margin-bottom: 8px; }
.menu-item-on { background: #dde2e3; }`],
    ['내 그림 창', `/* url("my:1") 자리에 아래에서 고른 그림이 들어가요 */
.window { background: url("my:1") center / cover; border: 4px solid #ffffff; box-shadow: 0 0 0 2px #6f5fa8; }
.window-title { background: rgba(255, 255, 255, .92); }
.window-body { background: rgba(255, 255, 255, .86); margin: 8px; border-radius: 10px; }`]
  ];

  CK.cssGuide = idea => `너는 CSS 디자이너야. X(트위터)를 꾸미는 크롬 확장 "촉감"에 붙여 넣을 CSS를 만들어 줘.

[만들고 싶은 컨셉]
${idea.trim() || '(여기에 원하는 분위기, 색, 소재를 적어 주세요. 예: 비 오는 날 유리창, 연보라와 회색, 물방울)'}

[꼭 지킬 것]
1. 답은 CSS 코드 블록 하나만. 설명은 코드 밖에 두 줄 이내로.
2. 아래 이름만 선택자로 쓸 수 있어. 다른 클래스, #아이디, [속성], html, body, :root는 모두 지워져.
3. 선택자는 반드시 아래 이름으로 시작해. 뒤에 :hover, :active, ::before, ::after, 태그(img, b)는 붙여도 돼. 예: .post:hover, .window::before
4. 바깥 주소(url("https://...")), @import, @font-face는 쓰지 마. 그림이 필요하면 url("my:1"), url("my:2")라고 써. 내가 직접 그림을 골라 넣을게. SVG는 url("data:image/svg+xml,...")로 직접 그려도 돼.
5. !important는 붙이지 마. 자동으로 붙어.

[쓸 수 있는 이름]
.theme : 색을 한 번에 정하는 곳. 아래 변수만 써.
${Object.entries(VARS).map(([k, v]) => `  --${k} : ${v}`).join('\n')}
.page : 화면 바탕
.post : 글 카드 / .post-name : 이름 줄 / .post-text : 본문 / .post-photo : 사진
.post-photo-frame : 사진 테두리 / .quote : 인용한 글 / .poll : 투표 상자 / .poll-option : 투표 고르는 칸
.loader : 불러오는 그림
.composer : 맨 위 글쓰기 칸(안 쓰면 .post와 같은 모양) / .popup : 글쓰기 창, 알림 창 / .context-menu : 점 세 개 메뉴
.menu : 왼쪽 메뉴 전체 / .menu-item : 메뉴 한 칸 / .menu-item-on : 지금 보고 있는 메뉴
.window : 위젯 창 / .window-title : 창 제목 줄(높이 36px, 오른쪽에 작은 단추 3개) / .window-body : 창 안쪽
.button : 게시, 팔로우 단추 / .search : 검색칸 / .toast : 알림
.scroll-thumb : 스크롤바 손잡이 / .scroll-line : 스크롤바 줄

[읽기 편하게]
- 글자와 바탕의 명암 대비는 4.5 : 1 이상. 본문 뒤에 진한 무늬를 깔지 마.
- .post와 .window에 position, display, width, height, overflow, margin은 쓰지 마. 글 배치가 깨져.
- ::before, ::after 장식에는 pointer-events: none을 넣어서 단추가 눌리게 해.
- 움직임은 transform과 opacity만, 0.3초 안팎으로 짧게. 계속 도는 움직임은 한 곳까지만.
- 테두리는 8px 이하, 그림자는 두 겹 이하.
- 컨셉의 실제 물건(종이, 유리, 천, 화면)에서 색과 모양을 가져와. 보라색 그라데이션, 네온 빛처럼 흔한 장식은 피해.

[형식 예시]
.theme { --page: #e9dfe6; --card: #fffdf9; --text: #2b1a22; --muted: #6b4a57; --ink: #7a3550; --fill: #7a3550; --onfill: #ffffff; --round: 6px; }
.post { border: 1px solid #d9b8c5; }
.window-title { background: #7a3550; color: #ffffff; }
.menu-item:hover { background: #f3d9e3; }

먼저 .theme으로 색을 정하고, .post, .window, .window-title, .popup, .menu-item, .button 순서로 빠짐없이 만들어 줘. 장식은 한두 곳에만 힘을 주고 나머지는 조용하게 둬. 글과 그림이 주인공이야.`;
})();
