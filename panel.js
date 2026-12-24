// 꾸미기 창과 오른쪽 단추
(() => {
  const { el } = CK;
  const opt = (label, node) => el('label', { class: 'row' }, el('span', {}, label), node);
  const T = CK.tool, act = () => T.activeElement;
  let pane, tab = 'home', body, dock, undo, head, tabsEl, find, q = '';

  const sw = k => { const i = el('input', { type: 'checkbox', class: 'sw', onchange: () => CK.set(k, i.checked) }); i.checked = !!CK.S[k]; return i; };
  const toggle = (k, label, hint) => el('label', { class: 'row' }, el('span', {}, label, hint && el('small', {}, hint)), sw(k));
  const slide = (k, label, min, max) => { const i = el('input', { type: 'range', min: String(min), max: String(max), 'aria-label': label, oninput: () => CK.set(k, +i.value) }); i.value = CK.S[k]; return opt(label, i); };
  const group = (title, ...kids) => el('section', { class: 'grp' }, title && el('h3', {}, title), ...kids);
  const pick = (list, cur, on, cls = '') => el('div', { class: 'chips ' + cls }, list.map(([v, label, vis]) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(v === cur), onclick: () => { on(v); draw(); } }, vis, el('span', {}, label))));

  const ic = d => { const n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', 22); s.setAttribute('height', 22); p.setAttribute('d', d); for (const [k, v] of Object.entries({ fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(k, v); s.append(p); return s; };
  // 접는 묶음: 지금 고른 것만 보이고, 누르면 펼쳐진다. 한 번에 하나만 열린다.
  let openFold = '';
  const fold = (key, title, now, make) => el('section', { class: 'fold' }, el('button', { type: 'button', class: 'fold-h', 'aria-expanded': String(openFold === key), onclick: () => { openFold = openFold === key ? '' : key; draw(); } }, el('span', {}, title), el('b', {}, now)), openFold === key && el('div', { class: 'fold-b' }, make()));
  const nameIn = (list, v) => { const x = list.find(a => (a.id ?? a[0]) === v); return x ? x.name || x[1] : '없음'; };

  // 견본 조각: 그 테마의 실제 값으로 그린 작은 화면
  function sample(s) {
    const full = { ...CK.S, ...s }, box = el('i', { class: 'smp' }), card = el('i', { class: 'smp-c smp-' + full.theme });
    Chokgam.apply(box, { ...full, theme: full.theme === 'off' ? 'flat' : full.theme }, CK.dark || !!CK.styles[full.theme]?.dark);
    const p = CK.patternCss(full.pattern, { ...full, patSize: 55 });
    box.style.background = p ? `var(--ck-page) ${p.image} 0 0/${p.size}` : 'var(--ck-page)';
    const like = full.icons && full.icons.like;
    CK.styleSample(box, card, full);
    card.append(CK.shapeEl(like && CK.shapes[like] ? like : 'heart', 15));
    box.append(card);
    return box;
  }
  const THEMES = {
    '요즘 화면': [['flat', '플랫'], ['minimal', '미니멀리즘'], ['material', '머티리얼'], ['bento', '벤토'], ['neu', '뉴모피즘'], ['clay', '클레이모피즘'], ['glass', '글래스모피즘'], ['liquid', '리퀴드 글래스']],
    '빛과 색': [['aurora', '오로라'], ['mesh', '메시 그라데이션'], ['holo', '홀로그래픽'], ['blob', '블롭모피즘'], ['cyber', '사이버펑크'], ['aero', '유리창']],
    '그래픽': [['swiss', '스위스'], ['editorial', '에디토리얼'], ['brutal', '뉴브루탈리즘'], ['raw', '브루탈리즘'], ['memphis', '멤피스'], ['deco', '아르데코'], ['comic', '만화'], ['bubble', '말풍선']],
    '물건과 종이': [['skeuo', '스큐어모피즘'], ['paper', '페이퍼'], ['wabi', '와비사비'], ['postit', '포스트잇'], ['scrap', '다꾸'], ['polaroid', '폴라로이드'], ['ticket', '티켓'], ['news', '신문'], ['blueprint', '설계도'], ['felt', '펠트'], ['lace', '레이스'], ['crayon', '크레용'], ['candy', '사탕']],
    '옛날 컴퓨터': [['retro', '옛날 창'], ['pixel', '도트']],
    '벗기': [['off', '원래 X']]
  };
  const TINTS = [['#8b7bc0', '연보라'], ['#6b6d75', '먹색'], ['#c4627f', '장미'], ['#dd6d92', '딸기'], ['#d07a35', '귤'], ['#c9a13b', '꿀'], ['#5d9468', '풀잎'], ['#3d8fa8', '바다'], ['#4a8fb5', '물빛'], ['#5a68b8', '밤하늘'], ['#a33b4a', '와인'], ['#a8744f', '밀크티'], ['#7a8c3f', '올리브'], ['#2f7d6b', '에메랄드'], ['#9ab8d6', '아기 하늘'], ['#e39ab3', '벚꽃'], ['#6d4b8f', '포도'], ['#b04fa0', '자수정'], ['#e0563f', '토마토'], ['#33363d', '숯']];

  // 켜고 끄는 것들: 이름, 설명, 찾을 때 쓰는 다른 말. 설정 화면과 찾기가 같이 쓴다.
  const TOG = {
    ai: ['그림 올리면 AI 표기 켜기', 'GIF 검색으로 붙인 것은 빼고 켭니다.', '인공지능 라벨 업로드'],
    quietNum: ['숫자 가리기', '마음, 재게시, 조회 수를 숨겨요. 글에 마우스를 올리면 보여요.', '좋아요 수 카운트'],
    shy: ['사진 가리기', '밖에서 볼 때 사진과 영상을 뿌옇게 해요. 마우스를 올리면 보여요.', '블러 이미지 영상'],
    seenMark: ['지난번에 본 자리 표시', '홈에서 어디까지 봤는지 한 줄로 알려 줘요.', '읽은 위치 책갈피'],
    readable: ['글자 또렷하게', '흐린 글자를 진하게, 무늬와 비침을 옅게 해요.', '가독성 대비'],
    sharp: ['타임라인 사진 선명하게', 'X가 줄여 보낸 사진을 맞는 크기로 다시 받아요. 데이터를 조금 더 써요.', '화질 해상도 이미지'],
    hideTrends: ['실시간 트렌드 숨기기', '', '유행 트랜드'], hideFollow: ['팔로우 추천 숨기기', '', '추천 계정'], hideFloat: ['떠 있는 Grok, 채팅 단추 숨기기', '', '그록 메시지'], hidePremium: ['구독 메뉴 숨기기', '', '프리미엄 광고'],
    side: ['오른쪽 칸을 내 위젯 자리로', '끄면 X의 원래 칸이 돌아와요.', '사이드바 옆칸 서랍'],
    easyTap: ['단추 누르기 쉽게', '마음이나 재게시를 살짝 빗나가게 눌러도 글이 열리지 않아요.', '클릭 범위 좋아요'],
    preview: ['이름 우클릭으로 계정 창 열기', 'Shift를 누르고 우클릭하면 원래 메뉴가 나와요.', '프로필 미리보기 오른쪽 버튼'],
    pin: ['글에 떼기 단추 달기', '글을 떼어 화면에 붙여 둬요.', '포스트잇 고정 스크랩'],
    mention: ['멘션만 골라 알림 받기', '멘션 화면이 고정 탭으로 하나 열려서, X의 알림 숫자가 먼저 지워질 수 있어요.', '답글 토스트'],
    dock: ['촉감 단추 보이기', '숨기면 브라우저 위쪽 확장 아이콘으로 엽니다.', '고양이 버튼'],
    boardOn: ['그림판에 꾸민 것 보이기', '', '낙서 배치'], navBurger: ['메뉴 서랍 단추', '눌러서 꺼내 둘 메뉴만 골라요.', '햄버거 사이드'], barTrail: ['스크롤바 발자국', '내릴 때 발자국이 남고 아이콘이 걸어요.', '걷기'], fontAll: ['본문까지 이 글꼴로', '끄면 이름, 메뉴, 단추에만 써서 글이 잘 읽혀요.', '폰트'], fxPost: ['글 올리면 종이비행기', '', '게시 효과'], fxRing: ['누를 때 물결도 퍼지기', '', '원']
  };
  const tog = k => toggle(k, TOG[k][0], TOG[k][1]);
  const ALL = Object.values(THEMES).flat().filter(x => x[0] !== 'off'), QUICK = ['flat', 'minimal', 'neu', 'glass', 'postit', 'brutal'];
  const themeTile = ([id, n]) => el('button', { type: 'button', class: 'tile', 'aria-pressed': String(CK.S.theme === id), onclick: () => { CK.set('theme', id); draw(); } }, sample({ theme: id, pattern: 'none', icons: {} }), el('span', {}, n));
  const quick = () => { const ids = QUICK.includes(CK.S.theme) || CK.S.theme === 'off' ? QUICK : [CK.S.theme, ...QUICK.slice(0, 5)]; return el('div', { class: 'grid3' }, ids.map(id => themeTile(ALL.find(x => x[0] === id)))); };
  const tints = (n = 99) => el('div', { class: 'tints' }, TINTS.slice(0, n).map(([v, t]) => el('button', { type: 'button', title: t, 'aria-label': t, 'aria-pressed': String(CK.S.tint === v), style: { background: v }, onclick: () => { CK.set('tint', v); draw(); } })), (() => { const i = el('input', { type: 'color', value: CK.S.tint, 'aria-label': '색 직접 고르기', title: '색 직접 고르기', oninput: () => CK.set('tint', i.value), onchange: () => draw() }); return i; })());
  const shape = () => [slide('round', '둥글기', 0, 32), slide('depth', '입체감', 20, 100), slide('gap', '글 간격', 2, 36)];
  const bgNow = () => CK.S.bgImage ? 'img' : CK.S.pattern !== 'none' ? 'pat' : 'none';
  const bgPick = () => pick([['none', '없음'], pane && ['pat', '무늬 고르기'], ['img', '내 그림']].filter(Boolean), bgNow(), async v => {
    if (v === 'none') CK.set({ pattern: 'none', bgImage: '' });
    if (v === 'pat') go('back');
    if (v === 'img') { const id = await CK.pickImage(); if (id) CK.set('bgImage', id); draw(); }
  });
  const patTiles = () => el('div', { class: 'grid4' }, Object.entries(CK.patterns).map(([id, [n]]) => el('button', { type: 'button', class: 'tile', 'aria-pressed': String(CK.S.pattern === id), onclick: () => { CK.set('pattern', id); draw(); } }, sample({ pattern: id, icons: {}, theme: CK.S.theme === 'off' ? 'flat' : CK.S.theme }), el('span', {}, n))));
  // 세기 하나로 테두리의 진하기와 움직임을 함께 정한다. 묶음을 입은 그대로일 때만 묶음을 다시 입혀서, 그 뒤에 직접 바꾼 것을 지우지 않는다.
  const decoSeg = () => el('div', { class: 'seg' }, CK.DECO.map(([v, n]) => el('button', { type: 'button', 'aria-pressed': String(CK.S.deco === v), onclick: () => {
    const c = CK.concepts[CK.S.concept], worn = c && ['theme', 'tint', 'pattern'].every(k => c.set[k] === CK.S[k]);
    CK.set({ ...(worn ? { ...CK.tame(c.set, v), concept: CK.S.concept } : {}), deco: v, ...CK.moods[{ soft: 'calm', mid: 'normal', full: 'party' }[v]][2] }); draw();
  } }, n)));
  const moodSeg = () => el('div', { class: 'seg' }, Object.values(CK.moods).map(([n, d, v]) => el('button', { type: 'button', title: d, 'aria-pressed': String(Object.keys(v).every(k => CK.S[k] === v[k])), onclick: () => { CK.set({ ...v }); draw(); } }, n)));
  const row = (name, now, fn) => el('button', { type: 'button', class: 'go', onclick: fn }, el('span', {}, name), now && el('small', {}, now), el('i', { class: 'chev', 'aria-hidden': 'true' }));
  const more = (t, name, now) => row(name, now, () => go(t));

  // 위젯은 쓸모로 묶고, 무엇을 하는지 한 줄로 적는다
  const WID = {
    '글 올릴 때': { folder: 'PC 폴더의 그림을 보면서 바로 글에 넣어요', says: '해시태그나 인사말을 눌러서 바로 넣어요', prompts: '프롬프트를 이름 붙여 꽂아 두고 복사해요', kaomoji: '눌러서 카오모지를 넣어요', palette: '그림에서 색을 뽑아요', notion: '노션에 모아 둔 그림을 꺼내요' },
    '타임라인 볼 때': { refresh: '새 글이 몇 개인지 보고 한 번에 불러와요', finds: '자주 찾는 말의 최신 글을 한 번에 열어요', mentions: '나를 부른 글만 모아 봐요', friends: '자주 보는 사람을 한 번에 열어요', windows: '계정, 채팅 창을 나란히 열어요', page: '다른 X 화면을 작은 창으로 띄워요', spent: '오늘 X에 얼마나 있었는지 보여 줘요' },
    '할 일과 시간': { memo: '짧게 적어 두는 종이', todo: '끝내면 줄을 긋는 목록', habits: '매일 할 일을 한 날에 칠해요', calendar: '날짜마다 한 줄씩 적어요', stopwatch: '그림 그린 시간을 재요', timer: '정한 시간만 보고 멈춰요', clock: '시계와 날짜', dday: '며칠 남았는지 세요' },
    '꾸미고 놀기': { oc: '그림과 소개를 담은 캐릭터 카드', pot: '하루 한 번 물을 주면 꽃이 펴요', sticker: '그림을 화면에 붙여요', frame: '그림을 돌려 가며 걸어 둬요', pet: '내 캐릭터가 돌아다녀요', roulette: '적어 둔 것 중 하나를 뽑아요' }
  };
  const many = ['oc', 'stopwatch', 'memo', 'sticker', 'frame', 'dday', 'page', 'pet', 'clock'];
  const widRow = (id, desc) => {
    const d = CK.types[id]; if (!d) return null;
    const on = CK.widgets().filter(w => w.type === id);
    const add = () => { const n = CK.addWidget(id, {}, { dock: into && !CK.rack.hidden }); draw(); setTimeout(() => CK.pointWidget(n), 60); };
    const off = () => CK.tossWidget(on.map(w => w.id), draw);
    return el('div', { class: 'wid', 'data-w': id }, el('div', {}, el('b', {}, d.name), el('small', {}, desc)), on.length > 0 && many.includes(id) && el('button', { type: 'button', class: 'btn soft', 'aria-label': d.name + ' 하나 더 넣기', onclick: add }, '하나 더'), el('button', { type: 'button', class: 'btn' + (on.length ? ' soft' : ''), 'aria-label': `${d.name} ${on.length ? '치우기' : '넣기'}`, onclick: on.length ? off : add }, on.length ? '치우기' : '넣기'));
  };

  const TABS = {
    home: ['꾸미기', () => [
      el('button', { type: 'button', class: 'aim', onclick: () => { close(); CK.pick.start(); } }, ic('M5 3l14 7.5-6 1.8L10 19z'), el('span', {}, el('b', {}, '콕 집어 바꾸기'), el('small', {}, '화면에서 바꾸고 싶은 곳을 바로 눌러요'))),
      el('section', { class: 'grp' }, el('div', { class: 'h-row' }, el('h3', {}, '모습'), el('button', { type: 'button', class: 'txt', onclick: () => go('all') }, '모두 보기')), quick()),
      group('색', tints(15)),
      group('배경', bgPick()),
      group('세기', decoSeg(), el('p', { class: 'hint' }, '테두리의 진하기와 움직임을 함께 바꿔요.')),
      group('하나씩 바꾸기', more('icon', '아이콘 모양', Object.values(CK.S.icons || {}).some(Boolean) ? '바꿈' : '원래대로'), more('font', '글꼴', CK.fonts.list().find(f => f.id === CK.S.font)?.name || '원래대로'), more('fx', '마음 누를 때 효과', nameIn(CK.anims, CK.S.likeAnim)), more('media', '사진 테두리', nameIn(CK.photoStyles, CK.S.photo)), more('ava', '프로필 사진 모양', CK.avatars[CK.S.avatar]?.[0] || '동그라미'), more('nav', '왼쪽 메뉴', nameIn(CK.navStyles, CK.S.navStyle)), more('shape', '글 상자 둥글기와 간격'), more('load', '스크롤바와 로딩', nameIn(CK.bars, CK.S.bar)), more('motion', '자세한 움직임'), CK.board && row('그림판', '', () => { close(); CK.board.open(); })),
      group('나만의 것', more('mine', '지금 모습 저장하고 꺼내기', mine.length ? `${mine.length}개` : ''), more('css', 'CSS로 직접 만들기', CK.S.css ? '쓰는 중' : ''))]],
    all: ['모습', () => [
      ...Object.entries(THEMES).map(([t, l]) => group(t, el('div', { class: 'grid3' }, l.map(themeTile)))),
      group('색과 무늬까지 한 번에',
        el('div', { class: 'grid3' }, Object.entries(CK.concepts).map(([id, c]) => el('button', { type: 'button', class: 'tile', 'aria-pressed': String(['theme', 'tint', 'pattern'].every(k => c.set[k] === CK.S[k])), onclick: () => { CK.useConcept(id); draw(); } }, sample(CK.tame(c.set)), el('span', {}, c.name)))))]],
    mine: ['내 모습', () => [
      el('p', { class: 'hint', style: { margin: '0 0 14px' } }, '지금 화면의 모습에 이름을 붙여 두면 언제든 다시 입을 수 있어요.'),
      group('', (() => { const i = el('input', { class: 'field', placeholder: '이름 짓기', maxlength: '20', 'aria-label': '내 컨셉 이름' }); const save = async () => { mine = [...mine, { name: i.value.trim() || '내 모습 ' + (mine.length + 1), set: CK.lookOf() }]; await CK.local.set('mine', mine); draw(); }; i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) save(); }); return el('div', { class: 'wn-row' }, i, el('button', { type: 'button', class: 'btn', onclick: save }, '저장')); })()),
      mine.length > 0 && group('', el('div', { class: 'grid3' }, mine.map((c, i) => el('div', {}, el('button', { type: 'button', class: 'tile', style: { width: '100%' }, onclick: () => { CK.useConcept('', c); draw(); } }, sample(c.set), el('span', {}, c.name)), el('button', { type: 'button', class: 'pick-del', 'aria-label': c.name + ' 지우기', onclick: async () => { mine = mine.filter((_, n) => n !== i); await CK.local.set('mine', mine); draw(); } }, '지우기')))))]],
    shape: ['글 상자', () => [group('', ...shape())]],
    ava: ['프로필 사진 모양', () => [group('', avatars()), group('마우스를 올릴 때', pick(CK.miniHovers, CK.S.avHover, v => CK.set('avHover', v)))]],
    font: ['글꼴', () => [
      group('', tog('fontAll'), el('div', { class: 'fonts' }, [{ id: '', name: '원래대로' }, ...CK.fonts.list()].map(f => el('div', { class: 'font' },
        el('button', { type: 'button', class: 'font-b', 'aria-pressed': String(CK.S.font === f.id), style: { 'font-family': f.id ? `"${CK.FONTS[f.id]}", system-ui` : 'system-ui' }, onclick: () => { CK.set('font', f.id); draw(); } }, f.name, el('small', {}, '가나다 abc 123')),
        f.own && el('button', { type: 'button', class: 'txt', 'aria-label': f.name + ' 내려받기', onclick: () => CK.fonts.save(f.id) }, '받기'),
        f.own && el('button', { type: 'button', class: 'txt', 'aria-label': f.name + ' 지우기', onclick: async () => { await CK.fonts.remove(f.id); draw(); } }, '지우기'),
        f.page && el('a', { class: 'txt', href: f.page, target: '_blank', rel: 'noopener', 'aria-label': f.name + ' 공식 페이지에서 받기' }, '받기')))),
        (() => { const i = el('input', { type: 'file', accept: '.ttf,.otf,.woff,.woff2', hidden: true, multiple: true, onchange: async () => { for (const f of i.files) { try { const id = await CK.fonts.add(f); CK.set('font', id); } catch (e) { CK.toast({ title: e.message }); } } draw(); } });
          return el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => i.click() }, '내 글꼴 올리기'), el('a', { class: 'btn soft', href: 'https://noonnu.cc', target: '_blank', rel: 'noopener' }, '무료 글꼴 찾기'), i); })())]],
    back: ['배경', () => [
      group('무늬', patTiles()),
      group('', slide('patSize', '무늬 크기', 40, 260), slide('patStrong', '무늬 진하기', 10, 100)),
      group('내 그림 깔기', el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: async () => { const id = await CK.pickImage(); if (id) { CK.set('bgImage', id); draw(); } } }, CK.S.bgImage ? '다른 그림으로' : '그림 고르기'), CK.S.bgImage && el('button', { type: 'button', class: 'btn soft', onclick: () => { CK.set('bgImage', ''); draw(); } }, '빼기')),
        CK.S.bgImage && slide('bgDim', '흐리게 덮기', 0, 90), CK.S.bgImage && slide('bgBlur', '뿌옇게', 0, 30)),
      CK.board && group('그림판', el('p', { class: 'hint' }, '배경이나 화면 위에 그림을 마음대로 놓고, 크레용으로 그리고, 도장도 찍을 수 있어요.'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => { close(); CK.board.open(); } }, '그림판 열기')), tog('boardOn'))]],
    motion: ['자세한 움직임', () => {
      const M = CK.motions || {}, one = (k, key, t) => M[key] && fold(k, t, nameIn(M[key], CK.S[k]), () => pick(M[key].map(a => [a.id, a.name]), CK.S[k], v => { CK.set(k, v); setTimeout(() => { const e = T.querySelector('.stage>i'); e && CK.previewMotion(key, v, e); }, 30); }));
      return [el('div', { class: 'moods' }, Object.values(CK.moods).map(([n, d, v]) => el('button', { type: 'button', class: 'mood', 'aria-pressed': String(Object.keys(v).every(k => CK.S[k] === v[k])), onclick: () => { CK.set({ ...v }); draw(); } }, el('b', {}, n), el('small', {}, d)))), el('div', { class: 'stage', 'aria-hidden': 'true' }, sample({}).firstChild), 
        fold('navHover', '왼쪽 메뉴에 올릴 때', nameIn(CK.navHovers, CK.S.navHover), () => pick(CK.navHovers, CK.S.navHover, v => CK.set('navHover', v))), fold('iconHover', '마음, 재게시 아이콘에 올릴 때', nameIn(CK.miniHovers, CK.S.iconHover), () => pick(CK.miniHovers, CK.S.iconHover, v => { CK.set('iconHover', v); setTimeout(() => CK.playAnim(T.querySelector('.stage i i'), v), 30); })), fold('avHover', '프로필 사진에 올릴 때', nameIn(CK.miniHovers, CK.S.avHover), () => pick(CK.miniHovers, CK.S.avHover, v => { CK.set('avHover', v); setTimeout(() => CK.playAnim(body.querySelector('.stage>i'), v), 30); })),
        one('enterAnim', 'enter', '글이 나타날 때'), toggle('enterScroll', '스크롤할 때도 나타나는 움직임', '끄면 처음 열 때와 새 글에만 움직여요.'), one('hoverAnim', 'hover', '글에 마우스를 올릴 때'), one('btnAnim', 'btn', '단추를 누를 때'), one('pageAnim', 'page', '화면이 바뀔 때'), one('widgetAnim', 'widget', '위젯이 열릴 때'), one('bgMove', 'bg', '배경 무늬 흐르기'), slide('animSpeed', '전체 빠르기', 40, 200)];
    }],
    icon: ['아이콘 모양', () => [
      el('p', { class: 'hint' }, '바꿀 자리를 누르고 모양을 고르세요. 내 그림도 쓸 수 있어요.'),
      ...[...['like', 'reply', 'retweet', 'bookmark', 'share', 'home', 'explore', 'bell', 'chat', 'profile'].map(k => [k, CK.iconSlots[k]]).map(([k, v]) => [k, v[0]]), ['logo', '로고'], ['cursor', '마우스 커서']].map(([k, n]) => iconRow(k, n)),
      group('', el('button', { type: 'button', class: 'btn soft', onclick: () => { CK.set({ icons: {}, logo: '', loader: '', cursor: '', avatar: '', barIcon: '' }); draw(); } }, '모두 원래대로'))]],
    nav: ['왼쪽 메뉴', () => [
      group('모양', pick(CK.navStyles, CK.S.navStyle, v => CK.set('navStyle', v))),
      group('마우스를 올릴 때', pick(CK.navHovers, CK.S.navHover, v => CK.set('navHover', v))),
      group('', tog('navBurger'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn soft', onclick: () => { close(); CK.openNavSheet(); } }, '꺼낼 메뉴 고르기')))]],
    media: ['사진 테두리', () => [
      group('', pick(CK.photoStyles, CK.S.photo, v => CK.set('photo', v)), el('p', { class: 'hint' }, '그림을 가리는 장식은 사진에 마우스를 올리면 비켜나요.'))]],
    load: ['스크롤바와 로딩', () => [
      group('스크롤바', pick(CK.bars, CK.S.bar, v => CK.set('bar', v)), CK.S.bar === 'icon' && tog('barTrail'), CK.S.bar === 'icon' && iconRow('barIcon', '스크롤바 아이콘')),
      group('불러오는 모양', el('div', { class: 'load-try' }, CK.S.loadAnim === 'x' ? el('p', { class: 'hint' }, 'X의 도는 고리를 그대로 써요.') : CK.wait('불러오는 중')), pick(CK.loadAnims, CK.S.loadAnim, v => CK.set('loadAnim', v)), el('p', { class: 'hint' }, 'X를 켤 때 첫 화면, 글을 더 불러올 때, 위젯이 기다릴 때 모두 같은 모양이 나와요.')),
      group('', iconRow('loader', '불러오는 그림'))]],
    css: ['CSS로 만들기', () => {
      const G = CK.design, cur = G.get(edit) || G.get(CK.S.css) || null;
      const art = (k, n) => { const a = G.arts()[k], r = el('input', { type: 'range', min: '0', max: '95', 'aria-label': n + ' 그림 옅게', oninput: () => G.art(k, { dim: +r.value }) }); r.value = a?.dim ?? 60;
        return el('div', { class: 'artr' }, el('span', {}, n), a?.img && r, el('button', { type: 'button', class: 'txt', onclick: async () => { const id = await CK.pickImage(); if (id) { await G.art(k, { img: id }); draw(); } } }, a?.img ? '바꾸기' : '그림 고르기'), a?.img && el('button', { type: 'button', class: 'txt', onclick: async () => { await G.art(k, null); draw(); } }, '빼기')); };
      const use = d => { edit = d.id; CK.set('css', d.id); G.wear().then(draw); };
      const file = el('input', { type: 'file', accept: '.css,text/css', hidden: true, onchange: async () => { const f = file.files[0]; if (f) use(G.add(f.name.replace(/\.css$/i, ''), await f.text())); } });
      const idea = el('input', { class: 'field', placeholder: '예: 비 오는 날 유리창, 회색과 하늘색', 'aria-label': '만들고 싶은 컨셉', value: ideaText, oninput: () => { ideaText = idea.value; } });
      return [
        group('창마다 내 그림 깔기', art('window', '위젯 창'), art('post', '글'), art('menu', '왼쪽 메뉴'), art('popup', '글쓰기 창'), el('p', { class: 'hint' }, '화면 전체에 까는 그림은 꾸미기 첫 화면의 배경에서 골라요.')),
        group('CSS로 만들기', el('div', { class: 'chips' }, el('button', { type: 'button', class: 'chip', 'aria-pressed': String(!CK.S.css), onclick: () => { CK.set('css', ''); edit = ''; draw(); } }, '안 씀'), G.docs().map(d => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(CK.S.css === d.id), onclick: () => use(d) }, d.name))),
          el('div', { class: 'btns', style: { 'margin-top': '10px' } }, el('button', { type: 'button', class: 'btn', onclick: () => use(G.add('내 디자인 ' + (G.docs().length + 1), '.window {\n  \n}\n')) }, '새로 만들기'), el('button', { type: 'button', class: 'btn soft', onclick: () => file.click() }, 'CSS 파일 올리기'), file),
          el('p', { class: 'hint' }, '예시에서 시작하기'), el('div', { class: 'chips' }, CK.cssSamples.map(([n, c]) => el('button', { type: 'button', class: 'chip', onclick: () => use(G.add(n, c)) }, n)))),
        cur && editor(cur),
        group('AI에게 맡기기', el('p', { class: 'hint' }, '원하는 느낌을 적고 지침을 복사해 챗봇에 붙여 넣으세요. 받은 CSS는 새로 만들기를 눌러 칸에 붙이면 바로 입혀져요.'), idea,
          el('div', { class: 'btns', style: { 'margin-top': '10px' } }, el('button', { type: 'button', class: 'btn', onclick: () => copy(CK.cssGuide(ideaText), '지침을 복사했어요. 챗봇에 붙여 넣으세요.') }, 'AI 지침 복사'), cur && el('button', { type: 'button', class: 'btn soft', onclick: () => copy(CK.cssGuide(ideaText) + '\n\n[지금 쓰는 CSS. 이걸 고쳐 줘]\n' + cur.css, '지침과 지금 CSS를 함께 복사했어요.') }, '지금 CSS도 같이 복사'))) ];
    }],
    widget: ['위젯', () => [
      group('', el('div', { class: 'seg', 'aria-label': '넣을 자리' }, [[true, '오른쪽 칸에'], [false, '화면 아무 데나']].map(([v, n]) => el('button', { type: 'button', 'aria-pressed': String(into === v), onclick: () => { into = v; draw(); } }, n)))),
      ...Object.entries(WID).map(([t, l]) => group(t, ...Object.entries(l).map(([id, d]) => widRow(id, d)))),
      CK.widgets().length > 0 && group('', el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn soft', onclick: () => CK.toggleWidgets() }, '잠깐 숨기기, 보이기'), el('button', { type: 'button', class: 'btn soft', onclick: clearAll }, '모두 치우기')))]],
    fx: ['마음 누를 때 효과', () => {
      const shapes = () => [['off', '끄기'], ...(CK.fxShapes || []).map(s => [s.id, s.name, s.id !== 'image' && CK.fxIcon && CK.fxIcon(s.id, 18)])];
      const one = (k, t) => fold(k, t, nameIn(shapes(), CK.S[k]), () => pick(shapes(), CK.S[k], async v => { if (v === 'image' && !CK.S.fxImage) { const id = await CK.pickImage(); if (!id) return; CK.set('fxImage', id); } CK.set(k, v); draw(); }, 'icons'));
      const anim = (k, t) => fold(k, t, nameIn(CK.anims, CK.S[k]), () => pick(CK.anims.map(a => [a.id, a.name]), CK.S[k], v => { CK.set(k, v); setTimeout(() => trial(k)); }));
      return [tryBox(), anim('likeAnim', '마음 움직임'), one('fxLike', '마음에서 터지는 모양'), fold('fxStyle', '흩어지는 방식', nameIn(WAYS, CK.S.fxStyle), () => pick(WAYS, CK.S.fxStyle, v => { CK.set('fxStyle', v); setTimeout(() => trial('likeAnim')); })), toggle('fxRing', '동그란 물결도 퍼지기'), slide('animSpeed', '움직임 빠르기', 40, 200), slide('fxCount', '터지는 개수', 3, 60), slide('fxSize', '조각 크기', 40, 250), slide('fxSpread', '퍼지는 힘', 30, 250),
        anim('rtAnim', '재게시 움직임'), one('fxRt', '재게시에서 터지는 모양'), anim('bmAnim', '북마크 움직임'), anim('replyAnim', '답글 움직임'), one('fxClick', '아무 데나 누를 때'), one('fxTrail', '마우스 따라오기'), one('fxFall', '화면에 내리기'), slide('fxFallAmount', '내리는 양', 5, 100),
        tog('fxPost'),
        el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn soft', onclick: async () => { const id = await CK.pickImage(); if (id) { CK.set('fxImage', id); draw(); } } }, '효과에 쓸 내 그림 고르기'))];
    }],
    tool: ['설정', () => [
      group('자주 쓰는 것', tog('ai'), tog('quietNum'), tog('shy'), tog('seenMark'), tog('readable'), tog('sharp')),
      group('숨기기', tog('hideTrends'), tog('hideFollow'), tog('hideFloat'), tog('hidePremium')),
      group('누르기와 창', tog('easyTap'), tog('preview'), tog('pin'), tog('mention'), el('div', { class: 'row' }, el('span', {}, '계정, 채팅 창 띄우기'), pick([['in', '화면 안에'], ['out', '새 창으로']], CK.S.winMode, v => CK.set('winMode', v)))),
      group('자리', tog('side'), tog('dock')),
      group('파일', more('keep', '업데이트, 내보내기, 불러오기', chrome.runtime.getManifest().version))]],
    keep: ['업데이트와 보관', () => {
      const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = file.files[0]; file.value = ''; if (!f) return; try { await CK.importFile(f); loadMine(); } catch (e) { CK.toast({ title: e.message }); } } });
      return [
        group('업데이트', el('p', { class: 'hint' }, `지금 ${chrome.runtime.getManifest().version}이에요. 폴더의 파일을 새것으로 바꾼 뒤 누르면 확장과 이 화면을 함께 새로 고쳐요.`), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: e => { e.currentTarget.textContent = '적용하는 중'; CK.ask({ t: 'reload' }); setTimeout(() => location.reload(), 1500); } }, '새 파일 적용하기'))),
        group('내보내기', el('p', { class: 'hint' }, '전체에는 설정, 위젯, 메모, 그림판, 올린 그림이 모두 들어가요. 남에게 줄 때는 모습만 내보내세요.'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => CK.exportFile(true) }, '전체 내보내기'), el('button', { type: 'button', class: 'btn soft', onclick: () => CK.exportFile(false) }, '모습만 내보내기'))),
        group('불러오기', el('p', { class: 'hint' }, '전체 파일을 불러오면 지금 위젯과 그림판이 파일 내용으로 바뀌어요. 바로 되돌릴 수 있어요.'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn', onclick: () => file.click() }, '파일 불러오기'), file)),
        group('처음으로', el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn soft', onclick: () => { CK.resetAll(); draw(); } }, '설정 처음으로')))];
    }]
  };
  // 눌러 보는 자리: 실제 단추와 똑같이 움직인다
  const WAYS = [['float', '둥실'], ['pop', '팡'], ['fountain', '분수'], ['swirl', '소용돌이']];
  const SLOT = { likeAnim: 'like', rtAnim: 'retweet', bmAnim: 'bookmark', replyAnim: 'reply' }, DEF = { reply: 'bubble', retweet: 'ribbon', like: 'heart', bookmark: 'star' };
  function trial(k) {
    const b = T.querySelector(`.try [data-k="${k}"]`); if (!b) return;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (k === 'likeAnim') { CK.ring(x, y); CK.bloom(x, y, CK.S.icons?.like, '#f0287f'); CK.S.fxLike !== 'off' && CK.fx?.burst(x, y, CK.S.fxLike, CK.S.fxCount); }
    if (k === 'rtAnim' && CK.S.fxRt !== 'off') CK.fx?.burst(x, y, CK.S.fxRt, CK.S.fxCount);
    CK.playAnim(b.firstElementChild, CK.S[k]);
  }
  const tryBox = (only) => el('div', { class: 'try' }, el('span', {}, '눌러 보세요'), (only ? [only] : ['replyAnim', 'rtAnim', 'likeAnim', 'bmAnim']).map(k => {
    const s = SLOT[k], v = CK.S.icons?.[s] || '', ic = CK.shapeEl(CK.shapes[v] ? v : DEF[s], 24);
    if (v.startsWith('img:')) CK.images.url(v.slice(4)).then(u => { ic.style.cssText = `display:block;width:24px;height:24px;background:url("${u}") center/contain no-repeat`; });
    return el('button', { type: 'button', 'data-k': k, 'aria-label': CK.iconSlots[s][0] + ' 눌러 보기', onclick: () => trial(k) }, ic);
  }));
  let mine = [];
  CK.local.get('used', []).then(u => { CK.used = u; });
  const loadMine = () => CK.local.get('mine', []).then(v => { mine = v; draw(); });
  function clearAll() { CK.tossWidget(CK.widgets().map(w => w.id), draw);
  }
  let openIcon = '', into = true;
  // CSS 편집 칸. 쓰는 동안 바로 입혀지고, 다시 그리지 않아 커서가 튀지 않는다.
  let edit = '', ideaText = '';
  const copy = async (t, msg) => { try { await navigator.clipboard.writeText(t); } catch { const a = el('textarea', { style: { position: 'fixed', opacity: '0' } }); a.value = t; T.append(a); a.select(); document.execCommand('copy'); a.remove(); } CK.toast({ title: msg, ms: 3500 }); };
  function editor(d) {
    const G = CK.design, st = el('p', { class: 'css-s', role: 'status' }), slots = el('div', {});
    const tell = s => {
      if (!s) return;
      st.textContent = CK.S.css !== d.id ? '지금은 꺼져 있어요.' : (s.ok ? `규칙 ${s.ok}개가 입혀졌어요.` : '아직 입힐 규칙이 없어요.') + (s.cut ? ` ${s.cut}개는 쓸 수 없는 이름이나 바깥 주소라 뺐어요.` : '');
      const key = s.slots.map(n => n + (d.imgs?.[n] || '')).join(); if (slots.dataset.k === key) return; slots.dataset.k = key;
      slots.replaceChildren(...s.slots.map(n => el('div', { class: 'artr' }, el('span', {}, `그림 ${n}`), el('button', { type: 'button', class: 'txt', onclick: async () => { const id = await CK.pickImage(); if (id) tell(await G.put(d.id, { imgs: { ...d.imgs, [n]: id } })); } }, d.imgs?.[n] ? '바꾸기' : '그림 고르기'))));
    };
    let t; const ta = el('textarea', { class: 'field css-t', spellcheck: 'false', rows: '13', 'aria-label': 'CSS', placeholder: '.window { border: 3px solid #333333; }' }); ta.value = d.css;
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(async () => tell(await G.put(d.id, { css: ta.value })), 350); });
    const name = el('input', { class: 'field', value: d.name, maxlength: '30', 'aria-label': '디자인 이름', onchange: () => { G.put(d.id, { name: name.value.trim() || '내 디자인' }); draw(); } });
    tell(G.state());
    return group('', name, ta, st, slots, el('div', { class: 'btns', style: { 'margin-top': '8px' } },
      el('button', { type: 'button', class: 'btn soft', onclick: () => { const v = ta.selectionStart; ta.setRangeText(`url("my:${(d.css.match(/my:\d+/g) || []).length + 1}")`, v, ta.selectionEnd, 'end'); ta.focus(); ta.dispatchEvent(new Event('input')); } }, '그림 자리 넣기'),
      el('button', { type: 'button', class: 'btn soft', onclick: () => { const u = URL.createObjectURL(new Blob([ta.value], { type: 'text/css' })), a = el('a', { href: u, download: d.name + '.css' }); T.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9e3); } }, '내려받기'),
      el('button', { type: 'button', class: 'btn soft', onclick: () => { G.del(d.id); edit = ''; draw(); CK.toast({ title: `${d.name}을(를) 지웠어요.`, action: '되돌리기', onaction: () => { G.back(d); draw(); } }); } }, '지우기')));
  }
  function iconRow(k, n, bare) {
    const solo = ['logo', 'loader', 'cursor', 'barIcon'].includes(k), cur = solo ? CK.S[k] : (CK.S.icons || {})[k] || '';
    const put = v => { solo ? CK.set(k, v) : CK.set('icons', { ...CK.S.icons, [k]: v }); draw(); };
    const now = el('i', { class: 'now' });
    if (cur.startsWith('img:')) CK.images.url(cur.slice(4)).then(u => { now.style.background = `url("${u}") center/contain no-repeat`; });
    else if (cur) now.append(CK.shapeEl(cur, 20)); else now.textContent = '기본';
    return el('div', { class: 'ico' + (bare ? ' bare' : '') },
      !bare && el('button', { type: 'button', class: 'ico-h', 'aria-expanded': String(openIcon === k), onclick: () => { openIcon = openIcon === k ? '' : k; draw(); } }, el('span', {}, n), now),
      (bare || openIcon === k) && el('div', { class: 'shapes' },
        el('button', { type: 'button', class: 'wide', 'aria-pressed': String(!cur), onclick: () => put('') }, '기본'),
        k !== 'loader' && k !== 'cursor' && el('button', { type: 'button', class: 'wide', 'aria-pressed': String(cur.startsWith('img:')), onclick: async () => { const id = await CK.pickImage(); if (id) put('img:' + id); } }, '내 그림'),
        Object.entries(CK.shapes).map(([id, s]) => el('button', { type: 'button', title: s[0], 'aria-label': s[0], 'aria-pressed': String(cur === id), onclick: () => put(id) }, CK.shapeEl(id, 22)))));
  }

  const avatars = () => el('div', { class: 'shapes' }, el('button', { type: 'button', class: 'wide', 'aria-pressed': String(!CK.S.avatar), onclick: () => { CK.set('avatar', ''); draw(); } }, '동그라미'), Object.entries(CK.avatars).map(([id, a]) => el('button', { type: 'button', title: a[0], 'aria-label': a[0], 'aria-pressed': String(CK.S.avatar === id), onclick: () => { CK.set('avatar', id); draw(); } }, el('i', { style: { display: 'block', width: '26px', height: '26px', background: 'currentColor', '-webkit-mask': CK.avatarUrl(id) + ' center/contain no-repeat' } }))));

  // 첫 화면은 셋뿐. 나머지는 눌러 들어갔다가 뒤로 나온다.
  const TOP = { home: '꾸미기', widget: '위젯', tool: '설정' }, up = t => t === 'keep' ? 'tool' : 'home', kept = {};
  const go = t => { if (body) { kept[tab] = body.scrollTop; } const back = TOP[t] && !TOP[tab]; tab = t; q = ''; if (find) find.value = ''; draw(); body.scrollTop = back ? kept[t] || 0 : 0; if (t === 'font') CK.fonts.warm().then(() => tab === 'font' && draw()); };
  // 찾기: 어디에 있는지 몰라도 이름이나 비슷한 말로 바로 간다
  const flat = t => t.toLowerCase().replace(/\s/g, '');
  const WORDS = { all: '컨셉 테마 재질 스킨 디자인', shape: '둥글기 모서리 입체감 그림자 간격 카드', font: '글꼴 폰트 글자체 업로드', back: '배경 무늬 패턴 배경화면 그림판', icon: '아이콘 커서 로고',
    ava: '아바타 프사 네모 하트', nav: '사이드 메뉴 홈 알림 햄버거 숨기기', media: '이미지 액자 프레임', fx: '하트 마음 좋아요 이펙트 터지기 애니메이션 재게시 떨어지기 눈', motion: '모션 애니메이션 호버 빠르기', load: '스크롤바 로딩 발자국 고리', css: '내 디자인 코드 AI 지침 창 그림', mine: '저장 컨셉 프리셋', keep: '백업 내보내기 불러오기 초기화 새 파일 버전' };
  function results() {
    const w = flat(q), hit = (...t) => t.some(x => x && flat(x).includes(w));
    const pages = Object.entries(WORDS).filter(([k, t]) => hit(TABS[k][0], t)).map(([k]) => more(k, TABS[k][0]));
    const icons = Object.entries(CK.iconSlots).filter(([k, v]) => hit(v[0], { like: '하트 좋아요', retweet: '리트윗 리트', reply: '댓글 말풍선 멘션', bookmark: '저장', chat: '메시지 디엠', explore: '검색 돋보기' }[k])).map(([k, v]) => iconRow(k, v[0] + ' 아이콘'));
    const togs = Object.entries(TOG).filter(([, t]) => hit(...t)).map(([k]) => tog(k));
    const looks = ALL.filter(x => hit(x[1])).map(themeTile), cols = TINTS.filter(x => hit(x[1]));
    const wids = Object.values(WID).flatMap(Object.entries).filter(([id, d]) => CK.types[id] && hit(CK.types[id].name, d)).map(([id, d]) => widRow(id, d));
    const out = [icons.length && group('아이콘 모양', ...icons), togs.length && group('켜고 끄기', ...togs), looks.length && group('모습', el('div', { class: 'grid3' }, looks)), cols.length && group('색', el('div', { class: 'chips' }, cols.map(([v, n]) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(CK.S.tint === v), onclick: () => { CK.set('tint', v); draw(); } }, el('i', { style: { width: '14px', height: '14px', 'border-radius': '50%', background: v } }), n)))), wids.length && group('위젯', ...wids), pages.length && group('바꾸는 곳', ...pages)].filter(Boolean);
    return out.length ? out : [el('p', { class: 'hint' }, `"${q}"에 맞는 것이 없어요. 하트, 배경, 사진처럼 짧게 적어 보세요.`)];
  }
  function draw() {
    CK.pick?.draw(); if (!pane) return;
    side(); const y = body.scrollTop, f = act(), list = () => [...body.querySelectorAll('button,input')], i = f && body.contains(f) ? list().indexOf(f) : -1, top = TOP[tab];
    undo.disabled = !CK.canUndo();
    head.replaceChildren(...(top || q ? [el('b', {}, '촉감')] : [el('button', { type: 'button', class: 'txt back', onclick: () => { go(up(tab)); } }, el('i', { class: 'chev l', 'aria-hidden': 'true' }), TOP[up(tab)]), el('b', {}, TABS[tab][0])]));
    body.replaceChildren(...(q ? results() : TABS[tab][1]().flat()).filter(Boolean));
    body.scrollTop = y; if (i >= 0) list()[i]?.focus({ preventScroll: true });
    tabsEl.querySelectorAll('[role=tab]').forEach(b => { const on = !q && b.dataset.t === (top ? tab : up(tab)); b.setAttribute('aria-selected', String(on)); b.tabIndex = on || q ? 0 : -1; });
  }
  // 창은 바뀌는 것을 가리지 않는 쪽에. 넓으면 왼쪽 메뉴 위, 메뉴를 고칠 때와 좁은 화면은 오른쪽.
  function side() { const c = document.querySelector('[data-testid="primaryColumn"]')?.getBoundingClientRect(), left = !!c && c.left >= 392 && tab !== 'nav'; pane.classList.toggle('left', left); if (left) pane.style.setProperty('--pw', Math.min(392, Math.floor(c.left - 20)) + 'px'); CK.host.dataset.panel = left ? 'left' : 'right'; }
  addEventListener('resize', () => pane && side());
  function open(t) {
    if (typeof t === 'string' && TABS[t]) { tab = t; q = ''; if (pane) { find.value = ''; return draw(); } }
    if (pane) return close();
    CK.mount(); CK.pick?.stop(); setOut(false);
    body = el('div', { class: 'p-body', role: 'tabpanel' }); head = el('div', { class: 'p-h' });
    undo = el('button', { type: 'button', class: 'txt undo', title: '한 번 전으로', onclick: () => { CK.undoLook(); draw(); } }, '되돌리기');
    find = el('input', { class: 'field find', type: 'search', placeholder: '찾기: 하트, 배경, 글꼴', 'aria-label': '꾸밀 것 찾기', value: q, oninput: () => { q = find.value.trim(); body.scrollTop = 0; draw(); } });
    tabsEl = el('div', { class: 'p-tabs', role: 'tablist' }, Object.entries(TOP).map(([k, n]) => el('button', { type: 'button', role: 'tab', 'data-t': k, onclick: () => go(k) }, n)));
    tabsEl.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
      const ks = Object.keys(TOP), at = ks.indexOf(TOP[tab] ? tab : up(tab)); go(ks[(at + d + ks.length) % ks.length]); tabsEl.querySelector('[aria-selected=true]').focus();
    });
    pane = el('aside', { class: 'panel', role: 'dialog', 'aria-label': '꾸미기' },
      el('div', { class: 'p-top' }, head, undo, el('button', { type: 'button', class: 'txt', onclick: close }, '닫기')), find, tabsEl, body);
    pane.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (q) { q = find.value = ''; draw(); find.focus(); } else if (!TOP[tab]) go(up(tab)); else close(); });
    T.append(pane); side(); draw(); loadMine(); tabsEl.querySelector('[aria-selected=true]').focus({ preventScroll: true });
  }
  function close() { if (pane) { pane.remove(); pane = null; CK.host.removeAttribute('data-panel'); dock && main.focus({ preventScroll: true }); } }
  CK.on(() => { for (const b of T.querySelectorAll('.p-top .undo,.aim-u')) b.disabled = !CK.canUndo(); });
  CK.panel = { open, close, isOpen: () => !!pane };
  CK.parts = { group, pick, tog, quick, tints, shape, avatars, iconRow, slide, bgPick, row, trial: k => trial(k), tryBox: k => tryBox(k), patTiles, shapes: () => [['off', '끄기'], ...(CK.fxShapes || []).filter(x => x.id !== 'image').map(x => [x.id, x.name, CK.fxIcon && CK.fxIcon(x.id, 18)])] };

  // 오른쪽 단추: 평소엔 고양이 하나, 열면 이름이 적힌 차림표
  let out = false, menu, main, peeked = false;
  const setOut = v => { out = v; if (!dock) return; dock.classList.toggle('out', v); main.setAttribute('aria-expanded', String(v)); v && fillMenu(); };
  addEventListener('pointerdown', e => { if (out && !e.composedPath().includes(dock)) setOut(false); }, true);
  function fillMenu() {
    const item = (icon, name, fn, cls) => el('button', { type: 'button', class: 'dk ' + (cls || ''), title: name, onclick: () => { setOut(false); fn(); } }, ic(icon), el('span', {}, name));
    const flip = (icon, name, on, fn, cls) => el('button', { type: 'button', class: 'dk ' + (cls || ''), role: 'switch', title: name, 'aria-checked': String(on), onclick: () => { fn(); fillMenu(); badge(); } }, ic(icon), el('span', {}, name), el('i', { class: 'dk-s' }, on ? '켜짐' : '꺼짐'));
    menu.replaceChildren(...[
      item('M4 8.5l3-4.5h2.5a2.5 2.5 0 0 0 5 0H17l3 4.5-3.2 2V20H7.2v-9.5z', '꾸미기', () => pane || open('home')),
      item('M5 3l14 7.5-6 1.8L10 19z', '콕 집어 바꾸기', () => { close(); CK.pick.start(); }),
      item('M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM16.5 14v6M13.5 17h6', '위젯 넣기', () => { close(); open('widget'); }),
      CK.drawer != null && item('M4 5h16v14H4zM4 12h16M10 8.5h4M10 15.5h4', '위젯 서랍', () => CK.toggleDrawer(), 'draw'),
      
      flip('M12 3.5l1.7 5.3 5.3 1.7-5.3 1.7L12 17.5l-1.7-5.3L5 10.5l5.3-1.7zM19 16v4M17 18h4', 'AI 표기 자동', !!CK.S.ai, () => CK.set('ai', !CK.S.ai), 'ai'),
      flip('M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM4 20L20 4', '사진 가리기', !!CK.S.shy, () => CK.set('shy', !CK.S.shy), 'shy'),
      flip('M4 6h16M7 12h10M10 18h4', '집중 보기', !!CK.S.focus, () => { CK.toggleFocus(); setOut(false); }, 'focus'),
      flip('M4 7h11v11H4zM9 4h11v11h-2', '원래 X 보기', !!CK.paused, () => CK.pause(!CK.paused), 'peek')
    ].filter(Boolean));
  }
  function badge() { main.querySelector('.dk-b').textContent = CK.paused ? '쉼' : CK.S.focus ? '집중' : ''; main.setAttribute('aria-label', `촉감 차림표${CK.S.ai ? ', AI 표기 자동 켜짐' : ''}`); }
  CK.dropDock = () => { dock && dock.remove(); dock = null; };
  CK.drawDock = () => {
    if (!CK.S.dock) { dock && dock.remove(); dock = null; return; }
    CK.mount();
    if (!dock) {
      menu = el('div', { class: 'dk-m' });
      main = el('button', { type: 'button', class: 'more', title: '촉감', 'aria-haspopup': 'true', 'aria-expanded': 'false', onclick: e => { setOut(!out); if (out && !e.detail) menu.querySelector('button').focus(); } }, CK.shapeEl('cat', 26), el('b', { class: 'dk-b' }));
      dock = el('nav', { class: 'dock', 'aria-label': '촉감' }, menu, main);
      dock.addEventListener('keydown', e => {
        if (e.key === 'Escape' && out) { setOut(false); main.focus(); }
        const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d || !out) return;
        const a = [...dock.querySelectorAll('button')]; e.preventDefault(); a[(a.indexOf(act()) + d + a.length) % a.length].focus();
      });
      T.append(dock);
    }
    badge(); if (out) fillMenu();
  };

  CK.toolCss(`
  .dock{position:absolute;right:var(--dr,26px);bottom:var(--db,146px);display:grid;justify-items:end;gap:8px;pointer-events:none;z-index:60000}
  :host-context([data-xopen]) .dock{right:var(--xgap)!important}
  .dock button{pointer-events:auto;border:0;color:var(--ck-text)}
  :host-context([data-bar=icon]) .dock{right:var(--dr,44px)}
  .dock .more{position:relative;width:var(--ds,54px);height:var(--ds,54px);display:grid;place-items:center;background:var(--ck-card);border-radius:min(calc(var(--ck-round) + 4px),20px);box-shadow:var(--ck-pill)}
  .dock .more:hover i{rotate:-8deg}.dock .more i{transition:rotate .15s}
  .dk-b{position:absolute;right:-5px;top:-5px;padding:1px 6px;border-radius:9px;background:var(--ck-fill);color:var(--ck-onfill);font:700 11px/17px system-ui,sans-serif}.dk-b:empty{display:none}
  .dk-m{display:none;width:230px;padding:7px;background:var(--ck-card);border-radius:min(var(--ck-round),20px);box-shadow:var(--ck-float)}.dock.out .dk-m{display:grid}
  .dk{display:flex;align-items:center;gap:12px;padding:10px 11px;background:none;border-radius:min(var(--ck-round),12px);text-align:left;font-size:15px}.dk:hover{background:var(--ck-well)}.dk span{flex:1}.dk svg{flex:none}
  .dk-s{font-style:normal;font-size:13px;color:var(--ck-muted)}.dk[aria-checked=true] .dk-s{color:var(--ck-ink);font-weight:700}
  :host-context([data-size=phone]) .dock{right:auto;left:10px;bottom:66px;justify-items:start;transition:translate .2s}:host-context([data-size=phone][data-down]) .dock:not(.out){translate:-74px 0}
  :host-context([data-size=phone]) .panel{left:8px;right:8px;top:auto;bottom:8px;width:auto;height:min(76vh,680px)}
  :host-context([data-size=phone]) .row input[type=range]{width:52%}
  @media (hover:none){.chip{padding:10px 14px}.shapes button{height:46px}.tints button{width:38px;height:38px}.dk{padding:13px 11px}}
  .panel{position:absolute;right:16px;top:16px;bottom:16px;width:min(392px,calc(100vw - 32px));display:flex;flex-direction:column;pointer-events:auto;background:var(--ck-page);border-radius:min(var(--ck-round),24px);box-shadow:var(--ck-float);z-index:90000;overflow:hidden}
  .panel.left{left:10px;right:auto;width:var(--pw)}
  .p-top{display:flex;align-items:center;gap:2px;padding:12px 10px 8px 20px}.p-h{flex:1;display:flex;align-items:center;gap:8px;min-width:0;font-size:17px}.p-h .back{display:flex;align-items:center;gap:6px;margin-left:-10px;font-size:14px;color:var(--ck-muted)}
  .find{width:auto;margin:0 20px;background:var(--ck-well);border-color:transparent}.find:focus{background:var(--ck-page)}
  .p-tabs{display:flex;margin-top:6px;padding:0 12px;border-bottom:1px solid var(--ck-line)}
  .p-tabs button{flex:1;padding:11px 0;font-size:15px;border:0;background:none;border-bottom:3px solid transparent;margin-bottom:-1px;color:var(--ck-muted);white-space:nowrap}
  .p-tabs [aria-selected=true]{color:var(--ck-text);font-weight:700;border-color:var(--ck-ink)}
  .p-tabs button:focus-visible{outline-offset:-3px}
  .chev{flex:none;width:8px;height:8px;border:solid var(--ck-muted);border-width:0 2px 2px 0;rotate:-45deg}.chev.l{rotate:135deg}
  .aim{display:flex;align-items:center;gap:14px;width:100%;margin-bottom:24px;padding:13px 16px;border:0;border-radius:12px;background:var(--ck-fill);color:var(--ck-onfill);text-align:left}.aim b,.aim small{display:block}.aim b{font-size:15px}.aim small{font-size:13px;opacity:.82}.aim:hover{opacity:.9}.aim svg{flex:none}
  .h-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.h-row h3{margin:0}.h-row .txt{margin-right:-8px;color:var(--ck-muted)}
  .go{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 4px 0 0;border:0;border-bottom:1px solid var(--ck-line);background:none;text-align:left}.go span{flex:1}.go small{color:var(--ck-muted);font-size:13px}.go:hover span{text-decoration:underline;text-underline-offset:4px}
  .wid{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--ck-line)}.wid>div{flex:1;min-width:0}.wid b,.wid small{display:block}.wid b{font-weight:600}.wid small{color:var(--ck-muted);font-size:13px}.wid .btn{flex:none;padding:7px 12px;font-size:13px}
  .p-body{flex:1;overflow:auto;padding:16px 20px 24px;scrollbar-width:thin;scrollbar-color:var(--ck-line) transparent}
  .grp{margin:0 0 22px}h3{margin:0 0 10px;font-size:14px;font-weight:700}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 12px}.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px 10px}
  .tile{display:block;padding:0;border:0;background:none;font-size:12.5px;line-height:1.3}
  .tile .smp{outline:2px solid transparent;outline-offset:2px}.tile[aria-pressed=true] .smp{outline-color:var(--t)}.tile[aria-pressed=true]{font-weight:800}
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
  .seg{display:flex;gap:4px;padding:4px;background:var(--ck-well);border-radius:12px}.seg button{flex:1;padding:8px 4px;border:0;border-radius:9px;background:none;color:var(--ck-muted)}.seg [aria-pressed=true]{background:var(--ck-page);color:var(--ck-text);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.18)}
  .moods{display:grid;gap:8px;margin-bottom:34px}.mood{padding:11px 14px;border:1.5px solid var(--ck-line);border-radius:min(var(--ck-round),14px);background:var(--ck-card);text-align:left}.mood b,.mood small{display:block}.mood small{color:var(--ck-muted)}.mood[aria-pressed=true]{border-color:var(--ck-ink);box-shadow:inset 0 0 0 1px var(--ck-ink)}
  .load-try{min-height:84px;display:grid;place-items:center;margin-bottom:8px;border-radius:12px;background:var(--ck-well)}
  .artr{display:flex;align-items:center;gap:8px;min-height:44px;border-bottom:1px solid var(--ck-line)}.artr>span{flex:1}.artr input[type=range]{width:120px;margin:0;accent-color:var(--ck-ink)}
  .css-t{margin-top:8px;font:13px/1.6 ui-monospace,Consolas,monospace;resize:vertical;white-space:pre;tab-size:2}.css-s{margin:6px 0;font-size:13px;color:var(--ck-muted)}
  .wn-row{display:flex;gap:8px}.wn-row .btn{flex:none}.row .chips{flex:none}.pick-del{display:block;margin:4px auto 0;border:0;background:none;font-size:12px;color:var(--ck-muted)}.ico.bare{border:0}
  .btns{display:flex;flex-wrap:wrap;gap:8px}
  .ico{border-bottom:1px solid var(--ck-line)}.ico-h{display:flex;align-items:center;justify-content:space-between;width:100%;padding:11px 4px;border:0;background:none}
  .now{display:grid;place-items:center;min-width:28px;height:26px;font-style:normal;font-size:13px;color:var(--ck-muted)}
  .shapes{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:2px 0 14px}.shapes button{height:40px;display:grid;place-items:center;border:0;border-radius:10px;background:var(--ck-well)}
  .shapes .wide{grid-column:span 2}.shapes button[aria-pressed=true]{background:var(--ck-ink);color:var(--ck-onink)}
  `);
})();
