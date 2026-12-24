// 재질마다 하나씩 쓰는 규칙. 지금 고른 재질의 것만 화면에 넣는다. 한꺼번에 넣으면 안 쓰는 재질까지 모든 요소와 맞춰 보느라 느려진다.
// [쓰는 재질들, 규칙]. 여러 재질이 나눠 쓰는 규칙이 있어 차례를 지킨다.
CK.SKINS = [
  ['aero aurora glass liquid', String.raw`html:is([data-ck-theme="glass"], [data-ck-theme="liquid"], [data-ck-theme="aurora"], [data-ck-theme="aero"]) [data-ck-card~="next"] { --bleed: 2px; }
html:is([data-ck-theme="glass"], [data-ck-theme="liquid"], [data-ck-theme="aurora"], [data-ck-theme="aero"]) [data-ck-card] { --cut: 1px; }`],
  ['retro', String.raw`html[data-ck-theme="retro"] [data-ck-card~="next"] { --bleed: 6px; }
html[data-ck-theme="retro"] [data-ck-card~="prev"] { --cut: 3px; }`],
  ['brutal comic', String.raw`html:is([data-ck-theme="brutal"], [data-ck-theme="comic"]) [data-ck-card~="prev"] { box-shadow: var(--ck-raise), var(--ck-drop); }`],
  ['clay glass', String.raw`html:is([data-ck-theme="clay"], [data-ck-theme="glass"]) :is([data-ck-card~="next"], [data-ck-card~="prev"]) { box-shadow: 0 6px 18px -6px color-mix(in srgb, var(--ck-ink) 26%, transparent); }`],
  ['neu', String.raw`html[data-ck-theme="neu"] :is([data-ck-card~="next"], [data-ck-card~="prev"]) { box-shadow: 6px 0 12px color-mix(in srgb, var(--ck-ink) 20%, transparent), -6px 0 12px color-mix(in srgb, #fff 70%, transparent); }`],
  ['glass', String.raw`html[data-ck-theme="glass"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { background-color: color-mix(in srgb, var(--ck-card) 80%, transparent) !important; -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); outline: 1px solid color-mix(in srgb, #fff 45%, transparent); outline-offset: -1px; }
html[data-ck-theme="glass"] :is([data-ck-card~="next"], [data-ck-card~="prev"]) { outline: 0; box-shadow: inset 1px 0 0 color-mix(in srgb, #fff 45%, transparent), inset -1px 0 0 color-mix(in srgb, #fff 45%, transparent); }`],
  ['postit', String.raw`html[data-ck-theme="postit"] [data-ck-n="0"] { --ck-card: var(--ck-note0); }
html[data-ck-theme="postit"] [data-ck-n="1"] { --ck-card: var(--ck-note1); }
html[data-ck-theme="postit"] [data-ck-n="2"] { --ck-card: var(--ck-note2); }
html[data-ck-theme="postit"] [data-ck-n="3"] { --ck-card: var(--ck-note3); }
html[data-ck-theme="postit"] [data-ck-n="4"] { --ck-card: var(--ck-note4); }
html[data-ck-theme="postit"] [data-ck-compose] { --ck-card: var(--ck-note1); }
html[data-ck-theme="postit"] [data-ck-card]:not([data-ck-card~="prev"]) { padding-top: 8px; }
html[data-ck-theme="postit"] [data-ck-card]:not([data-ck-card~="prev"])::before { content: ""; position: absolute; inset: 0 0 auto; height: 14px; border-radius: var(--ck-round) var(--ck-round) 0 0; background: color-mix(in srgb, var(--ck-text) 7%, transparent); pointer-events: none; }`],
  ['scrap', String.raw`html[data-ck-theme="scrap"] [data-ck-wrap]:not([data-ck-wrap~="prev"]) { padding-top: 14px; }
html[data-ck-theme="scrap"] [data-ck-card]:not([data-ck-card~="prev"])::after { content: ""; position: absolute; top: -11px; left: calc(50% - 52px); width: 104px; height: 24px; rotate: -2deg; pointer-events: none; opacity: .86; background: repeating-linear-gradient(135deg, var(--tape, var(--ck-note1)) 0 8px, color-mix(in srgb, var(--tape, var(--ck-note1)) 78%, var(--ck-ink)) 8px 11px); clip-path: polygon(0 0, 3% 25%, 0 50%, 3% 75%, 0 100%, 100% 100%, 97% 75%, 100% 50%, 97% 25%, 100% 0); }
html[data-ck-theme="scrap"] [data-ck-n="0"] { --tape: var(--ck-note0); }
html[data-ck-theme="scrap"] [data-ck-n="2"] { --tape: var(--ck-note2); }
html[data-ck-theme="scrap"] [data-ck-n="3"] { --tape: var(--ck-note3); }
html[data-ck-theme="scrap"] [data-ck-n="4"] { --tape: var(--ck-note4); }
html[data-ck-theme="scrap"] [data-ck-n="0"]:not([data-ck-card~="prev"])::after { left: 34px; rotate: -7deg; }
html[data-ck-theme="scrap"] [data-ck-n="3"]:not([data-ck-card~="prev"])::after { left: calc(100% - 140px); rotate: 6deg; }`],
  ['crayon', String.raw`html[data-ck-theme="crayon"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { border: 8px solid transparent !important; border-image: var(--ck-crayon) 40 / 14px / 3px round !important; background-clip: border-box !important; border-radius: 16px !important; }
html[data-ck-theme="crayon"] [data-ck-card~="next"] { border-bottom-width: 0 !important; border-image-width: 14px 14px 0 !important; }
html[data-ck-theme="crayon"] [data-ck-card~="prev"] { border-top-width: 0 !important; border-image-width: 0 14px 14px !important; }
html[data-ck-theme="crayon"] [data-ck-card~="prev"][data-ck-card~="next"] { border-image-width: 0 14px !important; }
html[data-ck-theme="crayon"] [data-ck-cell] article { padding-left: 12px; padding-right: 12px; }
html[data-ck-theme="crayon"] [data-ck-card][data-ck-card~="next"] { border-bottom-left-radius: 0 !important; border-bottom-right-radius: 0 !important; }
html[data-ck-theme="crayon"] [data-ck-card][data-ck-card~="prev"] { border-top-left-radius: 0 !important; border-top-right-radius: 0 !important; }
html[data-ck-theme="crayon"] { --cx: -4px; }`],
  ['felt', String.raw`html[data-ck-theme="felt"] { --cx: 6px; }`],
  ['editorial swiss', String.raw`html:is([data-ck-theme="swiss"], [data-ck-theme="editorial"]) { --cx: -16px; }`],
  ['retro', String.raw`html[data-ck-theme="retro"] { --cx: 3px; }`],
  ['bubble', String.raw`html[data-ck-theme="bubble"] [data-ck-compose] { margin-left: 26px; }`],
  ['flat', String.raw`html[data-ck-theme="flat"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { outline: 1px solid var(--ck-line); outline-offset: -1px; }
html[data-ck-theme="flat"] [data-ck-card~="next"] { --bleed: 6px; clip-path: inset(0); }
html[data-ck-theme="flat"] [data-ck-card~="prev"] { clip-path: inset(2px 0 0); }
html[data-ck-theme="flat"] [data-ck-card~="prev"][data-ck-card~="next"] { clip-path: inset(2px 0 0); }`],
  ['comic', String.raw`html[data-ck-theme="comic"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { border: var(--ck-bw) solid var(--ck-frame) !important; }
html[data-ck-theme="comic"] [data-ck-card~="next"] { border-bottom: 0 !important; }
html[data-ck-theme="comic"] [data-ck-card~="prev"] { border-top: 0 !important; }
html[data-ck-theme="comic"] [data-ck-wrap] { padding-right: 18px; }
html[data-ck-theme="comic"] [data-testid="tweetPhoto"] { outline: var(--ck-bw) solid var(--ck-frame); outline-offset: calc(var(--ck-bw) * -1); }`],
  ['retro', String.raw`html[data-ck-theme="retro"] [data-ck-card]:not([data-ck-card~="prev"]) { padding: 30px 3px 3px; }
html[data-ck-theme="retro"] [data-ck-card]:not([data-ck-card~="prev"])::before { content: attr(data-ck-name); position: absolute; left: 4px; right: 4px; top: 4px; height: 25px; padding: 0 70px 0 9px; box-sizing: border-box; background: var(--ck-ink); color: var(--ck-onink); font: 700 13px/25px var(--ck-font, system-ui), sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
html[data-ck-theme="retro"] [data-ck-card]:not([data-ck-card~="prev"])::after { content: ""; position: absolute; right: 0; top: 2px; width: 74px; height: 29px; cursor: pointer; background: 50% 50% / 58px 17px no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='58' height='17'%3E%3Cg fill='%23d9dcdf' stroke='%23222' %3E%3Cpath d='M.5.5h17v16H.5zM20.5.5h17v16h-17zM40.5.5h17v16h-17z'/%3E%3C/g%3E%3Cg fill='none' stroke='%23222' stroke-width='2'%3E%3Cpath d='M4 12.5h7M24.5 4.5h9v8h-9zM45 4.5l8 8M53 4.5l-8 8'/%3E%3C/g%3E%3C/svg%3E"); }`],
  ['pixel', String.raw`html[data-ck-theme="pixel"] :is([data-ck-wrap], [data-ck-compose]) { padding-left: 16px; padding-right: 16px; }
html[data-ck-theme="pixel"] [data-ck-compose] { padding-left: 0; padding-right: 0; margin-left: 16px; margin-right: 16px; }
html[data-ck-theme="pixel"] [data-testid="tweetPhoto"] img { image-rendering: auto; }
html[data-ck-theme="pixel"] [data-ck-wrap]:not([data-ck-wrap~="prev"]) { padding-top: 5px; }`],
  ['polaroid', String.raw`html[data-ck-theme="polaroid"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { border-radius: 3px !important; }
html[data-ck-theme="polaroid"] [data-ck-card="card"] { padding: 10px 10px 26px; }
html[data-ck-theme="polaroid"] [data-testid="tweetPhoto"] { outline: 6px solid #fff; outline-offset: -6px; }`],
  ['ticket', String.raw`html[data-ck-theme="ticket"] [data-ck-card]:not([data-ck-card~="next"]) { -webkit-mask: radial-gradient(8px at 0 calc(100% - 13px), #0000 97%, #000) 0 0 / 51% 100% no-repeat, radial-gradient(8px at 100% calc(100% - 13px), #0000 97%, #000) 100% 0 / 51% 100% no-repeat; clip-path: none; }
html[data-ck-theme="ticket"] [data-ck-card]:not([data-ck-card~="next"])::before { content: ""; position: absolute; left: 16px; right: 16px; bottom: 12px; border-top: 2px dashed var(--ck-soft); pointer-events: none; }
html[data-ck-theme="ticket"] [data-ck-card]:not([data-ck-card~="next"]) article { padding-bottom: 12px; }`],
  ['felt', String.raw`html[data-ck-theme="felt"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { outline: 2px dashed var(--ck-soft); outline-offset: -8px; }
html[data-ck-theme="felt"] :is([data-ck-card~="next"], [data-ck-card~="prev"]) { outline: 0; }
html[data-ck-theme="felt"] [data-ck-card] article { padding: 18px 22px; }`],
  ['news', String.raw`html[data-ck-theme="news"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { border-radius: 0 !important; box-shadow: inset 0 3px 0 var(--ck-frame), inset 0 -1px 0 var(--ck-frame), inset 0 5px 0 var(--ck-card), inset 0 6px 0 var(--ck-frame); }
html[data-ck-theme="news"] [data-ck-card~="prev"] { box-shadow: inset 0 -1px 0 var(--ck-frame); }
html[data-ck-theme="news"]:not([data-ck-font]) :is([data-testid="tweetText"], [data-testid="User-Name"]) :is(span, a) { font-family: "Nanum Myeongjo", "Batang", "Noto Serif CJK KR", serif !important; }
html[data-ck-theme="news"] [data-testid="tweetPhoto"] { filter: grayscale(1) contrast(1.08); transition: filter .2s; }
html[data-ck-theme="news"] [data-ck-card]:hover [data-testid="tweetPhoto"] { filter: none; }`],
  ['bubble', String.raw`html[data-ck-theme="bubble"] [data-ck-wrap] { padding-left: 26px; }
html[data-ck-theme="bubble"] [data-ck-card]:not([data-ck-card~="prev"])::before { content: ""; position: absolute; left: -13px; top: 22px; width: 15px; height: 20px; background: var(--ck-card); clip-path: path("M15 0C14 9 8 15 0 18c6 2 12 1 15-2z"); pointer-events: none; }
html[data-ck-theme="bubble"] [data-ck-n="1"], html[data-ck-theme="bubble"] [data-ck-n="3"] { --ck-card: color-mix(in srgb, var(--ck-soft) 38%, #fff); }
html[data-theme="dark"][data-ck-theme="bubble"] [data-ck-n="1"], html[data-theme="dark"][data-ck-theme="bubble"] [data-ck-n="3"] { --ck-card: color-mix(in srgb, var(--ck-soft) 38%, #1c1b22); }`],
  ['blueprint', String.raw`html[data-ck-theme="blueprint"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { --gr: 11%; border: 1.5px solid var(--ck-edgeink) !important; border-radius: 0 !important; background-image: linear-gradient(color-mix(in srgb, var(--ck-ink) var(--gr), transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--ck-ink) var(--gr), transparent) 1px, transparent 1px) !important; background-size: 18px 18px !important; outline: 1px solid var(--ck-edgeink); outline-offset: 3px; }
html[data-ck-theme="blueprint"][data-ck-deco="soft"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { --gr: 5%; outline: 0; }
html[data-ck-theme="blueprint"] :is([data-ck-card~="next"], [data-ck-card~="prev"]) { outline: 0; }`],
  ['lace', String.raw`html[data-ck-theme="lace"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { border: 14px solid transparent !important; border-image: var(--ck-lace) 24 / 20px / 6px round !important; background-clip: padding-box !important; border-radius: 0 !important; }
html[data-ck-theme="lace"] [data-ck-card~="next"] { border-image-width: 20px 20px 0 !important; }
html[data-ck-theme="lace"] [data-ck-card~="prev"] { border-image-width: 0 20px 20px !important; }
html[data-ck-theme="lace"] [data-ck-card~="prev"][data-ck-card~="next"] { border-image-width: 0 20px !important; }
html[data-ck-theme="lace"] [data-ck-wrap="card"] { padding-top: 8px; }`],
  ['brutal', String.raw`html[data-ck-theme="brutal"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { border: var(--ck-bw) solid var(--ck-frame) !important; }
html[data-ck-theme="brutal"] [data-ck-n="1"] { --ck-card: var(--ck-note1); }
html[data-ck-theme="brutal"] [data-ck-n="2"] { --ck-card: var(--ck-note2); }
html[data-ck-theme="brutal"] [data-ck-n="4"] { --ck-card: var(--ck-soft); }
html[data-ck-theme="brutal"] [data-ck-wrap] { padding-right: 20px; }`],
  ['candy', String.raw`html[data-ck-theme="candy"] :is([data-ck-card], [data-ck-compose], [data-ck-side]) { border: 8px solid transparent !important; background: linear-gradient(var(--ck-card) 0 0) padding-box, repeating-linear-gradient(45deg, var(--ck-soft) 0 10px, var(--ck-card) 10px 20px) border-box !important; }`],
  ['aero blueprint brutal candy lace', String.raw`html:is([data-ck-theme="brutal"], [data-ck-theme="candy"], [data-ck-theme="aero"], [data-ck-theme="blueprint"], [data-ck-theme="lace"]) [data-ck-card~="next"] { border-bottom-width: 0 !important; }
html:is([data-ck-theme="brutal"], [data-ck-theme="candy"], [data-ck-theme="aero"], [data-ck-theme="blueprint"], [data-ck-theme="lace"]) [data-ck-card~="prev"] { border-top-width: 0 !important; }`],
  ['candy clay', String.raw`html:is([data-ck-theme="clay"], [data-ck-theme="candy"]) [data-ck-navroot][data-ck-navstyle="chips"] > :is(a, button) > :is(div, span) { box-shadow: var(--ck-raise); }`],
  ['brutal postit', String.raw`html:is([data-ck-theme="postit"], [data-ck-theme="brutal"]) [data-ck-navroot][data-ck-navstyle="chips"] > [data-ck-n="1"] { --ck-card: var(--ck-note1); }
html:is([data-ck-theme="postit"], [data-ck-theme="brutal"]) [data-ck-navroot][data-ck-navstyle="chips"] > [data-ck-n="2"] { --ck-card: var(--ck-note2); }
html:is([data-ck-theme="postit"], [data-ck-theme="brutal"]) [data-ck-navroot][data-ck-navstyle="chips"] > [data-ck-n="3"] { --ck-card: var(--ck-note3); }
html:is([data-ck-theme="postit"], [data-ck-theme="brutal"]) [data-ck-navroot][data-ck-navstyle="chips"] > [data-ck-n="4"] { --ck-card: var(--ck-note4); }`],
  ['postit', String.raw`html[data-ck-theme="postit"] [data-ck-navroot][data-ck-navstyle="chips"] > :nth-child(odd) > :is(div, span) { rotate: -1.2deg; }`],
  ['aero blueprint brutal comic flat news pixel polaroid postit retro scrap ticket', String.raw`html:is([data-ck-theme="flat"], [data-ck-theme="postit"], [data-ck-theme="scrap"], [data-ck-theme="comic"], [data-ck-theme="retro"], [data-ck-theme="pixel"], [data-ck-theme="polaroid"], [data-ck-theme="ticket"], [data-ck-theme="news"], [data-ck-theme="blueprint"], [data-ck-theme="brutal"], [data-ck-theme="aero"]) :is([data-testid="SideNav_NewTweet_Button"], [data-testid="tweetButton"], [data-testid="tweetButtonInline"], [data-testid$="-follow"], [data-testid$="-unfollow"], :is(header[role="banner"] nav, [data-ck-nav]) a > :is(div, span), form[role="search"] > div > div) { border-radius: min(var(--ck-round), 999px) !important; }`],
  ['glass', String.raw`html[data-ck-theme="glass"] [data-ck-pop] { background-color: color-mix(in srgb, var(--ck-card) 94%, transparent) !important; }`],
  ['postit', String.raw`html[data-ck-theme="postit"] [data-ck-pop] { --ck-card: var(--ck-note1); }`],
  ['retro', String.raw`html[data-ck-theme="retro"] [data-ck-pop] { padding-top: 30px !important; }
html[data-ck-theme="retro"] [data-ck-pop]::before { content: attr(data-ck-name); position: absolute; z-index: 1; left: 4px; right: 4px; top: 4px; height: 25px; padding-left: 9px; box-sizing: border-box; background: var(--ck-ink); color: var(--ck-onink); font: 700 13px/25px var(--ck-font, system-ui), sans-serif; }`],
  ['scrap', String.raw`html[data-ck-theme="scrap"] [data-ck-pop]::before { content: ""; position: absolute; z-index: 1; top: 0; left: calc(50% - 60px); width: 120px; height: 12px; background: repeating-linear-gradient(135deg, var(--ck-note1) 0 8px, var(--ck-soft) 8px 11px); }`],
  ['brutal comic', String.raw`html:is([data-ck-theme="comic"], [data-ck-theme="brutal"]) [role="menu"] { border: var(--ck-bw) solid var(--ck-frame); box-shadow: 5px 5px 0 var(--ck-frame) !important; }`],
  ['pixel retro', String.raw`html:is([data-ck-theme="retro"], [data-ck-theme="pixel"]) [role="menu"] { box-shadow: var(--ck-raise) !important; }`],
  ['felt ticket', String.raw`html:is([data-ck-theme="felt"], [data-ck-theme="ticket"]) [role="menu"] { outline: 2px dashed var(--ck-soft); outline-offset: -5px; }`],
  ['brutal comic', String.raw`@media (max-width: 700px){html:is([data-ck-theme="comic"], [data-ck-theme="brutal"])[data-ck-theme] [data-ck-wrap][data-ck-wrap] { padding-right: 12px; }}`],
  ['bubble', String.raw`@media (max-width: 700px){html[data-ck-theme="bubble"] [data-ck-wrap][data-ck-wrap] { padding-left: 16px; }}`],
  ['crayon', String.raw`@media (max-width: 700px){html[data-ck-theme="crayon"] :is([data-ck-card], [data-ck-compose]) { border-width: 6px !important; border-image-outset: 1px !important; }}
@media (max-width: 700px){html[data-ck-theme="crayon"] [data-ck-card] article { padding-left: 4px; padding-right: 4px; }}`],
  ['lace', String.raw`@media (max-width: 700px){html[data-ck-theme="lace"] :is([data-ck-card], [data-ck-compose]) { border-width: 9px !important; }}`],
  ['felt', String.raw`@media (max-width: 700px){html[data-ck-theme="felt"] [data-ck-card] article { padding: 16px 14px; }}`],
  ['polaroid postit', String.raw`@media (prefers-reduced-motion: reduce){html[data-ck-theme="postit"] [data-ck-card="card"], html[data-ck-theme="polaroid"] [data-ck-card="card"] { transition: none; }}`],
  ['retro', String.raw`html[data-ck-theme="retro"] [data-ck-card][data-ck-shut="fold"] { height: 33px; padding: 0 !important; overflow: hidden; cursor: pointer; }
html[data-ck-theme="retro"] [data-ck-card][data-ck-shut="fold"] > * { display: none !important; }
html[data-ck-theme="retro"] [data-ck-card~="prev"][data-ck-shut], html[data-ck-theme="retro"] [data-ck-card][data-ck-shut="gone"] { display: none !important; }
html[data-ck-theme="retro"] [data-ck-wrap~="prev"][data-ck-shut], html[data-ck-theme="retro"] [data-ck-wrap][data-ck-shut="gone"] { padding: 0 !important; }`],
  ['polaroid postit scrap', String.raw`html:is([data-ck-theme="postit"], [data-ck-theme="polaroid"], [data-ck-theme="scrap"]) [data-ck-wrap] { padding-left: 17px; padding-right: 17px; }
html:is([data-ck-theme="postit"], [data-ck-theme="polaroid"], [data-ck-theme="scrap"]) [data-ck-wrap="card"] { padding-top: 9px; padding-bottom: calc(var(--ck-gap) + 6px); }
html:is([data-ck-theme="postit"], [data-ck-theme="polaroid"], [data-ck-theme="scrap"]) [data-ck-compose] { margin-left: 17px; margin-right: 17px; }`],
  ['scrap', String.raw`html[data-ck-theme="scrap"] [data-ck-wrap="card"] { padding-top: 16px; }`],
  ['polaroid postit scrap', String.raw`html:is([data-ck-theme="postit"], [data-ck-theme="polaroid"], [data-ck-theme="scrap"]) [data-ck-card="card"] { rotate: var(--lean, -.9deg); }
html:is([data-ck-theme="postit"], [data-ck-theme="polaroid"], [data-ck-theme="scrap"]) [data-ck-compose] { rotate: .4deg; }
html:is([data-ck-theme="postit"], [data-ck-theme="polaroid"], [data-ck-theme="scrap"]) [data-ck-compose]:focus-within { rotate: 0deg; }`],
];
CK.skinCss = t => CK.SKINS.filter(([k]) => k.split(' ').includes(t)).map(x => x[1]).join('\n');
