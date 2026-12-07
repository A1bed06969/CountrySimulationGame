import { describe, it, expect, beforeEach } from 'vitest';
import * as core from '../src/game/core';
import { planEvent, preparing, gameEvents, eventCost, eventGrowth, prefEventBonus, startProject, cancelProject, projectState, projectCost, projectGrowth, projectBonus, prefProjectBonus, canStartProject, MAX_PREP } from '../src/game/plans';
import { activeTrends, trendDef } from '../src/game/trends';
import { devOf } from '../src/game/industry';
import { takeAction, nextStep, newYear } from '../src/game/turn';
import { mulberry32 } from '../src/game/random';
import { migrate, SAVE_VERSION } from '../src/game/save';

beforeEach(() => { core.setRng(mulberry32(3)); core.newState({ easy: true }); core.S.screen = 'month'; });
const months = (n: number) => { for (let i = 0; i < n; i++) { takeAction('wait'); nextStep(); if (core.S.screen === 'yearend') newYear(); core.S.screen = 'month'; } };

describe('イベント制作', () => {
  it('準備期間が足りない・数が多すぎると決められない', () => {
    expect(typeof planEvent({ type: 'expo', name: '', prefId: 27, scale: 'l', lead: 6 })).toBe('string');
    for (let i = 0; i < MAX_PREP; i++) expect(typeof planEvent({ type: 'music', name: '', prefId: 1, scale: 's', lead: 3 })).toBe('object');
    expect(typeof planEvent({ type: 'music', name: '', prefId: 1, scale: 's', lead: 3 })).toBe('string');
  });
  it('準備中は費用がかかり、開催の月に効果とブームが出る', () => {
    const f0 = core.fixedAnnual(), d0 = devOf('tour');
    const e = planEvent({ type: 'sports', name: 'テスト大会', prefId: 13, scale: 'm', lead: 6 });
    expect(typeof e).toBe('object');
    expect(core.fixedAnnual()).toBeCloseTo(f0 + 0.5 / 6 * 12);
    months(5); expect(preparing().length).toBe(1); expect(eventGrowth()).toBe(0);
    months(1);
    expect(preparing().length).toBe(0); expect(gameEvents()[0].held).toBeTruthy();
    expect(eventCost()).toBe(0); expect(eventGrowth()).toBeCloseTo(0.1);
    expect(devOf('tour')).toBeGreaterThan(d0 + 3);
    expect(prefEventBonus(13)).toBeGreaterThan(5);
    expect(activeTrends().some((a) => a.made && trendDef(a.id).name === 'スポーツ観戦')).toBe(true);
    expect(core.S.history.some((h: string) => h.includes('テスト大会'))).toBe(true);
    months(8); expect(eventGrowth()).toBe(0); expect(prefEventBonus(13)).toBeLessThan(3);
  });
});

describe('国家プロジェクト', () => {
  it('毎年予算がかかり、年数がたつと完成して効果がずっと続く', () => {
    expect(startProject('pj-kids')).toBeNull();
    expect(projectCost()).toBeCloseTo(0.2);
    months(35); expect(projectState('pj-kids').done).toBeFalsy();
    months(1); expect(projectState('pj-kids').done).toBeTruthy();
    expect(projectCost()).toBe(0); expect(projectGrowth()).toBeCloseTo(0.01); expect(projectBonus()).toBeCloseTo(0.5);
    expect(activeTrends().some((a) => trendDef(a.id).name === '親子で科学')).toBe(true);
    expect(canStartProject('pj-kids')).toBe('もう完成しています。');
  });
  it('場所が要る計画は県を選ぶ。完成すると場所の県が上がる。中止すると費用は止まる', () => {
    expect(startProject('pj-shinkansen')).toBe('場所(県)を選んでください。');
    expect(startProject('pj-shinkansen', 32)).toBeNull();
    months(12); cancelProject('pj-shinkansen'); expect(projectCost()).toBe(0); expect(prefProjectBonus(32)).toBe(0);
    expect(startProject('pj-space', 46)).toContain('7年目');
    expect(startProject('pj-research', 8)).toBeNull(); months(48);
    expect(prefProjectBonus(8)).toBe(2);
  });
  it('古い保存データに events と projects を足す', () => {
    const s = migrate({ started: true, saveVersion: 5 });
    expect(s.saveVersion).toBe(SAVE_VERSION); expect(s.events).toEqual([]); expect(s.projects).toEqual({});
  });
});
