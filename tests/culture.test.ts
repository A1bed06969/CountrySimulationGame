import { describe, it, expect, beforeAll } from 'vitest';
import * as core from '../src/game/core';
import { CRAFTS, SPECIALTIES, EVENTS, craftsOf, eventsInMonth, nextEvent, inSeason } from '../src/game/culture';
import { prefTopics, monthFests } from '../src/game/topics';
import { PREF } from '../src/data/prefectures';

beforeAll(() => core.newState({ easy: true }));

describe('県の文化データ', () => {
  it('国指定の伝統的工芸品は244品目(2025年10月時点)', () => {
    expect(new Set(CRAFTS.map((c) => c.name)).size).toBe(244);
  });
  it('すべての県に伝統的工芸品が1つ以上ある', () => {
    for (const p of PREF) expect(craftsOf(p.id).length).toBeGreaterThan(0);
  });
  it('GI(地理的表示)の産品は確認済み', () => {
    const gi = SPECIALTIES.filter((s) => s.gi);
    expect(gi.length).toBeGreaterThan(150);
    expect(gi.every((s) => s.status === 'verified' && s.source.url)).toBe(true);
  });
  it('行事の月は1〜12', () => {
    for (const e of EVENTS) for (const m of e.months) expect(m >= 1 && m <= 12).toBe(true);
  });
  it('旬の判定は年をまたいでも正しい', () => {
    expect(inSeason(1, 11, 2)).toBe(true);
    expect(inSeason(6, 11, 2)).toBe(false);
  });
  it('次の行事は今月より後の月', () => {
    const nx = nextEvent(26, 7)!; // 京都: 7月の祇園祭の次
    expect(nx.month).not.toBe(7);
  });
});

describe('毎月のトピック', () => {
  it('全県・全月で、イベント・経済・文化の3つがそろい、壊れた文字がない', () => {
    for (let m = 1; m <= 12; m++)
      for (const p of PREF) {
        const t = prefTopics(p, m);
        expect(t.map((x) => x.k)).toEqual(['イベント', '経済', '文化']);
        for (const x of t) expect(x.t).not.toMatch(/undefined|NaN|null/);
      }
  });
  it('7月の全国トピックに祇園祭が入る', () => {
    expect(monthFests(7).some((f) => f.e.includes('祇園'))).toBe(true);
    expect(eventsInMonth(7).length).toBeGreaterThan(5);
  });
});
