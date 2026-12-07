import { describe, it, expect, beforeEach } from 'vitest';
import * as core from '../src/game/core';
import { takeAction, nextStep, newYear } from '../src/game/turn';
import { PREF } from '../src/data/prefectures';

beforeEach(() => core.newState({ easy: true }));

describe('初期値', () => {
  it('税率・GDP・国債が仕様どおり', () => {
    expect(core.S.taxRate).toBeCloseTo(0.1167);
    expect(core.S.gdp).toBe(600);
    expect(core.S.debt).toBe(1100);
    expect(core.S.alloc).toEqual({ social: 37, public: 6, edu: 5.5, child: 3 });
  });
  it('世代の重みの合計が1', () => {
    const w = core.C.weights;
    expect(w.young + w.work + w.old).toBeCloseTo(1);
  });
  it('支持率は0〜100', () => {
    const a = core.approval(core.S.sat);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(100);
  });
});

describe('毎月の設定', () => {
  it('税率を上げると、税率が上がり成長率が下がる', () => {
    const g0 = core.growthWith(core.S.alloc);
    core.changeTax(0.5);
    expect(core.S.taxRate).toBeGreaterThan(0.1167);
    expect(core.growthWith(core.S.alloc)).toBeLessThan(g0);
  });
  it('重点支援には費用がかかる', () => {
    const f0 = core.fixedAnnual();
    core.changeFocus(13, 1);
    expect(core.fixedAnnual()).toBeGreaterThan(f0);
  });
});

describe('1年を進める', () => {
  it('12か月進めると年末になり、新年度に移れる', () => {
    core.S.screen = 'month';
    for (let m = 0; m < 12; m++) { takeAction('wait'); nextStep(); }
    expect(core.S.screen).toBe('yearend');
    newYear();
    expect(core.S.year).toBe(2);
    for (const k of ['gdp', 'debt', 'potG']) expect(Number.isFinite(core.S[k])).toBe(true);
  });
});

describe('都道府県データ', () => {
  it('47件で、IDが1〜47', () => {
    expect(PREF.map((p) => p.id)).toEqual(Array.from({ length: 47 }, (_, i) => i + 1));
  });
});

import { migrate, SAVE_VERSION } from '../src/game/save';
describe('保存データ', () => {
  it('試作版の保存データ(版なし)を読み込める', () => {
    const old = JSON.parse(JSON.stringify(core.S));
    delete old.saveVersion;
    expect(migrate(old).saveVersion).toBe(SAVE_VERSION);
  });
  it('始まっていないデータは捨てる', () => {
    expect(migrate({ started: false })).toBeNull();
  });
});
