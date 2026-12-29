import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Orbit's own look is the app's only look (docs/DESIGN.md §11), in css/styles.css.
const read = f => readFileSync(resolve(process.cwd(), f), 'utf8');
describe('the look, always on', () => {
  // Jay 2026-11-05 ("Text wrap"): a long class name on the card wraps, never "…".
  it('the card\'s class name wraps, never cut off', () => {
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = css.match(/\.nv-name \{[^}]*\}/)?.[0] || '';
    expect(rule).toMatch(/white-space: normal/);
    expect(rule).toMatch(/text-overflow: clip/);
  });
});
