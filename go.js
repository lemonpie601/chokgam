// 맨 마지막에 읽는 파일. 모두 갖춰지면 시작한다.
// 저장소를 읽는 동안 X 의 맨얼굴이 보이지 않게, 지난번 모습을 이 자리에서 바로 꺼내 입고 진짜 설정과 다르면 고친다.
(() => {
  const KEY = 'ck-last'; let last = null, synced = false, saved = '';
  try { last = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (last && typeof last === 'object' && last.S) { Object.assign(CK.S, CK.clean(last.S)); CK.xdark = last.d === 1; CK.lastAccent = String(last.a || ''); CK.go(); } else last = null;
  CK.synced.then(diff => { synced = true; if (!last) CK.go(); else if (diff) CK.emit(); keep(); });
  const keep = () => { if (!synced || CK.paused) return; const v = JSON.stringify({ S: CK.S, d: CK.xdark ? 1 : 0, a: CK.accent?.() || '' }); if (v !== saved) { saved = v; try { localStorage.setItem(KEY, v); } catch {} } };
  CK.keepLast = keep; CK.on(keep);
})();
