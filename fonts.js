// 글꼴: 들어 있는 것 넷과 직접 올린 것
(() => {
  const BASE = [
    { id: 'gaegu', name: '개구', page: 'https://fonts.google.com/specimen/Gaegu' }, { id: 'gamja', name: '감자꽃', page: 'https://fonts.google.com/specimen/Gamja+Flower' },
    { id: 'pen', name: '나눔손글씨 펜', page: 'https://fonts.google.com/specimen/Nanum+Pen+Script' }, { id: 'galmuri', name: '갈무리', page: 'https://quiple.dev/galmuri' }];
  let own = [];
  const TYPES = { ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' }, faces = new Map();
  const bytes = d => { const b = atob(d.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function load(f) {
    if (faces.has(f.id)) return;
    const d = await CK.local.get('font.' + f.id, ''); if (!d) return;
    const face = new FontFace('CK ' + f.id, bytes(d)); await face.load();
    document.fonts.add(face); faces.set(f.id, face); CK.FONTS[f.id] = 'CK ' + f.id;
  }
  const sync = async () => { own = await CK.local.get('fonts', []); const f = own.find(x => x.id === CK.S.font); if (f) { await load(f).catch(() => {}); CK.emit(); } };
  // 고른 글꼴만 먼저 읽고, 나머지는 글꼴 목록을 펼칠 때 읽는다
  CK.on(() => { const f = own.find(x => x.id === CK.S.font); if (f && !faces.has(f.id)) load(f).then(CK.emit).catch(() => {}); });
  CK.fonts = {
    warm: () => Promise.all(own.map(f => load(f).catch(() => {}))),
    list: () => [...BASE, ...own.map(f => ({ ...f, own: true }))],
    async add(file) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!TYPES[ext]) throw new Error('ttf, otf, woff, woff2 글꼴만 올릴 수 있어요.');
      if (file.size > 20e6) throw new Error('20MB가 넘는 글꼴은 올릴 수 없어요.');
      const buf = await file.arrayBuffer();
      await new FontFace('ck-test', buf.slice(0)).load().catch(() => { throw new Error('글꼴 파일이 깨졌거나 읽을 수 없어요.'); });
      const data = await new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(new Blob([buf], { type: TYPES[ext] })); });
      const f = { id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: file.name.replace(/\.[^.]+$/, '').slice(0, 40), ext };
      await CK.local.set('font.' + f.id, data); own = [...own, f]; await CK.local.set('fonts', own); await load(f);
      return f.id;
    },
    async save(id) {
      const f = own.find(x => x.id === id), d = f && await CK.local.get('font.' + id, ''); if (!d) return;
      const u = URL.createObjectURL(new Blob([bytes(d)], { type: TYPES[f.ext] })), a = CK.el('a', { href: u, download: f.name + '.' + f.ext });
      CK.root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000);
    },
    async remove(id) {
      if (CK.S.font === id) CK.set('font', '');
      const x = faces.get(id); x && document.fonts.delete(x); faces.delete(id);
      own = own.filter(f => f.id !== id); await CK.local.del('font.' + id); await CK.local.set('fonts', own);
    },
    dump: () => Promise.all(own.map(async f => ({ ...f, data: await CK.local.get('font.' + f.id, '') }))),
    async restore(list) {
      for (const f of Array.isArray(list) ? list.slice(0, 30) : []) {
        if (!/^u[a-z0-9]{4,20}$/.test(f?.id || '') || !TYPES[f.ext] || own.some(o => o.id === f.id) || !/^data:font\/(ttf|otf|woff2?);base64,[A-Za-z0-9+/=]+$/.test(f.data || '')) continue;
        await CK.local.set('font.' + f.id, f.data); own = [...own, { id: f.id, name: String(f.name || '글꼴').slice(0, 40), ext: f.ext }];
      }
      await CK.local.set('fonts', own); await sync();
    }
  };
  CK.ready.then(() => { sync(); CK.local.watch('fonts', v => { if (JSON.stringify(v) !== JSON.stringify(own)) sync(); }); });
})();
