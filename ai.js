// 그림을 올리면 X 의 'AI로 제작됨' 표기를 대신 켠다
(() => {
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const handled = { inline: 0, modal: 0 };
  let busy = null, lastKey = 0, gifAt = 0, retry = 0, settle = 0;

  function scope() {
    const dlg = $$('[role="dialog"]').filter(d => $('[data-testid="toolBar"]', d)).pop();
    if (dlg) return { key: 'modal', root: dlg };
    const bar = $('[data-testid="toolBar"]');
    if (!bar) return null;
    return { key: 'inline', root: bar.closest('[data-testid="cellInnerDiv"]') || CK.composerRoot(bar) || bar.parentElement };
  }
  // 이미지 편집, 예약 같은 하위 화면에서는 입력창이 잠시 사라지므로 상태를 건드리지 않는다.
  const subScreen = () => /^\/compose\/post\/./.test(location.pathname) || location.pathname.startsWith('/i/foundmedia');
  const media = sc => $$('[data-testid="attachments"]', sc.root).length;

  function watchMedia() {
    if (location.pathname.startsWith('/i/foundmedia')) gifAt = Date.now();
    if (busy || subScreen()) return;
    const sc = scope();
    if (Date.now() < settle) { clearTimeout(retry); retry = setTimeout(watchMedia, 850); return; } // 창이 닫힌 직후 입력창이 다시 그려지는 동안
    if ((!sc || sc.key !== 'modal') && location.pathname !== '/compose/post') handled.modal = 0;
    if (!sc) { handled.inline = 0; return; }
    const n = media(sc);
    if (n < handled[sc.key]) handled[sc.key] = n;
    if (!CK.S.ai || n <= handled[sc.key]) return;
    if (Date.now() - gifAt < 3000) { handled[sc.key] = n; return; } // GIF 검색으로 붙인 것
    // 한글 조합 중에 창이 열리면 글자가 깨지므로 타자가 멈춘 뒤에 켠다.
    const rest = 900 - (Date.now() - lastKey);
    clearTimeout(retry);
    if (rest > 0) { retry = setTimeout(watchMedia, rest); return; }
    label(sc, true);
  }

  async function until(fn, ms = 3000) {
    for (const end = Date.now() + ms; Date.now() < end; await wait(30)) { const v = fn(); if (v) return v; }
    return null;
  }
  const switches = () => $$('[role="dialog"] input[role="switch"]');
  function aiSwitch() {
    const hit = switches().filter(sw => {
      let e = sw.parentElement;
      while (e && !e.textContent.trim()) e = e.parentElement;
      return e && $$('input[role="switch"]', e).length === 1 && /\b(AI|IA|KI)\b|人工|ИИ/.test(e.textContent);
    });
    return hit.length === 1 ? hit[0] : null;
  }

  function label(sc, on) {
    if (busy) return busy;
    const n = media(sc);
    busy = toggle(sc, on).catch(() => 'fail').then(r => {
      handled[sc.key] = n;
      html.removeAttribute('data-ck-busy');
      busy = null; settle = Date.now() + 800;
      if (r === 'changed' && on) CK.toast({ title: 'AI 표기를 켰어요.', action: '끄기', onaction: () => { const s = scope(); if (s) label(s, false); } });
      if (r === 'fail') CK.toast({ title: 'AI 표기를 바꾸지 못했어요.', body: '입력창의 깃발 단추에서 직접 눌러 주세요.' });
      CK.schedule();
      return r;
    });
    return busy;
  }
  async function toggle(sc, on) {
    const btn = $('[data-testid="contentDisclosureButton"]', sc.root);
    if (!btn) return 'fail';
    const act = document.activeElement, typing = act && act.matches('[data-testid^="tweetTextarea_"]');
    const sel = getSelection(), range = typing && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    html.setAttribute('data-ck-busy', '');
    btn.click();
    if (!await until(() => switches().length)) return 'fail';
    let sw = await until(aiSwitch, 600), result = 'fail';
    if (sw) {
      if (sw.checked === on) result = 'same';
      else {
        sw.click();
        if (await until(() => { const s = aiSwitch(); return s && s.checked === on; }, 1000)) result = 'changed';
      }
    }
    const first = switches()[0], dlg = first && first.closest('[role="dialog"]');
    const done = dlg && $$('button', dlg).filter(b => !(b.dataset.testid || '').startsWith('app-bar')).pop();
    if (done) done.click(); else history.back();
    if (!await until(() => !switches().length)) return 'fail';
    if (typing) {
      const box = act.isConnected ? act : await until(() => $('[role="dialog"] [data-testid^="tweetTextarea_"][role="textbox"]'), 800);
      if (box) {
        box.focus();
        const r = range && box.contains(range.startContainer) ? range : document.createRange();
        if (r !== range) { r.selectNodeContents(box); r.collapse(false); }
        sel.removeAllRanges(); sel.addRange(r);
      }
    }
    return result;
  }

  // 표기가 켜지기 전에 게시를 눌러도 표기부터 켜고 이어서 올린다.
  const POST = '[data-testid="tweetButton"], [data-testid="tweetButtonInline"]';
  function guard(e) {
    if (!CK.S.ai) return;
    const sc = scope();
    if (!busy && (!sc || media(sc) <= handled[sc.key])) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (guard.on) return;
    guard.on = true;
    (async () => {
      const r = await (busy || label(sc, true));
      if (r !== 'fail') {
        const b = await until(() => { const s = scope(), x = s && $(POST, s.root); return x && x.getAttribute('aria-disabled') !== 'true' && !x.disabled && x; }, 2000);
        guard.on = false;
        if (b) b.click();
      }
    })().finally(() => { guard.on = false; });
  }
  addEventListener('click', e => { if (e.target.closest && e.target.closest(POST)) guard(e); }, true);
  addEventListener('keydown', e => {
    if (!e.target.matches || !e.target.matches('[data-testid^="tweetTextarea_"]')) return;
    lastKey = Date.now();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) guard(e);
  }, true);
  CK.watchMedia = watchMedia;
})();
