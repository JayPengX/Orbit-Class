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
  session.payload = await backup.encodeTransferData(withTeacher('另一台裝置的新版'));
  seedLocalStorage({ teacherDB: withTeacher('離線的修改').teacherDB });
  // Made on a copy the pass has since moved on from.
  localStorage.setItem('orbit-class.sync.pending', fingerprint(await backup.encodeTransferData(withTeacher('舊版'))));
  await loadApp();
  sync = await import('../src/sync.js');
  await sync.whenReady();
});

describe('an edit made offline, while another device changed the pass', () => {
  it('the newer copy shows; this one is set aside on the device, never written over it', async () => {
    const { state } = await import('../src/state.js');
    await vi.waitFor(() => expect(state.applicationData.teacherDB.A[1]).toBe('另一台裝置的新版'));
    expect(writes().length).toBe(0);
    expect(JSON.parse(localStorage.getItem('orbitSetAside')).length).toBe(1);
  });
});
