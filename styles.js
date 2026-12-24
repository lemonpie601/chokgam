// 디자인 스타일. 하나를 한 번 적으면 X 의 글과 단추, 위젯, 설정 창의 견본에 같은 모양으로 입힌다.
// 움직임은 넣지 않는다. 모두 멈춰 있는 그림이고, 글자가 놓이는 자리는 늘 카드 색으로 깐다.
(() => {
  const svg = (w, h, body, extra = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" ${extra}>${body}</svg>`)}")`;
  const mix = (c, p, d = 'transparent') => `color-mix(in srgb,${c} ${p}%,${d})`;
  // 종이 결. 옅은 얼룩만 남긴다.
  const grain = (c, a, f = '.8 .8') => svg(220, 220, `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.9 -0.32"/><feComposite in2="SourceGraphic" operator="in" result="a"/><feFlood flood-color="${c}"/><feComposite in2="a" operator="in"/></filter><rect width="220" height="220" fill="#000" filter="url(#n)" opacity="${a}"/>`);
  const glow = (...l) => l.map(([w, h, x, y, c, e = 70]) => `radial-gradient(${w}vw ${h}vh at ${x}% ${y}%,${c},transparent ${e}%)`).join(',');
  const SERIF = '"Nanum Myeongjo","KoPubWorldBatang","Noto Serif KR","Noto Serif CJK KR","Batang",Georgia,serif', SANS = '"Helvetica Neue",Helvetica,"Pretendard","Noto Sans KR","Noto Sans CJK KR",Arial,sans-serif', MONO = '"D2Coding","JetBrains Mono",Consolas,"Noto Sans Mono CJK KR",monospace';
  const foil = 'linear-gradient(115deg,#ffc4dd,#ffe9b8 18%,#c6f5d8 36%,#b9e6ff 54%,#d3c8ff 72%,#ffc4dd 90%)', foilD = 'linear-gradient(115deg,#8a4a68,#84703c 18%,#3f7a5a 36%,#3a6c8c 54%,#5d4f96 72%,#8a4a68 90%)';
  const gold = dark => dark ? '#d3b06a' : '#9a7424';

  const SM = ':is(.w-refresh,.w-clock,.w-dday,.w-timer)';

  // 비스듬히 들어온 빛 줄기. 유리 밖에서는 또렷하고 유리 뒤에서는 뿌예진다.
  const beam = (a, b) => `linear-gradient(116deg,transparent 0 11%,${mix('#fff', a)} 11.1% 19%,transparent 19.1% 22%,${mix('#fff', b)} 22.1% 24%,transparent 24.1% 57%,${mix('#fff', b)} 57.1% 70%,transparent 70.1% 73%,${mix('#fff', a)} 73.1% 75%,transparent 75.1%)`;
  const weave = () => ({ soft: .3, mid: .65 }[CK.S.deco] || 1); // 천의 결도 세기를 따른다
  const FR = 10; // 유리 틀의 두께

  const X = CK.styles = {
    aero: {
      name: '유리창',
      back: (v, d) => `${beam(d ? 5 : 42, d ? 3 : 26)},${glow([64, 60, 6, 4, v.q1, 74], [60, 64, 98, 26, v.q2, 74], [70, 58, 40, 108, v.q3, 74])},var(--ck-page)`,
      // 가운데는 글이 놓이는 흰 판, 둘레는 뒤가 비치는 유리 틀. 틀 위에 빛이 비스듬히 걸린다.
      card: (v, d) => `border:${FR}px solid transparent;background:linear-gradient(${mix('var(--ck-card)', d ? 90 : 92)} 0 0) padding-box,linear-gradient(116deg,${mix('#fff', d ? 26 : 78)},${mix('#fff', d ? 7 : 26)} 90px,${mix('#fff', d ? 16 : 56)} 91px 150px,${mix('#fff', d ? 6 : 24)} 260px) border-box,linear-gradient(${mix('var(--ck-ink)', d ? 20 : 13)} 0 0) border-box;box-shadow:0 0 0 1px ${mix('var(--ck-ink)', d ? 46 : 34)},inset 0 0 0 1px ${mix('var(--ck-ink)', d ? 40 : 26)},0 10px 22px -14px ${mix('#000', d ? 90 : 60)}`,
      line: true, round: true, glass: 'blur(12px) saturate(1.5)',
      // 이어진 글은 틀의 옆면만 이어 붙인다
      join: (v, d) => `background:linear-gradient(${mix('var(--ck-card)', d ? 90 : 92)} 0 0) padding-box,linear-gradient(${mix('#fff', d ? 9 : 34)} 0 0) border-box,linear-gradient(${mix('var(--ck-ink)', d ? 20 : 13)} 0 0) border-box;box-shadow:0 0 0 1px ${mix('var(--ck-ink)', d ? 46 : 34)},inset 1px 0 0 ${mix('var(--ck-ink)', d ? 40 : 26)},inset -1px 0 0 ${mix('var(--ck-ink)', d ? 40 : 26)}`,
      page: (P, v, d) => `${P} [data-ck-cell] article{border-radius:max(0px,calc(var(--ck-round) - ${FR}px))!important}${P} ${CARD}::before{content:"";position:absolute;inset:-${FR}px;border-radius:var(--ck-round);box-shadow:inset 0 0 0 1px ${mix('#fff', d ? 28 : 88)};pointer-events:none}${P} [data-ck-card~="next"]::before{bottom:-30px}${P} [data-ck-card~="prev"]::before{top:-30px}`,
      wcard: (v, d) => `border:0;background:linear-gradient(116deg,${mix('#fff', d ? 24 : 78)},${mix('#fff', d ? 7 : 28)} 90px,${mix('#fff', d ? 15 : 58)} 91px 150px,${mix('#fff', d ? 6 : 26)} 260px),linear-gradient(${mix('var(--ck-ink)', d ? 20 : 13)} 0 0);box-shadow:0 0 0 1px ${mix('var(--ck-ink)', d ? 46 : 34)},inset 0 0 0 1px ${mix('#fff', d ? 28 : 88)},0 10px 22px -14px ${mix('#000', d ? 90 : 60)}`,
      title: 'text-shadow:0 0 4px var(--ck-card),0 0 8px var(--ck-card),0 0 12px var(--ck-card)',
      body: `margin:0 ${FR}px ${FR}px;padding:12px;background:color-mix(in srgb,var(--ck-card) 92%,transparent);border-radius:max(4px,calc(var(--ck-round) - ${FR}px));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ck-ink) 26%,transparent)`,
      btn: (v, d) => `background:linear-gradient(${mix('#fff', 26, 'var(--ck-fill)')},${mix('#fff', 9, 'var(--ck-fill)')} 50%,var(--ck-fill) 50.5%);border:0;box-shadow:inset 0 0 0 1px ${mix('#fff', d ? 26 : 44)},0 0 0 1px ${mix('var(--ck-ink)', 60)}`,
      here: (v, d) => `background:linear-gradient(${mix('#fff', d ? 20 : 74)},${mix('#fff', d ? 9 : 34)} 50%,${mix('#fff', d ? 4 : 18)} 50.5%);box-shadow:inset 0 0 0 1px ${mix('#fff', d ? 26 : 88)},0 0 0 1px ${mix('var(--ck-ink)', d ? 44 : 30)}`,
      well: (v, d) => `background:${mix('var(--ck-card)', d ? 60 : 72)};box-shadow:inset 0 0 0 1px ${mix('#fff', d ? 18 : 80)},0 0 0 1px ${mix('var(--ck-ink)', d ? 44 : 30)}`
    },
    glass: { back: v => `${glow([70, 70, 8, 6, v.p1], [60, 70, 96, 40, v.p2], [70, 60, 40, 108, v.p3])},var(--ck-page)`, only: true },
    skeuo: {
      name: '스큐어모피즘',
      back: (v, d) => `repeating-linear-gradient(0deg,${mix('#000', (d ? 14 : 5) * weave())} 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,${mix('#fff', (d ? 3 : 26) * weave())} 0 1px,transparent 1px 3px),var(--ck-page)`,
      card: (v, d) => `background:linear-gradient(${mix('#fff', d ? 7 : 70, 'var(--ck-card)')},var(--ck-card) 46px,${mix('#000', d ? 12 : 4, 'var(--ck-card)')});border:1px solid ${mix('#000', d ? 60 : 26)};box-shadow:inset 0 1px 0 ${mix('#fff', d ? 16 : 95)},0 1px 1px ${mix('#000', 22)},0 5px 9px -3px ${mix('#000', d ? 70 : 32)}`, line: true,
      join: (v, d) => `background:var(--ck-card)`,
      btn: () => `background:linear-gradient(${mix('#fff', 13, 'var(--ck-fill)')},var(--ck-fill) 52%,${mix('#000', 22, 'var(--ck-fill)')});border:1px solid ${mix('#000', 45, 'var(--ck-fill)')};box-shadow:inset 0 1px 0 ${mix('#fff', 42)},0 1px 2px ${mix('#000', 45)}`,
      well: () => `box-shadow:inset 0 2px 4px ${mix('#000', 26)},0 1px 0 ${mix('#fff', 60)}`,
      bar: (v, d) => `background:linear-gradient(${mix('#fff', d ? 8 : 55, 'var(--ck-well)')},${mix('#000', 7, 'var(--ck-well)')});border-bottom:1px solid ${mix('#000', 24)};border-radius:inherit;border-bottom-left-radius:0;border-bottom-right-radius:0;margin-bottom:10px`,
      here: () => `background:var(--ck-well);box-shadow:inset 0 2px 5px ${mix('#000', 24)}`
    },
    liquid: {
      name: '리퀴드 글래스',
      back: v => `${glow([62, 66, 10, 8, v.p1], [58, 62, 94, 30, v.p2], [72, 62, 46, 106, v.p3], [36, 40, 60, 44, v.p1, 72])},var(--ck-page)`,
      card: (v, d) => `background:${mix('var(--ck-card)', d ? 72 : 76)};border:0;box-shadow:inset 0 1px 1px ${mix('#fff', d ? 34 : 98)},inset 0 -1px 1px ${mix('#fff', d ? 12 : 60)},inset 0 0 0 1px ${mix('#fff', d ? 9 : 42)},inset 0 0 18px ${mix('#fff', d ? 5 : 46)},0 12px 26px -18px ${mix('#000', d ? 90 : 46)}`,
      join: (v, d) => `box-shadow:inset 1px 0 0 ${mix('#fff', d ? 12 : 60)},inset -1px 0 0 ${mix('#fff', d ? 12 : 60)}`, blur: 'blur(18px) saturate(1.6)',
      btn: (v, d) => `background:linear-gradient(${mix('#fff', 14, 'var(--ck-fill)')},var(--ck-fill) 60%);border:0;border-radius:999px;box-shadow:inset 0 1px 1px ${mix('#fff', 62)},inset 0 -1px 2px ${mix('#fff', 22)},0 6px 14px -8px ${mix('#000', 70)}`,
      here: (v, d) => `background:${mix('var(--ck-card)', 70)};box-shadow:inset 0 1px 1px ${mix('#fff', d ? 34 : 98)},inset 0 0 0 1px ${mix('#fff', d ? 10 : 50)}`,
      well: (v, d) => `background:${mix('var(--ck-card)', d ? 55 : 62)};border-radius:999px;box-shadow:inset 0 1px 1px ${mix('#fff', d ? 26 : 90)},inset 0 0 0 1px ${mix('#fff', d ? 9 : 46)}`
    },
    material: {
      name: '머티리얼',
      card: () => 'border:0;box-shadow:none',
      wcard: (v, d) => `box-shadow:0 1px 2px ${mix('#000', d ? 60 : 24)},0 1px 3px 1px ${mix('#000', d ? 32 : 12)}`,
      btn: (v, d) => `border:0;border-radius:18px;box-shadow:0 1px 2px ${mix('#000', 30)},0 2px 6px 2px ${mix('#000', 13)}`,
      here: () => `background:var(--ck-p1);border-radius:999px`, well: () => `border-radius:999px;box-shadow:none`,
      bar: () => 'height:44px', title: 'font-size:15px;font-weight:600'
    },
    bento: {
      name: '벤토',
      card: () => 'border:0;box-shadow:none', n: { 1: () => `background:${mix('var(--ck-p1)', 46, 'var(--ck-card)')}`, 3: () => `background:${mix('var(--ck-p2)', 32, 'var(--ck-card)')}` },
      btn: () => 'border:0;border-radius:20px;box-shadow:none', well: () => 'border-radius:20px;box-shadow:none', here: () => 'background:var(--ck-card)',
      page: P => `${P} [data-ck-media]{border-radius:18px!important}`,
      // 작은 위젯은 한 줄에 둘씩 도시락 칸처럼
      host: H => `${H} .rack:not(.drawer){display:grid;grid-template-columns:1fr 1fr;align-content:start;gap:12px}${H} .rack:not(.drawer)>*{grid-column:1/-1;margin:0}${H} .rack:not(.drawer)>${SM}:has(+ ${SM}),${H} .rack:not(.drawer)>${SM}+${SM}{grid-column:auto;min-width:0}`
    },
    swiss: {
      name: '스위스',
      card: () => 'background:transparent;border:0;border-top:4px solid var(--ck-frame);border-radius:0;box-shadow:none', flatPrev: true,
      wcard: () => 'background:var(--ck-page)', font: SANS, who: 'font-weight:800;letter-spacing:-.01em',
      btn: () => 'border:0;border-radius:0;box-shadow:none', well: () => 'background:transparent;border-radius:0;box-shadow:inset 0 -2px 0 var(--ck-frame)',
      here: () => 'background:var(--ck-ink);border-radius:0;color:var(--ck-onink)', hereText: 'var(--ck-onink)',
      bar: () => 'height:40px;padding-left:0', title: `font:800 17px/1.2 ${SANS}`, body: 'padding-left:0;padding-right:0',
      page: P => `${P} [data-ck-cell] article{padding-left:0!important;padding-right:0!important}${P} [data-ck-compose]{padding:0!important}`
    },
    minimal: {
      name: '미니멀리즘',
      card: () => 'background:transparent;border:0;border-bottom:1px solid var(--ck-line);border-radius:0;box-shadow:none', flatPrev: true, joinLine: 'border-bottom:0',
      wcard: () => 'background:var(--ck-page);border-bottom:0;border-top:1px solid var(--ck-line)',
      btn: () => 'border:0;box-shadow:none', well: () => 'background:transparent;border-radius:0;box-shadow:inset 0 -1px 0 var(--ck-line)', here: () => 'background:transparent',
      page: P => `${P} article [role="group"]{opacity:.62}${P} article:is(:hover,:focus-within) [role="group"]{opacity:1}${P} [data-ck-wrap]{padding-bottom:0!important}`
    },
    raw: {
      name: '브루탈리즘',
      card: () => 'border:1px solid var(--ck-frame);border-radius:0;box-shadow:none', line: true, font: MONO, who: 'text-decoration:underline;text-underline-offset:3px',
      btn: () => 'border:1px solid var(--ck-frame);border-radius:0;box-shadow:none', well: () => 'background:var(--ck-card);border-radius:0;box-shadow:inset 0 0 0 1px var(--ck-frame)', here: () => 'background:var(--ck-text);border-radius:0', hereText: 'var(--ck-card)',
      bar: () => 'height:32px;border-bottom:1px solid var(--ck-frame);margin-bottom:10px', title: `font:700 14px/1 ${MONO}`,
      page: P => `${P} [data-ck-wrap]{padding-bottom:0!important}${P} [data-ck-wrap]:not([data-ck-wrap~="prev"]){padding-top:0!important;margin-top:-1px}${P} [data-ck-compose]{margin-bottom:0!important}${P} [data-ck-navroot]>:is(a,button) span{font-family:${MONO}!important}`
    },
    memphis: {
      name: '멤피스',
      back: v => `${svg(360, 360, `<g fill="none" stroke-linecap="round" stroke-width="6"><path d="M36 60l14-14 14 14 14-14 14 14 14-14" stroke="${v.v1}"/><path d="M250 214c10-16 20-16 30 0s20 16 30 0" stroke="${v.v3}"/><path d="M204 44l34 12-28 24z" stroke="${v.v2}"/><path d="M70 262h40M90 242v40" stroke="${v.v3}"/></g><circle cx="300" cy="88" r="13" fill="${v.v2}"/><path d="M160 170a22 22 0 0 1 44 0z" fill="${v.v1}"/><g fill="${v.text}"><circle cx="36" cy="180" r="3"/><circle cx="50" cy="180" r="3"/><circle cx="64" cy="180" r="3"/><circle cx="36" cy="194" r="3"/><circle cx="50" cy="194" r="3"/><circle cx="64" cy="194" r="3"/></g><path d="M232 306h48v16h-48z" fill="${v.v1}"/>`, 'opacity=".3"')} 0 0/360px,var(--ck-page)`,
      card: () => 'border:max(1.5px,calc(2px*var(--ck-k))) solid var(--ck-frame);border-radius:4px;--hard:var(--ck-v1);box-shadow:calc(9px*var(--ck-k)) calc(9px*var(--ck-k)) 0 var(--hard)', line: true, n: { 1: () => '--hard:var(--ck-v2)', 3: () => '--hard:var(--ck-v3)' },
      btn: () => 'border:max(1.5px,calc(2px*var(--ck-k))) solid var(--ck-frame);border-radius:4px;box-shadow:4px 4px 0 var(--ck-v2)', well: () => 'border-radius:4px;box-shadow:inset 0 0 0 2px var(--ck-frame)', here: () => 'background:var(--ck-v2);border-radius:4px;color:#14181d', hereText: '#14181d',
      page: P => `${P} [data-ck-wrap]{padding-right:20px!important}${P} [data-ck-card~="prev"]{box-shadow:calc(9px*var(--ck-k)) calc(9px*var(--ck-k)) 0 var(--hard),calc(9px*var(--ck-k)) 0 0 var(--hard)!important;border-top-left-radius:0!important;border-top-right-radius:0!important}${P} [data-ck-card~="next"]{border-bottom-left-radius:0!important;border-bottom-right-radius:0!important}`
    },
    blob: {
      name: '블롭모피즘',
      back: v => `${svg(1600, 1000, `<path fill="${v.p1}" d="M-60 90C80-90 330-60 420 90s-20 300-180 340S-190 270-60 90z"/><path fill="${v.p2}" d="M1290 120c170-70 380 20 380 210s-190 270-340 210-210-150-170-250 50-130 130-170z"/><path fill="${v.p3}" d="M250 820c130-130 330-110 470-10s250 60 260 190-180 160-420 150-440-190-310-330z"/>`, 'viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"')} 50% 50%/cover,var(--ck-page)`,
      card: () => 'border:0;border-radius:38px 28px 44px 26px/30px 42px 28px 40px;box-shadow:none', round: true,
      n: { 1: () => 'border-radius:26px 42px 30px 40px/40px 28px 42px 26px', 3: () => 'border-radius:44px 26px 28px 40px/28px 38px 44px 30px' },
      btn: () => 'border:0;border-radius:26px 20px 28px 18px/20px 28px 18px 26px;box-shadow:none', here: () => 'background:var(--ck-card);border-radius:24px 18px 26px 16px/18px 26px 16px 24px', well: () => 'border-radius:24px 18px 26px 16px/18px 26px 16px 24px;box-shadow:none', body: 'padding:4px 18px 18px', bar: () => 'padding-left:20px;margin-top:4px'
    },
    aurora: {
      name: '오로라',
      back: v => `${glow([84, 46, 14, -8, v.p1, 72], [70, 40, 84, 0, v.p2, 72], [56, 34, 50, 20, v.p3, 74], [60, 40, 104, 96, v.p1, 70])},var(--ck-page)`,
      card: (v, d) => `background:${mix('var(--ck-card)', d ? 84 : 88)};border:0;box-shadow:inset 0 0 0 1px ${mix('#fff', d ? 9 : 75)}`, blur: 'blur(14px)',
      btn: () => 'border:0;box-shadow:none', here: () => `background:${mix('var(--ck-card)', 72)}`, well: () => `background:${mix('var(--ck-card)', 70)};box-shadow:none`
    },
    mesh: {
      name: '메시 그라데이션',
      back: v => `${glow([58, 64, 4, 4, v.q1, 74], [60, 60, 98, 6, v.q2, 74], [58, 66, 96, 96, v.q3, 74], [62, 66, 6, 100, v.q2, 74], [50, 50, 50, 48, v.q1, 74])},var(--ck-p1)`,
      card: (v, d) => `border:0;box-shadow:0 10px 24px -20px ${mix('#000', d ? 90 : 55)}`,
      btn: () => 'border:0;box-shadow:none', here: () => `background:${mix('var(--ck-card)', 78)}`, well: () => 'background:var(--ck-card);box-shadow:none'
    },
    holo: {
      name: '홀로그래픽',
      // 이어진 글은 위아래로 색이 변하지 않게 해서 테두리가 어긋나지 않는다
      page: (P, v, d) => `${P} [data-ck-card][data-ck-n]:is([data-ck-card~="next"],[data-ck-card~="prev"]){background:linear-gradient(var(--ck-card) 0 0) padding-box,${(d ? foilD : foil).replace('115deg', '90deg')} border-box!important}`,
      back: (v, d) => `linear-gradient(${mix('var(--ck-page)', d ? 86 : 72)} 0 0),${d ? foilD : foil},var(--ck-page)`,
      card: (v, d) => `border:3px solid transparent;background:linear-gradient(var(--ck-card) 0 0) padding-box,${d ? foilD : foil} border-box;box-shadow:none`, line: true,
      n: { 1: (v, d) => `background:linear-gradient(var(--ck-card) 0 0) padding-box,${(d ? foilD : foil).replace('115deg', '205deg')} border-box`, 3: (v, d) => `background:linear-gradient(var(--ck-card) 0 0) padding-box,${(d ? foilD : foil).replace('115deg', '295deg')} border-box` },
      btn: (v, d) => `background:${d ? foilD : foil};border:0;box-shadow:inset 0 0 0 1px ${mix('#fff', d ? 25 : 80)}`, btnText: 'var(--ck-text)',
      here: (v, d) => `background:${d ? foilD : foil}`, well: () => 'background:var(--ck-card);box-shadow:none'
    },
    cyber: {
      name: '사이버펑크', dark: true,
      // 모서리 꺾쇠는 이어진 묶음의 맨 위와 맨 아래에만
      page: P => { const L = 'linear-gradient(var(--ck-v2) 0 0)', A = `${L} 0 0/22px 2px no-repeat,${L} 0 0/2px 22px no-repeat`, B = `${L} 100% 100%/22px 2px no-repeat,${L} 100% 100%/2px 22px no-repeat`; return `${P} [data-ck-card~="next"]{background:${A},var(--ck-card)!important;background-origin:border-box!important}${P} [data-ck-card~="prev"]{background:${B},var(--ck-card)!important;background-origin:border-box!important}${P} [data-ck-card~="prev"][data-ck-card~="next"]{background:var(--ck-card)!important}`; },
      back: () => `linear-gradient(${mix('var(--ck-ink)', 7)} 1px,transparent 1px) 0 0/44px 44px,linear-gradient(90deg,${mix('var(--ck-ink)', 7)} 1px,transparent 1px) 0 0/44px 44px,var(--ck-page)`,
      card: () => { const L = 'linear-gradient(var(--ck-v2) 0 0)'; return `background:${L} 0 0/22px 2px no-repeat,${L} 0 0/2px 22px no-repeat,${L} 100% 100%/22px 2px no-repeat,${L} 100% 100%/2px 22px no-repeat,var(--ck-card);background-origin:border-box;border:1px solid ${mix('var(--ck-ink)', 34)};border-radius:0;box-shadow:none`; }, line: true,
      font: MONO, who: 'letter-spacing:-.02em',
      btn: () => 'border:0;border-radius:0;box-shadow:none;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))',
      here: () => `background:${mix('var(--ck-ink)', 18)};border-radius:0;clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)`, well: () => `border-radius:0;box-shadow:inset 0 0 0 1px ${mix('var(--ck-ink)', 40)}`,
      bar: () => `background:${mix('var(--ck-ink)', 13)};margin-bottom:10px;height:32px`, title: `font:700 13px/1 ${MONO};color:var(--ck-ink)`
    },
    editorial: {
      name: '에디토리얼',
      card: () => 'background:transparent;border:0;border-top:1px solid var(--ck-frame);border-radius:0;box-shadow:none', flatPrev: true, font: SERIF, read: `font-family:${SERIF};line-height:1.72`, who: 'font-weight:700;font-size:16px',
      wcard: () => 'background:var(--ck-page)',
      btn: () => 'border:0;border-radius:0;box-shadow:none', well: () => 'background:transparent;border-radius:0;box-shadow:inset 0 -1px 0 var(--ck-frame)', here: () => 'background:transparent;box-shadow:inset 0 -1px 0 var(--ck-frame);border-radius:0',
      bar: () => 'height:48px;padding-left:0', title: `font:500 21px/1.2 ${SERIF}`, body: 'padding-left:0;padding-right:0',
      page: P => `${P} [data-ck-cell] article{padding:8px 0!important}${P} [data-ck-compose]{padding:8px 0!important}${P} [data-ck-navroot]>:is(a,button) span{font-family:${SERIF}!important}`
    },
    paper: {
      name: '페이퍼',
      back: (v, d) => `${grain(d ? '#fff' : '#3a3128', (d ? .07 : .16) * (weave() + .2 > 1 ? 1 : weave() + .2))},var(--ck-page)`,
      card: (v, d) => `background:${grain(d ? '#fff' : '#3a3128', (d ? .05 : .09) * (weave() + .2 > 1 ? 1 : weave() + .2))},var(--ck-card);border:0;border-radius:2px;box-shadow:0 0 0 1px ${mix('#000', d ? 30 : 7)},0 1px 1px ${mix('#000', d ? 50 : 13)},0 7px 9px -8px ${mix('#000', d ? 90 : 42)}`,
      join: (v, d) => `box-shadow:0 0 0 1px ${mix('#000', d ? 30 : 7)}`,
      btn: () => `border:0;border-radius:2px;box-shadow:0 1px 1px ${mix('#000', 30)}`, here: () => 'background:var(--ck-card);border-radius:2px', well: () => 'border-radius:2px;box-shadow:inset 0 0 0 1px var(--ck-line)',
      // 오른쪽 아래 접힌 귀퉁이
      page: P => `${P} [data-ck-card]:not([data-ck-card~="next"])::after{content:"";position:absolute;right:0;bottom:0;width:17px;height:17px;pointer-events:none;background:linear-gradient(135deg,var(--ck-well) 50%,var(--ck-page) 51%);box-shadow:-1px -1px 2px -1px ${mix('#000', 30)}}`
    },
    deco: {
      name: '아르데코',
      card: (v, d) => { const g = gold(d); return `border:15px solid transparent;border-image:${svg(120, 120, `<g fill="none" stroke="${g}" opacity="${{ soft: .55, mid: .8 }[CK.S.deco] || 1}"><path stroke-width="2" d="M22 3h76v8h11v11h8v76h-8v11H98v8H22v-8H11V98H3V22h8V11h11z"/><path d="M27 9h66v8h10v10h8v66h-8v10H93v8H27v-8H17V93H9V27h8V17h10z"/></g>`)} 30/22px/2px stretch;background-clip:padding-box;border-radius:0;box-shadow:none`; }, deco: true,
      btn: (v, d) => `border:1px solid ${gold(d)};border-radius:0;box-shadow:0 0 0 2px var(--ck-page),0 0 0 3px ${gold(d)}`, here: (v, d) => `background:transparent;border-radius:0;box-shadow:inset 0 1px 0 ${gold(d)},inset 0 -1px 0 ${gold(d)}`, well: (v, d) => `border-radius:0;box-shadow:inset 0 0 0 1px ${gold(d)}`,
      bar: (v, d) => `border-bottom:1px solid ${gold(d)};margin:0 8px 10px;padding-left:6px`, back: v => `linear-gradient(var(--ck-page) 0 0)`
    },
    wabi: {
      name: '와비사비',
      back: (v, d) => `${grain(d ? '#fff' : '#2f2a22', d ? .08 : .2, '.035 .6')},var(--ck-page)`,
      card: (v, d) => `background:${grain(d ? '#fff' : '#2f2a22', d ? .05 : .11, '.03 .5')},var(--ck-card);border:0;border-radius:4px 11px 6px 15px/12px 5px 14px 6px;box-shadow:none`, round: true,
      n: { 1: () => 'border-radius:13px 5px 10px 4px/5px 13px 6px 15px', 3: () => 'border-radius:6px 14px 4px 10px/15px 6px 11px 5px' },
      btn: () => 'border:0;border-radius:7px 12px 6px 14px/12px 6px 13px 7px;box-shadow:none', here: () => `background:${mix('var(--ck-card)', 85)};border-radius:7px 12px 6px 14px/12px 6px 13px 7px`, well: () => 'border-radius:7px 12px 6px 14px/12px 6px 13px 7px;box-shadow:none',
      // 금으로 이은 자국. 몇 장에만, 글자가 없는 오른쪽 위 가장자리에.
      page: (P, v, d) => `${P} [data-ck-card="card"]:is([data-ck-n="2"],[data-ck-n="4"])::after{content:"";position:absolute;right:46px;top:0;width:96px;height:44px;pointer-events:none;background:${svg(96, 44, `<path d="M8 0l9 13 14 3 7 11 16 2 9 12M31 16l10-9M54 29l13-6 18 2" fill="none" stroke="${gold(d)}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>`)} no-repeat;opacity:.75}`
    }
  };

  const top = (t, ch) => { const o = []; let d = 0, q = '', s = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === q) q = ''; } else if (c === '"') q = c; else if (c === '(') d++; else if (c === ')') d--; else if (c === ch && !d) { o.push(t.slice(s, i)); s = i + 1; } } o.push(t.slice(s)); return o.filter(x => x.trim()); };
  const imp = t => top(t, ';').map(x => x + '!important').join(';');
  const BTN = ':is([data-testid="SideNav_NewTweet_Button"],[data-testid="tweetButton"],[data-testid="tweetButtonInline"],[data-testid$="-follow"])';
  const CARD = ':is([data-ck-card],[data-ck-compose],[data-ck-side])', NAV = '[data-ck-navroot]>:is(a,button)';

  function compile(id, v, dark) {
    const x = X[id]; if (!x) return ['', '']; const g = f => f ? imp(typeof f === 'function' ? f(v, dark) : f) : '';
    const P = `html[data-ck-theme="${id}"]`, H = `:host([data-skin="${id}"])`, W = `${H} .w:not(.bare)`; let p = '', s = '';
    // 바탕은 화면에 붙박인 한 장이라 스크롤할 때 다시 그리지 않는다
    if (x.back) p += `${P}:not([data-ck-bg="image"])::before{content:"";position:fixed;inset:0;z-index:-3;pointer-events:none;background:${x.back(v, dark)}}`;
    // 위쪽 탭 줄은 카드와 같은 너비의 유리 한 장이 위에서 내려온 모양. 스크롤하면 글이 뒤로 비친다.
    if (x.back && !x.deco) { const H1 = `${P} [data-testid="primaryColumn"] .r-6026j`, R = 'min(max(var(--ck-round),0px),22px)', sharp = ['cyber', 'memphis', 'paper', 'skeuo', 'wabi'].includes(id); p += `${H1}{margin:0 12px!important;border:0!important;border-radius:0 0 ${R} ${R}!important;background-color:${mix('var(--ck-card)', dark ? 74 : 70)}!important;backdrop-filter:blur(18px) saturate(1.5)!important;box-shadow:${sharp ? `0 0 0 1px ${mix('var(--ck-ink)', 18)}` : `inset 0 -1px 0 ${mix('#fff', dark ? 16 : 85)},inset 1px 0 0 ${mix('#fff', dark ? 10 : 60)},inset -1px 0 0 ${mix('#fff', dark ? 10 : 60)},0 1px 0 ${mix('var(--ck-ink)', 16)},0 8px 18px -14px ${mix('#000', dark ? 90 : 50)}`}!important}${H1} .r-j5o65s{border-color:transparent!important}@media(max-width:700px){${H1}{margin:0 6px!important}}`; }
    if (x.dark && !CK.xdark) p += `${P}{color-scheme:dark}${P} body{color:var(--ck-text)}${P} [style*="color: rgb(15, 20, 25)"]{color:var(--ck-text)!important}${P} [style*="background-color: rgb(255, 255, 255)"]{background-color:var(--ck-card)!important}`;
    if (x.only) return [p, ''];
    p += `${P} ${CARD}{${g(x.card)}}`; s += `${W}{${g(x.card)}${x.wcard ? ';' + g(x.wcard) : ''}${x.blur ? `;backdrop-filter:${x.blur}` : ''}}`;
    if (x.glass) { p += `${P} ${CARD}{backdrop-filter:${x.glass}!important}`; s += `${W}{backdrop-filter:${x.glass}}`; }
    if (x.blur) p += `${P}[data-ck-bg] ${CARD}{backdrop-filter:${x.blur}}`;
    for (const n in x.n || {}) { p += `${P} ${x.round ? '[data-ck-card="card"]' : '[data-ck-card]'}[data-ck-n="${n}"]{${g(x.n[n])}}`; s += `${W}:nth-of-type(4n+${n}){${g(x.n[n])}}`; }
    // 이어진 글은 한 장처럼
    const nx = `${P} [data-ck-card~="next"]`, pv = `${P} [data-ck-card~="prev"]`;
    if (x.line) p += `${nx}{border-bottom-width:0!important}${pv}{border-top-width:0!important}`;
    if (x.round) p += `${nx}{border-bottom-left-radius:0!important;border-bottom-right-radius:0!important}${pv}{border-top-left-radius:0!important;border-top-right-radius:0!important}`;
    if (x.flatPrev) p += `${pv}{border-top:0!important}`;
    if (x.joinLine) p += `${nx}{${imp(x.joinLine)}}`;
    if (x.join) p += `${nx},${pv}{${g(x.join)}}`;
    if (x.deco) p += `${nx}{border-bottom-width:0!important;border-image-width:22px 22px 0!important}${pv}{border-top-width:0!important;border-image-width:0 22px 22px!important}${P} [data-ck-card~="prev"][data-ck-card~="next"]{border-image-width:0 22px!important}`;
    if (x.btn) { p += `${P} ${BTN}{${g(x.btn)}}`; s += `${H} .btn:not(.soft){${g(x.btn)}}`; }
    if (x.btnText) { p += `${P} [data-ck-b] *{color:${x.btnText}!important}`; s += `${H} .btn:not(.soft){color:${x.btnText}!important}`; }
    if (x.well) { p += `${P} form[role="search"]>div:first-child>div{${g(x.well)}}`; s += `${H} .field{${g(x.well)}}`; }
    if (x.here) p += `${P} ${NAV}[data-ck-here]>:is(div,span){${g(x.here)}}`;
    if (x.hereText) p += `${P} ${NAV}[data-ck-here] *{color:${x.hereText}!important;text-shadow:none!important}`;
    if (x.font || x.who) p += `${P}:not([data-ck-font]) article [data-testid="User-Name"]>div:first-child :is(span,a){${x.font ? `font-family:${x.font}!important;` : ''}}${P} article [data-testid="User-Name"]>div:first-child a span{${imp(x.who || '')}}`;
    if (x.read) p += `${P}:not([data-ck-font]) article [data-testid="tweetText"],${P}:not([data-ck-font]) article [data-testid="tweetText"] :is(span,a){${imp(x.read)}}`;
    if (x.bar) s += `${W}>.w-bar{${g(x.bar)}}`; if (x.title) s += `${W} .w-name{${imp(x.title)}}`; if (x.body) s += `${W}>.w-body{${imp(x.body)}}`;
    if (x.page) p += x.page(P, v, dark); if (x.host) s += x.host(H, v, dark);
    return [p, s];
  }
  const page = document.createElement('style'), host = CK.el('style'); page.id = 'ck-style'; CK.root.append(host); let last = '';
  CK.on(() => {
    const S = CK.S, k = [S.theme, S.tint, S.depth, S.deco, S.readable, CK.dark, CK.xdark, !!CK.paused].join(); if (k === last) return; last = k;
    const v = X[S.theme] && Chokgam.build(S, CK.dark), [p, s] = v ? compile(S.theme, v, CK.dark) : ['', ''];
    if (!page.isConnected) (document.head || document.documentElement).prepend(page);
    page.textContent = CK.skinCss(S.theme) + p; host.textContent = s;
  });
  // 설정 창의 작은 견본
  CK.styleSample = (box, card, s) => {
    const x = X[s.theme], dark = CK.dark || !!x?.dark; if (!x) return; const v = Chokgam.build(s, dark);
    if (x.back && s.pattern === 'none') box.style.background = x.back(v, dark).replace(/(\d+(?:\.\d+)?)(vw|vh)/g, (m, n) => n + '%').replace('0 0/360px', '0 0/150px');
    if (x.only) return; card.className = 'smp-c'; card.setAttribute('style', x.card(v, dark).replace(/\b(\d{2})px\b/g, (m, n) => Math.max(3, Math.round(n * .42)) + 'px'));
  };
})();
