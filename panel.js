// 꾸미기 창과 오른쪽 단추
(() => {
  const { el } = CK;
  const opt = (label, node) => el('label', { class: 'row' }, el('span', {}, label), node);
  let pane, tab = 'concept', body, dock;

  const sw = k => { const i = el('input', { type: 'checkbox', class: 'sw', onchange: () => CK.set(k, i.checked) }); i.checked = !!CK.S[k]; return i; };
  const toggle = (k, label, hint) => el('label', { class: 'row' }, el('span', {}, label, hint && el('small', {}, hint)), sw(k));
  const slide = (k, label, min, max) => { const i = el('input', { type: 'range', min: String(min), max: String(max), 'aria-label': label, oninput: () => CK.set(k, +i.value) }); i.value = CK.S[k]; return opt(label, i); };
  const group = (title, ...kids) => el('section', { class: 'grp' }, title && el('h3', {}, title), ...kids);
  const pick = (list, cur, on, cls = '') => el('div', { class: 'chips ' + cls }, list.map(([v, label, vis]) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(v === cur), onclick: () => { on(v); draw(); } }, vis, el('span', {}, label))));

  // 접는 묶음: 지금 고른 것만 보이고, 누르면 펼쳐진다. 한 번에 하나만 열린다.
  let openFold = '';
  const fold = (key, title, now, make) => el('section', { class: 'fold' }, el('button', { type: 'button', class: 'fold-h', 'aria-expanded': String(openFold === key), onclick: () => { openFold = openFold === key ? '' : key; draw(); } }, el('span', {}, title), el('b', {}, now)), openFold === key && el('div', { class: 'fold-b' }, make()));
  const nameIn = (list, v) => { const x = list.find(a => (a.id ?? a[0]) === v); return x ? x.name || x[1] : '없음'; };

  // 견본 조각: 그 테마의 실제 값으로 그린 작은 화면
  function sample(s) {
    const full = { ...CK.S, ...s }, box = el('i', { class: 'smp' }), card = el('i', { class: 'smp-c smp-' + full.theme });
    Chokgam.apply(box, { ...full, theme: full.theme === 'off' ? 'flat' : full.theme }, CK.dark);
    const p = CK.patternCss(full.pattern, { ...full, patSize: 55 });
    box.style.background = p ? `var(--ck-page) ${p.image} 0 0/${p.size}` : 'var(--ck-page)';
    const like = full.icons && full.icons.like;
    card.append(CK.shapeEl(like && CK.shapes[like] ? like : 'heart', 15));
    box.append(card);
    return box;
  }
  const THEMES = [['flat', '플랫'], ['clay', '클레이'], ['neu', '뉴모'], ['glass', '유리'], ['postit', '포스트잇'], ['crayon', '크레용'], ['scrap', '다꾸'], ['comic', '만화'], ['retro', '옛날 창'], ['pixel', '도트'], ['polaroid', '폴라로이드'], ['ticket', '티켓'], ['felt', '펠트'], ['news', '신문'], ['bubble', '말풍선'], ['blueprint', '설계도'], ['lace', '레이스'], ['aero', '유리창'], ['brutal', '브루탈'], ['candy', '사탕'], ['off', '원래 X']];
  const TINTS = [['#8b7bc0', '연보라'], ['#6b6d75', '먹색'], ['#c4627f', '장미'], ['#dd6d92', '딸기'], ['#d07a35', '귤'], ['#c9a13b', '꿀'], ['#5d9468', '풀잎'], ['#3d8fa8', '바다'], ['#4a8fb5', '물빛'], ['#5a68b8', '밤하늘'], ['#a33b4a', '와인'], ['#a8744f', '밀크티'], ['#7a8c3f', '올리브'], ['#2f7d6b', '에메랄드'], ['#9ab8d6', '아기 하늘'], ['#e39ab3', '벚꽃'], ['#6d4b8f', '포도'], ['#b04fa0', '자수정'], ['#e0563f', '토마토'], ['#33363d', '숯']];

  const KIND = { 전체: null, 깔끔: ['flat', 'neu', 'glass', 'clay', 'aero'], 종이: ['postit', 'scrap', 'polaroid', 'ticket', 'news', 'blueprint'], 손맛: ['crayon', 'felt', 'lace', 'candy', 'bubble'], 강렬: ['comic', 'retro', 'pixel', 'brutal'] };
  let kind = '전체';
  const shown = () => Object.entries(CK.concepts).filter(([, c]) => !KIND[kind] || KIND[kind].includes(c.set.theme));
  const TABS = {
    concept: ['컨셉', () => [
      el('div', { class: 'filt' }, Object.keys(KIND).map(k => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(kind === k), onclick: () => { kind = k; draw(); } }, k)), el('button', { type: 'button', class: 'chip', onclick: () => { const a = shown(); CK.useConcept(a[Math.floor(Math.random() * a.length)][0]); draw(); } }, '아무거나')),
      group('', el('div', { class: 'grid3' }, shown().map(([id, c]) => el('button', { type: 'button', class: 'tile', onclick: () => { CK.useConcept(id); draw(); } }, sample(c.set), el('span', {}, c.name))))),
      group('내 컨셉', mine.length > 0 && el('div', { class: 'grid3' }, mine.map((c, i) => el('div', {}, el('button', { type: 'button', class: 'tile', style: { width: '100%' }, onclick: () => { CK.useConcept('', c); draw(); } }, sample(c.set), el('span', {}, c.name)), el('button', { type: 'button', class: 'pick-del', 'aria-label': c.name + ' 지우기', onclick: async () => { mine = mine.filter((_, n) => n !== i); await CK.local.set('mine', mine); draw(); } }, '지우기')))),
        (() => { const i = el('input', { class: 'field', placeholder: '이름 짓기', maxlength: '20', 'aria-label': '내 컨셉 이름' }); const save = async () => { mine = [...mine, { name: i.value.trim() || '내 컨셉 ' + (mine.length + 1), set: CK.lookOf() }]; await CK.local.set('mine', mine); draw(); }; i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) save(); }); return el('div', { class: 'wn-row' }, i, el('button', { type: 'button', class: 'btn', onclick: save }, '지금 모습 저장')); })())]],
    look: ['재질', () => [
      group('재질', el('div', { class: 'grid4' }, THEMES.map(([id, n]) => el('button', { type: 'button', class: 'tile', 'aria-pressed': String(CK.S.theme === id), onclick: () => { CK.set('theme', id); draw(); } }, sample({ theme: id, pattern: 'none' }), el('span', {}, n))))),
      group('색', el('div', { class: 'tints' }, TINTS.map(([v, n]) => el('button', { type: 'button', title: n, 'aria-label': n, 'aria-pressed': String(CK.S.tint === v), style: { background: v }, onclick: () => { CK.set('tint', v); draw(); } })), (() => { const i = el('input', { type: 'color', value: CK.S.tint, 'aria-label': '색 직접 고르기', title: '직접 고르기', oninput: () => CK.set('tint', i.value), onchange: () => draw() }); return i; })())),
      group('', slide('round', '둥글기', 0, 32), slide('depth', '입체감', 20, 100), slide('gap', '글 간격', 2, 36)),
      group('글씨', el('div', { class: 'fonts' }, [{ id: '', name: '원래대로' }, ...CK.fonts.list()].map(f => el('div', { class: 'font' },
        el('button', { type: 'button', class: 'font-b', 'aria-pressed': String(CK.S.font === f.id), style: { 'font-family': f.id ? `"${CK.FONTS[f.id]}", system-ui` : 'system-ui' }, onclick: () => { CK.set('font', f.id); draw(); } }, f.name, el('small', {}, '가나다 abc 123')),
        f.own && el('button', { type: 'button', class: 'txt', 'aria-label': f.name + ' 내려받기', onclick: () => CK.fonts.save(f.id) }, '받기'),
        f.own && el('button', { type: 'button', class: 'txt', 'aria-label': f.name + ' 지우기', onclick: async () => { await CK.fonts.remove(f.id); draw(); } }, '지우기'),
        f.page && el('a', { class: 'txt', href: f.page, target: '_blank', rel: 'noopener', 'aria-label': f.name + ' 공식 페이지에서 받기' }, '받기')))),
        (() => { const i = el('input', { type: 'file', accept: '.ttf,.otf,.woff,.woff2', hidden: true, multiple: true, onchange: async () => { for (const f of i.files) { try { const id = await CK.fonts.add(f); CK.set('font', id); } catch (e) { CK.toast({ title: e.message }); } } draw(); } });
          return el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => i.click() }, '내 글꼴 올리기'), el('a', { class: 'btn soft', href: 'https://noonnu.cc', target: '_blank', rel: 'noopener' }, '무료 글꼴 찾기'), i); })())]],
    back: ['배경', () => [
      group('무늬', el('div', { class: 'grid4' }, Object.entries(CK.patterns).map(([id, [n]]) => el('button', { type: 'button', class: 'tile', 'aria-pressed': String(CK.S.pattern === id), onclick: () => { CK.set('pattern', id); draw(); } }, sample({ pattern: id, theme: CK.S.theme === 'off' ? 'flat' : CK.S.theme }), el('span', {}, n))))),
      group('', slide('patSize', '무늬 크기', 40, 260), slide('patStrong', '무늬 진하기', 10, 100)),
      group('내 그림 깔기', el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: async () => { const id = await CK.pickImage(); if (id) { CK.set('bgImage', id); draw(); } } }, CK.S.bgImage ? '다른 그림으로' : '그림 고르기'), CK.S.bgImage && el('button', { type: 'button', class: 'btn soft', onclick: () => { CK.set('bgImage', ''); draw(); } }, '빼기')),
        CK.S.bgImage && slide('bgDim', '흐리게 덮기', 0, 90), CK.S.bgImage && slide('bgBlur', '뿌옇게', 0, 30)),
      CK.board && group('그림판', el('p', { class: 'hint' }, '배경이나 화면 위에 그림을 마음대로 놓고, 크레용으로 그리고, 도장도 찍을 수 있어요.'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => { close(); CK.board.open(); } }, '그림판 열기')), toggle('boardOn', '꾸민 것 보이기'))]],
    motion: ['모션', () => {
      const M = CK.motions || {}, one = (k, key, t) => M[key] && fold(k, t, nameIn(M[key], CK.S[k]), () => pick(M[key].map(a => [a.id, a.name]), CK.S[k], v => { CK.set(k, v); setTimeout(() => { const e = body.querySelector('.stage>i'); e && CK.previewMotion(key, v, e); }, 30); }));
      return [el('div', { class: 'stage', 'aria-hidden': 'true' }, sample({}).firstChild), 
        fold('navHover', '왼쪽 메뉴에 올릴 때', nameIn(CK.navHovers, CK.S.navHover), () => pick(CK.navHovers, CK.S.navHover, v => CK.set('navHover', v))), fold('iconHover', '마음, 재게시 아이콘에 올릴 때', nameIn(CK.miniHovers, CK.S.iconHover), () => pick(CK.miniHovers, CK.S.iconHover, v => { CK.set('iconHover', v); setTimeout(() => CK.playAnim(body.querySelector('.stage i i'), v), 30); })), fold('avHover', '프로필 사진에 올릴 때', nameIn(CK.miniHovers, CK.S.avHover), () => pick(CK.miniHovers, CK.S.avHover, v => { CK.set('avHover', v); setTimeout(() => CK.playAnim(body.querySelector('.stage>i'), v), 30); })),
        one('enterAnim', 'enter', '글이 나타날 때'), one('hoverAnim', 'hover', '글에 마우스를 올릴 때'), one('btnAnim', 'btn', '단추를 누를 때'), one('pageAnim', 'page', '화면이 바뀔 때'), one('widgetAnim', 'widget', '위젯이 열릴 때'), one('bgMove', 'bg', '배경 무늬 흐르기'), slide('animSpeed', '전체 빠르기', 40, 200)];
    }],
    icon: ['아이콘', () => [
      group('왼쪽 메뉴', pick(CK.navStyles, CK.S.navStyle, v => CK.set('navStyle', v)), toggle('navBurger', '메뉴 서랍 단추', '햄버거 단추를 눌러 꺼내 둘 메뉴만 골라요. 숨긴 메뉴가 있으면 단추는 늘 보여요.'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn soft', onclick: () => { close(); CK.openNavSheet(); } }, '꺼낼 메뉴 고르기'))),
      group('프로필 사진 모양', el('div', { class: 'shapes' }, el('button', { type: 'button', class: 'wide', 'aria-pressed': String(!CK.S.avatar), onclick: () => { CK.set('avatar', ''); draw(); } }, '동그라미'), Object.entries(CK.avatars).map(([id, a]) => el('button', { type: 'button', title: a[0], 'aria-label': a[0], 'aria-pressed': String(CK.S.avatar === id), onclick: () => { CK.set('avatar', id); draw(); } }, el('i', { style: { display: 'block', width: '26px', height: '26px', background: 'currentColor', '-webkit-mask': CK.avatarUrl(id) + ' center/contain no-repeat' } }))))),
      el('p', { class: 'hint' }, '바꿀 자리를 누르고 모양을 고르세요. 내 그림도 쓸 수 있어요.'),
      ...[...Object.entries(CK.iconSlots).map(([k, v]) => [k, v[0]]), ['logo', '로고'], ['loader', '불러오는 중'], ['cursor', '마우스 커서']].map(([k, n]) => iconRow(k, n)),
      group('', el('button', { type: 'button', class: 'btn soft', onclick: () => { CK.set({ icons: {}, logo: '', loader: '', cursor: '', avatar: '' }); draw(); } }, '모두 원래대로'))]],
    widget: ['위젯', () => [
      group('', pick([[false, '화면에 띄우기'], [true, '옆칸에 넣기']], into, v => { into = v; })),
      group('', el('div', { class: 'grid2' }, Object.entries(CK.types).filter(([id]) => id !== 'note').map(([id, d]) => el('button', { type: 'button', class: 'btn soft', onclick: () => { CK.addWidget(id, {}, { dock: into && !CK.rack.hidden }); draw(); } }, d.name)))),
      el('p', { class: 'hint' }, `지금 ${CK.widgets().length}개 켜져 있어요. 같은 위젯을 여러 개 놓아도 됩니다.`),
      group('', el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn soft', onclick: () => CK.toggleWidgets() }, '잠깐 숨기기, 보이기'), CK.widgets().length > 0 && el('button', { type: 'button', class: 'btn soft', onclick: clearAll }, '모두 치우기')))]],
    fx: ['효과', () => {
      const shapes = () => [['off', '끄기'], ...(CK.fxShapes || []).map(s => [s.id, s.name, s.id !== 'image' && CK.fxIcon && CK.fxIcon(s.id, 18)])];
      const one = (k, t) => fold(k, t, nameIn(shapes(), CK.S[k]), () => pick(shapes(), CK.S[k], async v => { if (v === 'image' && !CK.S.fxImage) { const id = await CK.pickImage(); if (!id) return; CK.set('fxImage', id); } CK.set(k, v); draw(); }, 'icons'));
      const anim = (k, t) => fold(k, t, nameIn(CK.anims, CK.S[k]), () => pick(CK.anims.map(a => [a.id, a.name]), CK.S[k], v => { CK.set(k, v); setTimeout(() => trial(k)); }));
      return [tryBox(), anim('likeAnim', '마음 움직임'), one('fxLike', '마음에서 터지는 모양'), toggle('fxRing', '동그란 물결도 퍼지기'), slide('animSpeed', '움직임 빠르기', 40, 200), slide('fxCount', '터지는 개수', 3, 60), slide('fxSize', '조각 크기', 40, 250), slide('fxSpread', '퍼지는 힘', 30, 250),
        anim('rtAnim', '재게시 움직임'), one('fxRt', '재게시에서 터지는 모양'), anim('bmAnim', '북마크 움직임'), anim('replyAnim', '답글 움직임'), one('fxClick', '아무 데나 누를 때'), one('fxTrail', '마우스 따라오기'), one('fxFall', '화면에 내리기'), slide('fxFallAmount', '내리는 양', 5, 100),
        toggle('fxPost', '글 올리면 종이비행기'),
        el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn soft', onclick: async () => { const id = await CK.pickImage(); if (id) { CK.set('fxImage', id); draw(); } } }, '효과에 쓸 내 그림 고르기'))];
    }],
    tool: ['기능', () => [
      group('올릴 때', toggle('ai', '그림 올리면 AI 표기 켜기', 'GIF 검색으로 붙인 것은 빼고 켭니다.')),
      group('사람', toggle('preview', '이름 우클릭으로 계정 창 열기', 'Shift를 누르고 우클릭하면 원래 메뉴가 나와요.'), toggle('mention', '멘션만 골라 알림 받기', '멘션 화면이 고정 탭으로 하나 열려요. 그래서 X의 알림 숫자가 먼저 지워질 수 있어요.'), toggle('pin', '글에 떼기 단추 달기', '글을 포스트잇으로 떼어 화면에 붙여요.')),
      group('읽기', toggle('readable', '글자 또렷하게', '흐린 글자를 진하게, 무늬와 비침을 옅게 해요.')),
      group('옆칸', toggle('side', '오른쪽 칸을 내 서랍으로', '위젯을 끌어다 넣고 순서도 바꿀 수 있어요. 끄면 X의 칸이 돌아와요.')),
      group('숨기기', toggle('hideTrends', '실시간 트렌드'), toggle('hideFollow', '팔로우 추천'), toggle('hideFloat', '떠 있는 Grok, 채팅'), toggle('hidePremium', '구독 메뉴')),
      group('', toggle('dock', '오른쪽 단추 보이기', '숨기면 브라우저 위쪽 확장 아이콘으로 엽니다.'))]],
    keep: ['보관', () => {
      const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = file.files[0]; file.value = ''; if (!f) return; try { await CK.importFile(f); loadMine(); } catch (e) { CK.toast({ title: e.message }); } } });
      return [
        group('내보내기', el('p', { class: 'hint' }, '전체에는 설정, 위젯, 메모, 그림판, 올린 그림이 모두 들어가요. 남에게 줄 때는 모습만 내보내세요.'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => CK.exportFile(true) }, '전체 내보내기'), el('button', { type: 'button', class: 'btn soft', onclick: () => CK.exportFile(false) }, '모습만 내보내기'))),
        group('불러오기', el('p', { class: 'hint' }, '전체 파일을 불러오면 지금 위젯과 그림판이 파일 내용으로 바뀌어요. 바로 되돌릴 수 있어요.'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => file.click() }, '파일 불러오기'), file)),
        group('처음으로', el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn soft', onclick: () => { CK.resetAll(); draw(); } }, '설정 처음으로')))];
    }]
  };
  // 눌러 보는 자리: 실제 단추와 똑같이 움직인다
  const SLOT = { likeAnim: 'like', rtAnim: 'retweet', bmAnim: 'bookmark', replyAnim: 'reply' }, DEF = { reply: 'bubble', retweet: 'ribbon', like: 'heart', bookmark: 'star' };
  function trial(k) {
    const b = body && body.querySelector(`.try [data-k="${k}"]`); if (!b) return;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (k === 'likeAnim') { CK.ring(x, y); CK.S.fxLike !== 'off' && CK.fx?.burst(x, y, CK.S.fxLike, CK.S.fxCount); }
    if (k === 'rtAnim' && CK.S.fxRt !== 'off') CK.fx?.burst(x, y, CK.S.fxRt, CK.S.fxCount);
    CK.playAnim(b.firstElementChild, CK.S[k]);
  }
  const tryBox = () => el('div', { class: 'try' }, el('span', {}, '눌러 보세요'), ['replyAnim', 'rtAnim', 'likeAnim', 'bmAnim'].map(k => {
    const s = SLOT[k], v = CK.S.icons?.[s] || '', ic = CK.shapeEl(CK.shapes[v] ? v : DEF[s], 24);
    if (v.startsWith('img:')) CK.images.url(v.slice(4)).then(u => { ic.style.cssText = `display:block;width:24px;height:24px;background:url("${u}") center/contain no-repeat`; });
    return el('button', { type: 'button', 'data-k': k, 'aria-label': CK.iconSlots[s][0] + ' 눌러 보기', onclick: () => trial(k) }, ic);
  }));
  let mine = [];
  const loadMine = () => CK.local.get('mine', []).then(v => { mine = v; draw(); });
  function clearAll() {
    const keep = CK.widgets().map(w => ({ ...w }));
    keep.forEach(w => CK.removeWidget(w.id)); draw();
    CK.toast({ title: '위젯을 모두 치웠어요.', action: '되돌리기', onaction: () => { keep.forEach(w => CK.addWidget(w.type, w.data, w)); draw(); } });
  }
  let openIcon = '', into = true;
  function iconRow(k, n) {
    const solo = ['logo', 'loader', 'cursor'].includes(k), cur = solo ? CK.S[k] : (CK.S.icons || {})[k] || '';
    const put = v => { solo ? CK.set(k, v) : CK.set('icons', { ...CK.S.icons, [k]: v }); draw(); };
    const now = el('i', { class: 'now' });
    if (cur.startsWith('img:')) CK.images.url(cur.slice(4)).then(u => { now.style.background = `url("${u}") center/contain no-repeat`; });
    else if (cur) now.append(CK.shapeEl(cur, 20)); else now.textContent = '기본';
    return el('div', { class: 'ico' },
      el('button', { type: 'button', class: 'ico-h', 'aria-expanded': String(openIcon === k), onclick: () => { openIcon = openIcon === k ? '' : k; draw(); } }, el('span', {}, n), now),
      openIcon === k && el('div', { class: 'shapes' },
        el('button', { type: 'button', class: 'wide', 'aria-pressed': String(!cur), onclick: () => put('') }, '기본'),
        k !== 'loader' && k !== 'cursor' && el('button', { type: 'button', class: 'wide', 'aria-pressed': String(cur.startsWith('img:')), onclick: async () => { const id = await CK.pickImage(); if (id) put('img:' + id); } }, '내 그림'),
        Object.entries(CK.shapes).map(([id, s]) => el('button', { type: 'button', title: s[0], 'aria-label': s[0], 'aria-pressed': String(cur === id), onclick: () => put(id) }, CK.shapeEl(id, 22)))));
  }

  function draw() {
    if (!pane) return;
    const y = body.scrollTop, f = CK.root.activeElement, i = f && body.contains(f) ? [...body.querySelectorAll('button,input')].indexOf(f) : -1;
    body.replaceChildren(...TABS[tab][1]().flat().filter(Boolean));
    body.scrollTop = y;
    if (i >= 0) body.querySelectorAll('button,input')[i]?.focus({ preventScroll: true });
    pane.querySelectorAll('[role=tab]').forEach(b => { const on = b.dataset.t === tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) { const t = b.parentElement; t.scrollLeft = b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2; } });
  }
  function open(t) {
    if (typeof t === 'string' && TABS[t]) { tab = t; if (pane) return draw(); }
    if (pane) return close();
    CK.mount();
    body = el('div', { class: 'p-body', role: 'tabpanel' });
    const tabs = el('div', { class: 'p-tabs', role: 'tablist' }, Object.entries(TABS).map(([k, v]) => el('button', { type: 'button', role: 'tab', 'data-t': k, onclick: () => { tab = k; body.scrollTop = 0; draw(); if (k === 'look') CK.fonts.warm().then(() => tab === 'look' && draw()); } }, v[0])));
    tabs.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
      const ks = Object.keys(TABS); tab = ks[(ks.indexOf(tab) + d + ks.length) % ks.length]; draw(); tabs.querySelector('[aria-selected=true]').focus();
    });
    pane = el('aside', { class: 'panel', role: 'dialog', 'aria-label': '꾸미기' },
      el('div', { class: 'p-top' }, el('b', {}, '꾸미기'), el('button', { type: 'button', class: 'txt', onclick: close }, '닫기')), tabs, body);
    pane.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    CK.layer.append(pane); draw(); loadMine(); tabs.querySelector('[aria-selected=true]').focus({ preventScroll: true });
  }
  function close() { if (pane) { pane.remove(); pane = null; dock && dock.querySelector('button:not(.more)').focus({ preventScroll: true }); } }
  CK.panel = { open, close };

  CK.drawDock = () => {
    if (!CK.S.dock) { dock && dock.remove(); dock = null; return; }
    CK.mount();
    if (!dock) {
      const ic = d => { const n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', 22); s.setAttribute('height', 22); p.setAttribute('d', d); for (const [k, v] of Object.entries({ fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(k, v); s.append(p); return s; };
      dock = el('nav', { class: 'dock', 'aria-label': '촉감' },
        el('button', { type: 'button', title: '꾸미기', 'aria-label': '꾸미기', onclick: open }, ic('M4 8.5l3-4.5h2.5a2.5 2.5 0 0 0 5 0H17l3 4.5-3.200 2V20H7.200v-9.5z')),
        el('button', { type: 'button', class: 'draw', title: '위젯 서랍', 'aria-label': '위젯 서랍', onclick: () => CK.toggleDrawer() }, ic('M4 5h16v14H4zM4 12h16M10 8.5h4M10 15.5h4')),
        CK.board && el('button', { type: 'button', title: '그림판', 'aria-label': '그림판', onclick: () => CK.board.open() }, ic('M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19zM14 6.5l3.5 3.5')),
        el('button', { type: 'button', class: 'ai', onclick: () => { CK.set('ai', !CK.S.ai); CK.toast({ title: CK.S.ai ? 'AI 표기를 자동으로 켤게요.' : 'AI 표기를 자동으로 켜지 않을게요.', ms: 2500 }); } }, 'AI'));
      dock.prepend(el('button', { type: 'button', class: 'more', title: '촉감 열기', 'aria-label': '촉감 열기', onclick: e => { const on = dock.classList.toggle('out'); e.currentTarget.setAttribute('aria-expanded', String(on)); } }, CK.shapeEl('cat', 24)));
      dock.addEventListener('click', e => { if (!e.target.closest('.more')) dock.classList.remove('out'); });
      CK.layer.append(dock);
    }
    dock.classList.toggle('narrow', CK.drawer != null);
    const dr = dock.querySelector('.draw'); dr.hidden = CK.drawer == null; dr.setAttribute('aria-expanded', String(CK.drawer === 'open'));
    const a = dock.querySelector('.ai'), t = 'AI 표기 자동으로 켜기, 지금 ' + (CK.S.ai ? '켜짐' : '꺼짐');
    a.setAttribute('aria-pressed', String(!!CK.S.ai)); a.title = t; a.setAttribute('aria-label', t);
  };

  CK.css(`
  .dock{position:absolute;right:26px;bottom:158px;display:grid;gap:4px;padding:5px;pointer-events:auto;background:var(--ck-card);border-radius:min(calc(var(--ck-round) + 4px),20px);box-shadow:var(--ck-float)}
  .dock button{width:44px;height:44px;display:grid;place-items:center;border:0;background:none;border-radius:min(var(--ck-round),15px);font-weight:800;color:var(--ck-text)}
  .dock button[hidden],.dock .more{display:none}
  :host([data-size=phone]) .dock{right:auto;left:10px;bottom:66px;padding:4px}
  :host([data-size=phone]) .dock .more,.dock.narrow .more{display:grid;order:9}:host([data-size=phone]) .dock:not(.out)>button:not(.more),.dock.narrow:not(.out)>button:not(.more){display:none}
  :host([data-size=phone]) .dock{transition:translate .2s}:host([data-size=phone][data-down]) .dock:not(.out){translate:-70px 0}
  :host([data-size=phone]) .panel{left:8px;right:8px;top:auto;bottom:8px;width:auto;height:min(76vh,680px)}
  :host([data-size=phone]) .p-tabs{overflow-x:auto;scrollbar-width:none}:host([data-size=phone]) .p-tabs button{flex:none;padding:11px 13px;font-size:15px}
  :host([data-size=phone]) .row input[type=range]{width:52%}
  @media (hover:none){.chip{padding:10px 14px}.shapes button{height:46px}.tints button{width:38px;height:38px}}
  .dock button:hover{background:var(--ck-well)}
  .dock .ai{color:var(--ck-muted);text-decoration:line-through;text-decoration-thickness:2px}
  .dock .ai[aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink);text-decoration:none}
  .panel{position:absolute;right:16px;top:16px;bottom:16px;width:min(392px,calc(100vw - 32px));display:flex;flex-direction:column;pointer-events:auto;background:var(--ck-page);border-radius:min(var(--ck-round),24px);box-shadow:var(--ck-float);z-index:90000;overflow:hidden}
  .p-top{display:flex;align-items:center;justify-content:space-between;padding:14px 12px 6px 20px;font-size:17px}.p-top .txt{font-size:14px}
  .p-tabs{display:flex;padding:0 10px;border-bottom:1px solid var(--ck-line)}
  .p-tabs button{flex:1;padding:9px 0;font-size:13px;border:0;background:none;border-bottom:3px solid transparent;color:var(--ck-muted);white-space:nowrap}
  .p-tabs [aria-selected=true]{color:var(--ck-text);font-weight:800;border-color:var(--ck-ink)}
  .p-tabs button:focus-visible{outline-offset:-3px}
  .p-body{flex:1;overflow:auto;padding:16px 20px 24px;scrollbar-width:thin;scrollbar-color:var(--ck-line) transparent}
  .grp{margin:0 0 22px}h3{margin:0 0 10px;font-size:14px;font-weight:700}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 12px}.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px 10px}
  .tile{display:block;padding:0;border:0;background:none;font-size:12.5px;line-height:1.3}
  .tile .smp{outline:2px solid transparent;outline-offset:2px}.tile[aria-pressed=true] .smp{outline-color:var(--ck-ink)}.tile[aria-pressed=true]{font-weight:800}
  .smp{display:grid;place-items:center;height:64px;margin-bottom:7px;border-radius:12px;overflow:hidden}.grid3 .smp{height:78px}
  .smp-c{display:grid;place-items:center;width:58%;height:56%;background:var(--ck-card);color:var(--ck-ink);border-radius:min(var(--ck-round),14px);box-shadow:var(--ck-raise)}
  .smp-glass{opacity:.88}.smp-postit{background:var(--ck-note1);rotate:-4deg;border-radius:1px}.smp-comic{border:2px solid var(--ck-text)}
  .smp-crayon{border:7px solid transparent;border-image:var(--ck-crayon) 40/7px/1px round}.smp-scrap{rotate:2deg;border-radius:2px}
  .smp-retro{border-top:9px solid var(--ck-ink);border-radius:0}.smp-pixel{border-radius:0}
  .smp-polaroid{border-bottom:9px solid var(--ck-card);border-radius:2px;rotate:-3deg}.smp-ticket{border-radius:4px;-webkit-mask:radial-gradient(6px at 0 60%,#0000 97%,#000) 0 0/51% 100% no-repeat,radial-gradient(6px at 100% 60%,#0000 97%,#000) 100% 0/51% 100% no-repeat}.smp-felt{outline:1.5px dashed var(--ck-soft);outline-offset:-5px}
  .smp-news{border-radius:0;border-top:3px double var(--ck-text);border-bottom:1px solid var(--ck-text)}.smp-bubble{border-radius:14px 14px 14px 2px}.smp-blueprint{border:1.5px solid var(--ck-ink);border-radius:0;outline:1px solid var(--ck-ink);outline-offset:2px}
  .smp-lace{border:8px solid transparent;border-image:var(--ck-lace) 24/9px/2px round;background-clip:padding-box;border-radius:0}.smp-aero{border:4px solid var(--ck-soft);border-top-width:10px}.smp-brutal{border:2.5px solid var(--ck-text);background:var(--ck-note1)}
  .smp-candy{border:5px solid transparent;background:linear-gradient(var(--ck-card) 0 0) padding-box,repeating-linear-gradient(45deg,var(--ck-soft) 0 5px,var(--ck-card) 5px 10px) border-box}
  .stage{position:sticky;top:-16px;z-index:2;display:grid;place-items:center;height:110px;margin:-16px -20px 18px;background:var(--ck-well);border-bottom:1px solid var(--ck-line);overflow:hidden}.stage .smp-c{width:150px;height:66px}
  .tints{display:flex;flex-wrap:wrap;gap:10px}.tints button{width:30px;height:30px;border:0;border-radius:50%;outline:2px solid transparent;outline-offset:2px}.tints button[aria-pressed=true]{outline-color:var(--ck-text)}
  .tints input{width:44px;height:30px;padding:0;border:0;background:none;cursor:pointer}
  .row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:8px 0;cursor:pointer}.row small{display:block;margin-top:2px;color:var(--ck-muted);font-size:12.5px}
  .row input[type=range]{width:210px;flex:none;margin:0;accent-color:var(--ck-ink)}
  .sw{appearance:none;flex:none;width:44px;height:26px;margin:0;border-radius:99px;background:var(--ck-well);box-shadow:inset 0 0 0 1.5px var(--ck-muted);cursor:pointer;position:relative}
  .sw::after{content:"";position:absolute;left:5px;top:5px;width:16px;height:16px;border-radius:50%;background:var(--ck-muted);transition:transform .12s}
  .sw:checked{background:var(--ck-ink);box-shadow:none}.sw:checked::after{transform:translateX(18px);background:var(--ck-onink)}
  .chips{display:flex;flex-wrap:wrap;gap:8px}.chip{display:flex;align-items:center;gap:6px;padding:7px 12px;border:1.5px solid var(--ck-line);border-radius:min(var(--ck-round),12px);background:var(--ck-card)}
  .chip[aria-pressed=true]{border-color:var(--ck-ink);background:var(--ck-ink);color:var(--ck-onink);font-weight:700}
  .chips.icons .chip{padding:5px 9px;font-size:12.5px}
  .try{position:sticky;top:-16px;z-index:2;display:flex;align-items:center;gap:6px;margin:-16px -20px 18px;padding:12px 20px;background:var(--ck-card);border-bottom:1px solid var(--ck-line)}.try span{flex:1;color:var(--ck-muted)}
  .try button{width:46px;height:46px;display:grid;place-items:center;border:0;border-radius:12px;background:none}.try button:hover{background:var(--ck-well)}
  .fonts{margin-bottom:12px}.font{display:flex;align-items:center;gap:4px;border-bottom:1px solid var(--ck-line)}.font-b{flex:1;display:flex;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;padding:11px 8px;border:0;background:none;font-size:17px;text-align:left}.font-b small{color:var(--ck-muted);font-size:14px;white-space:nowrap}
  .font-b[aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink);border-radius:10px}.font-b[aria-pressed=true] small{color:inherit}a.btn{text-decoration:none}
  .fold{border-bottom:1px solid var(--ck-line)}.fold-h{display:flex;justify-content:space-between;gap:12px;width:100%;padding:13px 2px;border:0;background:none;text-align:left}.fold-h b{color:var(--ck-ink)}.fold-h:hover{background:var(--ck-well)}.fold-b{padding:4px 0 16px}.fold+.row{margin-top:10px}
  .filt{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}.filt .chip{padding:6px 11px;font-size:13px}
  .btns{display:flex;flex-wrap:wrap;gap:8px}
  .ico{border-bottom:1px solid var(--ck-line)}.ico-h{display:flex;align-items:center;justify-content:space-between;width:100%;padding:11px 4px;border:0;background:none}
  .now{display:grid;place-items:center;min-width:28px;height:26px;font-style:normal;font-size:13px;color:var(--ck-muted)}
  .shapes{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:2px 0 14px}.shapes button{height:40px;display:grid;place-items:center;border:0;border-radius:10px;background:var(--ck-card)}
  .shapes .wide{grid-column:span 2}.shapes button[aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink)}
  `);
})();
