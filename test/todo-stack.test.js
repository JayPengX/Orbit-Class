// One way across the apps (Jay 2026-12-07; Orbit-Core docs/DESIGN.md §12):
// what a sheet opens comes over it and ✕ is back on it. 待辦's whole list
// keeps under a to-do opened from it and is drawn again as it changes.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = readFileSync(resolve(process.cwd(), 'src/todos.js'), 'utf8');

describe('待辦 list and one to-do', () => {
  it('opens a to-do over the list, never closing it', () => {
    expect(src).not.toMatch(/s\.close\(\), openTodoSheet\(/);
    expect(src).toMatch(/onOpen: x => openTodoSheet\(x, \{ onSaved: draw \}\)/);
  });
  it('draws the list again on save, delete and undo', () => {
    const one = src.slice(src.indexOf('export function openTodoSheet('));
    expect(one).toMatch(/saveTodos\(list\);\n {4}s\.close\(\);\n {4}onSaved\(\);/);
    expect(one).toMatch(/onTap: \(\) => \(saveTodos\(\[\.\.\.todos\(\), todo\]\), onSaved\(\)\)/);
  });
});
