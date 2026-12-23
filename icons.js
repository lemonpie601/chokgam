// 모양 창고와 X 아이콘 바꾸기
(() => {
  // 24x24 안에 직접 그린 모양. d: 채운 모양, s: 선으로만 그리는 모양
  const SH = {
    heart: ['하트', 'M12 20.5C5.6 15.9 2.8 12.4 2.8 8.8 2.8 6 5 4 7.5 4c1.9 0 3.5 1 4.5 2.8C13 5 14.6 4 16.5 4c2.5 0 4.7 2 4.7 4.8 0 3.6-2.8 7.1-9.2 11.7z'],
    star: ['별', 'M12 2.6l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.8 3.2 1.3-6.5L2.6 9.4l6.6-.8z'],
    paw: ['발바닥', 'M12 11.5c3 0 6 3.2 6 6 0 2-1.5 2.9-3 2.9-1.2 0-1.9-.6-3-.6s-1.8.6-3 .6c-1.5 0-3-.9-3-2.9 0-2.8 3-6 6-6zM8.8 3.2c1.3 0 2.2 1.5 2.2 3.3S10.1 9.7 8.8 9.7 6.6 8.3 6.6 6.5s.9-3.3 2.2-3.3zM15.2 3.2c1.3 0 2.2 1.5 2.2 3.3s-.9 3.2-2.2 3.2S13 8.3 13 6.5s.9-3.3 2.2-3.3zM4.3 8.3c1.2-.3 2.3.8 2.6 2.2.3 1.5-.2 2.8-1.3 3s-2.2-.8-2.5-2.2.1-2.7 1.2-3zM19.7 8.3c1.1.3 1.5 1.6 1.2 3s-1.4 2.4-2.5 2.2-1.6-1.5-1.3-3c.3-1.4 1.4-2.5 2.6-2.2z'],
    ribbon: ['리본', 'M10 10.2C7.8 7.3 5 5.5 3.3 6c-1.5.6-1.5 7.8 0 8.6 1.3.6 3.2-.2 5-1.7L5.5 20l3-.6 1.3 2 2.2-6.6 2.2 6.6 1.3-2 3 .6-2.8-7.1c1.8 1.5 3.7 2.3 5 1.7 1.5-.8 1.5-8 0-8.6-1.7-.5-4.5 1.3-6.7 4.2-1.1-.8-2.9-.8-4 0z'],
    flower: ['꽃', 'M12 2.5c2 0 3.3 1.7 3 3.9 2-1 4.1-.5 4.8 1.3.7 1.9-.5 3.7-2.6 4.3 1.6 1.5 1.8 3.7.3 4.9-1.6 1.2-3.6.6-4.8-1.3-.1 2.3-1.2 4.9-1.2 4.9s-1.1-2.6-1.2-4.9C9.1 17.5 7.1 18.1 5.5 16.9 4 15.7 4.2 13.5 5.8 12 3.7 11.4 2.5 9.6 3.2 7.7 3.9 5.9 6 5.4 8 6.4c-.3-2.2 2-3.9 4-3.9z'],
    moon: ['달', 'M14.5 2.8a9.3 9.3 0 1 0 6.7 12.8A8 8 0 0 1 14.5 2.8z'],
    bat: ['박쥐', 'M12 9l1.2-2.3.9 2C16.5 8 18.5 6 19 4.5c2 2 3.5 5.5 3.5 9-1.5-1.2-3-1.3-4.3-.4-.6 1.6-1.7 2.2-3 1.7-1 .6-2.3 2.2-3.2 4.7-.9-2.5-2.2-4.1-3.2-4.7-1.3.5-2.4-.1-3-1.7-1.3-.9-2.8-.8-4.3.4 0-3.5 1.5-7 3.5-9 .5 1.5 2.5 3.5 4.9 4.2l.9-2z'],
    fish: ['물고기', 'M15 6.2c3.3.4 5.8 3 6.7 5.8-.9 2.8-3.4 5.4-6.7 5.8-3.4.3-6.2-1.6-8-3.9L2.5 17c.6-2 .8-3.3.8-5s-.2-3-.8-5L7 10.1c1.8-2.3 4.6-4.2 8-3.9z'],
    cat: ['고양이', 'M4.3 3.6L9 6.5a11 11 0 0 1 6 0l4.7-2.9c.7 2.6.9 5 .5 7.2.5 1 .8 2 .8 3.1 0 4-4 6.9-9 6.9s-9-2.9-9-6.9c0-1.1.3-2.1.8-3.1-.4-2.2-.2-4.6.5-7.2z'],
    rabbit: ['토끼', 'M8.5 2c1.9 0 2.8 3.5 2.9 7h1.2c.1-3.5 1-7 2.9-7 2.3 0 2.2 5 .8 8.2 2 1.2 3.2 3 3.2 5.1 0 3.6-3.3 6.2-7.5 6.2s-7.5-2.6-7.5-6.2c0-2.1 1.2-3.9 3.2-5.1C6.3 7 6.2 2 8.5 2z'],
    ghost: ['유령', 'M12 2.5c4.5 0 7.5 3.4 7.5 8V21l-2.5-1.8L14.5 21 12 19.2 9.5 21 7 19.2 4.5 21V10.5c0-4.6 3-8 7.5-8z'],
    clover: ['클로버', 'M12.8 12.5c.2 3 .8 5.5 2.2 8l-1.8.5c-1.1-2-1.7-4.3-1.9-6.5-1 2.7-3.3 3.5-5.3 2.7-2.2-1-2.5-3.7-.5-5.1C3.3 11.3 2.8 8.7 4.5 7.2c1.7-1.4 3.9-.9 5.2 1.1C9 5.6 10 3.3 12.3 3.2c2.2 0 3.5 2 3 4.7 1.7-1.6 4.2-1.5 5.3.4 1.1 2-.2 4.2-2.7 4.5 1.7 1.1 1.9 3.3.4 4.5-1.7 1.3-4 .4-5.5-4.8z'],
    bone: ['뼈다귀', 'M6.3 4.3c1.6-1 3.4.2 3.3 2l5.1 6.9c1.7-.5 3.4.8 3.2 2.5 1.6.6 1.9 2.7.6 3.7-1.6 1.2-3.4 0-3.3-1.8L10.1 10.7c-1.7.5-3.4-.8-3.2-2.5-1.6-.6-1.9-2.9-.6-3.9z'],
    cloud: ['구름', 'M7 19c-2.8 0-4.8-1.9-4.8-4.3 0-2.2 1.6-3.9 3.8-4.2C6.5 7.4 9 5.2 12 5.2c2.9 0 5.3 2 5.9 4.8 2.3.2 3.9 2 3.9 4.3 0 2.7-2 4.7-4.8 4.7z'],
    drop: ['물방울', 'M12 2.5c3.8 4.7 6.5 8.3 6.5 11.7a6.5 6.5 0 0 1-13 0c0-3.4 2.7-7 6.5-11.7z'],
    cross: ['십자가', 'M12 1.8l2 2.2-.8 3.8 3.8-.8 2.2 2-2.2 2-3.8-.8.9 9.2L12 22.2l-2.1-2.8.9-9.2-3.8.8-2.2-2 2.2-2 3.8.8L10 4z'],
    snow: ['눈송이', '', 'M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8M9.5 4.3L12 6.5l2.5-2.2M9.5 19.7l2.5-2.2 2.5 2.2M4 11l3.2-.8-1-3.2M20 13l-3.2.8 1 3.2M20 11l-3.2-.8 1-3.2M4 13l3.2.8-1 3.2'],
    note: ['음표', 'M9 4.5l11-2.2v13.2c0 1.9-1.6 3.3-3.5 3.3-1.7 0-2.9-1-2.9-2.5 0-1.7 1.6-2.9 3.5-2.9.3 0 .6 0 .9.1V7L11 8.4v9.8c0 1.9-1.6 3.3-3.5 3.3-1.7 0-2.9-1-2.9-2.5C4.6 17.3 6.2 16.1 8.1 16.1c.3 0 .6 0 .9.1z'],
    crown: ['왕관', 'M3 7.5l4.5 4L12 4l4.5 7.5 4.5-4-1.8 11.5H4.8z'],
    cake: ['조각 케이크', 'M3 12.5L15.5 5c3.2.8 5.5 3.6 5.5 7.5v7.5H3zM5 15.5h14v-1.6H5z'],
    bubble: ['말풍선', 'M12 3.5c5.3 0 9.3 3.3 9.3 7.7s-4 7.7-9.3 7.7c-.9 0-1.8-.1-2.6-.3L5 21.3l.7-4.2c-1.9-1.4-3-3.5-3-5.9 0-4.4 4-7.7 9.3-7.7z'],
    letter: ['편지', 'M3 5.5h18v13H3zM5.5 7.7L12 12.6l6.5-4.9z'],
    house: ['집', 'M12 3l9.5 8-1.3 1.5-1.2-1V21h-5v-5.5h-4V21H5v-9.5l-1.2 1L2.5 11z']
  };
  const cut = (id, fill) => {
    const [, d, s] = SH[id];
    return s ? `<path d="${s}" fill="none" stroke="#000" stroke-width="${fill ? 2.4 : 1.7}" stroke-linecap="round" stroke-linejoin="round"/>`
      : fill ? `<path d="${d}" fill-rule="evenodd"/>` : `<path d="${d}" fill="none" stroke="#000" stroke-width="1.7" stroke-linejoin="round"/>`;
  };
  const svg = (id, fill = true) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">${cut(id, fill)}</svg>`;
  const url = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  CK.shapes = SH; CK.shapeUrl = (id, fill) => url(svg(id, fill));
  // 설정 창에서 쓰는 작은 그림
  CK.shapeEl = (id, size = 22, fill = true) => CK.el('i', { style: { display: 'block', width: size + 'px', height: size + 'px', background: 'currentColor', '-webkit-mask': CK.shapeUrl(id, fill) + ' center/contain no-repeat' } });

  const t = n => `[data-testid="${n}"]`;
  const NAV = ':is(header[role="banner"],[data-ck-nav]) ';
  CK.iconSlots = {
    reply: ['답글', [t('reply')], []],
    retweet: ['재게시', [t('retweet')], [t('unretweet')]],
    like: ['마음', [t('like')], [t('unlike')]],
    bookmark: ['북마크', [t('bookmark')], [t('removeBookmark')]],
    share: ['공유', ['article [role="group"] > div:last-child button:not([data-testid])', t('share')], []],
    home: ['홈', [NAV + t('AppTabBar_Home_Link')], []],
    explore: ['탐색', [NAV + t('AppTabBar_Explore_Link')], []],
    bell: ['알림', [NAV + t('AppTabBar_Notifications_Link')], []],
    chat: ['채팅', [NAV + t('AppTabBar_DirectMessage_Link')], []],
    profile: ['프로필', [NAV + t('AppTabBar_Profile_Link')], []]
  };
  // 프로필 사진 모양 (100x100)
  CK.avatars = {
    squircle: ['말랑 네모', 'M50 0C88 0 100 12 100 50S88 100 50 100 0 88 0 50 12 0 50 0z'],
    square: ['네모', 'M12 0h76a12 12 0 0 1 12 12v76a12 12 0 0 1-12 12H12A12 12 0 0 1 0 88V12A12 12 0 0 1 12 0z'],
    heart: ['하트', 'M50 98C17 74 0 56 0 32 0 14 13 3 28 3c10 0 18 6 22 14C54 9 62 3 72 3c15 0 28 11 28 29 0 24-17 42-50 66z'],
    star: ['별', 'M50 1c5 0 8 7 13 18 4 8 5 9 14 10 13 2 22 3 23 8s-6 10-15 19c-7 6-7 7-5 16 2 13 4 21 0 24s-12-1-23-8c-7-4-7-4-14 0-11 7-19 11-23 8s-2-11 0-24c2-9 2-10-5-16C6 47-1 42 0 37s10-6 23-8c9-1 10-2 14-10C42 8 45 1 50 1z'],
    flower: ['꽃', 'M50 0c13 0 21 9 21 19 9-5 21-3 27 8s1 22-9 27c10 5 14 17 8 27s-18 13-27 8c0 5-8 11-20 11s-20-6-20-11c-9 5-21 3-27-8s-2-22 8-27C1 49-4 38 2 27s18-13 27-8C29 9 37 0 50 0z'],
    hexagon: ['육각', 'M44 2a12 12 0 0 1 12 0l38 22a12 12 0 0 1 6 10v32a12 12 0 0 1-6 10L56 98a12 12 0 0 1-12 0L6 76a12 12 0 0 1-6-10V34a12 12 0 0 1 6-10z'],
    cat: ['고양이', 'M11 2c2-2 4-2 7 0l17 13a56 56 0 0 1 30 0L82 2c3-2 5-2 7 0 5 14 7 28 4 41 4 7 6 14 6 21 0 22-22 36-49 36S1 86 1 64c0-7 2-14 6-21C4 30 6 16 11 2z'],
    ticket: ['우표', 'M0 0h8a5 5 0 0 0 10 0h9a5 5 0 0 0 10 0h8a5 5 0 0 0 10 0h8a5 5 0 0 0 10 0h9a5 5 0 0 0 10 0h8v8a5 5 0 0 0 0 10v9a5 5 0 0 0 0 10v8a5 5 0 0 0 0 10v8a5 5 0 0 0 0 10v9a5 5 0 0 0 0 10v8h-8a5 5 0 0 0-10 0h-9a5 5 0 0 0-10 0h-8a5 5 0 0 0-10 0h-8a5 5 0 0 0-10 0h-9a5 5 0 0 0-10 0H0v-8a5 5 0 0 0 0-10v-9a5 5 0 0 0 0-10v-8a5 5 0 0 0 0-10v-8a5 5 0 0 0 0-10v-9a5 5 0 0 0 0-10z'],
    drop: ['물방울', 'M50 0c24 26 48 40 48 62a48 38 0 0 1-96 0C2 40 26 26 50 0z'],
    ghost: ['유령', 'M50 0c30 0 46 20 46 46v54L81 88l-15 12-16-12-16 12-15-12L4 100V46C4 20 20 0 50 0z']
  };
  CK.avatarUrl = id => url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${CK.avatars[id][1]}"/></svg>`);
  CK.cursorCss = () => {
    const [, d, s] = SH[CK.S.cursor], ink = Chokgam.build({ ...CK.S, theme: 'flat' }, CK.dark).ink;
    const cur = (z, f, o) => url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 26 26" width="${z}" height="${z}"><path d="${d || s}" fill="${d ? f : 'none'}" stroke="${d ? o : f}" stroke-width="${d ? 1.6 : 2.6}" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke"/></svg>`);
    return `body{cursor:${cur(26, ink, '#fff')} 5 4,auto}:is(a,button,[role="button"],[role="link"],[role="tab"],article){cursor:${cur(32, '#fff', ink)} 14 14,pointer!important}`;
  };
  CK.iconCss = async () => {
    let css = '';
    // svg 상자에 바로 칠한다. 구형과 신형의 감싸는 구조가 달라도 똑같이 먹는다.
    const rule = (sels, v, on, img) => {
      if (!sels.length) return '';
      const at = sfx => sels.map(s => `:is(#react-root,body) ${s} svg${sfx}`).join(',');
      const paint = img ? `background:url("${img}") center/contain no-repeat!important;${on ? '' : 'filter:grayscale(.75);opacity:.7;'}` : `background:currentColor;-webkit-mask:${CK.shapeUrl(v, on)} center/contain no-repeat;`;
      return `${at('>*')}{display:none!important}${at('')}{${paint}}`;
    };
    for (const [k, v] of Object.entries(CK.S.icons || {})) {
      const slot = CK.iconSlots[k]; if (!slot || !v) continue;
      const img = v.startsWith('img:') ? await CK.images.url(v.slice(4)) : '';
      if (!img && !SH[v]) continue;
      css += rule(slot[1], v, false, img) + rule(slot[2], v, true, img);
      if (!slot[2].length && slot[1][0].startsWith(NAV)) css += rule(slot[1].map(s => s + '[data-ck-here]'), v, true, img);
    }
    if (CK.S.logo) {
      const l = CK.S.logo.startsWith('img:') ? await CK.images.url(CK.S.logo.slice(4)) : '', a = ':is(header h1,h1) a[href="/home"] svg';
      if (l) css += `${a}>*{display:none!important}${a}{background:url("${l}") center/contain no-repeat;transform:scale(1.35)}`;
      else if (SH[CK.S.logo]) css += `${a}>*{display:none!important}${a}{background:var(--ck-ink,currentColor);-webkit-mask:${CK.shapeUrl(CK.S.logo)} center/contain no-repeat}`;
    }
    if (SH[CK.S.loader]) { const p = '[role="progressbar"]:not([data-testid]) svg'; css += `${p}>*{display:none!important}${p}{background:var(--ck-ink,currentColor);-webkit-mask:${CK.shapeUrl(CK.S.loader)} center/contain no-repeat}`; }
    return css;
  };
})();
