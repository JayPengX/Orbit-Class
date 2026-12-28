# Features kept

Every feature a person uses in this app, with the code that makes it.
`test/features.test.js` fails if any mark below disappears, so a refactor cannot
drop a feature silently (2026-11-03, after the lost-features audit).
To remove a feature on purpose, delete its line here in the same commit and say why.
- 今天: the card (in the colour of the class it names; the minutes and how far through the class (`nv-bar`, `spanShare`), the day as one row of names, then 還有 / 放學 / the next school day under a hairline: `nv-facts`), the day's classes, any school day picked — `src/view-today.js`: `renderHero`, `heroStyle`, `dayCards`, `pickDay` (its look in css/styles.css)
- 編輯課表 from 課表's title (its action), 工具's three ways in (編輯課表, AI 編輯, 拍照匯入) and 倒數's 編輯 — `src/shell.js`, `src/tools.js`: `act`, `heroWays`, `openPart('editor-fold-schedule')`
- 工具: 課表's parts as tiles with their counts, then 專注飛行 (its flight and time left while one flies), 學校公告, 分享金鑰; the title's line the subjects and classes a week — `src/tools.js`: `tileGrid`, `flightLine`, `toolsLine`
- 課表's title line says which week is shown (單週 / 雙週) and its days; the switch says 這週 / 下週 — `src/view-week.js`: `weekLine`, `whenName`
- 編輯課表's other parts as four tiles with their counts (科目與教師, 節次時間, 特殊時段, 倒數活動) — `src/view-editor.js`: `ed-part`, `recount`
- Countdowns in your own order — `src/view-today.js`: `renderCountdowns`
- 科目與教師 and 倒數活動 reordered by the kit's drag (grip, lift, slide, spring; the same tool as Sports' settings) — `src/editor-core.js`: `kitUI.reorder`, `q-grip`
- 課表 with 單/雙週 — `src/view-week.js`: `renderWeek`, `單週`
- A swipe on 課表 goes to the other week, only the week inside the card sliding (the title, the switch, the card and 調課 stay, Jay 12-21); on 今天 the card stays put while the day slides — `src/view-week.js`, `src/shell.js`, `index.html`: `weekSwipe`, `weekSwipe(document.getElementById('panel-week'))`, `cx-hero dashboard q-day-still`, `cx-grid-card q-day-frame`
- A day off on 課表 is one block naming it — `src/view-week.js`: `cx-tl-off`
- 調課: add and undo, and by AI — `src/swap.js`, `src/nl-swap.js`: `openSwapSheet`, `removeSwap`, `parseSwapEdit`
- 拍照匯入 and 分享金鑰 — `src/locales/zh-TW.js`: `拍照匯入`, `分享金鑰`
- Typhoon 停課 as a day off — `src/holidays.js`: `dayoff`, `停課`
- 寒假 and 暑假 as days off (no classes, no notices) — `src/holidays.js`: `schoolBreakOn`, `寒假`, `暑假`
- 專注飛行 (a focus timer following a real plane) — `src/flight.js`: `openFlight`, `resumeFlight`
- 專注飛行 follows the account: begun, handed over, landed or ended in one place (Orbit, the separate app, another device), Class opened anywhere else flies the same flight — `src/flight-store.js`, `src/flight.js`, `src/sync.js`: `focusChanged`, `focusFromPass`, `flightFromPass`
- A class's icon and colour picked (class sheet, 編輯課表) — `src/subject-picker.js`: `openSubjectPicker`, `subjectColors`
- 待辦 on 今天, kept with the timetable — `src/todos.js`, `src/todos-data.js`: `renderTodos`, `openTodoSheet`, `todoEntry`
- A to-do opens over 待辦's list, the list drawn again as it changes — `src/todos.js`: `openTodoSheet(x, { onSaved: draw })`
- 學校公告摘要 (only the ones for this student) — `src/school-news.js`: `openSchoolPicker`, `renderSchoolNews`, `forMe`, `/class-news`
- 學校公告 as a notice: the school watched with the Worker from the newest one the phone has, a tap opens them all (#news) — `src/school-news.js`, `src/sync.js`: `export function newsWatch`, `function setNewsNotice`, `const fromNotice`
- 問我的課表 knows the countdowns still to come (name and days only) — `src/class-ask.js`: `askFacts`
- 問我的課表 is a chat: each follow-up asked with this visit's earlier turns (Jay 12-07) — `src/class-ask.js`: `function threadOf`, `said?.add(question, line)`
- Told, not only asked (Jay 11-14): 「開始專注飛行 50 分鐘」 in the AI box opens 專注飛行 on that length, 「加段考倒數 11/30」 offers the countdown to 套用; read by code (kit act.mjs), no AI call — `src/act.js`, `src/editor-nl-edit.js`: `readClassAct`, `startFocus`, `withCountdown`
