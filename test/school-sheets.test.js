import { beforeAll, describe, expect, it } from 'vitest';
import { loadApp } from './helpers/loadApp.js';

// 學校公告 and its school picker are sheets like the rest of the family (Jay 12-11, "low quality and
// legacy"): a row to change the school, never a lone accent-coloured link; each tab's count a quieter
// number; the picker's heads the sheet's small grey ones and its line under the title, never a page's
// big section heads and a body-sized sentence.
let news;
let kit;
let state;
beforeAll(async () => {
  if (!HTMLDialogElement.prototype.showModal)
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '');
    };
  if (!HTMLDialogElement.prototype.close)
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open');
    };
  await loadApp();
  news = await import('../src/school-news.js');
  kit = await import('#kit/orbit.mjs');
  ({ state } = await import('../src/state.js'));
  globalThis.fetch = async () => ({ ok: true, json: async () => [] });
});
const open = () => [...document.querySelectorAll('dialog[open]')].at(-1);

describe('學校公告 and its school picker', () => {
  it('the list: a row to change the school, each tab its name and a quieter count', async () => {
    const url = 'https://www.example.edu.tw/';
    state.applicationData.school = { name: '範例高中', url, grade: '3' };
    kit.writeJson('class.news.v1', { site: url, got: Date.now(), items: [{ title: '第三次定期考試範圍', date: '2026-12-09', url: `${url}1` }] });
    await news.openNewsSheet();
    const s = open();
    expect(s.querySelector('.q-btn.plain')).toBe(null);
    expect(s.querySelector('.cx-news-school .q-ritem').textContent).toBe('換學校或年級');
    const tab = s.querySelector('.cx-news-tabs .q-chip');
    expect([tab.firstChild.textContent, tab.querySelector('small').textContent]).toEqual(['全部', '1']);
    s.remove();
  });
  it('the picker: the sheet’s own heads and its line under the title', async () => {
    await news.openSchoolPicker();
    const s = open();
    expect(s.querySelector('.q-section-head')).toBe(null);
    expect([...s.querySelectorAll('h3.q-sheet-h')].map(h => h.textContent)).toEqual(['學校', '年級']);
    expect(s.querySelector('.q-sheet-head .q-sheet-sub').textContent).toBe('只列跟你年級有關的公告');
    s.remove();
  });
});
