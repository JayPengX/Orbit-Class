// 學校公告 as a notice (Jay 12-08): the app books one watch of its school with the
// Worker (Orbit-Core class-news.js newsCheck), told only what's new since the
// newest the phone already has; the same hour and day each open, so an open sends
// nothing new unless the list did; no school, no watch.
import { describe, expect, it } from 'vitest';
import { newsWatch } from '../src/school-news.js';

const sc = { name: '國立新竹高級中學', url: 'https://www.hchs.hc.edu.tw/', grade: '2' };
const news = { site: sc.url, items: [{ id: 'a', got: 1000 }, { id: 'b', got: 5000 }, { id: 'c' }] };

describe('newsWatch', () => {
  it('watches the school from the newest one the phone has, for its grade', () => {
    const w = newsWatch(sc, news, Date.parse('2026-12-08T02:10:00Z'));
    expect(w.check).toEqual({ news: { site: sc.url, grade: '2', since: 5000, name: '國立新竹高級中學' } });
    expect(w.kind).toBe('news');
    expect(w.hash).toBe('news');
  });
  it('is the same list across opens within the hour', () => {
    expect(newsWatch(sc, news, Date.parse('2026-12-08T02:10:00Z'))).toEqual(newsWatch(sc, news, Date.parse('2026-12-08T02:50:00Z')));
  });
  it('from now on when the phone has none of this school’s, nothing without a school', () => {
    expect(newsWatch(sc, { site: 'https://other.edu.tw/', items: [{ got: 9e12 }] }).check.news.since).toBe(0);
    expect(newsWatch(null, news)).toBe(null);
  });
});
