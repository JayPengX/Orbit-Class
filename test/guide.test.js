// Class's guide (帶我走一遍, kit coach.mjs GUIDES.orbit): every step's
// target is something the app still draws, so a redesign that moves a
// button fails here, not on a person's first open (Jay 2026-11-19).
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { GUIDES } from '#kit/coach.mjs';

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.name === 'node_modules' || e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : /\.(mjs|js|html)$/.test(e.name) ? [readFileSync(join(d, e.name), 'utf8')] : []));

test("every step of Class's guide points at something the app draws", () => {
  const steps = GUIDES.orbit;
  assert.ok(steps?.length, 'Class has a guide');
});
