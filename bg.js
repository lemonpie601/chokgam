// 작은 창과 멘션 탭을 맡는 배경 일꾼
const HOME = 'https://x.com/', MENTIONS = HOME + 'notifications/mentions';
const mem = chrome.storage.session;
const get = (k, d) => mem.get({ [k]: d }).then(v => v[k]);
const okUrl = u => { try { const x = new URL(u, HOME); return x.origin === 'https://x.com' ? x.href : null; } catch { return null; } };

// 창이 다 등록되기 전에 그 창이 먼저 물어올 수 있어 순서를 맞춘다
let opening = Promise.resolve();
const openMini = m => (opening = opening.catch(() => {}).then(() => openMiniNow(m)));
async function openMiniNow({ url, x, y, w = 420, h = 720, reuse }) {
  const href = okUrl(url); if (!href) return;
  if (!chrome.windows) return void chrome.tabs.create({ url: href }); // 휴대폰 브라우저에는 작은 창이 없다
  const minis = await get('minis', {});
  const old = Object.entries(minis).find(([, m]) => reuse ? m.reuse === reuse : m.href === href);
  if (old) {
    const id = +old[0];
    try {
      const win = await chrome.windows.get(id, { populate: true });
      if (minis[id].href !== href) await chrome.tabs.update(win.tabs[0].id, { url: href });
      await chrome.windows.update(id, { focused: true });
      minis[id].href = href; await mem.set({ minis });
      return id;
    } catch { delete minis[id]; }
  }
  const o = { url: href, type: 'popup', width: Math.round(w), height: Math.round(h), left: Math.round(x), top: Math.round(y) };
  // 화면 밖 좌표는 크롬이 거절하므로 위치를 빼고 다시 연다.
  const win = await chrome.windows.create(o).catch(() => { delete o.left; delete o.top; return chrome.windows.create(o); });
  minis[win.id] = { href, reuse: reuse || null };
  await mem.set({ minis });
  return win.id;
}
async function tileMinis({ left, top, width, height }) {
  const ids = Object.keys(await get('minis', {})).map(Number), n = ids.length;
  if (!n) return 0;
  const cols = Math.min(n, Math.max(1, Math.floor(width / 380))), rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    await chrome.windows.update(ids[i], { state: 'normal', left: Math.round(left + c * width / cols), top: Math.round(top + r * height / rows), width: Math.round(width / cols), height: Math.round(height / rows), focused: true }).catch(() => {});
  }
  return n;
}
chrome.windows?.onRemoved.addListener(async id => {
  const minis = await get('minis', {});
  if (minis[id]) { delete minis[id]; await mem.set({ minis }); }
});

/* 멘션: X 의 멘션 화면을 고정 탭 하나에 띄워 두고 새로 고친다 */
const mentionOn = () => chrome.storage.sync.get({ mention: false }).then(v => v.mention);
async function findWatch() {
  const id = await get('watch', 0);
  if (id) { try { return await chrome.tabs.get(id); } catch {} }
  const [t] = await chrome.tabs.query({ url: MENTIONS + '*', pinned: true });
  if (t) await mem.set({ watch: t.id });
  return t;
}
async function tick() {
  const on = await mentionOn(), t = await findWatch();
  if (!on) { if (t) { await mem.set({ watch: 0 }); chrome.tabs.remove(t.id).catch(() => {}); } return; }
  const others = (await chrome.tabs.query({ url: 'https://x.com/*' })).filter(x => !t || x.id !== t.id);
  if (!others.length) return; // X 를 보고 있지 않으면 쉰다
  if (!t) {
    const n = await chrome.tabs.create({ url: MENTIONS, pinned: true, active: false });
    await mem.set({ watch: n.id });
    chrome.tabs.update(n.id, { autoDiscardable: false }).catch(() => {});
  } else if (!t.active) chrome.tabs.reload(t.id).catch(() => {});
}
chrome.tabs.onRemoved.addListener(async (id, info) => {
  if (id !== await get('watch', 0)) return;
  await mem.set({ watch: 0 });
  if (!info.isWindowClosing && await mentionOn()) chrome.storage.sync.set({ mention: false }); // 사용자가 탭을 닫았으면 그만 보겠다는 뜻
});
chrome.alarms.create('mention', { periodInMinutes: 2 });
chrome.alarms.onAlarm.addListener(a => a.name === 'mention' && tick());
chrome.storage.onChanged.addListener((c, area) => { if (area === 'sync' && c.mention) tick(); });

/* 노션. 토큰은 확장 전용 IndexedDB 에 두어 X 화면의 어떤 코드도 읽지 못한다. */
const db = () => new Promise((r, j) => { const q = indexedDB.open('ck', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
const kv = async (mode, fn) => { const d = await db(); return new Promise((r, j) => { const q = fn(d.transaction('kv', mode).objectStore('kv')); q.onsuccess = () => { r(q.result); d.close(); }; q.onerror = () => j(q.error); }); };
const token = () => kv('readonly', s => s.get('notion'));
const FILES = u => { try { const x = new URL(u); return x.protocol === 'https:' && (x.hostname === 'prod-files-secure.s3.us-west-2.amazonaws.com' || (x.hostname === 's3.us-west-2.amazonaws.com' && x.pathname.startsWith('/secure.notion-static.com/'))); } catch { return false; } };
async function api(path, body, key) {
  key ??= await token(); if (!key) throw new Error('노션을 먼저 연결해 주세요.');
  const r = await fetch('https://api.notion.com/v1/' + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + key, 'Notion-Version': '2026-03-11', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).catch(() => { throw new Error('노션에 닿지 못했어요. 인터넷 연결을 확인해 주세요.'); });
  if (r.ok) return r.json();
  throw new Error({ 401: '노션 토큰이 맞지 않아요. 연결 설정에서 다시 넣어 주세요.', 403: '이 페이지를 볼 권한이 없어요.', 404: '페이지를 찾지 못했어요. 노션 페이지에 연결을 추가했는지 확인해 주세요.', 429: '노션이 잠깐 쉬어 달라고 해요. 조금 뒤에 다시 해 주세요.' }[r.status] || `노션에서 오류가 났어요. (${r.status})`);
}
const nid = s => { if (!/^[0-9a-f-]{32,36}$/i.test(s || '')) throw new Error('페이지 번호가 이상해요.'); return s; };
const plain = a => (a || []).map(x => x.plain_text).join('').trim();
const titleOf = o => (o.object === 'page' ? plain(Object.values(o.properties || {}).find(p => p.type === 'title')?.title) : plain(o.title)) || '제목 없음';
async function pictures(id, kind) {
  const out = [], seen = new Set(); let skipped = 0, calls = 0;
  const add = (f, name) => { const u = f?.file?.url; if (!u) { if (f?.external) skipped++; return; } if (!FILES(u)) return void skipped++; const k = new URL(u).pathname; if (!seen.has(k) && out.length < 200) { seen.add(k); out.push({ url: u, name: String(name || decodeURIComponent(k.split('/').pop())).slice(0, 80) }); } };
  const props = p => { if (p.cover) add(p.cover, titleOf(p)); for (const v of Object.values(p.properties || {})) if (v.type === 'files') v.files.forEach(f => /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(f.name || '') && add(f, f.name)); };
  const walk = async (bid, depth) => {
    let cur; do {
      if (++calls > 40 || out.length >= 200) return;
      const r = await api(`blocks/${bid}/children?page_size=100${cur ? '&start_cursor=' + encodeURIComponent(cur) : ''}`);
      for (const b of r.results) { if (b.type === 'image') add(b.image, plain(b.image.caption)); else if (b.has_children && depth < 3 && !['child_page', 'child_database'].includes(b.type)) await walk(b.id, depth + 1); }
      cur = r.has_more && r.next_cursor;
    } while (cur);
  };
  if (kind === 'page') { props(await api('pages/' + id)); await walk(id, 0); }
  else { let cur; do { const r = await api(`data_sources/${id}/query`, { page_size: 100, ...(cur ? { start_cursor: cur } : {}) }); r.results.forEach(props); cur = r.has_more && r.next_cursor; } while (cur && ++calls < 10 && out.length < 200); }
  return { items: out, skipped };
}
const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return `data:${blob.type};base64,${btoa(s)}`; };
const notion = {
  status: async () => ({ ok: !!await token() }),
  connect: async m => { const me = await api('users/me', null, String(m.token)); await kv('readwrite', s => s.put(String(m.token), 'notion')); return { ok: true, name: me.bot?.workspace_name || me.name || '노션' }; },
  disconnect: async () => { await kv('readwrite', s => s.delete('notion')); return { ok: true }; },
  search: async m => { const r = await api('search', { query: String(m.q || '').slice(0, 100), page_size: 30, sort: { timestamp: 'last_edited_time', direction: 'descending' } }); return { items: r.results.map(o => ({ id: o.id, kind: o.object === 'page' ? 'page' : 'data', title: titleOf(o).slice(0, 80) })) }; },
  images: m => pictures(nid(m.id), m.kind === 'page' ? 'page' : 'data'),
  file: async m => {
    if (!FILES(m.url)) throw new Error('노션에 올린 그림만 가져올 수 있어요.');
    const r = await fetch(m.url); if (!r.ok) throw new Error('그림 주소가 만료됐어요. 새로 고침을 눌러 주세요.');
    let b = await r.blob(); if (!b.type.startsWith('image/')) { const e = new URL(m.url).pathname.split('.').pop().toLowerCase(); b = new Blob([b], { type: 'image/' + ({ jpg: 'jpeg' }[e] || (/^(png|gif|webp|avif|jpeg)$/.test(e) ? e : 'png')) }); }
    if (b.size > 25e6) throw new Error('25MB가 넘는 그림은 가져올 수 없어요.');
    if (m.thumb) { const i = await createImageBitmap(b), k = Math.min(1, 220 / Math.min(i.width, i.height)), c = new OffscreenCanvas(Math.ceil(i.width * k), Math.ceil(i.height * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); b = await c.convertToBlob({ type: 'image/webp', quality: .8 }); }
    return { data: await b64(b) };
  }
};

chrome.runtime.onMessage.addListener((m, from, reply) => {
  if (m?.t === 'reload') { setTimeout(() => chrome.runtime.reload(), 150); return; } // 폴더의 새 파일을 다시 읽는다
  if (m?.t === 'options') { chrome.runtime.openOptionsPage(); return; }
  if (m?.t === 'notion') {
    // 토큰을 넣고 빼는 일은 확장 설정 화면에서만 받는다
    if (['connect', 'disconnect'].includes(m.op) && !from.url?.startsWith(chrome.runtime.getURL(''))) return;
    if (!Object.hasOwn(notion, m.op)) return;
    notion[m.op](m).then(reply, e => reply({ error: e.message })); return true;
  }
  const run = {
    mini: () => openMini(m), tile: () => tileMinis(m),
    who: async () => (await opening.catch(() => {}), { mini: !!(await get('minis', {}))[from.tab?.windowId], watch: from.tab?.id === await get('watch', 0) })
  }[m && m.t];
  if (!run) return;
  run().then(reply, () => reply(null));
  return true;
});
chrome.action.onClicked.addListener(async tab => {
  if (tab.url && tab.url.startsWith(HOME)) {
    try { await chrome.tabs.sendMessage(tab.id, { t: 'panel' }); return; } catch { return chrome.tabs.reload(tab.id); }
  }
  chrome.tabs.create({ url: HOME + 'home' });
});
