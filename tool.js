// 도구 창이 사는 곳. 어떤 모습을 골라도 꾸미기 창과 차림표는 늘 같은 얼굴이라 헷갈리지 않는다.
// 그림자 DOM 안에 한 번 더 그림자를 두어 재질 스타일과 사용자 CSS 가 닿지 않는다.
(() => {
  const host = CK.el('div', { class: 'ck-tool', style: { display: 'contents' } }), root = host.attachShadow({ mode: 'open' });
  const sheet = CK.el('style'), wait = CK.el('style');
  root.append(sheet, wait); CK.layer.append(host);
  CK.tool = root; CK.toolCss = t => { sheet.textContent += t; }; CK.toolWait = t => { wait.textContent = t; };
  CK.on(() => host.toggleAttribute('data-dark', !!CK.dark));
  CK.toolCss(`
  :host{--t:#14171a;--ck-page:#fff;--ck-card:#fff;--ck-well:#f1f3f5;--ck-text:#14171a;--ck-muted:#57616b;--ck-line:#dde2e7;--ck-ink:#14171a;--ck-onink:#fff;--ck-fill:#14171a;--ck-onfill:#fff;--ck-soft:#e3e7eb;--ck-round:12px;--ck-raise:none;--ck-pill:none;--ck-sink:none;
    --ck-float:0 0 0 1px rgba(20,23,26,.12),0 16px 40px -12px rgba(20,23,26,.35);font:14px/1.45 system-ui,"Pretendard","Malgun Gothic","Noto Sans CJK KR",sans-serif;color:var(--ck-text);word-break:keep-all;letter-spacing:0;text-align:left}
  :host([data-dark]){--t:#f0f2f4;--ck-page:#1b1e22;--ck-card:#1b1e22;--ck-well:#2a2e34;--ck-text:#f0f2f4;--ck-muted:#a9b2bc;--ck-line:#3a4048;--ck-ink:#f0f2f4;--ck-onink:#14171a;--ck-fill:#f0f2f4;--ck-onfill:#14171a;--ck-soft:#343a41;--ck-float:0 0 0 1px rgba(255,255,255,.14),0 16px 40px -12px #000}
  *{box-sizing:border-box}button,input,textarea,select{font:inherit;color:inherit}button{cursor:pointer}[hidden]{display:none!important}
  :is(button,input,textarea,select,a,[tabindex]):focus-visible{outline:2px solid var(--ck-ink);outline-offset:2px}
  .txt{border:0;background:none;padding:6px 8px;border-radius:8px;font-weight:600;color:var(--ck-text);text-decoration:none;white-space:nowrap}.txt:hover{background:var(--ck-well)}.txt:disabled{color:var(--ck-muted);opacity:.55;cursor:default;background:none}
  .txt,.btn{flex:none;white-space:nowrap}
  .btn{border:0;border-radius:10px;padding:9px 14px;background:var(--ck-fill);color:var(--ck-onfill);font-weight:600;text-decoration:none}.btn.soft{background:var(--ck-well);color:var(--ck-text)}.btn:hover{opacity:.88}
  .field{width:100%;border:1px solid var(--ck-line);border-radius:10px;padding:9px 11px;background:var(--ck-page);color:var(--ck-text)}.field::placeholder{color:var(--ck-muted)}
  input[type=search]::-webkit-search-cancel-button{appearance:none}
  .ck-wait{display:grid;justify-items:center;gap:8px;padding:16px 8px;color:var(--ck-muted);font-size:13px}.ck-wait>i{display:block}
  .hint{margin:8px 0 0;font-size:13px;color:var(--ck-muted)}
  `);
})();
