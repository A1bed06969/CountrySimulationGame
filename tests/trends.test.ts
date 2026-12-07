import { describe, it, expect, beforeEach } from 'vitest';
import * as core from '../src/game/core';
import { STAGES, TRENDS, activeTrends, newsList, trendMultiplier, boostTrend, topTrend } from '../src/game/trends';
import { takeAction, nextStep, newYear } from '../src/game/turn';
import { changeIndFocus, devOf } from '../src/game/industry';
import { mulberry32 } from '../src/game/random';
import { migrate, SAVE_VERSION } from '../src/game/save';

beforeEach(() => { core.setRng(mulberry32(5)); core.newState({ easy: true }); core.S.screen = 'month'; });
const months = (n: number, act = 'wait') => { for (let i = 0; i < n; i++) { takeAction(act); nextStep(); if (core.S.screen === 'yearend') newYear(); core.S.screen = 'month'; } };

describe('ニュースとトレンド', () => {
  it('流れは 発生→拡大→ピーク→成熟→衰退 の5段階', () => {
    expect(STAGES.map((s) => s.name)).toEqual(['発生', '拡大', 'ピーク', '成熟', '衰退']);
    expect(TRENDS.length).toBeGreaterThanOrEqual(12);
  });
  it('月が進むとニュースが届き、流行が生まれて段階が進み、やがて消える', () => {
    const seen = new Set<string>(); const stages = new Set<number>();
    for (let i = 0; i < 60; i++) { months(1); activeTrends().forEach((a) => { seen.add(a.id); stages.add(a.stage); }); expect(activeTrends().length).toBeLessThanOrEqual(3); }
    expect(newsList().length).toBeGreaterThan(20);
    expect(seen.size).toBeGreaterThan(2);
    expect([...stages].sort()).toEqual([0, 1, 2, 3, 4]);
  });
  it('流行が来ている産業を支援すると、発展が速くなる', () => {
    activeTrends().push({ id: 'tr-sauna', stage: 2, left: 3, startT: 0 });
    expect(trendMultiplier('tour')).toBeCloseTo(1.5);
    expect(trendMultiplier('agri')).toBe(1);
    changeIndFocus('tour', 1); months(1);
    expect(devOf('tour')).toBeGreaterThan(50.85);
  });
  it('一手「流行を後押しする」でピークがのびる', () => {
    activeTrends().push({ id: 'tr-camp', stage: 1, left: 1, startT: 0 });
    const L: string[] = []; expect(boostTrend(L)).toBe(true);
    expect(topTrend()!.stage).toBe(2); expect(L[0]).toContain('ソロキャンプ');
  });
  it('古い保存データに trends と news を足す', () => {
    const s = migrate({ started: true, saveVersion: 4 });
    expect(s.saveVersion).toBe(SAVE_VERSION); expect(s.trends).toEqual([]); expect(s.news).toEqual([]);
  });
});
