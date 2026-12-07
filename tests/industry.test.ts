import { describe, it, expect, beforeEach } from 'vitest';
import * as core from '../src/game/core';
import { INDUSTRIES, JOBS, PREF_INDUSTRY, changeIndFocus, devOf, industryCost, industryGrowth, unlockedJobs, isUnlocked, prefIndustryBonus } from '../src/game/industry';
import { mulberry32 } from '../src/game/random';
import { takeAction, nextStep, newYear } from '../src/game/turn';

beforeEach(() => { core.setRng(mulberry32(7)); core.newState({ easy: true }); core.S.screen = 'month'; });
const months = (n: number) => { for (let i = 0; i < n; i++) { takeAction('wait'); nextStep(); if (core.S.screen === 'yearend') newYear(); core.S.screen = 'month'; } };

describe('産業と職業', () => {
  it('成長の重みの合計はおよそ1、職業はすべて既存の産業に属する', () => {
    expect(INDUSTRIES.reduce((a, i) => a + i.growthWeight, 0)).toBeCloseTo(1, 2);
    for (const j of JOBS) expect(INDUSTRIES.some((i) => i.id === j.industry)).toBe(true);
    expect(PREF_INDUSTRY.length).toBe(47);
  });
  it('支援しなければ、成長の上乗せも費用も0(試作版と同じ)', () => {
    expect(industryGrowth()).toBe(0);
    expect(industryCost()).toBe(0);
    expect(prefIndustryBonus(13)).toBe(0);
  });
  it('支援すると発展度が上がり、成長率と費用が増え、職業が生まれる', () => {
    const n0 = unlockedJobs().length;
    changeIndFocus('maker', 3);
    expect(industryCost()).toBeCloseTo(0.75);
    months(12);
    expect(devOf('maker')).toBeGreaterThan(60);
    expect(industryGrowth()).toBeGreaterThan(0);
    expect(unlockedJobs().length).toBeGreaterThan(n0);
  });
  it('先端産業は年数がたつまで支援できない', () => {
    const semi = INDUSTRIES.find((i) => i.id === 'semi')!;
    expect(isUnlocked(semi)).toBe(false);
    changeIndFocus('semi', 1);
    expect(industryCost()).toBe(0);
  });
  it('支援をやめると、発展度はゆっくり基準に戻る', () => {
    changeIndFocus('agri', 3); months(6);
    const d = devOf('agri'); changeIndFocus('agri', -3); months(6);
    expect(devOf('agri')).toBeLessThan(d);
    expect(devOf('agri')).toBeGreaterThanOrEqual(50);
  });
});
