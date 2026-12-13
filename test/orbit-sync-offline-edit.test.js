import { beforeAll, describe, expect, it, vi } from 'vitest';
import { passSession, orbitKit, fingerprint } from './helpers/passSession.js';
import { loadApp } from './helpers/loadApp.js';
import { seedLocalStorage } from './helpers/fixtureData.js';
import { buildFixtureData } from './helpers/fixtureData.js';

const calls = [];
const session = passSession(calls);
vi.mock('#kit/orbit.mjs', () => orbitKit(session));

// An edit made with no connection, the app closed before it went up: the
// next opening finds it waiting on the device (orbit-class.sync.pending,
// with the fingerprint of the pass's copy it was made on).
const withTeacher = name => {
  const d = buildFixtureData();
  d.teacherDB.A = ['數學', name, ''];
  return d;
};
let sync;
let backup;
const writes = () => calls.filter(c => c[0] === 'write' && typeof c[1].payload === 'string');
beforeAll(async () => {
  backup = await import('../src/editor-backup.js');
  session.payload = await backup.encodeTransferData(withTeacher('雲端版'));
  seedLocalStorage({ teacherDB: withTeacher('離線的修改').teacherDB });
  localStorage.setItem('orbit-class.sync.pending', fingerprint(session.payload));
  await loadApp();
  sync = await import('../src/sync.js');
  await sync.whenReady();
});

describe('an edit made offline, on the pass’s copy as it still is', () => {
  it('goes up at the next opening, not overwritten by the older copy', async () => {
    const { state } = await import('../src/state.js');
    await vi.waitFor(() => expect(writes().length).toBe(1));
    expect((await backup.decodeTransferData(session.payload)).teacherDB.A[1]).toBe('離線的修改');
    expect(state.applicationData.teacherDB.A[1]).toBe('離線的修改');
    expect(localStorage.getItem('orbit-class.sync.pending')).toBe(null);
  });
});
