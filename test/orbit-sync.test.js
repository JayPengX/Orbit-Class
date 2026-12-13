import { beforeAll, describe, expect, it, vi } from 'vitest';
import { passSession, orbitKit } from './helpers/passSession.js';
import { loadApp } from './helpers/loadApp.js';
import { seedLocalStorage } from './helpers/fixtureData.js';

const calls = [];
const session = passSession(calls);
vi.mock('#kit/orbit.mjs', () => orbitKit(session));

let sync;
beforeAll(async () => {
  seedLocalStorage();
  await loadApp();
  sync = await import('../src/sync.js');
  await sync.whenReady();
});

describe('Orbit Class on the Orbit Pass', () => {
  it('never merges another pass in', () => {
    expect(calls.some(c => c[0] === 'merge')).toBe(false);
  });

  it('uploads the schedule on this device when the pass has none', () => {
    expect(calls.some(c => c[0] === 'write' && typeof c[1].payload === 'string')).toBe(true);
    expect(sync.isSyncConfigured()).toBe(true);
  });

  it('makes a share key and shows it', async () => {
    document.querySelector('#orbit-box .tr-card .tr-go').click();
    await vi.waitFor(() =>
      expect(document.querySelector('#orbit-box .sync-active-code')?.textContent).toBe('KEY23456')
    );
  });

  it('a share key copies that schedule as this pass’s own; typing survives a refresh', async () => {
    const input = document.getElementById('orbit-key');
    input.value = 'KEY2';
    sync.renderSyncPanel();
    expect(document.getElementById('orbit-key').value).toBe('KEY2');
    document.getElementById('orbit-key').value = 'KEY23456';
    document.querySelector('#orbit-box #orbit-key ~ .tr-go').click();
    await vi.waitFor(() =>
      expect(calls.some(c => c[0] === 'op' && c[1] === 'share-redeem')).toBe(true)
    );
    // The copied schedule applied (the key box empties): the redeem has
    // finished, so nothing of it runs on after this file's page is gone.
    await vi.waitFor(() => expect(document.getElementById('orbit-key').value).toBe(''), {
      timeout: 5000
    });
    // The timetable it replaced is kept on the device.
    expect(JSON.parse(localStorage.getItem('orbitSetAside') || '[]').length).toBeGreaterThan(0);
  });

  it('AI requests carry the session token', async () => {
    expect(await sync.sessionUrl('https://w.example/gemini')).toBe(
      'https://w.example/gemini?qt=TOKEN'
    );
  });
});
