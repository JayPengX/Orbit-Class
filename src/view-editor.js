// ---- src/view-editor.js ----
// The editor sheet's own look (its logic is editor-*.js): one page per
// part, the timetable first. On it, a day picker shows one day's periods at
// a time, each period by its number and start time beside its class picker,
// then the other parts as four solid tiles with their counts (科目與教師, 節次時間, 特殊時段, 倒數); the AI box sits above.
// Each part's page has a ‹ 課表 back button in the head (editor-core.js
// ensureEditorBackButtons) and its name as a large title.
import * as kitUI from '#kit/ui.mjs';
import { WEEKDAYS_DISPLAY_ORDER } from './constants.js';
import { openEditorFold } from './editor-core.js';
import { button, el, fillGlyphs, fitSelects, glyph } from './ui.js';
import { t } from './strings.js';
import { subjectLook } from './subjects.js';
import { state } from './state.js';

const sheet = document.getElementById('editor-sheet');
const grid = document.getElementById('schedule-grid');
const dayLabel = d => t(`tools.day${d}`);

// Only one page open at a time; the open one stays open.
sheet?.querySelectorAll('details.editor-fold').forEach(det => {
  det.querySelector('.editor-fold-summary')?.addEventListener('click', event => {
    if (sheet.classList.contains('is-layered') && det.classList.contains('active')) event.preventDefault();
  });
  det.addEventListener('toggle', () => {
    if (sheet.classList.contains('is-layered')) {
      if (det.open && !det.classList.contains('active')) openEditorFold(det.id);
      else if (!det.open && det.classList.contains('active')) det.open = true;
      return;
    }
    if (det.open) sheet.querySelectorAll('details.editor-fold').forEach(other => other !== det && (other.open = false));
  });
});

// ---- The timetable page: a day at a time ----
let day = [1, 2, 3, 4, 5, 6].includes(new Date().getDay()) ? new Date().getDay() : 1;
function showDay() {
  grid?.querySelectorAll('.schedule-day-row').forEach(r => r.classList.toggle('is-shown', Number(r.dataset.day) === day));
  fitShown();
}
// Each period's box washed in its class's colour (a free period plain), as 課表's cells:
// by the class's subject (its card's, as being edited; a 單/雙 pair by its first), not its key.
const subjectOfKey = key => {
  if (!key) return '';
  const card = [...document.querySelectorAll('#teacher-list .teacher-card')].find(c => (c.dataset.origKey || '').trim() === key);
  const subject = card ? card.querySelector('.tc-subject')?.value : state.applicationData?.teacherDB?.[key]?.[0];
  return String(subject || key).split(/[／/]/)[0].trim();
};
function tint(selects) {
  for (const sel of selects) {
    const name = subjectOfKey(String(sel.value || '').trim());
    sel.classList.toggle('is-free', !name);
    if (name) sel.style.setProperty('--subject', subjectLook(name).color);
    else sel.style.removeProperty('--subject');
  }
}
// A long subject's name stays whole in its period's box (it shrinks).
const fitShown = () => {
  if (!grid) return;
  const shown = grid.querySelectorAll('.schedule-day-row.is-shown .period-select');
  tint(shown);
  fitSelects(shown);
};
// A subject's colour picked (subject-picker.js): the boxes in it again.
document.addEventListener('cx-subject-looks', () => tint(grid?.querySelectorAll('.period-select') || []));
// Each day's periods by number and start time (the bell rows as they stand).
function numberRows() {
  if (!grid) return;
  const starts = [...document.querySelectorAll('#bell-list .bell-row .bell-start')].map(input => input.value);
  grid.querySelectorAll('.schedule-day-row').forEach(r => {
    const count = r.querySelectorAll('.period-select').length;
    const old = r.querySelector('.ed-nums');
    if (old?.childElementCount === count && old.dataset.starts === starts.join()) return;
    const nums = el('div', 'ed-nums', Array.from({ length: count }, (_, i) => el('span', '', [el('b', '', String(i + 1)), el('small', '', starts[i] || '')])));
    nums.dataset.starts = starts.join();
    nums.setAttribute('aria-hidden', 'true');
    if (old) old.replaceWith(nums);
    else r.insertBefore(nums, r.querySelector('.schedule-periods'));
  });
  showDay();
}
if (grid) {
  new MutationObserver(numberRows).observe(grid, { childList: true });
  grid.addEventListener('change', event => event.target.matches?.('.period-select') && (tint([event.target]), fitSelects([event.target])));
  if (typeof ResizeObserver === 'function') new ResizeObserver(fitShown).observe(grid);
  document.getElementById('bell-list')?.addEventListener('change', numberRows);
  const days = document.getElementById('ed-days');
  if (days) {
    const seg = kitUI.segmented(
      WEEKDAYS_DISPLAY_ORDER.map(d => ({ id: d, label: dayLabel(d) })),
      {
        value: day,
        label: t('editorTeachers.chooseWeekdayAriaLabel'),
        onChange: d => {
          day = d;
          showDay();
        }
      }
    );
    days.replaceChildren(seg);
  }
}

// ---- The other parts: four solid tiles, each its count large (Jay 12-18: the editor was "a ugly
// sheet" of "outdated and bad UI elements"; these were grey rows with pastel icons) ----
const PARTS = [
  ['editor-fold-teachers', 'book', 'indigo', 'editorTeachers.subjectsAndTeachersFoldLabel', '#teacher-list .teacher-card'],
  ['editor-fold-bells', 'clock', 'orange', 'editorBackup.sectionBellTimes', '#bell-list .bell-row'],
  ['editor-fold-breaks', 'cup', 'teal', 'editorSchedule.specialTimeFoldLabel', '#break-list .break-row'],
  ['editor-fold-countdown', 'flag', 'red', 'editorBackup.sectionCountdownEvents', '#countdown-event-list .countdown-event-row']
];
const parts = document.getElementById('ed-parts');
if (parts) {
  const counts = PARTS.map(() => el('b', 'ed-part-n', '0'));
  parts.replaceChildren(
    ...PARTS.map(([id, icon, color, key], i) => {
      const pic = el('span', 'ed-part-ic');
      pic.innerHTML = glyph(icon);
      return button(`ed-part t-${color} q-press`, () => openEditorFold(id), [el('span', 'ed-part-name', t(key)), pic, counts[i]]);
    })
  );
  const recount = () => PARTS.forEach(([, , , , rows], i) => (counts[i].textContent = String(document.querySelectorAll(rows).length)));
  for (const list of ['teacher-list', 'bell-list', 'break-list', 'countdown-event-list']) {
    const node = document.getElementById(list);
    if (node) new MutationObserver(recount).observe(node, { childList: true });
  }
  recount();
}

fillGlyphs();
