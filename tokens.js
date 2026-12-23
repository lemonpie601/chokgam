// 색 하나를 받아 재질별 색 묶음을 만든다. 팝업과 X 화면이 같이 쓴다.
(() => {
  const DEFAULTS = {
    theme: 'flat', tint: '#8b7bc0', round: 16, depth: 60, gap: 10, font: '',
    pattern: 'none', patSize: 100, patStrong: 24, bgImage: '', bgDim: 25, bgBlur: 0,
    icons: {}, logo: '', loader: '', bar: 'icon', barIcon: '', css: '', photo: 'auto', loadAnim: 'walk', deco: 'soft', concept: '', winMode: 'in', sharp: true, focus: false, quietNum: false, seenMark: true, barTrail: false, quiet: 0,
    avatar: '', cursor: '', navStyle: 'clear', navHover: 'tint', navBurger: true, navHide: {}, iconHover: 'none', avHover: 'none',
    enterAnim: 'none', hoverAnim: 'tint', btnAnim: 'press', pageAnim: 'none', bgMove: 'none', widgetAnim: 'fade',
    fxStyle: 'float', likeAnim: 'soft', rtAnim: 'soft', bmAnim: 'soft', replyAnim: 'none', animSpeed: 100, fxRing: false, fxCount: 0, fxSize: 100, fxSpread: 100,
    side: true, hideTrends: true, hideFollow: true, hideFloat: false, hidePremium: false,
    readable: false, fontAll: false, shy: false, enterScroll: false, ai: true, preview: true, pin: true, mention: false, dock: true, boardOn: true,
    fxLike: 'heart', fxRt: 'star', fxClick: 'off', fxTrail: 'off', fxFall: 'off', fxFallAmount: 30, fxPost: true, fxImage: ''
  };
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const gam = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

  function toLch(hex) {
    const [r, g, b] = rgb(hex).map(lin);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
    const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
    const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s;
    const B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return { c: Math.hypot(A, B), h: Math.atan2(B, A) };
  }
  function lch(L, c, h) {
    for (; ; c -= .004) {
      const k = Math.max(c, 0), a = k * Math.cos(h), b = k * Math.sin(h);
      const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
      const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
      const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
      const v = [
        4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
        -.0041960863 * l - .7034186147 * m + 1.707614701 * s
      ];
      if (c <= 0 || v.every(x => x >= -.0005 && x <= 1.0005))
        return '#' + v.map(x => Math.round(gam(Math.min(1, Math.max(0, x))) * 255).toString(16).padStart(2, '0')).join('');
    }
  }
  const lum = h => { const [r, g, b] = rgb(h).map(lin); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const alpha = (hex, a) => `rgba(${rgb(hex).join(',')},${a.toFixed(3)})`;

  // 재질마다 [바탕 밝기, 카드 밝기]
  const tone = (t, dark) => (dark
      ? { clay: [.2, .27], neu: [.255, .255], glass: [.18, .25], postit: [.2, .33], retro: [.22, .3] }[t] || [.17, .225]
      : { clay: [.9, .985], neu: [.925, .925], flat: [.968, 1], glass: [.9, .98], postit: [.93, .95], crayon: [.975, .995], scrap: [.89, .99], comic: [.96, 1], retro: [.8, .93], pixel: [.91, .985], polaroid: [.9, .995], ticket: [.88, .99], felt: [.9, .945], news: [.9, .975], bubble: [.93, 1], blueprint: [.92, .955], lace: [.9, .985], aero: [.86, .995], brutal: [.95, .97], candy: [.94, .995] }[t]);
  const pageL = (t, dark) => (tone(t, dark) || [dark ? .17 : .968])[0];

  function build(s, dark) {
    const { c, h } = toLch(s.tint);
    const C = m => Math.min(c, m), d = s.depth / 100, t = s.theme;
    const L = tone(t, dark);
    if (!L || t === 'off') return null;
    const page = lch(L[0], C(dark ? .022 : t === 'clay' ? .04 : t === 'flat' ? .008 : .018), h);
    const card = lch(L[1], C(dark ? .02 : t === 'neu' ? .018 : t === 'felt' ? .05 : t === 'blueprint' ? .03 : .006), h);
    const well = t === 'neu' ? card : lch(dark ? L[1] - .05 : t === 'clay' ? .945 : .93, C(.022), h);
    const ink = dark ? lch(.82, C(.1), h) : lch(t === 'retro' ? .39 : .44, C(.13), h);
    const v = {
      page, card, well, ink,
      onink: dark ? lch(.2, C(.03), h) : '#ffffff',
      ...(() => { const deg = (h * 180 / Math.PI + 360) % 360, sun = c > .05 && deg > 66 && deg < 118; return sun ? { fill: lch(.84, Math.min(.15, c * 1.3), h), onfill: lch(.27, .05, h) } : { fill: ink, onfill: dark ? lch(.2, C(.03), h) : '#ffffff' }; })(),
      text: dark ? '#eceef0' : '#14181d',
      muted: dark ? lch(t === 'postit' ? .84 : .77, C(.02), h) : lch(t === 'retro' ? .38 : .45, C(.025), h),
      line: dark ? lch(L[1] + .09, C(.02), h) : lch(.87, C(.025), h),
      round: s.round + 'px', gap: s.gap + 'px'
    };
    const deep = lch(dark ? .08 : .5, C(.08), h), glow = dark ? lch(.45, C(.03), h) : '#ffffff';
    if (t === 'clay') {
      v.raise = `0 ${4 + 8 * d}px ${10 + 18 * d}px -4px ${alpha(deep, (dark ? .75 : .34) * d)}, inset 0 ${-2 - 6 * d}px ${4 + 8 * d}px ${alpha(deep, (dark ? .5 : .17) * d)}, inset 0 ${1 + 4 * d}px ${2 + 5 * d}px ${alpha(glow, dark ? .28 * d : .95)}`;
      v.pill = `0 ${2 + 5 * d}px ${5 + 9 * d}px -2px ${alpha(deep, (dark ? .7 : .45) * d)}, inset 0 ${-2 - 3 * d}px ${3 + 4 * d}px ${alpha('#000000', .3 * d)}, inset 0 ${1 + 2 * d}px ${2 + 3 * d}px ${alpha('#ffffff', .42 * d)}`;
      v.sink = `inset 0 ${1 + 3 * d}px ${3 + 6 * d}px ${alpha(deep, (dark ? .7 : .24) * d)}, inset 0 -1px 2px ${alpha(glow, dark ? .1 : .8)}`;
    } else if (t === 'neu') {
      const dk = lch(dark ? .15 : .73, C(.045), h), lt = dark ? lch(.36, C(.025), h) : '#ffffff';
      const n = 2 + 6 * d;
      v.raise = `${n}px ${n}px ${n * 2}px ${alpha(dk, .3 + .6 * d)}, ${-n}px ${-n}px ${n * 2}px ${alpha(lt, dark ? .3 + .4 * d : .95)}`;
      v.pill = `${n * .5}px ${n * .5}px ${n}px ${alpha(dk, .4 + .55 * d)}, ${-n * .5}px ${-n * .5}px ${n}px ${alpha(lt, dark ? .6 : .95)}`;
      v.sink = `inset ${n * .5}px ${n * .5}px ${n}px ${alpha(dk, .3 + .55 * d)}, inset ${-n * .5}px ${-n * .5}px ${n}px ${alpha(lt, dark ? .5 : .95)}`;
    } else v.raise = v.pill = v.sink = 'none';
    v.edge = '0 solid transparent';
    const sh = (o, a) => `0 ${o}px ${o * 2.2}px -${o * .4}px ${alpha(deep, dark ? Math.min(1, a * 2) : a)}`;
    if (t === 'glass') { v.raise = sh(8, .22 + .3 * d); v.pill = sh(4, .4); v.sink = `inset 0 1px 4px ${alpha(deep, .25)}`; }
    if (t === 'postit') { v.raise = `0 1px 2px ${alpha(deep, .25)}, 0 ${6 + 12 * d}px ${8 + 10 * d}px ${-6 - 6 * d}px ${alpha(deep, dark ? .9 : .5)}`; v.pill = sh(3, .4); v.sink = `inset 0 1px 3px ${alpha(deep, .25)}`; }
    if (t === 'scrap') { v.raise = `0 0 0 1px ${alpha(deep, .1)}, ${sh(3 + 6 * d, .45)}`; v.pill = sh(3, .4); v.sink = `inset 0 0 0 1px ${v.line}`; }
    if (t === 'crayon') { v.sink = `inset 0 0 0 2px ${v.line}`; v.edge = `2px solid ${v.ink}`; }
    if (t === 'comic') { const n = 2 + 6 * d; v.raise = `${n}px ${n}px 0 ${v.text}`; v.pill = `${n * .5}px ${n * .5}px 0 ${v.text}`; v.sink = `inset 2px 2px 0 ${alpha(v.text, .25)}`; v.edge = `2.5px solid ${v.text}`; }
    if (t === 'retro') {
      const hi = dark ? lch(.48, C(.02), h) : '#ffffff', lo = lch(dark ? .1 : .45, C(.03), h), mid = lch(dark ? .2 : .68, C(.03), h);
      v.raise = `inset 2px 2px 0 ${hi}, inset -2px -2px 0 ${mid}, 0 0 0 1px ${lo}`; v.pill = v.raise; v.sink = `inset 2px 2px 0 ${mid}, inset -2px -2px 0 ${hi}`;
    }
    if (t === 'pixel') { const n = 2 + Math.round(2 * d), e = v.ink; v.raise = `${n}px 0 0 ${e}, -${n}px 0 0 ${e}, 0 ${n}px 0 ${e}, 0 -${n}px 0 ${e}`; v.pill = `0 ${n}px 0 ${lch(dark ? .5 : .3, C(.1), h)}`; v.sink = `inset 0 0 0 2px ${v.line}`; }
    if (['polaroid', 'ticket', 'felt', 'lace'].includes(t)) { v.raise = t === 'polaroid' ? `0 0 0 1px ${alpha(deep, .08)}, ${sh(4 + 8 * d, .42)}` : t === 'felt' ? `0 ${2 + 3 * d}px ${3 + 5 * d}px ${alpha(deep, .35)}` : 'none'; v.pill = sh(3, .4); v.sink = `inset 0 0 0 1px ${v.line}`; }
    if (t === 'bubble') { v.raise = sh(3 + 4 * d, .22); v.pill = sh(3, .3); v.sink = `inset 0 0 0 1px ${v.line}`; }
    if (t === 'aero') { v.raise = `0 0 0 1px ${alpha(deep, .5)}, inset 0 0 0 1px ${alpha('#ffffff', dark ? .15 : .9)}, ${sh(6 + 8 * d, .4)}`; v.pill = `inset 0 ${1 + 8 * d}px 0 ${alpha('#ffffff', .2)}, 0 0 0 1px ${alpha(deep, .6)}`; v.sink = `inset 0 1px 3px ${alpha(deep, .4)}`; }
    if (t === 'brutal') { const n = 3 + 6 * d; v.raise = `${n}px ${n}px 0 ${v.text}`; v.pill = `${n * .6}px ${n * .6}px 0 ${v.text}`; v.sink = `inset 0 0 0 2px ${v.text}`; v.edge = `3px solid ${v.text}`; }
    if (t === 'news') { v.sink = `inset 0 0 0 1px ${v.line}`; v.edge = `1px solid ${v.text}`; }
    if (t === 'blueprint') { v.sink = `inset 0 0 0 1px ${v.ink}`; v.edge = `1.5px solid ${v.ink}`; }
    if (t === 'candy') { v.raise = sh(3 + 4 * d, .25); v.pill = sh(3, .35); v.sink = `inset 0 0 0 2px ${v.line}`; }
    v.soft = dark ? lch(.42, C(.09), h) : lch(.84, C(.09), h);
    // 레이스 테두리: 부채꼴을 이어 붙인 9등분 그림
    v.lace = t !== 'lace' ? 'none' : (() => {
      let s = ''; const n = 6, u = 144, r = u / n / 2;
      for (let i = 0; i < n; i++) for (const [x, y] of [[(i + .5) * r * 2, r], [(i + .5) * r * 2, u - r], [r, (i + .5) * r * 2], [u - r, (i + .5) * r * 2]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${card}" stroke="${v.line}"/><circle cx="${x}" cy="${y}" r="3.2" fill="${page}" stroke="${v.line}"/>`;
      return 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${u}" height="${u}">${s}</svg>`) + '")';
    })();
    if (s.readable) { v.muted = dark ? lch(.88, C(.015), h) : lch(.33, C(.025), h); v.line = dark ? lch(L[1] + .2, C(.02), h) : lch(.72, C(.03), h); }
    // 포스트잇 다섯 색
    [h, 1.65, 6.1, 2.8, 4.2].forEach((q, i) => { v['note' + i] = dark ? lch(.33, .05, q) : lch(.94, i ? [0, .075, .045, .05, .045][i] : Math.min(.06, C(.06) + .01), q); });
    // 크레용 테두리: 9등분해서 쓰는 그림
    v.crayon = t !== 'crayon' ? 'none' : 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="f" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="a"/><feDisplacementMap in="SourceGraphic" in2="a" scale="9" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.6"/><feComposite in="b" operator="in"/></filter><g fill="none" stroke="${v.ink}" filter="url(#f)"><rect x="13" y="13" width="214" height="214" rx="24" stroke-width="7"/><rect x="16" y="11" width="209" height="217" rx="27" stroke-width="2.5" opacity=".7"/></g></svg>`) + '")';
    v.float = t === 'flat' ? `0 0 0 1px ${v.line}, 0 6px 18px -8px ${alpha(deep, dark ? .8 : .28)}` : `0 0 0 1px ${v.line}, 0 10px 30px -6px ${alpha(deep, dark ? .8 : .38)}`;
    return v;
  }
  const KEYS = ['page', 'card', 'well', 'ink', 'onink', 'fill', 'onfill', 'text', 'muted', 'line', 'round', 'gap', 'raise', 'pill', 'sink', 'float', 'edge', 'soft', 'lace', 'crayon', 'note0', 'note1', 'note2', 'note3', 'note4'];
  function apply(el, s, dark) {
    const v = build(s, dark);
    for (const k of KEYS)
      v ? el.style.setProperty('--ck-' + k, v[k]) : el.style.removeProperty('--ck-' + k);
  }
  globalThis.Chokgam = { DEFAULTS, build, apply, pageL, contrast, lch, toLch };
})();
