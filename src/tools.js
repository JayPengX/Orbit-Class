// ---- src/tools.js ----
// 工具 (Jay 12-22 "rich hero + glow"; the family's tools tab, as Money's): the
// hero is the three ways to change the timetable (編輯課表; AI 編輯, a
// sentence; 拍照匯入, a photo: both Orbit AI's, gone with none on the
// account, kit aiLock), then 課表's parts as tiles, each its count, straight
// into that page of the editor, then the rest: 專注飛行 (its flight and the
// time left while one flies), 學校公告 (the school picked), 分享金鑰. The week
// itself is 課表's: no second copy here. Drawn when the tab opens, and again
// when what it counts changes while it's on screen.
import * as kitUI from '#kit/ui.mjs';
import { state } from './state.js';
import { getCountdownEvents } from './data.js';
import { el, row, section } from './ui.js';
import { getLocale, t } from './strings.js';
import { gradeName, openNewsSheet, openSchoolPicker, schoolOf } from './school-news.js';
import { clock, currentLeg, flightNo, focusLeft, loadFocus } from './flight-store.js';

const L = (zh, en) => (getLocale() === 'en' ? en : zh);
function openPart(id) {
  window.openEditor?.();
  if (id) window.openEditorFold?.(id);
}
// Opened, not typed into: no keyboard over the sheet until the field is tapped.
const openTransfer = focus => window.openTransferSheet?.(focus);

// 專注飛行 (src/flight.js, loaded on the tap): its tile's line is the flight and
// the time left while one flies, kept current every second.
const openFlight = () => import('./flight.js').then(m => m.openFlight());
function flightLine(now = Date.now()) {
  const f = loadFocus();
  if (!f) return t('flight.toolsSub');
  return f.done ? flightNo(currentLeg(f).no) : `${flightNo(currentLeg(f).no)} · ${t('flight.left', { t: clock(focusLeft(f, now)) })}`;
}
const PLANE_GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8c.9 0 1.5 1 1.5 2.2v5.1l7.7 4.6v2.1l-7.7-2.4v4.7l2.3 1.8v1.7L12 20.6l-3.8 1v-1.7l2.3-1.8v-4.7l-7.7 2.4v-2.1l7.7-4.6V4c0-1.2.6-2.2 1.5-2.2z"/></svg>';

// The title's line (DESIGN §1: facts only): the subjects and the classes a week.
export function toolsLine() {
  const data = state.applicationData || {};
  const subjects = new Set(Object.values(data.teacherDB || {}).map(v => v?.[0]).filter(Boolean)).size;
  const classes = [1, 2, 3, 4, 5, 6].reduce((n, d) => n + (state.runtimeSchedule?.[d] || []).length, 0);
  if (!classes) return '';
  return L(`${subjects} 個科目 · 每週 ${classes} 節`, `${subjects} subjects · ${classes} classes a week`);
}

// The three ways (the kit's heroWays; an older kit, for its first week: the same as rows).
function ways() {
  const items = [
    { icon: 'pencil', name: t('sync.editTitle'), line: L('自己改每一節', 'Any class'), data: { way: 'edit' }, onTap: () => openPart('editor-fold-schedule') },
    { icon: 'ai', name: L('AI 編輯', 'AI edit'), line: L('一句話改課表', 'In a sentence'), ai: true, data: { way: 'ai' }, onTap: () => openPart('editor-fold-schedule') },
    { icon: 'camera', name: t('tools.photoTitle'), line: L('照片、截圖、PDF', 'Photos or PDF'), ai: true, data: { way: 'photo' }, onTap: () => openTransfer('photo') }
  ];
  return (
    kitUI.heroWays?.(items, { label: L('改課表的方式', 'Ways to change it'), cls: 'cx-ways' }) ||
    el('div', 'q-rowcard', items.map(w => {
      const r = row({ icon: kitUI.tile(w.icon), title: w.name, sub: w.line, onClick: w.onTap });
      r.dataset.way = w.data.way;
      if (w.ai) r.setAttribute('data-ai-tap', '');
      return r;
    }))
  );
}

// Tiles (the kit's tileGrid; an older kit: rows).
const tiles = items =>
  kitUI.tileGrid?.(items, { cls: 'cx-tiles' }) ||
  el('div', 'q-rowcard', items.map(it => {
    const r = row({ icon: kitUI.tile(it.icon, it.color), title: it.name, sub: it.line ?? it.value, onClick: it.onTap });
    Object.entries(it.data || {}).forEach(([k, v]) => (r.dataset[k] = v));
    return r;
  }));

let drawn = '';
function renderTools(again = false) {
  const box = document.getElementById('cx-tools');
  if (!box) return;
  const data = state.applicationData || {};
  const subjects = new Set(Object.values(data.teacherDB || {}).map(v => v?.[0]).filter(Boolean)).size;
  const bells = (data.bellTimes || []).length;
  const breaks = (data.breakTimes || []).length;
  const events = getCountdownEvents().length;
  const sc = schoolOf();
  const key = `${JSON.stringify(state.runtimeSchedule)}|${subjects}|${bells}|${breaks}|${events}|${t('tab.tools')}|${JSON.stringify(data.school || null)}|${new Date().toDateString()}`;
  if (!again && key === drawn && box.childElementCount) return;
  drawn = key;
  document.querySelector('#panel-tools [data-q-nav]')?.setLine?.(toolsLine());
  // (English: a word each, as the Chinese fits its tile; the editor's pages keep their full names.)
  const part = (icon, color, n, title, en, fold) => ({ icon, color, value: String(n), name: L(t(title), en), data: { part: fold.replace('editor-fold-', '') }, onTap: () => openPart(fold) });
  const parts = tiles([
    part('book', '#6366f1', subjects, 'editorTeachers.subjectsAndTeachersFoldLabel', 'Subjects', 'editor-fold-teachers'),
    part('clock', '#f97316', bells, 'editorBackup.sectionBellTimes', 'Periods', 'editor-fold-bells'),
    part('cup', '#0d9488', breaks, 'editorSchedule.specialTimeFoldLabel', 'Breaks', 'editor-fold-breaks'),
    part('flag', '#e5484d', events, 'editorBackup.sectionCountdownEvents', 'Events', 'editor-fold-countdown')
  ]);
  const more = tiles([
    { icon: PLANE_GLYPH, color: '#4f46e5', name: t('flight.title'), line: flightLine(), data: { tool: 'flight' }, onTap: openFlight },
    { icon: 'school', color: '#0e9a3f', name: L('學校公告', 'School news'), line: sc ? `${sc.name}${sc.grade ? ` · ${gradeName(sc.grade)}` : ''}` : L('選你的學校', 'Pick your school'), data: { tool: 'news' }, onTap: () => (sc ? openNewsSheet() : openSchoolPicker()) },
    { icon: 'key', color: '#1881e1', name: t('tools.keyTitle'), line: t('tools.keySub'), data: { tool: 'key' }, onTap: () => openTransfer('key') }
  ]);
  // 專注飛行's tile warms the flights as a finger lands on it.
  more.querySelector('[data-tool="flight"]')?.addEventListener('pointerdown', () => import('./flight.js').then(m => m.warmFlights()), { once: true });
  box.replaceChildren(ways(), section(t('tools.partsSection'), parts), section(L('更多', 'More'), more));
}

// Kept current while it's on screen (a timetable arriving from the pass; a focus flying).
setInterval(() => {
  if (document.body.dataset.tab !== 'tools' || document.hidden) return;
  renderTools();
  const line = document.querySelector('#cx-tools [data-tool="flight"] small');
  if (line) line.textContent = flightLine();
}, 1000);

export { renderTools };
