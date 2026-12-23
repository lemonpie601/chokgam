// 누를 때 움직임. 용수철 식을 실제로 풀어서 키프레임을 만든다.
(() => {
  // x'' = -k x - c x' 를 풀어 x0 에서 0 으로(또는 튕겨서) 가라앉는 값의 줄. 1초에 60칸.
  const spring = CK.spring = (k, c, x0, v0 = 0) => {
    const out = [], h = 1 / 240; let x = x0, v = v0;
    for (let i = 0; i < 480; i++) { if (i % 4 === 0) out.push(x); v += (-k * x - c * v) * h; x += v * h; if (i > 60 && Math.abs(x) < .004 && Math.abs(v) < .05) break; }
    out.push(0); return out;
  };
  const drop = CK.drop = h0 => { // 떨어져서 바닥에 몇 번 튀기
    const out = [], h = 1 / 60; let y = -h0, v = 0;
    for (let i = 0; i < 70; i++) { out.push(y); v += 900 * h; y += v * h; if (y > 0) { y = 0; v *= -.45; if (Math.abs(v) < 25) break; } }
    out.push(0); return out;
  };
  const f = (a, fn) => a.map(x => ({ transform: fn(x) }));
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn((i + 1) / n, i));
  const clip = v => Math.max(0, Math.min(1, v));
  const A = {
    none: ['없음', null],
    // 사르르: 눌린 만큼 웅크렸다가 솟아오르고, 늘어남과 기울기가 조금씩 늦게 따라와 물방울처럼 가라앉는다
    soft: ['사르르', () => {
      const out = [], h = 1 / 240; let y = 1, vy = -95, s = -.15, vs = 0, g = -.14, vg = 0, r = 0, vr = -40;
      for (let i = 0; i < 288; i++) {
        if (i % 4 === 0) out.push({ transform: `translateY(${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${(1 + g - s * .75).toFixed(4)},${(1 + g + s).toFixed(4)})` });
        vy += (-185 * y - 14 * vy) * h; y += vy * h;
        vs += (-330 * (s - Math.max(-.2, Math.min(.26, -vy / 620))) - 15 * vs) * h; s += vs * h;
        vg += (-150 * g - 12 * vg) * h; g += vg * h;
        vr += (-130 * r - 9 * vr) * h; r += vr * h;
      }
      out.push({ transform: 'none' }); return out;
    }],
    pop: ['톡', () => f(spring(230, 13, .5), x => `scale(${1 - x * .9},${1 - x * 1.1})`)],
    beat: ['두근두근', () => [...f(spring(260, 17, 0, 5.2).slice(0, 15), x => `scale(${1 + x})`), ...f(spring(210, 13, 0, 5.6), x => `scale(${1 + x * 1.05},${1 + x * .9})`)]],
    jelly: ['말랑', () => f(spring(200, 8.5, .36), x => `scale(${1 + x},${1 - x})`)],
    flip: ['뒤집기', () => f(spring(150, 13, 1), x => `perspective(120px) rotateY(${x * 180}deg)`)],
    spin: ['빙글', () => f(spring(80, 13, 1), x => `rotate(${x * -360}deg) scale(${1 - Math.min(.22, Math.abs(x) * .3)})`)],
    wiggle: ['도리도리', () => f(spring(560, 11, 0, 9), x => `rotate(${x * 75}deg)`)],
    jump: ['폴짝', () => f([...drop(15).slice(1).reverse().slice(-9), ...drop(15)], y => `translateY(${y}px) scale(${1 + y / 160},${1 - y / 160})`)],
    fall: ['뚝', () => f(drop(26), y => `translateY(${y}px)`)],
    // 고무줄: 옆으로 길게 당겼다 놓기
    rubber: ['고무줄', () => f([...seq(9, t => t * (2 - t)), ...spring(600, 12, 1).slice(1)], x => `translateX(${x * 5}px) scale(${1 + x * .9},${1 - x * .42})`)],
    // 통통: 바닥을 디딘 용수철처럼 위아래로
    boing: ['통통', () => f(spring(380, 10, 0, 18), x => `translateY(${-x * 13}px) scale(${1 - x * .3},${1 + x * .55})`)],
    whirl: ['소용돌이', () => f(spring(75, 12, 1), x => `rotate(${x * 720}deg) scale(${Math.max(.05, 1 - Math.abs(x) * .95)})`)],
    blink: ['깜빡', () => { const lid = () => f(spring(1100, 46, 0, -90), x => `scale(${1 - x * .12},${Math.max(.06, 1 + x)})`); return [...lid().slice(0, 13), ...lid()]; }],
    // 위로 날아가 사라졌다가 아래에서 다시 착지
    rocket: ['로켓', () => [
      ...seq(5, t => ({ transform: `translateY(${3 * t}px) scale(${1 + .2 * t},${1 - .25 * t})`, opacity: 1 })),
      ...seq(12, t => ({ transform: `translateY(${3 - 41 * t * t}px) scale(${1 - .35 * t},${1 + .45 * t})`, opacity: clip((1 - t) * 2.5) })),
      { transform: 'translateY(30px) scale(.8,1.3)', opacity: 0 },
      ...spring(240, 15, 1).map(x => ({ transform: `translateY(${x * 26}px) scale(${1 - Math.abs(x) * .2},${1 + x * .3})`, opacity: clip((1 - x) * 3) }))
    ]],
    // 나비 날갯짓: 옆으로 접었다 펴며 살짝 뜬다
    flutter: ['팔랑', () => Array.from({ length: 66 }, (_, i) => i).map((i, _, a) => {
      const e = 1 - i / (a.length - 1), flap = Math.abs(Math.sin(i * Math.PI / 11));
      return { transform: `translate(${Math.sin(i / 7) * 4 * e}px,${-14 * Math.sin(Math.PI * (1 - e))}px) rotate(${Math.sin(i / 8) * 14 * e}deg) scaleX(${1 - .8 * flap * e})` };
    })],
    // 납작하게 눌렸다가 튀어 오르기
    squash: ['납작', () => f([...seq(6, t => t * t), 1, 1, 1, 1, 1, ...spring(300, 11, 1).slice(1)], x => `translateY(${x > 0 ? x * 10 : x * 22}px) scale(${1 + x * .75},${1 - x * .72})`)],
    quake: ['덜덜', () => f(spring(2600, 17, 0, 340), x => `translate(${x}px,${Math.abs(x) * -.25}px)`)],
    // 윗부분에 매달린 추
    pendulum: ['그네', () => f(spring(95, 7.5, 46), x => `translateY(-9px) rotate(${x}deg) translateY(9px)`)],
    // 동전: 빠르게 여러 번 돌다가 마찰로 느려진다
    coin: ['동전', () => f(spring(26, 10.2, 1, -3), x => `perspective(200px) translateY(${-7 * Math.sin(Math.PI * clip(x))}px) rotateY(${x * 1800}deg)`)],
    // 풍선: 바람이 차며 떠올랐다가 빠지며 흔들린다
    balloon: ['풍선', () => f([...spring(60, 14, 1).slice(0, 30).map(x => 1 - x), ...spring(230, 10, 1 - spring(60, 14, 1)[29]).slice(1)], x => `translateY(${-x * 13}px) rotate(${x * Math.sin(x * 9) * 7}deg) scale(${1 + x * .6},${1 + x * .7})`)],
    ghost: ['유령', () => spring(34, 9, 0, 13).map((x, i) => ({ transform: `translate(${Math.sin(i / 6) * 9 * x}px,${-18 * x}px) skewX(${Math.sin(i / 5) * 18 * x}deg)`, opacity: clip(1 - x * 1.1) }))],
    // 지지직: 끊기는 화면. 세기는 용수철처럼 줄어든다.
    glitch: ['지지직', () => {
      const J = [[-5, 2, 24, 1], [6, -1, -30, .45], [-3, -3, 0, 1], [4, 3, 38, .8], [-7, 0, -18, .3], [3, -2, 12, 1], [-2, 1, -26, .7], [5, 0, 8, 1]];
      const env = spring(120, 22, 1);
      return Array.from({ length: 32 }, (_, i) => { const [x, y, s, o] = J[(i >> 1) % J.length], e = env[i] || 0;
        return { transform: `translate(${x * e}px,${y * e}px) skewX(${s * e}deg) scale(${1 + (i % 4 < 2 ? .25 : -.1) * e},${1 - (i % 6 < 3 ? .2 : 0) * e})`, opacity: 1 - (1 - o) * e, easing: 'steps(1,end)' }; });
    }],
    // 도장: 크게 떨어져 찍히고 짧게 흔들린다
    stamp: ['쾅 도장', () => [
      ...[0, ...seq(10, t => t * t)].map(t => ({ transform: `translate(0px,0px) rotate(${-18 * (1 - t)}deg) scale(${2.8 - 2 * t})`, opacity: clip(t * 3 + .15) })),
      ...spring(900, 17, 1).slice(1).map((x, i) => ({ transform: `translate(${(i % 4 < 2 ? 3 : -3) * x}px,${2 * x}px) rotate(0deg) scale(${1 - .2 * x})`, opacity: 1 }))
    ]],
    // 비틀기: 위아래가 엇갈려 꼬였다가 풀린다
    twist: ['비틀기', () => f([...seq(8, t => t * (2 - t)), ...spring(240, 11, 1).slice(1)], x => `rotate(${x * -35}deg) skew(${x * 42}deg) scale(${1 - x * .2},${1 + x * .15})`)]
  };
  CK.anims = Object.entries(A).map(([id, a]) => ({ id, name: a[0] }));
  const cache = {}, run = new WeakMap(), still = matchMedia('(prefers-reduced-motion: reduce)');
  CK.playAnim = (el, id) => {
    if (!el || !A[id] || !A[id][1] || still.matches) return;
    const k = cache[id] ||= A[id][1]();
    el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
    run.get(el)?.cancel(); // 다시 누르면 처음부터
    const a = el.animate(k, { duration: k.length * 1000 / 60 / ((CK.S.animSpeed || 100) / 100), easing: 'linear' });
    run.set(el, a); return a;
  };
  CK.ring = (x, y) => {
    if (!CK.S.fxRing || still.matches) return;
    const r = CK.el('i', { class: 'ring', style: { left: x + 'px', top: y + 'px' } });
    CK.layer.append(r);
    r.animate([{ transform: 'scale(.3)', opacity: 1, borderWidth: '7px' }, { transform: 'scale(1)', opacity: 0, borderWidth: '0px' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => r.remove();
  };
  // 누르고 있는 동안 살짝 눌려 있고, 떼면 그 자리에서 이어진다
  let held = null;
  const let_go = () => { if (held) { held.cancel(); held = null; } };
  addEventListener('pointerdown', e => {
    if (e.button || still.matches || !e.target.closest) return;
    const b = e.target.closest('[data-testid="like"], [data-testid="unlike"], [data-testid="retweet"], [data-testid="bookmark"], [data-testid="reply"]'), v = b && b.querySelector('svg'); if (!v) return;
    let_go(); v.style.transformBox = 'fill-box'; v.style.transformOrigin = 'center 80%';
    held = v.animate([{ transform: 'none' }, { transform: 'scale(1.04,.88)' }], { duration: 130, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
  }, { passive: true, capture: true });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(let_go, 30), { passive: true, capture: true });
  // 마음이 번지는 자국: 아이콘 모양이 옅게 퍼지며 사라진다
  CK.bloom = (x, y, id, color) => {
    if (still.matches || CK.S.likeAnim === 'none') return;
    for (const [z, o, d] of CK.S.fxCount > 9 ? [[2.5, .3, 0], [1.75, .34, 60]] : [[1.8, .26, 0]]) {
      const b = CK.el('i', { class: 'bloom', style: { left: x + 'px', top: y + 'px', background: color, '-webkit-mask': CK.shapeUrl(CK.shapes[id] ? id : 'heart') + ' center/contain no-repeat' } });
      CK.layer.append(b);
      b.animate([{ transform: 'scale(.8)', opacity: 0 }, { transform: 'scale(1.1)', opacity: o, offset: .16 }, { transform: `scale(${z})`, opacity: 0 }], { duration: 480, delay: d, fill: 'backwards', easing: 'cubic-bezier(.16,.8,.3,1)' }).onfinish = () => b.remove();
    }
  };

  // X 는 누르면 아이콘을 새로 그리므로, 바뀐 다음의 아이콘을 움직인다
  const KIND = { like: 'likeAnim', retweet: 'rtAnim', bookmark: 'bmAnim', reply: 'replyAnim' };
  addEventListener('click', e => {
    if (!e.target.closest) return;
    const b = e.target.closest(Object.keys(KIND).map(k => `[data-testid="${k}"]`).join(',')); if (!b) return;
    const kind = b.dataset.testid, box = b.parentElement;
    const r = (b.querySelector('svg') || b).getBoundingClientRect();
    if (kind === 'like') { const x = r.left + r.width / 2, y = r.top + r.height / 2; CK.ring(x, y); CK.bloom(x, y, CK.S.icons?.like, '#f0287f'); }
    requestAnimationFrame(() => setTimeout(() => {
      const now = b.isConnected ? b : box.querySelector('button');
      CK.playAnim(now && now.querySelector('svg'), CK.S[KIND[kind]]);
    }, 16));
  }, true);
  CK.css('.bloom{position:absolute;width:24px;height:24px;margin:-12px;pointer-events:none;will-change:transform,opacity}.ring{position:absolute;width:64px;height:64px;margin:-32px;border:5px solid var(--ck-ink);border-radius:50%;pointer-events:none}');
})();
