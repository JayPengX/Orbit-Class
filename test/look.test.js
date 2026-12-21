import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Orbit's own look is the app's only look (docs/DESIGN.md §11), in css/styles.css.
const read = f => readFileSync(resolve(process.cwd(), f), 'utf8');
describe('the look, always on', () => {
  it('the card is never filled with the subject\'s colour: graphite, the class a band', () => {
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/#cx-hero \{[^}]*background: var\(--nv-card\)/);
    expect(read('css/styles.css')).not.toMatch(/\.cx-hero\b/);
  });
  // Jay: no cut-off text at 320. The top line (打掃時間 · 接著第 2 節 beside
  // 09:10–10:00) keeps its time whole: the words give way, the time never.
  it('the top line\'s time never shrinks', () => {
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.nv-span \{[^}]*flex: none/);
    expect(css).toMatch(/\.nv-kicker \{[^}]*min-width: 0/);
  });
  // Jay 2026-11-05 ("Text wrap"): a long class name on the card wraps, never "…".
  it('the card\'s class name wraps, never cut off', () => {
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = css.match(/\.q-band\.nv-band \.q-band-text b \{[^}]*\}/)?.[0] || '';
    expect(rule).toMatch(/white-space: normal/);
    expect(rule).toMatch(/text-overflow: clip/);
  });
});
