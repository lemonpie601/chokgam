// 설정을 읽기 전 짧은 순간에도 지난번 색을 바로 칠해서, 하얗게 번쩍이지 않게 한다.
(() => {
  let css = ''; try { css = localStorage.getItem('ck-boot') || ''; } catch {}
  const s = document.createElement('style'); s.id = 'ck-boot'; s.textContent = css.slice(0, 20000);
  document.documentElement.append(s);
  globalThis.ckBoot = c => { if (c === s.textContent) return; s.textContent = c; try { c ? localStorage.setItem('ck-boot', c) : localStorage.removeItem('ck-boot'); } catch {} };
})();
