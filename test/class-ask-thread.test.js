// 問我的課表 is a chat: a follow-up is asked with this visit's earlier turns
// (the kit's aiThread; Jay 12-07, every AI chat with history like 問法律).
import { describe, it, expect, vi, beforeEach } from 'vitest';

const calls = [];
vi.mock('../src/family-tell.js', () => ({ familyDays: () => ({ '2026-12-07': [{ n: 1, name: '國文', from: '08:10', to: '09:00' }] }) }));
vi.mock('../src/data.js', () => ({ getCountdownEvents: () => [], countdownsNotOver: () => [] }));
vi.mock('#kit/ai.mjs', () => ({
  aiCall: async (feature, input) => (calls.push({ feature, input }), { out: { line: `答${calls.length}`, show: [] } }),
  aiThread: () => {
    const said = [];
    return { history: () => said.slice(-8), add: (q, a) => said.push({ role: 'user', text: q }, { role: 'model', text: a }) };
  }
}));

describe('問我的課表 remembers the chat', () => {
  beforeEach(async () => {
    calls.length = 0;
    (await import('../src/class-ask.js')).forgetThread();
  });
  it('sends the earlier question and answer with a follow-up', async () => {
    const { askTimetable } = await import('../src/class-ask.js');
    await askTimetable('我這學期最多的是哪一科？');
    await askTimetable('那第二多呢？');
    expect(calls).toHaveLength(2);
    expect(calls[0].input.history).toEqual([]);
    expect(calls[1].input.history).toEqual([{ role: 'user', text: '我這學期最多的是哪一科？' }, { role: 'model', text: '答1' }]);
  });
});
