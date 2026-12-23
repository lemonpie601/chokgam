// 내보내기, 불러오기. 파일 내용은 믿지 않고 아는 모양만 골라 받는다.
(() => {
  const D = Chokgam.DEFAULTS, LOOK = ['theme', 'tint', 'round', 'depth', 'gap', 'font', 'pattern', 'patSize', 'patStrong', 'icons', 'logo', 'loader', 'avatar', 'cursor', 'navStyle', 'navHover', 'iconHover', 'avHover', 'enterAnim', 'hoverAnim', 'btnAnim', 'pageAnim', 'bgMove', 'widgetAnim', 'likeAnim', 'rtAnim', 'bmAnim', 'replyAnim', 'animSpeed', 'fxRing', 'fxLike', 'fxRt', 'fxClick', 'fxTrail', 'fxFall', 'fxFallAmount', 'fxCount', 'fxSize', 'fxSpread', 'fxPost', 'bgImage', 'bgDim', 'bgBlur', 'fxImage'];
  const ID = /^[a-z0-9_-]{0,40}$/i, IMG = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
  CK.lookOf = () => Object.fromEntries(LOOK.map(k => [k, k === 'icons' ? { ...CK.S.icons } : CK.S[k]]));
  function clean(s, keys = Object.keys(D)) {
    const o = {};
    for (const k of keys) {
      const v = s?.[k], d = D[k]; if (v === undefined || d === undefined) continue;
      if (k === 'icons') { if (v && typeof v === 'object') o.icons = Object.fromEntries(Object.entries(v).filter(([a, b]) => CK.iconSlots[a] && typeof b === 'string' && /^(img:)?[a-z0-9_-]{0,40}$/i.test(b))); continue; }
      if (k === 'navHide') { if (v && typeof v === 'object') o.navHide = Object.fromEntries(Object.keys(v).filter(a => /^[A-Za-z0-9_-]{1,60}$/.test(a)).slice(0, 40).map(a => [a, 1])); continue; }
      if (typeof v !== typeof d) continue;
      if (typeof v === 'number') { if (Number.isFinite(v)) o[k] = Math.min(400, Math.max(0, v)); }
      else if (k === 'tint') { if (/^#[0-9a-f]{6}$/i.test(v)) o[k] = v; }
      else if (typeof v === 'boolean' || (k === 'logo' ? /^(img:)?[a-z0-9_-]{0,40}$/i.test(v) : ID.test(v))) o[k] = v;
    }
    return o;
  }
  // 저장된 값 속에서 실제로 쓰는 그림 번호만 찾는다
  const used = (o, all) => { const t = JSON.stringify(o); return all.filter(i => t.includes(i.id)); };
  CK.exportFile = async full => {
    const all = await CK.images.list(), look = CK.lookOf();
    const out = { app: 'chokgam', v: 1, kind: full ? 'all' : 'look', at: new Date().toISOString(), settings: full ? { ...CK.S } : look };
    if (full) { out.widgets = CK.widgets(); out.board = await CK.local.get('board', null); out.concepts = await CK.local.get('mine', []); out.kaomoji = await CK.local.get('kaomoji', null); out.fonts = await CK.fonts.dump(); }
    const list = full ? all : used(look, all);
    out.images = await Promise.all(list.map(async i => ({ ...i, data: await CK.images.url(i.id) })));
    const d = new Date(), name = `촉감_${full ? '전체' : '모습'}_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    const u = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' })), a = CK.el('a', { href: u, download: name });
    CK.root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000);
    CK.toast({ title: '파일로 내보냈어요.', body: name });
    return out;
  };
  const small = (v, n = 0) => { // 위젯, 그림판 자료: 깊이와 길이만 제한한 순수 자료로 옮겨 담는다
    if (n > 9 || v === null) return null;
    if (typeof v === 'string') return v.slice(0, 20000);
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v;
    if (Array.isArray(v)) return v.slice(0, 20000).map(x => small(x, n + 1));
    if (typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => !['__proto__', 'constructor', 'prototype'].includes(k)).slice(0, 200).map(([k, x]) => [k, small(x, n + 1)]));
    return null;
  };
  const pbs = u => typeof u === 'string' && u.startsWith('https://pbs.twimg.com/') ? u : '';
  CK.importFile = async file => {
    let j; try { j = JSON.parse(await file.text()); } catch { throw new Error('읽을 수 없는 파일이에요.'); }
    if (j?.app !== 'chokgam') throw new Error('촉감에서 내보낸 파일이 아니에요.');
    const before = { look: { ...CK.S, icons: { ...CK.S.icons } }, widgets: CK.widgets().map(w => small(w)), board: await CK.local.get('board', null), mine: await CK.local.get('mine', []) };
    const list = await CK.images.list(), have = new Set(list.map(i => i.id));
    for (const i of Array.isArray(j.images) ? j.images.slice(0, 300) : [])
      if (i && typeof i.id === 'string' && ID.test(i.id) && i.id && !have.has(i.id) && IMG.test(i.data || '')) { await CK.local.set('img.' + i.id, i.data); have.add(i.id); list.push({ id: i.id, name: String(i.name || '그림').slice(0, 80), w: +i.w || 300, h: +i.h || 300 }); }
    await CK.local.set('imgs', list); CK.images.forget();
    CK.set({ ...clean(j.settings, j.kind === 'all' ? undefined : LOOK), ...(j.kind === 'all' ? { mention: CK.S.mention } : {}) });
    if (j.kind === 'all') {
      const ws = (Array.isArray(j.widgets) ? j.widgets : []).slice(0, 80).filter(w => w && CK.types[w.type]).map(w => {
        const d = small(w.data) || {};
        if (w.type === 'note') { d.img = pbs(d.img); if (!/^\/[A-Za-z0-9_]+\/status\/\d+$/.test(d.path || '')) return null; d.n = (+d.n || 0) % 5; }
        if (w.type === 'friends') d.list = (Array.isArray(d.list) ? d.list : []).filter(x => /^[A-Za-z0-9_]{1,15}$/.test(x?.h || '')).map(x => ({ h: x.h, n: String(x.n || ''), av: pbs(x.av) }));
        return { id: ID.test(w.id || '') && w.id ? w.id : 'w' + Math.random().toString(36).slice(2), type: w.type, w: +w.w || 300, h: +w.h || 240, x: +w.x || 60, y: +w.y || 60, min: !!w.min, dock: Math.max(0, +w.dock || 0), data: d };
      }).filter(Boolean);
      CK.replaceWidgets(ws);
      const b = j.board && small(j.board); await CK.local.set('board', { back: b?.back || [], front: b?.front || [], by: 'import' });
      await CK.local.set('mine', cleanMine(j.concepts));
      if (j.kaomoji && typeof j.kaomoji === 'object') await CK.local.set('kaomoji', small(j.kaomoji));
      await CK.fonts.restore(j.fonts);
    }
    CK.toast({ title: '불러왔어요.', action: '되돌리기', ms: 12000, onaction: async () => {
      CK.set(before.look);
      if (j.kind === 'all') { CK.replaceWidgets(before.widgets); await CK.local.set('board', { ...(before.board || { back: [], front: [] }), by: 'import' }); await CK.local.set('mine', before.mine); }
    } });
    return j.kind;
  };
  const cleanMine = a => (Array.isArray(a) ? a : []).slice(0, 60).map(c => ({ name: String(c?.name || '내 컨셉').slice(0, 20), set: clean(c?.set, LOOK) }));
  CK.resetAll = async () => { const keep = { ...CK.S, icons: { ...CK.S.icons } }; CK.set({ ...D, icons: {}, navHide: {} }); CK.toast({ title: '설정을 처음으로 돌렸어요.', body: '위젯과 그림은 그대로 있어요.', action: '되돌리기', onaction: () => CK.set(keep) }); };
})();
