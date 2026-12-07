import { describe, it, expect, beforeEach } from 'vitest';
import * as core from '../src/game/core';
import { setDetail, isDetail, maxLevel, changeLocalTotal, setLocalPolicy, localTotal, prefLocalBonus, localSatBonus, localGrowth, isStandardLocal } from '../src/game/detail';
import { changeIndFocus, indFocusOf } from '../src/game/industry';
import { mulberry32 } from '../src/game/random';
import { migrate, SAVE_VERSION } from '../src/game/save';

beforeEach(() => { core.setRng(mulberry32(9)); core.newState({ easy: true }); core.S.screen = 'month'; });

describe('詳細モード', () => {
  it('かんたんでは3段階、詳細では10段階まで支援できる', () => {
    for (let i = 0; i < 12; i++) { core.changeFocus(13, 1); changeIndFocus('agri', 1); }
    expect(core.focusOf()[13]).toBe(3); expect(indFocusOf('agri')).toBe(3);
    setDetail(true); expect(maxLevel()).toBe(10);
    for (let i = 0; i < 12; i++) { core.changeFocus(13, 1); changeIndFocus('agri', 1); }
    expect(core.focusOf()[13]).toBe(10); expect(indFocusOf('agri')).toBe(10);
    expect(core.fixedAnnual()).toBeCloseTo(18 + 8 + 5 + 10 * 0.25 * 2);
  });
  it('かんたんに戻すと3段階を超えた支援は3に、交付税は標準に戻る', () => {
    setDetail(true); for (let i = 0; i < 6; i++) core.changeFocus(1, 1); changeLocalTotal(1); setLocalPolicy('growth');
    const notes = setDetail(false);
    expect(isDetail()).toBe(false); expect(core.focusOf()[1]).toBe(3); expect(isStandardLocal()).toBe(true);
    expect(notes).toContain('focus'); expect(notes).toContain('local');
  });
  it('かんたんでは交付税を変えられない。標準なら効果は0', () => {
    changeLocalTotal(2); setLocalPolicy('pop');
    expect(localTotal()).toBe(18); expect(prefLocalBonus(13)).toBe(0); expect(localSatBonus()).toBe(0); expect(localGrowth()).toBe(0);
  });
  it('総額は16〜20兆円。増やすと費用と満足度が上がる', () => {
    setDetail(true); const f0 = core.fixedAnnual();
    for (let i = 0; i < 10; i++) changeLocalTotal(0.5);
    expect(localTotal()).toBe(20); expect(core.fixedAnnual()).toBeCloseTo(f0 + 2); expect(localSatBonus()).toBeCloseTo(0.8);
    for (let i = 0; i < 20; i++) changeLocalTotal(-0.5); expect(localTotal()).toBe(16);
  });
  it('成長する都市に厚くすると、東京は上がり地方の県は下がり、成長率が上がる', () => {
    setDetail(true); setLocalPolicy('growth');
    expect(prefLocalBonus(13)).toBeGreaterThan(0); expect(prefLocalBonus(32)).toBeLessThan(0); expect(localGrowth()).toBeCloseTo(0.05);
  });
  it('古い保存データに detail を足す', () => {
    const s = migrate({ started: true, saveVersion: 6 });
    expect(s.saveVersion).toBe(SAVE_VERSION); expect(s.detail).toBe(false);
  });
});
