# Orbit Class: the map

The class now and what comes next, at a glance; the timetable, 調課, to-dos,
the school's news. Signed in with the Orbit Pass, which keeps the timetable.
The one Vite app in the family (`src/`). Live: https://orbit.jaypengx.com/class/

## Rules

Jay's, dated (Taiwan day), newest wins; the family's are in Orbit-Core `docs/RULEBOOK.md`.

- 10-21 Class never guesses what to bring (要帶).
- The local timetable is kept aside if unreadable, never lost; the Pass copy restores. A device uploads only while the Pass holds the copy it last saw; otherwise its edit is set aside (`orbitSetAside`).
- 10-30 專注飛行 is a trial: all of it is `src/flight*.js`, the `flight.*` strings and the `.cx-fl` CSS, so removing it is deleting those, its 工具 tile (`tools.js` flightLine and the `flight` tile), `main.js`'s resume line and `testing.js`'s two flight presets.
- 12-28 專注飛行 takes any length, a minute to 99 h 59 (Jay: "more infinite and flexible"; it was 25/50/90 or 10–180): 自訂 is hours + minutes (`flight-plan.js` `minutesOf`, `lengthText`); longer than every plane up, the longest are offered with a line that the next one takes over (`wantsHandoff`); Orbit-Core's pool keeps planes landing within 20 h (`flight.js inPool`).
- 11-05 A subject's colour says its group: ten swatches clearly apart, one per group (國語文 red, 英語 blue, 外語 sky, 數學 violet, 自然 green, 社會 yellow, 藝術 pink, 健體 orange, 科技 teal, the rest grey), each subject its own icon; both can be picked per subject. `test/subjects.test.js` holds the pattern, not the hexes.
- 11-10 學校公告 shows only what's for you (everyone, your grade, 國中部 for a 國中 grade); 轉知 (what the school passes on, 【轉】 too) and 進修部 are their own tabs, never in 跟你有關; 12-03 a university's own talk, camp or admission is never 跟你有關, the grade's 選課 always is; every board the school has is read, kept 45 days; drawn rows, never plain text.
- 11-12 An imported timetable (photo, backup) keeps the 調課 whose periods it still has (by time, else by number) and drops the rest; the saved toast says how many (`data.js` remapClassSwaps `imported`).
- 12-14 調課 reaches back two weeks (Jay: "be able to go before the current day"), by the sheet and by typing alike; a swap stays (shown, undoable) until both its days are older (`data.js` `swapsFrom`, `swapsKept`).
- 11-10 The family's AI, code first: AI import and AI editing are always shown to confirm; the odd/even toggle is never changed by AI import. The prompts live in the Worker; the client sends only files or the instruction.
- 11-14 A copy that arrives from the Pass comes in quietly: no 從其他裝置更新 notice (it was mostly the app's own 結束後自動刪除 run in another place). The same copy made in two places is no conflict.
- 12-30 On a tablet or a computer 今天 is the kit's board: the classes, 待辦 with 學校公告, 倒數, a column each (`renderTodayList`); 課表 shows both weeks across the page, their periods as tall as the screen has room for, 調課 under them (Jay: "dense dashboard").
- 11-17 寒假 and 暑假 are days off like a holiday (Jay chose 「Fix it now」): no classes on 今天 or 課表, no notices; 今天 names the break and lists the first day back. The dates are 教育部's for 高級中等以下學校 (`holidays.js` BREAKS, checked against a school's 行事曆); add each 學年度 when 教育部 publishes it in June, else the law's rule (寒假 1/21–2/10 on through 春節, 暑假 7/1–8/29) stands in.
- 11-17 Cut for steadiness (Jay: "Orbit Class remove 拍聯絡簿、讀書計劃、加到行事曆"; "Remove 專注音樂 from 專注飛行"): 待辦 is typed in by hand, no photo, no study plan, no calendar subscription; 專注飛行 plays no music. Saved to-dos (a study session one made, too) are still read and kept.
- 12-17 課表 in the family's bold flat look (Jay: "Ugly or have bug or text issue"): a day off is one block down its column naming it (a week off, one block across), not empty slots and a tag under the week; lunch is a flat band, never a dashed line; a free period a faint slot, no dot; a subject's name stays on one line and shrinks to fit (西班牙語, not 西班/牙語); 調課 names each side as the grid does (族群), a line each.
- 12-18 編輯課表 (Jay: "hard to find", "a ugly sheet"): the days (and 課表's 單週/雙週) are solid buttons, each period a solid tile in its class's colour, the other parts four tiles with their counts, 新增 a solid button.
- 12-21 A class is a tint of its subject with its name in the subject's ink (the week, 倒數); only the class now is a solid fill. The swatches are the family's tuned palette (`SWATCHES`).
- 12-22 Orbit 2 round two (Jay: "re-organize freely"): 課表's title line is the week shown (雙週 · 12/21–12/25), its switch 這週 / 下週, 編輯課表 the title's action. 工具's hero is the three ways to change the timetable (編輯課表, AI 編輯, 拍照匯入; kit `heroWays`), then 課表's parts as tiles with their counts, then 更多 (專注飛行, 學校公告, 分享金鑰); the week is 課表's alone.
- 12-28 The editor's rows (科目與教師, countdowns) use the kit's grip and a chevron of the same weight (the old ☰ and ⌄ were small and faint).
- 12-28 later (Jay: "make Orbit Sport settings's ordering tool as kit default … apply to all including the class"): the editor's drag lists (科目與教師, countdowns) now use the kit's `reorder()` with `.q-grip` (the same lift, slide and spring as Sports' 我的聯賽), the old hand-made drag code is gone; the 一句話改課表 box is a quiet card with a pill field and the accent send button (it was a coloured block).
- 12-29 今天 remade (Jay: "scrap it and remake it, some info isn't necessary and some are stuck on the dashboard (like next class … not on the list below)"): the card says only what's on now (or coming in a break, or that the day is over and when the next starts): its name, teacher and room, and a ring with the time left, on the page's own card; the subject's colour is the ring's and the dot's only, no gradient or slab. Every class of the day is in the list, the one now and the next too, as plain rows with the subject's tile: 上課中 or 12 分後 on the right, breaks and 放學 as slim lines, finished ones folded into 上完 N 節 (a tap opens them). Nothing is on the card only.
- Orbit's own look (`css/styles.css` from its "Orbit's own look for Class" head; `test/look.test.js`, `test/dashboard.test.js`). The language is the family's (`orbit.lang`). No classes or notices on Taiwan's holidays, 寒假 and 暑假, or typhoon days off.

## How it works

- **Tabs:** 今天 (a small card: what's on now and a ring with the time left; then the day strip, the day's classes as one list, 待辦, 學校公告, countdowns; `view-today.js`) · 課表 (the week shown on the title's line, 編輯課表 the title's action; the week as a grid, 這週/下週, 調課) · 工具 (編輯課表, AI 編輯 and 拍照匯入 on its hero; 課表's parts as tiles; 專注飛行, 學校公告, 分享金鑰; `tools.js`).
- **Every second** the whole state is recomputed from the clock (weekday, odd/even week, period or break, next); only changed fields are written to the page.
- **One rule for a day:** `classesOnDate` (`src/schedule.js`), read by every view and notice; 調課 swaps two periods on any two dates, following them by their times when the bell changes. Odd/even weeks count on from the week of 2025-12-29 (`WEEK_EPOCH`), with a toggle for schools that count otherwise.
- **Notices** five minutes before each class, handed to the Worker so they arrive with the app closed.
- **AI:** 拍照匯入 (`/gemini`: up to 6 photos, screenshots, HEIC or PDF read as one timetable, checked locally); AI 課表編輯 (`/nl-edit`: a compact patch shown as a diff, validated like a manual save); 學校公告 (Orbit-Core `/class-news` reads the school's boards and words new titles once for everyone, `class-news`). The AI box also takes a command (`act.js`, read by the kit's `act.mjs`, no AI call): a focus opens 專注飛行 on the length said, a countdown is offered to 套用.
- **專注飛行:** a focus timer that follows a real plane landing in about the chosen time (Orbit-Core `/flight`, the kit's `flight.mjs`; Leaflet and Esri imagery loaded only here); 縮小 folds it into the kit's `.q-accessory` pill. A focus begun, handed to another plane, landed or ended goes to the Pass's shelf too (`flight-store.js focusChanged`, RULEBOOK 11-13 one account, many places), so Class opened in Orbit, the separate app or another device flies the same one (`focusFromPass`, `sync.js`, `flight.js flightFromPass`); the plane's latest fix and the pill are each screen's own. An opening's change waits till the Pass is heard (`focusHeard`): a kept flight landing as Class opens never wins over an end made elsewhere.
- **The Pass:** the timetable is the payload (app `orbit`), the compressed v2 string (also the transfer format; to-dos the 15th entry, the school the 16th, subject icons and colours the 13th and 14th). An unsaved editor defers a newer copy (`DEFERRED`). 分享金鑰: an 8-character key, 24 h.
- **Offline:** opens on the kept timetable; the AI features say they need the network.

## Code (`src/`)

| File | What |
| --- | --- |
| `data.js` | Read, write, validate, normalize (`classFocusData` in localStorage) |
| `schedule.js`, `schedule-calc.js` | The running schedule; what to show now (pure, tested) |
| `dashboard.js` | The per-second loop and its rendering |
| `editor-*.js` | The editor; backup format; AI editing |
| `gemini-ocr.js` | Photo import |
| `subjects.js`, `subject-picker.js` | A subject's icon and colour (by its group); picking them |
| `swap.js`, `tools.js`, `sync.js` | 調課; the 工具 tab; the Pass |
| `state.js`, `constants.js`, `strings.js` | Shared state; shared constants; text |
| `flight.js`, `flight-plan.js`, `flight-store.js` | 專注飛行: the sheet and the flying screen; its rules (tested); what's kept |
| `todos.js`, `todos-data.js` | 待辦 (typed in by hand); the saved shapes (pure: to-dos, the school, the v2 entries; a study session an old 讀書計畫 made still read) |
| `school-news.js` | 學校公告: the school picker, 今天's section, the sheet |
| `dates.js` | Date keys and times (`dateKey`, `parseTime`, `timeToMinutes`): the one copy |

Gotchas:

- Call `window.update()`, not an imported `update`: the time simulation
  swaps it.
- Shared mutable state goes in `state.js`.
- `constants.js` imports nothing, to avoid a circular import.

## Run and test

```bash
npm install && npm test && npm run lint
npm run dev                                                  # Vite, locally
node ../Orbit-Core/tools/preview.mjs orbit --live --width 375
```

A push builds and deploys to Cloudflare (`push.sh` runs the build too). The
time simulation (`testsim-runtime.js`) opens from the kit's 測試工具 (Orbit Pass ›
seven taps on 一般 › 這個 App › 時間模擬): `testing.js` adds Class's switches
there (the sim, the welcome card, `classOff` today off, `flightFail` / `flightNone`).

## If you change…

| This | Also check |
| --- | --- |
| The saved shape (`data.js`) | `normalize*`, the v2 transfer string, older copies opening |
| 調課 (`classSwaps`) | `classesOnDate`, its notices, the transfer format |
| Class times or the notice rule | `classStartingSoon`, `schedulePush`, holidays |
| `/gemini`, `/nl-edit` | Orbit-Core's `worker.js`; `normalizeAIOutput` reads old and new shapes |
| `class-news` | Orbit-Core's `ai-features.js` (prompts, checks), `ai-fixtures.js` (tried with `build.yml` ai-try), `class-news.js` (the school readers) |

Changing the day or week by swipe preserves the page's vertical position while the schedule redraws. The shared day transition carries the sections below into place.

## Adaptive preview

Show minutes to the first upcoming class on the current day when it starts within an hour.
