import { beforeAll, describe, expect, it } from 'vitest';
import { loadApp } from './helpers/loadApp.js';

// 今天 on a wide screen is the kit's board (Jay 12-29: "Dense dashboard"): the
// classes, 待辦 with 學校公告, the countdowns in columns of their own. However
// many columns fit, no section goes missing and none shows twice.
const SECTIONS = ['cx-list-sec', 'cx-todos', 'cx-news', 'cx-countdowns'];

describe("今天's board, drawn by the app", () => {
  let spec;
  beforeAll(async () => {
    await loadApp();
    window.update?.();
    spec = document.querySelector('.cx-today-cols').__qSpec;
  });
  it("keeps the phone's order: the classes, 待辦, 學校公告, 倒數", () => {
    expect(spec.phone.map(x => x.id)).toEqual(SECTIONS);
  });
  it.each(['cols2', 'cols3'])('%s: every section once, the classes a column of their own', cols => {
    expect(spec[cols].flat().map(x => x.id).sort()).toEqual([...SECTIONS].sort());
    expect(spec[cols][0].map(x => x.id)).toEqual(['cx-list-sec']);
  });
});
