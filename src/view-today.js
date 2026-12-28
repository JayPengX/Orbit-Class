// ---- src/view-today.js ----
// 今天: the card (the class now, or the one coming, or a day over, from
// schedule-calc.js heroView, with the day as one row of blocks), the classes
// after it, and the countdowns. dashboard.js's update() asks every second;
// each part is written only when what it shows changed.
import * as kitUI from '#kit/ui.mjs';
import { MS_PER_DAY, WEEKDAY_LABELS } from './constants.js';
import { state } from './state.js';
import { breakLabel, eventName, formatCountdownEventDate, getCountdownEvents } from './data.js';
import { dateFromKey, dateKey, parseTime } from './dates.js';
import { classesOn, dateOfDay, getWeekType, processSplitName } from './schedule.js';
import { showOnboardingPrompt } from './onboarding.js';
import { holidayOn } from './holidays.js';
import { breakIcon, eventLook, moonIcon, shortNames, subjectIcon, subjectLook, subjectTile } from './subjects.js';
import { openModal } from './view-sheet.js';
import { el, button, glyph, nameSize, section } from './ui.js';
import { getLocale, t } from './strings.js';

// ---- The card ----
// 今天's hero (Jay 12-22 "rich hero"): the kit's hero card in the colour
// of the class it names (the one on now, the one coming, the next school
// day's first); a break of
// its own indigo for the night (or grey, the cup); nothing to name, the app's
// colour. On it: the class (its glyph on a well, its name large, the teacher;
// the room on the right), the time left large, the day as one row of blocks
// (the one now in the card's words' colour), three facts and the class after,
// each on a well of the card's colour.
const $ = id => document.getElementById(id);
const L = (zh, en) => (getLocale() === 'en' ? en : zh);
const plain = html => String(html || '').replace(/<[^>]*>/g, '').trim();
const withId = (node, id) => ((node.id = id), node);
const NIGHT = '#6b71e3';
const REST = '#8e8e93';

// The card in its colour (kit heroStyle: the colour deep enough for its words, its foot, its words).
let tone = null;
function paint(card, color) {
  if (!card || color === tone) return;
  tone = color;
  for (const k of ['--q-hc-b', '--q-hc-a', '--q-hc-on', '--q-hc-lift']) card.style.removeProperty(k);
  for (const pair of (color ? kitUI.heroStyle?.(color) || `--q-hc-b:${color}` : '').split(';')) {
    const at = pair.indexOf(':');
    if (at > 0) card.style.setProperty(pair.slice(0, at).trim(), pair.slice(at + 1).trim());
  }
}

// "39:54" or "1:02:03" → seconds.
export function secondsOf(value) {
  const parts = String(value || '')
    .split(':')
    .map(Number);
  if (!value || parts.some(n => !Number.isFinite(n))) return null;
  return parts.reduce((s, n) => s * 60 + n, 0);
}
// "39:54" or "1:02:03" → whole minutes, rounded up (a class 39:54 from its end is 40 minutes).
export function minutesOf(value) {
  const secs = secondsOf(value);
  return secs == null ? null : Math.ceil(secs / 60);
}
// The big figure: 40 分鐘後下課 / 1 小時 5 分後上課 (the numbers large, the
// words small after them). Within the hour of a class starting or ending
// (Jay 2026-11-03: in class, to the second): 39 分 54 秒後下課, ticking.
function bigTime(secs, label, toSecond) {
  if (secs == null) return null;
  const unit = s => el('small', 'nv-unit', s);
  const tail = getLocale() === 'en' ? ` ${label}` : label;
  const num = (n, pad) => el('b', '', pad ? String(n).padStart(2, '0') : String(n));
  let parts;
  if (toSecond) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    parts = m ? [num(m), unit(L('分', 'm')), num(s, true), unit(L('秒', 's') + tail)] : [num(s), unit(L('秒', 's') + tail)];
  } else {
    const mins = Math.ceil(secs / 60);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    parts = h ? (m ? [num(h), unit(L('小時', 'h')), num(m), unit(L('分', 'm') + tail)] : [num(h), unit(L('小時', 'h') + tail)]) : [num(m), unit(L('分鐘', 'min') + tail)];
  }
  return withId(el('div', 'nv-big', parts), 'timer-val');
}

// A break that is the card itself (bedtime, one long before the next class): the moon for the
// night (or the cup), its hours under its name.
const isNight = (name, span) => /睡|寢|就寢|熄燈|晚安|sleep|bed|night|lights/i.test(name) || (() => {
  const [a, b] = String(span || '').split(/[–-]/).map(parseTime);
  return Number.isFinite(a) && Number.isFinite(b) && b < a;
})();
// The card's lead: the glyph on a well, the name large (a long one wraps, never cut) and under
// it the teacher (or a break's hours), the room large on the right.
function lead(mark, name, sub, subId, room) {
  const pic = el('span', 'nv-mark');
  pic.innerHTML = mark;
  return el('div', 'nv-lead', [pic, el('span', 'nv-name', [withId(el('b', '', name), 'now-name'), sub ? withId(el('small', '', sub), subId) : null]), room ? withId(el('span', 'nv-room', room), 'now-place') : null]);
}

// The day as one row of blocks, a period each with its short name (done ones quiet, the one now
// in the card's words' colour, the rest on a well), evenly spaced, lunch no gap of its own (Jay
// 12-18: "ugly gap"). Each block opens its own class.
function dayLine(rows, week, now, curIdx, date) {
  const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const names = rows.map(c => processSplitName(c, week).n);
  const short = shortNames(names, 2);
  const stops = [];
  rows.forEach((c, i) => {
    const st = parseTime(c.e) * 60 <= secs ? 'done' : i === curIdx ? 'now' : 'ahead';
    const dot = button(`nv-stop is-${st}`, e => (e.stopPropagation(), openModal(c, { date })), [el('small', '', short.get(names[i]) || '·')]);
    dot.setAttribute('aria-label', `${c.s} ${names[i]}`);
    stops.push(dot);
  });
  return el('div', 'nv-line', stops);
}

// How far through its hours (the top line's 09:10–10:00) the card's class, or its rest, is: 0–1,
// or null when the card isn't counting down through one (a break before a class, a day off).
const clockSecs = hm => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || '').trim());
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 : null;
};
export function spanShare(hero, now = new Date()) {
  if (!hero?.timer || !(hero.mode === 'class' || (hero.mode === 'break' && !hero.subject))) return null;
  const [a, b] = String(hero.span || '').split(/[–-]/).map(clockSecs);
  if (a == null || b == null) return null;
  const day = 86400;
  const len = (b - a + day) % day;
  if (!len) return null;
  const at = (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() - a + day) % day;
  return at > len ? null : at / len;
}
function setBar(hero, now) {
  const p = spanShare(hero, now);
  $('cx-bar')?.style.setProperty('--p', `${((p ?? 0) * 100).toFixed(2)}%`);
}

let drawn = '';
// dashboard.js asks every second; drawn again only when what it shows changed
// (the minute, the period, the day's line).
export function renderHero(hero, { today = [], week = '', nextDay = null, now = new Date(), curIdx = -1, date = null } = {}) {
  const box = $('nv-now');
  if (!box) return;
  const total = hero.timer ? secondsOf(hero.timer.value) : null;
  const mins = total == null ? null : Math.ceil(total / 60);
  // To the second within the hour of a class's start or end; a break of its own (bedtime) in minutes.
  const toSecond = total != null && Boolean(hero.subject) && total < 3600;
  const rows = today || [];
  const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const lineKey = hero.strip ? rows.map(c => `${c.s}${parseTime(c.e) * 60 <= secs ? 1 : 0}${parseTime(c.s) * 60 <= secs ? 1 : 0}`).join() : '';
  const f = hero.foot;
  // A day over (or a day off): the next school day's first class is the one coming, its colour;
  // the day's state and when on the top line, no foot. A break that is the card (bedtime): its own.
  const ahead = hero.mode === 'off' && f && !f.note && f.subject;
  const rest = hero.mode === 'break' && !hero.subject;
  const color = ahead ? subjectLook(f.name).color : hero.subject ? subjectLook(hero.title).color : rest ? (isNight(hero.title, hero.span) ? NIGHT : REST) : null;
  paint($('cx-hero'), color);
  const key = [getLocale(), week, hero.mode, hero.kicker, hero.span, hero.title, hero.place, hero.teacher, hero.label, toSecond ? 's' : mins, curIdx, lineKey, hero.mode === 'break' && !hero.subject ? Math.floor(hero.progress || 0) : '', JSON.stringify(hero.strip), JSON.stringify(hero.foot), nextDay?.first?.s, nextDay?.label].join('|');
  if (key === drawn) {
    // (Ticking: only the figure, each second, in place.)
    if (toSecond) $('timer-val')?.replaceChildren(...bigTime(total, hero.timer.label, true).childNodes);
    setBar(hero, now);
    return;
  }
  drawn = key;

  const kicker = ahead ? hero.title : hero.kicker || (hero.mode === 'off' ? L('今天', 'Today') : '');
  // (A break that is the card: no top line, it had only the hours, alone on the right.)
  const top = rest ? null : el('div', 'nv-top', [el('span', 'nv-kicker', [hero.mode === 'class' ? el('i', 'nv-live') : null, withId(el('span', '', kicker), 'cx-kicker')]), withId(el('span', 'nv-span', ahead ? `${f.label} ${f.time}` : hero.span || ''), 'cx-span')]);
  const parts = f?.sub ? f.sub.split(' · ') : [];
  const main = ahead
    ? lead(subjectIcon(f.name), f.name, f.teacher ?? (parts.length > 1 ? parts[0] : ''), 'now-teacher', f.place ?? (parts.at(-1) || ''))
    : hero.subject
      ? lead(subjectIcon(hero.title), hero.title, [hero.teacher, plain(hero.label)].filter(Boolean).join(' · '), 'now-teacher', hero.place)
      : rest
        ? lead(isNight(hero.title, hero.span) ? moonIcon() : breakIcon(), hero.title, hero.span, 'cx-span', '')
        : withId(el('strong', 'nv-title', hero.title), 'now-name');
  // The time left, and under it a slim bar of how far through the class (or the rest) it is;
  // the hours are on the top line, so the clock it ends at isn't said a second time.
  const big = hero.timer ? bigTime(total, hero.timer.label, toSecond) : null;
  const time = big ? el('div', 'nv-time', [big]) : null;
  const bar = big && spanShare(hero, now) != null ? withId(el('div', 'nv-bar', [el('i')]), 'cx-bar') : null;

  // The line, and under it three facts as equal blocks in its shape, a small label over each
  // value (Jay 12-18: one grey sentence and a second under it were hard to read): how many
  // are left, when school's out, the next school day's first class.
  const line = hero.strip && rows.length ? dayLine(rows, week, now, curIdx, date) : null;
  const first = nextDay?.first ? processSplitName(nextDay.first, nextDay.week) : null;
  const fact = (label, value, cls = '') => el('span', `nv-fact${cls}`, [el('small', '', label), el('b', '', value)]);
  const end = hero.strip
    ? el('div', 'nv-facts', [
        hero.strip.left > 1 ? fact(L('還有', 'To go'), L(`${hero.strip.left} 節`, String(hero.strip.left))) : fact(L('今天', 'Today'), L('最後一節', 'Last class')),
        fact(L('放學', 'Out'), hero.strip.end, ' num'),
        first ? fact(`${nextDay.label} ${nextDay.first.s}`, first.n) : null
      ])
    : null;

  // The foot: the class after (接著 / 下一節), or the next school day's
  // first; a tap on it opens that class (dashboard.js's footTarget).
  let foot = null;
  // (The last class's note, 最後一節，16:00 放學, only when the blocks above don't say it.)
  if (!ahead && f?.note) foot = hero.strip ? null : el('p', 'nv-foot-note', f.note);
  else if (!ahead && f) {
    // The class after on a well of its own: its glyph on a tile in its subject's colour; when
    // (接著 10:10, 明天 08:00) over its name; the room (or teacher) on the right.
    const pic = f.subject ? subjectTile(f.subject) : kitUI.tile(breakIcon(), REST);
    pic.classList.add('nv-foot-mark');
    foot = button('nv-foot q-press', null, [
      pic,
      el('span', 'nv-foot-text', [el('small', '', [withId(el('span', 'nv-foot-label', f.label), 'next-label'), ' ', withId(el('span', 'num', f.time), 'next-time')]), withId(el('b', 'nv-foot-name', f.name), 'next-name')]),
      parts.length ? el('span', 'nv-foot-end', parts.at(-1)) : null
    ]);
  }
  box.replaceChildren(...[top, main, time, bar, line, end, foot].filter(Boolean));
  setBar(hero, now);
}

// ---- A day's classes (今天's list) ----
// The day's named break that sits wholly between two classes, if any.
function breakBetween(end, start) {
  const from = parseTime(end);
  const to = parseTime(start);
  return (state.applicationData.breakTimes || []).find(b => b.name && b.start && b.end && parseTime(b.start) >= from && parseTime(b.end) <= to && parseTime(b.end) > parseTime(b.start));
}
// A day's classes from `from` on as cards in a rail, each its subject's
// colour: its glyph, period, name, time and room; a named break between two
// as a slim card of its own.
export function dayCards(rows, week, { date = null, from = 0, over = false } = {}) {
  const out = [];
  rows.forEach((c, i) => {
    if (i < from) return;
    const info = processSplitName(c, week);
    const pic = el('span', 'cx-cl-icon');
    pic.innerHTML = subjectIcon(info.n);
    // A timeline: the start over the end on the left, the class as a block washed in its subject's colour.
    const when = el('span', 'cx-cl-when', [el('b', 'cx-cl-time', c.s), el('small', 'cx-cl-till', c.e)]);
    // (調課, or the week of a class split by week, said after the teacher, as on the card.)
    const sub = [info.t, c.loc, plain(info.label)].filter(Boolean).join(' · ');
    const words = el('span', 'cx-cl-words', [el('strong', `cx-cl-name${nameSize(info.n)}`, info.n), sub ? el('small', 'cx-cl-sub', sub) : null]);
    const card = button('cx-cl q-press', () => openModal(c, { date }), [when, el('span', 'cx-cl-block', [pic, words])]);
    card.setAttribute('aria-label', `${t('dashboard.periodNumber', { number: (c.p ?? i) + 1 })} ${c.s}–${c.e} ${info.n}${sub ? ` ${sub}` : ''}`);
    card.style.setProperty('--subject', subjectLook(info.n).color);
    if (info.label) card.classList.add('is-split');
    if (over) card.classList.add('is-over');
    out.push(card);
    const after = rows[i + 1];
    const gap = after && breakBetween(c.e, after.s);
    if (gap) {
      const cup = el('span', 'cx-cl-icon');
      cup.innerHTML = breakIcon();
      out.push(el('div', `cx-cl is-break${over ? ' is-over' : ''}`, [el('b', 'cx-cl-time', gap.start), el('span', 'cx-cl-gap', [cup, el('strong', 'cx-cl-name', breakLabel(gap.name))])]));
    }
  });
  while (out[0]?.classList.contains('is-break')) out.shift();
  while (out.at(-1)?.classList.contains('is-break')) out.pop();
  return out;
}
// A day without classes: why (a holiday by name).
export function emptyDay(holiday, text = '') {
  const pic = el('span', 'q-tile soft cx-gray');
  pic.innerHTML = glyph('moon');
  const words = el('span', 'q-ritem-text', [el('span', 'q-ritem-title row-name', holiday ? t('dashboard.holidayTitle', { zh: holiday.zh, en: holiday.en || holiday.zh }) : text || t('dashboard.restOrStudy'))]);
  return el('div', 'q-ritem row is-empty', [pic, words]);
}

// 今天's list: today's classes after the ones the card names (`through`), or
// once the day is over the next school day's, whole.
export function renderTodayList({ week, through, curDay, now }) {
  const list = $('schedule-list');
  const sec = $('cx-list-sec');
  if (!list || !sec) return;
  const testing = window.MANUALLY_TEST;
  // (A day picked that has since gone by: back to the coming one.)
  if (state.viewDate && dateKey(state.viewDate) < dateKey(now)) state.viewDate = null;
  const date = testing ? null : state.viewDate || dateOfDay(state.viewDay, now);
  const holiday = date ? holidayOn(date) : null;
  const rows = date ? classesOn(date) : state.runtimeSchedule[state.viewDay] || [];
  if (date) week = getWeekType(date);
  const isToday = state.viewDay === curDay && (!date || date.toDateString() === now.toDateString());
  // Today picked once it's over: its classes, all done (faded), under 今天的課, never 之後的課.
  const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const over = isToday && rows.length > 0 && rows.every(c => parseTime(c.e) * 60 <= secs);
  // No timetable yet: one card that says so and adds it.
  const none = !Object.values(state.runtimeSchedule || {}).some(r => (r || []).length);
  drawDays(none ? null : date, now);
  const items = none ? [] : dayCards(rows, week, { date, from: isToday && !over ? through + 1 : 0, over });
  if (isToday && !over && !none && items.length) {
    const next = rows[through + 1];
    const minutes = next && Math.ceil((parseTime(next.s) * 60 - secs) / 60);
    if (minutes > 0 && minutes <= 60) {
      const label = document.documentElement.lang.startsWith('en') ? `In ${minutes} min` : `${minutes} 分後`;
      items[0].querySelector('.cx-cl-words')?.prepend(el('small','cx-next-in',label));
      items[0].classList.add('cx-next-up');
    }
  }
  if (none) items.push(kitUI.empty({ icon: 'calendar', title: t('dashboard.noTimetable'), body: t('dashboard.noTimetableBody'), action: { label: t('dashboard.addTimetable'), onTap: () => showOnboardingPrompt({ force: true }) } }));
  else if (!rows.length) items.push(emptyDay(holiday));
  // Today's all on the card already: said so, the strip's day still under its head.
  else if (!items.length) items.push(emptyDay(null, t('dashboard.noneLater')));
  const title = $('cx-list-title');
  if (title) {
    const ahead = date ? Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / MS_PER_DAY) : (state.viewDay - curDay + 7) % 7;
    const day = ahead === 1 ? t('dashboard.tomorrow') : ahead > 6 || ahead < 0 ? `${date.getMonth() + 1}/${date.getDate()} ${WEEKDAY_LABELS[state.viewDay]}` : WEEKDAY_LABELS[state.viewDay];
    title.textContent = none ? t('tools.myTimetable') : over ? t('dashboard.dayClasses', { day: t('dashboard.today') }) : isToday ? t('dashboard.laterToday') : t('dashboard.dayClasses', { day });
  }
  sec.querySelector('.cx-more')?.toggleAttribute('hidden', none);
  // The hero has nothing to count down until there is a timetable.
  $('cx-hero')?.toggleAttribute('hidden', none);
  sec.hidden = !items.length;
  const body = none ? items : items[0]?.classList.contains('is-empty') ? [el('div', 'q-rowcard cx-day', items)] : [el('div', 'q-rail cx-cls', items)];
  list.replaceChildren(...(items.length ? body : []));
  // On a wide screen: the day's classes, 待辦, 學校公告 and the countdowns dealt
  // into two even columns, once; the kit deals them again as each fills in
  // (.q-flow-refit) or the width crosses a step (Jay's iPad 2026-11-11: one
  // class on the left beside a long right column).
  const cols = document.querySelector('.cx-today-cols');
  if (cols && !cols.__qFlowN) kitUI.flowColumns(cols);
}

// The day 今天's list shows: the family's strip of days (the kit's, as every
// app picks a day), today and the school days of the next two weeks (a
// holiday among them, said so), 📅 for any day; a swipe across the page goes
// a day either way (shell.js). Not in Test Mode (it walks weekdays, not dates).
const daysRec = {};
const DAYS_AHEAD = 14;
export function schoolDays(now = new Date()) {
  const sat = (state.runtimeSchedule?.[6] || []).length > 0;
  const out = [];
  for (let n = 0; n <= DAYS_AHEAD; n++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
    const wd = d.getDay();
    if (n === 0 || (wd >= 1 && wd <= 5) || (wd === 6 && sat) || classesOn(d).length) out.push(dateKey(d));
  }
  return out;
}
export function pickDay(key) {
  const date = dateFromKey(key);
  if (!date) return;
  state.viewDate = date;
  state.viewDay = date.getDay();
  state.lastListKey = '';
  window.update?.();
}
function drawDays(date, now) {
  const bar = $('cx-days');
  if (!bar) return;
  bar.hidden = !date;
  if (!date) return;
  const days = schoolDays(now);
  const current = dateKey(date);
  const later = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 180);
  kitUI.dayStrip(daysRec, { days: days.includes(current) ? days : [...days, current].sort(), current, today: dateKey(now), follow: true, onPick: pickDay, clamp: v => v, bounds: { from: dateKey(now), to: dateKey(later) } });
  if (daysRec.wrap.parentElement !== bar) bar.replaceChildren(daysRec.wrap);
}

// ---- 倒數: a rail of cards, each its days to go in large type ----
function countdownState(event, today) {
  const start = Math.round((dateFromKey(event.startDate) - today) / MS_PER_DAY);
  const end = Math.round((dateFromKey(event.endDate) - today) / MS_PER_DAY);
  if (start > 0) return { kind: 'ahead', days: start };
  if (start === 0) return { kind: 'today' };
  if (end >= 0) return { kind: 'on' };
  return { kind: 'over' };
}
const editCountdowns = () => {
  window.openEditor?.();
  window.openEditorFold?.('editor-fold-countdown');
};
let countdownsDrawn = '';
export function renderCountdowns(now = new Date()) {
  const box = $('cx-countdowns');
  if (!box) return;
  const events = getCountdownEvents();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const key = `${today.getTime()}|${t('dashboard.countdowns')}|${JSON.stringify(events)}`;
  if (key === countdownsDrawn) return;
  countdownsDrawn = key;
  // Soonest first, the ones over last.
  // In the order set in the editor (its drag handles), never re-sorted.
  const cards = events.map(event => {
    const st = countdownState(event, today);
    const look = eventLook(event.name);
    const pic = el('span', 'cx-cl-icon');
    pic.innerHTML = look.icon;
    const big = st.kind === 'ahead' ? el('span', 'cx-cd-big', [el('b', '', String(st.days)), el('small', '', t('dashboard.countdownDayUnit'))]) : el('span', `cx-cd-big is-${st.kind}`, [el('em', '', t(`dashboard.${{ today: 'countdownToday', on: 'countdownInProgress', over: 'countdownEnded' }[st.kind]}`))]);
    const card = button(`q-rail-card cx-cd is-${st.kind}`, editCountdowns, [el('span', 'cx-cd-top', [pic, el('small', '', formatCountdownEventDate(event, { withYear: dateFromKey(event.startDate) - today > 330 * MS_PER_DAY }))]), el('strong', `cx-cd-name${nameSize(eventName(event.name))}`, eventName(event.name)), big]);
    card.style.setProperty('--subject', look.color);
    if (st.kind === 'ahead') card.setAttribute('aria-label', t('dashboard.countdownAriaDays', { name: eventName(event.name), days: st.days }));
    return card;
  });
  // None yet: one card that adds the first.
  const body = cards.length ? el('div', 'q-rail cx-cds', cards) : el('div', 'q-rowcard', [button('q-ritem chevron', editCountdowns, [el('span', 'q-tile', null), el('span', 'q-ritem-text', [el('span', 'q-ritem-title', t('dashboard.addCountdown'))])])]);
  if (!cards.length) body.querySelector('.q-tile').innerHTML = glyph('plus');
  box.replaceChildren(...section(t('dashboard.countdowns'), body, { more: cards.length ? t('common.edit') : '', onMore: editCountdowns }).childNodes);
}
