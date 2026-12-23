// 배경 무늬와 컨셉 묶음
(() => {
  const tile = (w, h, body) => ({ w, h, body });
  const sh = (id, x, y, s, r, f, o = 1) => {
    const [, d, st] = CK.shapes[id];
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s / 24}) translate(-12 -12)" opacity="${o}">${st ? `<path d="${st}" fill="none" stroke="${f}" stroke-width="2" stroke-linecap="round"/>` : `<path d="${d}" fill="${f}" fill-rule="evenodd"/>`}</g>`;
  };
  const scatter = (a, b) => (p, q) => tile(120, 120, sh(a, 26, 28, 26, -14, p) + sh(b, 88, 40, 16, 18, q) + sh(b, 34, 86, 15, 10, q) + sh(a, 92, 94, 24, 12, p));
  // p: 진한 색, q: 연한 색, k: 바탕
  const P = {
    none: ['없음', null],
    gingham: ['체크', (p, q) => tile(48, 48, `<rect width="24" height="48" fill="${q}" opacity=".6"/><rect width="48" height="24" fill="${q}" opacity=".6"/><rect width="24" height="24" fill="${p}" opacity=".45"/>`)],
    tartan: ['타탄', (p, q) => tile(96, 96, `<g fill="${q}" opacity=".55"><rect x="12" width="36" height="96"/><rect y="12" width="96" height="36"/></g><g stroke="${p}" stroke-width="2.5" opacity=".8"><path d="M72 0v96M78 0v96M0 72h96M0 78h96"/></g><g stroke="#fff" stroke-width="1.5" opacity=".5"><path d="M30 0v96M0 30h96"/></g>`)],
    argyle: ['마름모', (p, q) => tile(72, 108, `<path d="M36 0L72 54 36 108 0 54z" fill="${q}" opacity=".7"/><path d="M0 0l72 108M72 0L0 108" stroke="${p}" stroke-width="1.5" stroke-dasharray="5 4"/>`)],
    star: ['별', scatter('star', 'star')],
    dot: ['땡땡이', (p, q) => tile(44, 44, `<circle cx="11" cy="11" r="6" fill="${q}"/><circle cx="33" cy="33" r="6" fill="${p}" opacity=".7"/>`)],
    halftone: ['망점', (p) => tile(14, 14, `<circle cx="3.500" cy="3.500" r="1.900" fill="${p}"/><circle cx="10.500" cy="10.500" r="1.900" fill="${p}"/>`)],
    heart: ['하트', scatter('heart', 'heart')],
    stripe: ['줄무늬', (p, q) => tile(40, 40, `<rect width="20" height="40" fill="${q}" opacity=".75"/>`)],
    diagonal: ['사선', (p, q) => tile(36, 36, `<path d="M-9 9L9-9M0 36L36 0M27 45l18-18" stroke="${q}" stroke-width="11"/>`)],
    grid: ['모눈', (p, q) => tile(100, 100, `<path d="M20 0v100M40 0v100M60 0v100M80 0v100M0 20h100M0 40h100M0 60h100M0 80h100" stroke="${q}" stroke-width="1"/><path d="M0 0h100M0 0v100" stroke="${p}" stroke-width="2"/>`)],
    ruled: ['줄공책', (p, q) => tile(32, 32, `<path d="M0 31h32" stroke="${p}" stroke-width="1.500"/>`)],
    scribble: ['크레용 낙서', (p, q) => tile(260, 260, `<filter id="g" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -8 5"/><feComposite in="SourceGraphic" operator="in"/></filter><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="7" filter="url(#g)"><path stroke="${p}" d="M28 58c8-26 34-28 36-6s-24 26-22 6 34-24 44-2"/><path stroke="${q}" d="M150 34l12 26 28 2-21 18 7 27-25-15-25 16 7-29-21-17 28-2z"/><path stroke="${p}" d="M56 214c-26-20-36-36-24-48 9-9 20-3 24 8 5-11 17-16 25-6 10 13-3 29-25 46z"/><path stroke="${q}" d="M136 176q12-18 24 0t24 0 24 0M136 200q12-18 24 0t24 0 24 0"/><path stroke="${p}" d="M212 120c14-10 26 4 16 14s-24 0-18-10"/></g>`)],
    cloud: ['구름', scatter('cloud', 'drop')],
    paw: ['발바닥', scatter('paw', 'fish')],
    gothic: ['고딕 인형방', (p, q) => tile(140, 140, sh('bat', 36, 36, 38, 0, p) + sh('cross', 106, 36, 28, 0, q) + sh('cross', 36, 106, 28, 0, q) + sh('ribbon', 106, 106, 32, 0, p))],
    ribbon: ['리본', scatter('ribbon', 'heart')],
    flower: ['꽃', scatter('flower', 'clover')],
    snow: ['눈송이', scatter('snow', 'snow')],
    ghost: ['유령', scatter('ghost', 'moon')],
    chess: ['체스판', (p, q) => tile(56, 56, `<path d="M0 0h28v28H0zM28 28h28v28H28z" fill="${q}" opacity=".7"/>`)],
    wave: ['물결', (p, q) => tile(60, 30, `<g fill="none" stroke="${q}" stroke-width="2"><circle cx="30" cy="30" r="28"/><circle cx="30" cy="30" r="20"/><circle cx="30" cy="30" r="12"/><circle cx="0" cy="15" r="0"/></g>`)],
    music: ['음표', scatter('note', 'star')]
  };
  CK.patterns = P;
  CK.patternCss = (id, s = CK.S, dark = CK.dark) => {
    const f = P[id] && P[id][1]; if (!f) return null;
    const { lch, toLch } = Chokgam, { c, h } = toLch(s.tint), k = s.patStrong / 100 * (s.readable ? .45 : 1), C = m => Math.min(m, c * 1.1);
    const p = dark ? lch(.3 + .24 * k, C(.09), h) : lch(.9 - .2 * k, C(.03 + .08 * k), h);
    const q = dark ? lch(.26 + .17 * k, C(.07), h) : lch(.93 - .12 * k, C(.02 + .06 * k), h);
    const t = f(p, q), z = s.patSize / 100;
    return { image: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${t.w}" height="${t.h}">${t.body}</svg>`)}")`, size: `${t.w * z}px ${t.h * z}px` };
  };

  const base = { pattern: 'none', patSize: 100, patStrong: 50, bgImage: '', font: '', icons: {}, logo: '', bar: 'icon', barIcon: '', css: '', photo: 'auto', loadAnim: 'walk', fxFall: 'off', fxClick: 'off', fxTrail: 'off', fxLike: 'heart', fxRt: 'star', round: 22, depth: 60, gap: 12, loader: '', avatar: '', cursor: '', enterAnim: 'rise', hoverAnim: 'none', btnAnim: 'press', pageAnim: 'fade', bgMove: 'none', widgetAnim: 'pop', fxStyle: 'float', likeAnim: 'soft', rtAnim: 'spin', bmAnim: 'fall', replyAnim: 'none', fxRing: false };
  const set = (name, o) => ({ name, set: { ...base, ...o } });
  CK.concepts = {
    clean: set('깔끔한 플랫', { theme: 'flat', tint: '#8b7bc0', round: 16, gap: 10 }),
    mono: set('흑백 플랫', { theme: 'flat', tint: '#6b6d75', round: 8, gap: 8, likeAnim: 'beat' }),
    jelly: set('말랑 젤리', { theme: 'clay', tint: '#8b7bc0' }),
    gothic: set('고딕 인형방', { theme: 'clay', tint: '#75708c', pattern: 'gothic', logo: 'bat', loader: 'moon', likeAnim: 'flip', icons: { like: 'bat', bookmark: 'cross', retweet: 'ribbon' }, fxLike: 'bat', fxRt: 'ribbon', cursor: 'bat', hoverAnim: 'tilt', bgMove: 'drift' }),
    cat: set('고양이 다방', { theme: 'clay', tint: '#a8744f', pattern: 'paw', logo: 'cat', icons: { like: 'paw', reply: 'cat', bookmark: 'fish', home: 'cat' }, fxLike: 'paw', fxRt: 'paw', loader: 'paw', likeAnim: 'jump', avatar: 'cat', cursor: 'paw', enterAnim: 'pop' }),
    postit: set('포스트잇 벽', { theme: 'postit', tint: '#c9a13b', pattern: 'grid', font: 'pen', round: 2, gap: 20, icons: { like: 'star' }, fxLike: 'star', enterAnim: 'drop', hoverAnim: 'wiggle' }),
    crayon: set('크레용 스케치북', { theme: 'crayon', tint: '#d9663b', likeAnim: 'wiggle', loader: 'flower', pattern: 'scribble', patStrong: 35, font: 'gaegu', gap: 14, icons: { like: 'heart', retweet: 'flower', reply: 'bubble', bookmark: 'star', home: 'house' }, fxLike: 'heart', fxRt: 'star', avatar: 'flower', enterAnim: 'swing' }),
    scrap: set('다이어리 꾸미기', { theme: 'scrap', tint: '#b5788f', pattern: 'ruled', font: 'gamja', round: 4, gap: 26, icons: { like: 'ribbon', reply: 'letter', bookmark: 'clover' }, fxLike: 'ribbon' }),
    comic: set('만화 원고', { theme: 'comic', fxRing: true, likeAnim: 'beat', loader: 'star', tint: '#55585f', pattern: 'halftone', patStrong: 40, round: 6, gap: 18, depth: 50, icons: { reply: 'bubble', like: 'star' }, fxLike: 'star' }),
    retro: set('옛날 컴퓨터', { theme: 'retro', tint: '#3f7f86', pattern: 'chess', patStrong: 40, font: 'galmuri', round: 0, gap: 14 }),
    pixel: set('도트 게임', { theme: 'pixel', tint: '#5d9468', pattern: 'chess', font: 'galmuri', round: 0, gap: 20, icons: { like: 'crown', bookmark: 'moon' }, fxLike: 'confetti' }),
    picnic: set('체크 식탁보', { theme: 'flat', tint: '#d0506a', pattern: 'gingham', icons: { like: 'cake' }, fxLike: 'heart' }),
    school: set('교복 타탄', { theme: 'scrap', tint: '#4d6fa3', pattern: 'tartan', round: 8, gap: 24 }),
    berry: set('딸기 우유', { theme: 'clay', tint: '#dd6d92', pattern: 'heart', likeAnim: 'jelly', loader: 'heart', round: 28, icons: { retweet: 'ribbon' }, fxRt: 'heart' }),
    night: set('별 헤는 밤', { theme: 'glass', tint: '#5a68b8', pattern: 'star', patStrong: 65, icons: { like: 'star', bookmark: 'moon' }, fxLike: 'star', fxTrail: 'sparkle', avatar: 'star', bgMove: 'drift', cursor: 'star' }),
    winter: set('눈 오는 날', { theme: 'neu', tint: '#6d9cc4', pattern: 'snow', patStrong: 35, icons: { like: 'snow' }, fxLike: 'snow', fxFall: 'snow', bgMove: 'sway' }),
    spring: set('꽃 피는 날', { theme: 'glass', tint: '#cf7f9e', pattern: 'flower', icons: { like: 'flower', bookmark: 'clover' }, fxLike: 'petal', fxFall: 'petal' }),
    haunted: set('유령의 집', { theme: 'crayon', tint: '#7a5fae', pattern: 'ghost', font: 'gamja', icons: { like: 'ghost', bookmark: 'moon', reply: 'bat' }, fxLike: 'bat' }),
    sea: set('파도 소리', { theme: 'glass', tint: '#3d8fa8', pattern: 'wave', icons: { like: 'drop', reply: 'fish' }, fxLike: 'bubble', fxFall: 'bubble' }),
    note: set('시험공부 공책', { theme: 'flat', tint: '#4a8fb5', pattern: 'grid', round: 10, gap: 10 })
  };
  // 컨셉은 재질과 색이 주인공이다. 무늬, 아이콘, 움직임을 한꺼번에 다 켜면 글이 묻혀서 기본은 은은하게만 얹는다.
  CK.DECO = [['soft', '은은하게'], ['mid', '적당히'], ['full', '전부']];
  CK.tame = (s, level = CK.S.deco) => {
    if (level === 'full') return { ...s, icons: { ...s.icons } };
    const soft = level !== 'mid', only = (o, ks) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ks.includes(k)));
    const t = { ...s, icons: only(s.icons, soft ? ['like'] : ['like', 'retweet', 'bookmark']), patStrong: Math.round(Math.min((s.patStrong ?? 50) * (soft ? .42 : .7), soft ? 22 : 38)), fxFall: 'off', fxTrail: 'off', fxClick: 'off', fxRing: false, bgMove: 'none', cursor: '', avatar: '' };
    if (soft) Object.assign(t, { font: '', logo: '', hoverAnim: 'lift', enterAnim: 'rise', pageAnim: 'fade', likeAnim: 'soft', rtAnim: 'spin', bmAnim: 'fall', replyAnim: 'none', iconHover: 'beat', avHover: 'none', navHover: s.navHover === undefined ? undefined : 'slide', photo: 'line', depth: Math.round((s.depth ?? 60) * .75) });
    for (const k in t) if (t[k] === undefined) delete t[k];
    return t;
  };
  CK.useConcept = (id, own) => {
    const c = own || CK.concepts[id], keep = { ...CK.S, icons: { ...CK.S.icons } };
    CK.set({ ...(own ? { ...c.set, icons: { ...c.set.icons } } : CK.tame(c.set)), concept: id || '' });
    if (id) CK.local.get('used', []).then(u => { CK.used = [id, ...u.filter(x => x !== id)].slice(0, 3); CK.local.set('used', CK.used); });
    if (!CK.panel?.isOpen()) CK.toast({ key: 'concept', title: `${c.name}으로 갈아입었어요.`.replace(/([가-힣])으로/, (m, x) => { const j = (x.charCodeAt(0) - 44032) % 28; return x + (j && j !== 8 ? '으로' : '로'); }), action: '되돌리기', onaction: () => CK.set(keep) });
  };
})();
