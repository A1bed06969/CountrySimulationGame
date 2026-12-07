import { describe, it, expect, beforeEach } from 'vitest';
import * as core from '../src/game/core';
import { STAGE_LIST, unlocked, env, setEnvLevel, space, setSpaceLevel, health, setHealthLevel, boj, setBojAsk, diplo, changeDefense, defenseBudget, stageCost, stagesMonth, stagesNewYear, MILESTONES, BOJ_MEETING_MONTHS } from '../src/game/stages';
import { takeAction, nextStep, newYear } from '../src/game/turn';
import { mulberry32 } from '../src/game/random';
import { migrate, SAVE_VERSION } from '../src/game/save';

beforeEach(() => { core.setRng(mulberry32(4)); core.newState({ easy: true }); core.S.screen = 'month'; });
const toYear = (y: number) => { core.S.year = y; };

describe('段階開放', () => {
  it('2年目から毎年4月に1つずつ、決めた順番で開く', () => {
    expect(STAGE_LIST.map((s) => [s.id, s.year])).toEqual([['env', 2], ['space', 3], ['health', 4], ['boj', 5], ['diplo', 6]]);
    expect(unlocked('env')).toBe(false);
    setEnvLevel(3); expect(env().level).toBe(0); // 開く前は触れない
    toYear(2); expect(unlocked('env')).toBe(true); expect(unlocked('space')).toBe(false);
    const n = stagesNewYear(); expect(n[0]).toContain('環境・SDGs');
  });
  it('開いても、触らなければ費用は0。防衛費は外交が開くまで8兆円', () => {
    toYear(6); expect(stageCost()).toBe(0); expect(defenseBudget()).toBe(8);
    changeDefense(1); expect(defenseBudget()).toBe(9);
    expect(core.fixedAnnual()).toBeCloseTo(18 + 9 + 5);
  });
  it('環境: 目標を上げると費用がかかり、温室効果ガスが減っていく', () => {
    toYear(2); setEnvLevel(3); expect(stageCost()).toBeCloseTo(0.9);
    for (let i = 0; i < 24; i++) stagesMonth([], 1);
    expect(env().co2).toBeLessThan(93);
  });
  it('宇宙: 予算をつけると研究が進み、成果が出る', () => {
    toYear(3); setSpaceLevel(3);
    for (let i = 0; i < 60; i++) stagesMonth([], 1);
    expect(space().done).toBeGreaterThanOrEqual(1);
    expect(space().done).toBeLessThanOrEqual(MILESTONES.length);
  });
  it('医療: 備えがあると感染症の被害(重さ)が小さい', () => {
    toYear(4); setHealthLevel(2);
    let found = false;
    for (let i = 0; i < 600 && !found; i++) { stagesMonth([], 1); if (health().left > 0) found = true; }
    expect(found).toBe(true); expect(health().sev).toBeCloseTo(0.5);
  });
  it('日銀: 物価が高すぎると、政府が緩和を頼んでも金利を上げる', () => {
    toYear(5); setBojAsk('ease'); const b = boj(); b.infl = 4; b.imp = 99;
    core.S.month = BOJ_MEETING_MONTHS[0]; const L: string[] = []; stagesMonth(L, 1);
    expect(b.rate).toBeGreaterThan(0); expect(L.join()).toContain('要望どおりには動きませんでした');
  });
  it('日銀: 物価が低いと金利を下げ、0なら量的緩和', () => {
    toYear(5); const b = boj(); b.infl = 0.5; core.S.month = 1; stagesMonth([], 1);
    expect(b.qe).toBe(true);
  });
  it('外交: 首脳会談の一手で信頼が上がる', () => {
    toYear(6); const t0 = diplo().trust; core.S.year = 6;
    takeAction('summit'); expect(diplo().trust).toBeGreaterThan(t0);
  });
  it('30年回してもNaNにならない', () => {
    for (let i = 0; i < 360; i++) { takeAction('wait'); nextStep(); if (core.S.screen === 'yearend') newYear(); core.S.screen = 'month'; }
    expect(Number.isFinite(core.S.gdp) && Number.isFinite(core.S.debt) && Number.isFinite(boj().infl)).toBe(true);
  });
  it('古い保存データの版を上げる', () => { expect(migrate({ started: true, saveVersion: 7 }).saveVersion).toBe(SAVE_VERSION); });
});
