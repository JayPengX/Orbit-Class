// ---- src/view-week.js ----
// 課表: the week as one grid, this school week or the next (單週 / 雙週,
// each by its Monday's date). Each column a date (調課 and holidays applied,
// that date's half of a split class), each row a period by its own number
// and start time; the class on now filled, today's done ones faded. A tap on a class opens it for
// that date (and its 調課), a tap on a day 今天's list on that day. Then 調課:
// the swaps still to come, a tap to undo one, and 新增調課.
import * as kit from '#kit/orbit.mjs';
import * as kitUI from '#kit/ui.mjs';
import { WEEKDAY_LABELS } from './constants.js';
import { state } from './state.js';
import { breakLabel, swapsKept } from './data.js';
import { dateKey, parseTime } from './dates.js';
import { classesOn, getWeekType, processSplitName } from './schedule.js';
import { holidayOn } from './holidays.js';
import { showOnboardingPrompt } from './onboarding.js';
import { shortNames, subjectLook } from './subjects.js';

export { shortNames };
import { nameAt, openSwapSheet, slotText, undoSwap } from './swap.js';
import { openModal } from './view-sheet.js';
import { el, button, fitText, row, section, tile } from './ui.js';
import { t } from './strings.js';

const $ = id => document.getElementById(id);
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const hasSaturday = () => (state.runtimeSchedule?.[6] || []).length > 0;
// The school week shown first: this one, or from the weekend on the next.
function firstMonday(now) {
  const day = now.getDay();
  const monday = addDays(now, 1 - (day || 7));
  return day === 0 || (day === 6 && !hasSaturday()) ? addDays(monday, 7) : monday;
}
// The two weeks the switch offers, and the one chosen (state.viewWeek: its 單 / 雙).
function weeks(now) {
  const a = firstMonday(now);
  const both = [a, addDays(a, 7)].map(monday => ({ monday, week: getWeekType(monday) }));
  return { both, shown: both.find(w => w.week === state.viewWeek) || both[0] };
}

let switchKey = '';
let seg = null;
function drawSwitch(both, shown, now) {
  const box = $('cx-week-switch');
  if (!box) return;
  const items = both.map(w => ({ id: w.week, label: whenName(w.monday, now) }));
  const key = JSON.stringify(items);
  if (key !== switchKey || !box.childElementCount) {
    switchKey = key;
    seg = kitUI.segmented(items, {
      value: shown.week,
      label: t('dashboard.weekSwitchLabel'),
      onChange: w => {
        state.viewWeek = w;
        state.lastListKey = '';
        window.update?.();
      }
    });
    box.replaceChildren(seg);
  } else seg?.set(shown.week);
}

function drawGrid(monday, now) {
  const testing = window.MANUALLY_TEST;
  const days = [1, 2, 3, 4, 5, ...(hasSaturday() ? [6] : [])];
  const cols = days.map(d => {
    const date = addDays(monday, d - 1);
    // (Test Mode walks the timetable by weekday, not dates.)
    const rows = testing ? state.runtimeSchedule[d] || [] : classesOn(date);
    return { d, date, rows, week: getWeekType(date), holiday: testing ? null : holidayOn(date) };
  });
  const today = testing ? addDays(monday, ((window.TEST_DAY ?? 1) + 6) % 7) : now;
  const nowMin = testing ? Math.floor((window.TEST_TIME_SEC || 0) / 60) : now.getHours() * 60 + now.getMinutes();
  const bells = state.applicationData.bellTimes || [];
  // A row per period (a day's list leaves its free periods out: its place in the list isn't its period).
  const periods = Math.max(0, ...cols.flatMap(c => c.rows.map(x => x.p + 1)), ...days.map(d => (state.runtimeSchedule[d] || []).reduce((m, x) => Math.max(m, x.p + 1), 0)));
  const short = shortNames(cols.flatMap(c => c.rows.map(x => processSplitName(x, c.week).n || '')));
  const grid = el('div', 'cx-tl-grid');
  grid.style.setProperty('--days', String(days.length));
  grid.style.setProperty('--periods', String(periods));
  // Every piece placed by row and column: a class held over periods back to back is one block, and
  // today's column a plate behind its classes. Rows: the heads, then each period (a long break, lunch, a line of its own).
  const at = (node, row, col, span = 1) => ((node.style.gridRow = `${row} / span ${span}`), (node.style.gridColumn = String(col)), node);
  const rowOf = [];
  let r = 2;
  for (let p = 0; p < periods; p += 1) {
    rowOf[p] = r;
    r += bellGap(bells, p) && p < periods - 1 ? 2 : 1;
  }
  const todayCol = cols.findIndex(c => dateKey(c.date) === dateKey(today));
  if (todayCol >= 0) grid.append(at(el('span', 'cx-tl-col'), 1, todayCol + 2, r - 1));
  grid.append(at(el('span', 'cx-tl-corner'), 1, 1));
  cols.forEach((c, ci) => {
    const isToday = ci === todayCol;
    const head = button(`cx-tl-day${isToday ? ' is-today' : ''}${c.holiday ? ' is-off' : ''}`, () => window.showDay?.(c.date), [el('small', '', t(`tools.day${c.d}`)), el('b', '', String(c.date.getDate()))]);
    head.setAttribute('aria-label', `${WEEKDAY_LABELS[c.d]} ${c.date.getMonth() + 1}/${c.date.getDate()}`);
    grid.append(at(head, 1, ci + 2));
  });
  // A cell's state: now (the class on), done today, swapped.
  const nameOf = (c, item) => (item ? processSplitName(item, c.week).n || '' : '');
  for (let p = 0; p < periods; p += 1) {
    grid.append(at(el('span', 'cx-tl-row', [el('b', 'cx-tl-num', String(p + 1)), el('small', '', bells[p]?.[0] || '')]), rowOf[p], 1));
    cols.forEach((c, ci) => {
      const item = c.rows.find(x => x.p === p);
      // (A day off has no cells: one block across it names the day.)
      if (!item) return void (c.holiday && !c.rows.length ? null : grid.append(at(el('span', 'cx-tl-cell is-empty'), rowOf[p], ci + 2)));
      const name = nameOf(c, item);
      const label = short.get(name) || name;
      const isToday = ci === todayCol;
      const on = isToday && nowMin >= parseTime(item.s) && nowMin < parseTime(item.e);
      const past = isToday && nowMin >= parseTime(item.e);
      // The same class the period before, back to back (not across lunch, not a swap): this one is part of that block.
      const before = c.rows.find(x => x.p === p - 1);
      const held = before && !before.swap && !item.swap && nameOf(c, before) === name && rowOf[p] === rowOf[p - 1] + 1;
      let span = 1;
      while (!item.swap && rowOf[p + span] === rowOf[p + span - 1] + 1 && (x => x && !x.swap && nameOf(c, x) === name)(c.rows.find(x => x.p === p + span))) span += 1;
      const isLatin = /^[ -~]+$/.test(label);
      const size = isLatin && label.length > 3 ? ' is-latin' : [...label].length > 3 ? ' is-four' : [...label].length > 2 ? ' is-long' : '';
      const block = held ? '' : span > 1 ? ' is-block' : '';
      const cell = button(`cx-tl-cell${on ? ' is-now' : ''}${past ? ' is-past' : ''}${item.swap ? ' is-swap' : ''}${size}${block}${held ? ' is-held' : ''}`, () => openModal(item, { date: testing ? null : c.date }), label);
      cell.style.setProperty('--subject', subjectLook(name).color);
      cell.setAttribute('aria-label', `${WEEKDAY_LABELS[c.d]} ${t('dashboard.periodNumber', { number: p + 1 })} ${name}`);
      // (The block's later periods stay in the grid, hidden, so every period keeps its cell.)
      if (held) cell.hidden = true;
      // The block is "now" while any of its periods is.
      if (!held && span > 1 && isToday) {
        const last = c.rows.find(x => x.p === p + span - 1);
        if (nowMin >= parseTime(item.s) && nowMin < parseTime(last.e)) cell.classList.add('is-now');
        cell.classList.toggle('is-past', nowMin >= parseTime(last.e));
      }
      grid.append(at(cell, rowOf[p], ci + 2, held ? 1 : rowOf[p + span - 1] - rowOf[p] + 1));
    });
    // A long break after this period (lunch): a quiet line across the week, named when the timetable names it.
    const gap = p < periods - 1 && bellGap(bells, p);
    if (gap) grid.append(Object.assign(at(el('span', 'cx-tl-gap', gap.name ? [el('small', '', `${gap.start} ${gap.name}`)] : null), rowOf[p] + 1, 1), { style: `grid-row: ${rowOf[p] + 1}; grid-column: 1 / -1` }));
  }
  // A day off is one block down its column, its name in it (Jay 12-17: not a column of empty
  // slots and a tag under the week); days in a row off for the same reason (寒假's week) one block
  // across them. Lunch's band still crosses it, so the block is cut there.
  const runs = [];
  cols.forEach((c, i) => {
    if (!c.holiday || c.rows.length) return;
    const run = runs.at(-1);
    if (run && run.last === i - 1 && run.zh === c.holiday.zh) run.last = i;
    else runs.push({ zh: c.holiday.zh, en: c.holiday.en || c.holiday.zh, first: i, last: i });
  });
  const parts = [];
  for (let p = 0; p < periods; p += 1) {
    if (p && rowOf[p] === rowOf[p - 1] + 1) parts.at(-1).to = rowOf[p];
    else parts.push({ from: rowOf[p], to: rowOf[p] });
  }
  for (const run of runs) {
    const wide = run.last > run.first;
    parts.forEach((part, i) => {
      const name = t('dashboard.holidayTitle', run);
      const kind = wide ? ' is-wide' : /^[ -~]+$/.test(name) ? ' is-latin' : ' is-stack';
      const off = el('span', `cx-tl-off${kind}`, i ? null : [el('b', '', name)]);
      off.style.gridRow = `${part.from} / ${part.to + 1}`;
      off.style.gridColumn = `${run.first + 2} / ${run.last + 3}`;
      grid.append(off);
    });
  }
  if (!periods) return null;
  // A long Latin name wraps by word; what still won't fit shrinks.
  // (An English subject, one word that can't wrap, down to 8.5 px: Chemistry and Geography were cut at 10 in an iPad's cell.)
  requestAnimationFrame(() => {
    fitText(grid.querySelectorAll('.cx-tl-cell:is(.is-four, .is-long):not([hidden])'), 10);
    fitText(grid.querySelectorAll('.cx-tl-cell.is-latin:not([hidden])'), 8.5);
  });
  return [grid];
}
// The break of 30 minutes or more between period p and the next, by the bells (and its name from 特殊時段).
function bellGap(bells, p) {
  const end = bells[p]?.[1];
  const next = bells[p + 1]?.[0];
  if (!end || !next || parseTime(next) - parseTime(end) < 30) return null;
  const named = (state.applicationData.breakTimes || []).find(b => b.name && b.start && parseTime(b.start) >= parseTime(end) && parseTime(b.start) < parseTime(next));
  return { start: named?.start || end, name: named ? breakLabel(named.name) : '' };
}
const md = d => `${d.getMonth() + 1}/${d.getDate()}`;
const weekName = ({ monday, week }) => `${week === '單' ? t('week.odd') : t('week.even')} ${md(monday)}`;
// A week by when (the switch: 這週 / 下週, from the weekend 下週 / 下下週); which week it is,
// 單 or 雙 and its days, is the title's line (Jay 12-22: the week in the header line).
function whenName(monday, now) {
  const n = Math.round((monday - addDays(now, 1 - (now.getDay() || 7))) / (7 * 86400000));
  return t(n <= 0 ? 'week.this' : n === 1 ? 'week.next' : 'week.after');
}
const lastDay = monday => addDays(monday, hasSaturday() ? 5 : 4);
const weekLine = (both, shown, wide) => (wide ? `${md(both[0].monday)}–${md(lastDay(both[1].monday))}` : `${shown.week === '單' ? t('week.odd') : t('week.even')} · ${md(shown.monday)}–${md(lastDay(shown.monday))}`);
const noTimetable = () => kitUI.empty({ icon: 'calendar', title: t('dashboard.noTimetable'), body: t('dashboard.noTimetableBody'), action: { label: t('dashboard.addTimetable'), onTap: () => showOnboardingPrompt({ force: true }) } });

// 調課's section: the swaps kept (any from two weeks back on), then 新增調課.
let swapsDrawn = '';
function drawSwaps() {
  const box = $('cx-swaps');
  if (!box) return;
  // "11/17 週二 第 6 節" breaks only before 第 (P6): at 320 px half a row can't hold it on one line.
  const slotSmall = text => {
    const m = /^(.*?)\s+((?:第|P)\s?\d.*)$/.exec(text);
    return el('small', '', m ? [el('span', '', m[1]), ' ', el('span', '', m[2])] : text);
  };
  const coming = swapsKept(state.applicationData.classSwaps || [], dateKey(new Date()));
  const key = `${JSON.stringify(coming)}|${t('swap.section')}`;
  if (key === swapsDrawn && box.childElementCount) return;
  swapsDrawn = key;
  const swapTile = () => tile('swap', 'var(--q-orange)');
  const short = shortNames(coming.flatMap(swap => [nameAt(swap.a), nameAt(swap.b)]));
  const rows = coming.map(swap => {
    // (Each side on a line of its own: the name as the week grid shows it, then when.)
    const sides = el('span', 'q-ritem-text cx-swap-sides', [swap.a, swap.b].map(side => el('span', 'cx-swap-side', [el('b', '', short.get(nameAt(side)) || nameAt(side)), slotSmall(slotText(side))])));
    return button('q-ritem cx-swap', () => undoSwap(swap), [swapTile(), sides]);
  });
  rows.push(row({ cls: 'cx-way is-swap', icon: swapTile(), title: t('swap.add'), onClick: () => openSwapSheet() }));
  box.replaceChildren(...section(t('swap.section'), el('div', 'q-rowcard', rows)).childNodes);
}

// A swipe across 課表: the other week (Jay 2026-11-18: "課表 tab can't swipe");
// not on a wide screen, where both weeks show side by side. 調課 stays put.
export function weekSwipe(panel) {
  kitUI.daySwipe(panel, dir => {
    if (kit.screenFit().wide) return false;
    const { both, shown } = weeks(new Date());
    const next = both[both.indexOf(shown) + dir];
    if (!next) return false;
    kitUI.preserveScrollPosition(document.scrollingElement, () => {
      state.viewWeek = next.week;
      state.lastListKey = '';
      window.update?.();
    });
    return true;
  }, { can: () => !kit.screenFit().wide });
}

export function renderWeek(now = new Date()) {
  const { both, shown } = weeks(now);
  const box = $('cx-grid');
  // A wide screen has room for both weeks side by side, each under its name: no switch.
  const both2 = Boolean(kit.screenFit().wide);
  $('cx-week-switch').hidden = both2;
  if (!both2) drawSwitch(both, shown, now);
  document.querySelector('#panel-week [data-q-nav]')?.setLine?.(weekLine(both, shown, both2));
  if (box) {
    box.classList.toggle('is-both', both2);
    const grids = (both2 ? both : [shown]).map(w => ({ w, parts: drawGrid(w.monday, now) }));
    if (grids.every(g => !g.parts)) box.replaceChildren(noTimetable());
    else if (!both2) box.replaceChildren(...grids[0].parts);
    else box.replaceChildren(...grids.map(({ w, parts }) => el('section', 'cx-week-one', [el('h3', 'q-list-head', weekName(w)), el('div', 'cx-grid-card', parts || [])])));
  }
  drawSwaps();
}
