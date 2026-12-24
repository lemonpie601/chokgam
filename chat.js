// X 의 새 채팅은 그림자 DOM 안에 따로 산다. 바깥 스타일이 닿지 않으므로 그 안에 색 이름표를 우리 것으로 바꿔 넣는다.
// 대화 내용은 읽지 않는다. 뿌리 요소가 있는지만 본다.
(() => {
  const V = { 'bg-primary': 'card', 'bg-sheets': 'card', 'bg-modal': 'card', 'bg-secondary': 'well', 'bg-tertiary': 'well', 'bg-quaternary': 'well', 'bg-inputs': 'well', 'neutral-000': 'well', 'fg-primary': 'text', 'fg-secondary': 'muted', 'fg-brand': 'ink', 'fg-on-brand': 'onink', 'fg-inverted': 'onfill', 'border-normal': 'line', 'border-divider': 'line', 'btn-primary': 'fill', 'btn-brand': 'fill', 'btn-tertiary': 'well' };
  const vars = Object.entries(V).map(([a, b]) => `--x-${a}:var(--ck-${b})!important`).join(';') + ';--x-btn-primary-hover:color-mix(in srgb,var(--ck-fill) 86%,var(--ck-card))!important;--x-btn-primary-pressed:color-mix(in srgb,var(--ck-fill) 76%,var(--ck-card))!important;--x-btn-brand-hover:color-mix(in srgb,var(--ck-fill) 86%,var(--ck-card))!important';
  const PANE = ':is([data-testid="dm-inbox-panel"],[data-testid="dm-conversation-panel"])', PAGE = '[data-xchat-root]:has([data-testid="dm-inbox-panel"])';
  const css = () => CK.S.theme === 'off' || CK.paused ? '' : `:host,[data-xchat-root]{${vars}}
${PAGE}{background:transparent!important}${PAGE} [data-testid="dm-container"]{padding:12px!important;gap:12px!important;box-sizing:border-box!important}
${PAGE} ${PANE}{background:var(--ck-card)!important;border:var(--ck-edge)!important;border-radius:min(var(--ck-round),24px)!important;box-shadow:var(--ck-raise)!important;outline:1px solid var(--ck-line);outline-offset:-1px;overflow:hidden!important}
@media(max-width:700px){${PAGE} [data-testid="dm-container"]{padding:0!important}}
${CK.S.font ? `[data-xchat-root] :is(h1,h2,h3,button){font-family:${CK.fontStack()}!important}` : ''}`;
  const known = new Set();
  const wear = r => { let s = r.querySelector('#ck-chat'); if (!s) { s = document.createElement('style'); s.id = 'ck-chat'; r.append(s); } const c = css(); if (s.textContent !== c) s.textContent = c; };
  // 채팅 화면과 오른쪽 아래 채팅 서랍, 두 자리만 살핀다
  CK.markChat = () => {
    for (const r of known) if (!r.host.isConnected) known.delete(r);
    for (const e of document.querySelectorAll('main div:empty, [data-testid="chat-drawer-root"] div:empty')) if (e.shadowRoot && !known.has(e.shadowRoot) && e.shadowRoot.querySelector('[data-xchat-root]')) known.add(e.shadowRoot);
    known.forEach(wear);
  };
  CK.on(() => known.forEach(wear));
})();
