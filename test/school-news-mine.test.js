// 跟你有關 (Jay 12-03): the student's own 選課 in, other universities' events out (real titles, 12-07).
import { describe, expect, it } from 'vitest';
import { forMe, isRelay } from '../src/school-news.js';

describe('school news for this student', () => {
  it('keeps the grade’s course picking even when the AI called it a sign-up', () => {
    expect(forMe({ title: '115-1彈性學習C時段選課通知《選課班級：101-119》', who: ['some'] }, '1')).toBe(true);
    expect(forMe({ title: '115-1彈性學習C時段選課通知《選課班級：101-119》', who: ['some'] }, '2')).toBe(false);
    expect(forMe({ title: '【公告】115-2高三自主學習開始申請 (至12/28 中午12:30截止)', who: ['some'] }, '3')).toBe(true);
    expect(forMe({ title: '115學年度第2學期多元選修選課公告', who: ['some'] }, '2')).toBe(true);
  });
  it('leaves out one university’s own talk, camp or admission', () => {
    expect(forMe({ title: '南華大學116學年度特殊選才學系探索線上說明會', who: ['3'] }, '3')).toBe(false);
    expect(forMe({ title: '國立臺灣師範大學營養科學學士學位學程學會辦理「2027臺師大營養營」', who: ['all'] }, '2')).toBe(false);
    expect(forMe({ title: '中信學校財團法人中信金融管理學院116學年度大學部「繁星推薦」及「申請入學」招生資訊', who: ['3'] }, '3')).toBe(false);
    expect(forMe({ title: '成功大學社會科學院謹訂115年12月19日辦理「領導與行動－高中生學習成果發表」', who: ['3'] }, '3')).toBe(false);
  });
  it('keeps the national ones and a 附中’s own', () => {
    expect(forMe({ title: '116學年度大學繁星推薦簡章', who: ['3'] }, '3')).toBe(true);
    expect(forMe({ title: '繁星、個申校系分則與各項升大學資訊', who: ['3'] }, '3')).toBe(true);
    expect(forMe({ title: '請至大學入學考試中心網站完成學測報名', who: ['3'] }, '3')).toBe(true);
    expect(forMe({ title: '國立臺灣師範大學附屬高級中學115學年度第2學期選課說明', who: ['all'] }, '1')).toBe(true);
  });
  it('takes 【轉】 for passed on', () => {
    expect(isRelay({ title: '【轉】教育部國民及學前教育署第9屆青少年諮詢會青少年代表遴選簡章' })).toBe(true);
    expect(isRelay({ title: '轉知：義守大學－大學探索之旅體驗營' })).toBe(true);
    expect(isRelay({ title: '115學年度第2學期轉學考簡章' })).toBe(false);
  });
});
