// X 는 계정에 따라 구형(data-testid 가 있음)과 신형(없음) 화면을 섞어 내보낸다.
// 신형에서는 필요한 자리에 구형과 같은 이름표를 붙여, 나머지 코드가 한 벌로 돌아가게 한다.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const put = (e, v) => { if (e && e.getAttribute('data-testid') !== v && (!e.hasAttribute('data-testid') || e.hasAttribute('data-ck-t'))) { e.setAttribute('data-testid', v); e.setAttribute('data-ck-t', ''); } };
  const NAV = { '/home': 'AppTabBar_Home_Link', '/explore': 'AppTabBar_Explore_Link', '/notifications': 'AppTabBar_Notifications_Link', '/i/chat': 'AppTabBar_DirectMessage_Link', '/i/premium': 'premium-hub-tab', '/i/premium_sign_up': 'premium-hub-tab' };
  CK.isNew = () => !!document.querySelector('nav a[data-trigger-disabled], [data-engagement-action]') && !document.querySelector('[data-testid="primaryColumn"]:not([data-ck-t])');
  CK.adapt = () => {
    const on = CK.isNew();
    if (document.documentElement.hasAttribute('data-ck-new') !== on) document.documentElement.toggleAttribute('data-ck-new', on);
    if (!on) return;
    for (const a of $$('[role="article"] > article, article')) {
      if (!a.querySelector('[data-post-avatar]')) continue;
      put(a, 'tweet');
      put(a.querySelector('[data-post-avatar]'), 'Tweet-User-Avatar');
      const who = a.querySelector('[data-anchor-to-hovered-child]'); put(who && who.lastElementChild, 'User-Name');
      put(a.querySelector('div[dir="auto"][lang]'), 'tweetText');
    }
    for (const w of $$('[data-engagement-action]')) {
      const b = w.matches('button') ? w : w.querySelector('button'); if (!b) continue;
      const k = w.dataset.engagementAction, p = b.getAttribute('aria-pressed') === 'true';
      put(b, { like: p ? 'unlike' : 'like', retweet: p ? 'unretweet' : 'retweet', bookmark: p ? 'removeBookmark' : 'bookmark' }[k] || k);
    }
    for (const a of $$('nav a[data-trigger-disabled]')) {
      a.closest('nav').setAttribute('data-ck-nav', '');
      if (NAV[a.pathname]) put(a, NAV[a.pathname]);
    }
    const side = document.querySelector('form[role="search"]')?.closest('aside'); put(side, 'sidebarColumn');
    for (const l of $$('ul > li')) if (l.querySelector(':scope > [role="article"]')) put(l, 'cellInnerDiv');
  };
  // 글 주소: 신형은 <time> 이 없고 글 상자에 주소가 적혀 있다
  CK.postPath = a => {
    const t = a.querySelector('time')?.closest('a'), h = t ? t.pathname : a.closest('[data-href]')?.getAttribute('data-href') || a.querySelector('[data-href]')?.getAttribute('data-href');
    return h && /^\/[A-Za-z0-9_]+\/status\/\d+/.exec(h)?.[0] || '';
  };
})();
