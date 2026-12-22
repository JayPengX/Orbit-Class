import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadApp } from './helpers/loadApp.js';
import { state } from '../src/state.js';
import { buildSchedule, dateOfDay, dateOfDayInWeek, getWeekType } from '../src/schedule.js';
import { dateKey } from '../src/dates.js';
import { normalizeSettingsData } from '../src/editor-backup.js';
import { renderTools } from '../src/tools.js';

// Where everything sits: 課表 (the day in either of its weeks, and 調課),
// 工具 (the timetable, AI, 分享), the transfer sheet opened for one thing.
const fixture = () =>
  normalizeSettingsData({
    teacherDB: { A: ['數學', '王老師', '101'], B: ['國文/公民', '李老師/陳老師', '102'] },
    teacherOrder: ['A', 'B'],
    locationDB: {},
    weeklySchedule: { 1: ['A', 'B'], 2: ['B', 'A'], 3: ['A', 'B'], 4: ['B', 'A'], 5: ['A', 'B'] },
    bellTimes: [
      ['08:00', '08:50'],
      ['09:10', '10:00']
    ],
    breakTimes: [],
    countdownEvents: [],
    reverseWeek: false,
    styleSlots: []
  });

beforeAll(async () => {
  await loadApp();
});
beforeEach(() => {
  state.applicationData = { ...fixture(), classSwaps: [] };
  buildSchedule();
});

// 課表's grid, its cells in order (a row per period).
const names = () => [...document.querySelectorAll('#cx-grid .cx-tl-cell:not(.is-empty)')].map(n => n.textContent);

describe('dateOfDayInWeek', () => {
  it('is the coming date, or a week on when that is the other week', () => {
    const now = new Date(2030, 0, 9);
    const coming = dateOfDay(1, now);
    const week = getWeekType(coming);
    const other = week === '單' ? '雙' : '單';
    expect(dateKey(dateOfDayInWeek(1, null, now))).toBe(dateKey(coming));
    expect(dateKey(dateOfDayInWeek(1, week, now))).toBe(dateKey(coming));
    const later = dateOfDayInWeek(1, other, now);
    expect(Math.round((later - coming) / 86400000)).toBe(7);
    expect(getWeekType(later)).toBe(other);
  });

  it('the week after a 53-week year is the other half (2026-12-28 → 2027-01-04)', () => {
    const last = new Date(2026, 11, 28);
    const next = new Date(2027, 0, 4);
    expect(getWeekType(next)).not.toBe(getWeekType(last));
    // 課表's switch a week on from the year's last Monday lands on the other week.
    const other = getWeekType(last) === '單' ? '雙' : '單';
    expect(dateKey(dateOfDayInWeek(1, other, last))).toBe('2027-01-04');
    // This year's weeks keep their halves: 2026-10-19 is ISO week 43, odd.
    expect(getWeekType(new Date(2026, 9, 19))).toBe('單');
  });
});

describe('課表', () => {
  // Fixed dates with no holiday in either week (the real date's next weeks
  // can hold one: 光復節's 補假 on 2026-10-26 showed no classes).
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2030, 0, 9, 12));
  });
  afterEach(() => vi.useRealTimers());
  it('shows the week in either of its halves, the other a tap away', () => {
    document.body.dataset.tab = 'week';
    state.viewDay = 1;
    state.viewWeek = null;
    window.update();
    // The switch says when (這週 / 下週); which week it is, 單 or 雙, and its days, the title's line.
    const seg = () => [...document.querySelectorAll('#cx-week-switch button')];
    const line = () => document.querySelector('#panel-week .q-nav-line')?.textContent;
    expect(seg().map(b => b.textContent)).toEqual(['這週', '下週']);
    expect(line()).toMatch(/^[單雙]週 · 1\/7–1\/11$/);
    const first = names().join(',');
    const firstLine = line();
    expect(first).toMatch(/國文|公民/);
    seg().find(b => b.getAttribute('aria-selected') === 'false').click();
    expect(state.viewWeek).not.toBeNull();
    const second = names().join(',');
    expect(second).not.toBe(first);
    expect(second).toMatch(/國文|公民/);
    expect(line()).toMatch(/^[單雙]週 · 1\/14–1\/18$/);
    expect(line().slice(0, 2)).not.toBe(firstLine.slice(0, 2));
    // 調課 is here, not on 工具.
    expect(document.querySelector('#cx-swaps .cx-way.is-swap')).not.toBeNull();
  });
});

describe('工具', () => {
  it('is its three ways in on one card, the timetable\'s parts with their counts, then 更多', () => {
    document.body.dataset.tab = 'tools';
    renderTools();
    expect([...document.querySelectorAll('#cx-tools .q-way')].map(w => w.dataset.way)).toEqual(['edit', 'ai', 'photo']);
    const heads = [...document.querySelectorAll('#cx-tools .q-section-head h2')].map(h => h.textContent);
    expect(heads).toEqual(['課表', '更多']);
    expect([...document.querySelectorAll('#cx-tools [data-part]')].map(p => p.dataset.part)).toEqual(['teachers', 'bells', 'breaks', 'countdown']);
    expect(document.querySelector('#cx-tools [data-part="bells"] .q-tcard-v')?.textContent).toMatch(/^\d+$/);
    expect([...document.querySelectorAll('#cx-tools [data-tool]')].map(p => p.dataset.tool)).toEqual(['flight', 'news', 'key']);
    // The week is 課表's alone; 調課 too.
    expect(document.querySelector('#cx-tools .cx-tl-cell')).toBeNull();
    expect(document.querySelector('#cx-tools .cx-way.is-swap')).toBeNull();
  });

  it('拍照匯入 opens the transfer sheet on AI 匯入 alone, 分享金鑰 on the key alone', () => {
    document.body.dataset.tab = 'tools';
    renderTools();
    const sheet = document.getElementById('transfer-sheet');
    document.querySelector('#cx-tools [data-way="photo"]').click();
    expect(sheet.dataset.focus).toBe('photo');
    expect(sheet.querySelector('.editor-title').textContent).toBe('拍照匯入');
    window.closeTransferSheet?.(true);
    document.querySelector('#cx-tools [data-tool="key"]').click();
    expect(sheet.dataset.focus).toBe('key');
    expect(sheet.querySelector('.editor-title').textContent).toBe('分享金鑰');
    expect(document.activeElement?.id).not.toBe('orbit-key');
    window.closeTransferSheet?.(true);
  });

  it('AI 課表編輯 opens the editor on the week, the AI box above it', () => {
    document.body.dataset.tab = 'tools';
    renderTools();
    document.querySelector('#cx-tools [data-way="ai"]').click();
    expect(document.getElementById('editor-fold-schedule').classList.contains('active')).toBe(true);
    expect(document.querySelector('#editor-fold-schedule #nl-edit-input')).not.toBeNull();
    expect(document.querySelector('#editor-fold-schedule #schedule-grid')).not.toBeNull();
    window.closeEditor?.(true);
  });
});
