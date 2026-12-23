// 단추 누르기 쉽게. X 의 마음, 재게시 단추는 지름 35px 동그라미만 눌려서, 조금만 빗나가도 글이 열린다.
// 단추 줄을 눌렀으면 가장 가까운 단추를 누른 것으로 치고, 단추 사이 빈 곳은 아무 일도 없게 한다.
(() => {
  const NEAR = 26, UP = 12, DOWN = 14; let aim = null;
  const find = e => {
    if (!CK.S.easyTap || CK.paused || !e.target.closest) return null;
    const art = e.target.closest('article'); if (!art) return null;
    const on = e.target.closest('a,button,[role="button"],[role="link"],input,video,label'); if (on && art.contains(on) && on !== art) return null;
    const g = [...art.querySelectorAll('[role="group"]')].filter(x => x.querySelector('[data-testid="reply"],[data-testid="like"],[data-testid="unlike"]')).pop(); if (!g) return null;
    const r = g.getBoundingClientRect(), x = e.clientX, y = e.clientY; if (y < r.top - UP || y > r.bottom + DOWN || x < r.left - NEAR || x > r.right + NEAR) return null;
    let best = null, far = 1e9;
    for (const b of g.querySelectorAll('button,a[href]')) { const q = b.getBoundingClientRect(); if (!q.width) continue; const d = x < q.left ? q.left - x : x > q.right ? x - q.right : 0; if (d < far) { far = d; best = b; } }
    return { b: far <= NEAR ? best : null };
  };
  const point = b => { if (b === aim) return; aim?.removeAttribute('data-ck-aim'); aim = b; b?.setAttribute('data-ck-aim', ''); };
  addEventListener('click', e => {
    if (!e.isTrusted || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const f = find(e); if (!f) return;
    e.preventDefault(); e.stopImmediatePropagation(); f.b?.click();
  }, true);
  // 어느 단추가 눌릴지 미리 색으로 보여 준다
  addEventListener('pointermove', e => { if (e.pointerType === 'touch' || CK.scrolling()) return point(null); point(find(e)?.b || null); }, { passive: true, capture: true });
  document.documentElement.addEventListener('pointerleave', () => point(null));
})();
