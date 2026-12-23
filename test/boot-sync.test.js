// The Pass turning live as Class opens is that same opening: its copy is
// merged by the opening (startFromPass), never read a second time by the
// 'active' check. Each opening read the account twice, 11-18
// (tools/speed.mjs class: 4 Pass calls → 2 on a first opening).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const sync = readFileSync(resolve(process.cwd(), 'src/sync.js'), 'utf8');

describe('opening', () => {
  it("doesn't read the Pass again while the opening merges it", () => {
    expect(sync).toMatch(/const checkDue = \(\) => !bootMerging && /);
    expect(sync).toMatch(/q\.on\('active', live => \(live \? checkDue\(\) && syncTick\(\)/);
    expect(sync).toMatch(/finally \{\s*bootMerging = false;/);
  });
  // Orbit shows a frame it just opened while (or a moment after) the opening
  // reads the Pass: no second read then (12-23, tools/speed.mjs --orbit
  // class: every opening's GET ?inbox=1 after its refresh). Paused by another
  // device or tab, turning live again still reads at once.
  it('counts the opening read as a check, and reads again once paused', () => {
    expect(sync).toMatch(/bootMerging = false;[\s\S]{0,240}lastCheck = Date\.now\(\);\s*\}/);
    expect(sync).toMatch(/: \(lastCheck = 0\)\)\);/);
    expect(sync).toMatch(/'visible' && started && checkDue\(\) && syncTick\(\)/);
    expect(sync).toMatch(/\(\) => started && checkDue\(\) && syncTick\(\),/);
  });
});
