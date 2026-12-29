// ---- src/view-today.js ----
// 今天: a small card with what's on now and the time left (schedule-calc.js
// heroView), the whole day's classes as one list, and the countdowns.
// dashboard.js's update() asks every second; each part is written only when
// what it shows changed.
import * as kitUI from '#kit/ui.mjs';
import { MS_PER_DAY, WEEKDAY_LABELS } from './constants.js';
import { state } from './state.js';
import { breakLabel, eventName, formatCountdownEventDate, getCountdownEvents } from './data.js';
import { dateFromKey, dateKey, parseTime } from './dates.js';
import { classesOn, dateOfDay, getWeekType, processSplitName } from './schedule.js';
import { showOnboardingPrompt } from './onboarding.js';
import { holidayOn } from './holidays.js';
import { breakIcon, eventLook, moonIcon, subjectLook, subjectTile } from './subjects.js';
import { openModal } from './view-sheet.js';
import { el, button, glyph, nameSize, section } from './ui.js';
import { getLocale, t } from './strings.js';

// ---- The card ----
// What's on now, on the page's own card (Jay 12-29: "scrap it and remake it"): the class,
// its teacher and room, and a ring in its subject's colour with the time left. Everything
// else of the day is the list's.
const $ = id => document.getElementById(id);
const L = (zh, en) => (getLocale() === 'en' ? en : zh);
const plain = html => String(html || '').replace(/<[^>]*>/g, '').trim();
const withId = (node, id) => ((node.id = id), node);
const NIGHT = '#6b71e3';
const REST = '#8e8e93';

// "39:54" or "1:02:03" → seconds.
export function secondsOf(value) {
  const parts = String(value || '')
    .split(':')
    .map(Number);
  if (!value || parts.some(n => !Number.isFinite(n))) return null;
  return parts.reduce((s, n) => s * 60 + n, 0);
}
// The ring's two lines: within the hour of a class starting or ending to the second (Jay
// 2026-11-03), 39:54 / 後下課; else 1 小時 / 5 分後上課, 9 小時 / 後結束, 40 分 / 後結束.
export function ringWords(secs, label, toSecond) {
  const gap = getLocale() === 'en' ? ' ' : '';
  if (toSecond) return [`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, label];
  const mins = Math.ceil(secs / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return [L(`${m} 分`, `${m} min`), label];
  return [L(`${h} 小時`, `${h} hr`), m ? `${L(`${m} 分`, `${m} min`)}${gap}${label}` : label];
}

// A break of its own at night (bedtime): the moon in indigo, not the cup.
const isNight = (name, span) => /睡|寢|就寢|熄燈|晚安|sleep|bed|night|lights/i.test(name) || (() => {
  const [a, b] = String(span || '').split(/[–-]/).map(parseTime);
  return Number.isFinite(a) && Number.isFinite(b) && b < a;
})();

let drawn = '';
// dashboard.js asks every second; drawn again only when what it says changed, the ring
// alone each second.
export function renderHero(hero) {
  const box = $('nv-now');
  if (!box) return;
  const total = hero.timer ? secondsOf(hero.timer.value) : null;
  const rest = hero.mode === 'break' && !hero.subject;
  const toSecond = total != null && Boolean(hero.subject) && total < 3600;
  const words = total == null ? null : ringWords(total, hero.timer.label, toSecond);
  const share = Math.min(1, Math.max(0, (hero.progress || 0) / 100));
  const key = [getLocale(), hero.mode, hero.kicker, hero.title, hero.teacher, hero.place, hero.label, toSecond, JSON.stringify(hero.next)].join('|');
  if (key === drawn && words) {
    const ring = $('timer-val');
    ring?.querySelector('.q-ring-l')?.replaceChildren(words[0]);
    ring?.querySelector('.q-ring-s')?.replaceChildren(words[1]);
    ring?.querySelector('.q-ring-arc')?.setAttribute('stroke-dasharray', `${Math.max(0.1, share * 100).toFixed(2)} 100`);
    return;
  }
  if (key === drawn) return;
  drawn = key;
  const color = hero.subject ? subjectLook(hero.subject).color : rest ? (isNight(hero.title, hero.kicker) ? NIGHT : REST) : REST;
  $('cx-hero')?.style.setProperty('--subject', color);
  const sub = hero.next ? `${hero.next.label} ${hero.next.time} ${hero.next.name}` : [hero.teacher, hero.place, plain(hero.label)].filter(Boolean).join(' · ');
  const say = el('div', 'nv-say', [
    hero.kicker ? el('span', 'nv-kicker', [hero.mode === 'class' ? el('i', 'nv-live') : null, withId(el('span', '', hero.kicker), 'cx-kicker')]) : null,
    withId(el('strong', 'nv-name', hero.title), 'now-name'),
    sub ? withId(el('span', 'nv-sub', sub), 'now-sub') : null
  ]);
  let end;
  if (words) {
    end = withId(kitUI.progressRing(Math.max(0.001, share), { size: 88, stroke: 6, label: words[0], sub: words[1], tint: color }), 'timer-val');
    end.classList.add('nv-ring');
    if (!toSecond) end.classList.add('is-words');
  } else {
    // (Nothing to count: the day's done.)
    end = el('span', 'nv-mark');
    end.innerHTML = moonIcon();
  }
  box.replaceChildren(say, end);
}

// ---- A day's classes (今天's list) ----
// The day's named break that sits wholly between two classes, if any.
function breakBetween(end, start) {
  const from = parseTime(end);
  const to = parseTime(start);
  return (state.applicationData.breakTimes || []).find(b => b.name && b.start && b.end && parseTime(b.start) >= from && parseTime(b.end) <= to && parseTime(b.end) > parseTime(b.start));
}
// A slim line of the list: a named break between two classes, or 放學 at its end.
const slimRow = (time, icon, name, over) => {
  const pic = el('span', 'cx-cl-icon');
  pic.innerHTML = icon;
  return el('div', `cx-cl is-break${over ? ' is-over' : ''}`, [el('span', 'cx-cl-when', [el('b', 'cx-cl-time', time)]), pic, el('span', 'cx-cl-name', name)]);
};
// The day whose finished classes are opened out (its date), folded otherwise.
let doneOpen = '';
// A day's classes, whole, as one list (Jay 12-29: every class in it, the next one too):
// the start over the end, the subject's tile, the name over teacher · room, and today what
// it is now (上課中, 12 分後); a named break between two and 放學 at its end as slim lines.
// Today's finished ones fold into one row once there are two. `secs`: the clock today,
// null on another day.
export function dayRows(rows, week, { date = null, secs = null } = {}) {
  const at = c => parseTime(c.s) * 60;
  const till = c => parseTime(c.e) * 60;
  const done = secs == null ? 0 : rows.filter(c => till(c) <= secs).length;
  const over = done === rows.length;
  const day = date ? dateKey(date) : 'sim';
  const fold = done > 1 && !over && doneOpen !== day;
  const next = secs == null ? null : rows.find(c => at(c) > secs);
  const out = [];
  if (done > 1 && !over) {
    const pic = el('span', 'cx-cl-icon');
    pic.innerHTML = glyph('check');
    const row = button(`cx-cl is-fold${fold ? '' : ' is-open'} q-press`, () => {
      doneOpen = fold ? day : '';
      state.lastListKey = '';
      window.update?.();
    }, [el('span', 'cx-cl-when', [el('b', 'cx-cl-time', rows[0].s), el('small', 'cx-cl-till', rows[done - 1].e)]), pic, el('span', 'cx-cl-name', t('dashboard.doneClasses', { n: done }))]);
    const chev = el('span', 'cx-cl-chev');
    chev.innerHTML = glyph('chevron');
    row.append(chev);
    row.setAttribute('aria-expanded', String(!fold));
    out.push(row);
  }
  rows.forEach((c, i) => {
    const past = i < done;
    if (past && fold) return;
    const info = processSplitName(c, week);
    // (調課, or the week of a class split by week, said after the room.)
    const sub = [info.t, c.loc, plain(info.label)].filter(Boolean).join(' · ');
    const now = secs != null && at(c) <= secs && till(c) > secs;
    const wait = c === next ? Math.ceil((at(c) - secs) / 60) : 0;
    const tag = now ? t('dashboard.inClass') : wait > 0 && wait <= 60 ? t('dashboard.inMinutes', { n: wait }) : '';
    const row = button(`cx-cl q-press${now ? ' is-now' : ''}${past ? ' is-over' : ''}`, () => openModal(c, { date }), [
      el('span', 'cx-cl-when', [el('b', 'cx-cl-time', c.s), el('small', 'cx-cl-till', c.e)]),
      subjectTile(info.n),
      el('span', 'cx-cl-words', [el('strong', 'cx-cl-name', info.n), sub ? el('small', 'cx-cl-sub', sub) : null]),
      tag ? el('span', 'cx-cl-tag', tag) : null
    ]);
    row.setAttribute('aria-label', [`${t('dashboard.periodNumber', { number: (c.p ?? i) + 1 })} ${c.s}–${c.e} ${info.n}`, sub, tag].filter(Boolean).join(' '));
    row.style.setProperty('--subject', subjectLook(info.n).color);
    out.push(row);
    const gap = rows[i + 1] && breakBetween(c.e, rows[i + 1].s);
    if (gap) out.push(slimRow(gap.start, breakIcon(), breakLabel(gap.name), i + 1 < done || over));
  });
  if (rows.length) out.push(slimRow(rows.at(-1).e, glyph('home'), t('dashboard.schoolOut'), over));
  return out;
}
// A day without classes: why (a holiday by name).
export function emptyDay(holiday, text = '') {
  const pic = el('span', 'q-tile soft cx-gray');
  pic.innerHTML = glyph('moon');
  const words = el('span', 'q-ritem-text', [el('span', 'q-ritem-title row-name', holiday ? t('dashboard.holidayTitle', { zh: holiday.zh, en: holiday.en || holiday.zh }) : text || t('dashboard.restOrStudy'))]);
  return el('div', 'q-ritem row is-empty', [pic, words]);
}

// 今天's list: the day picked, whole (today's too), or once the day is over the next
// school day's.
export function renderTodayList({ week, curDay, now }) {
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
  const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  // No timetable yet: one card that says so and adds it.
  const none = !Object.values(state.runtimeSchedule || {}).some(r => (r || []).length);
  drawDays(none ? null : date, now);
  const items = none ? [] : dayRows(rows, week, { date, secs: isToday ? secs : null });
  if (none) items.push(kitUI.empty({ icon: 'calendar', title: t('dashboard.noTimetable'), body: t('dashboard.noTimetableBody'), action: { label: t('dashboard.addTimetable'), onTap: () => showOnboardingPrompt({ force: true }) } }));
  else if (!rows.length) items.push(emptyDay(holiday));
  const title = $('cx-list-title');
  if (title) {
    const ahead = date ? Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / MS_PER_DAY) : (state.viewDay - curDay + 7) % 7;
    const day = ahead === 1 ? t('dashboard.tomorrow') : ahead > 6 || ahead < 0 ? `${date.getMonth() + 1}/${date.getDate()} ${WEEKDAY_LABELS[state.viewDay]}` : WEEKDAY_LABELS[state.viewDay];
    title.textContent = none ? t('tools.myTimetable') : isToday ? t('dashboard.todayClasses') : t('dashboard.dayClasses', { day });
  }
  sec.querySelector('.cx-more')?.toggleAttribute('hidden', none);
  // The hero has nothing to count down until there is a timetable.
  $('cx-hero')?.toggleAttribute('hidden', none);
  sec.hidden = !items.length;
  list.replaceChildren(...(none ? items : [el('div', rows.length ? 'q-rowcard cx-cls' : 'q-rowcard cx-day', items)]));
  // On a wide screen: the classes, 待辦 with 學校公告, the countdowns, a column each
  // (the kit's board, laid once; it lays itself again as each fills in).
  const cols = document.querySelector('.cx-today-cols');
  if (cols && !cols.__qSpec) {
    const news = $('cx-news');
    const todos = $('cx-todos');
    const counts = $('cx-countdowns');
    kitUI.board?.({ phone: [sec, todos, news, counts], cols3: [[sec], [todos, news], [counts]], cols2: [[sec], [todos, news, counts]] }, cols);
  }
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
