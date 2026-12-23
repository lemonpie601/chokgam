const say = t => { document.getElementById('say').textContent = t; }, k = document.getElementById('k');
const ask = (op, o) => chrome.runtime.sendMessage({ t: 'notion', op, ...o });
ask('status').then(r => say(r?.ok ? '지금 연결되어 있어요.' : '아직 연결하지 않았어요.'));
document.getElementById('f').addEventListener('submit', async e => {
  e.preventDefault(); const v = k.value.trim(); if (!v) return k.focus();
  say('확인하고 있어요.');
  const r = await ask('connect', { token: v });
  if (r?.ok) { k.value = ''; say(`${r.name} 연결이 됐어요. X로 돌아가 위젯에서 노션 그림을 열어 보세요.`); } else say(r?.error || '연결하지 못했어요.');
});
document.getElementById('off').addEventListener('click', async () => { await ask('disconnect'); say('연결을 끊었어요.'); });
