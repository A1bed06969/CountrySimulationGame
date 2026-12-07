import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// 試作版(prototype/tools/sim.js)を同じシードで回した結果と、新しいコードの結果が一字一句同じかを確かめる。
// 数値バランスを意図して変えたときは、npm run sim の結果を確認してから fixtures を更新する。
const out = execFileSync('npx', ['tsx', 'tools/sim.ts'], { encoding: 'utf8' });
const summary = (label: string) => {
  const line = out.split('\n').find((l) => l.startsWith('=== ' + label))!;
  return { gov: Number(/gov=(\d+)/.exec(line)![1]), minAp: Number(/minAp=(\d+)/.exec(line)![1]), maxRatio: Number(/maxRatio=(\d+)/.exec(line)![1]) };
};

describe('30年シミュレーション', () => {
  it('試作版と同じ結果になる', () => {
    expect(out).toBe(readFileSync('tests/fixtures/sim-prototype.txt', 'utf8'));
  });
  it('NaNや無限大が出ない', () => {
    expect(out).not.toMatch(/NaN|Infinity/);
  });
  it('放置すると借金比率が大きくなる', () => {
    expect(summary('放置 ふつう').maxRatio).toBeGreaterThan(400);
  });
  it('教育と子育てへの投資が、最も支持率を保つ', () => {
    const edu = summary('教育・子育て厚め');
    for (const l of ['放置 ふつう', 'ヒント通り ふつう', '全部削る']) {
      expect(edu.minAp).toBeGreaterThanOrEqual(summary(l).minAp);
      expect(edu.gov).toBeLessThan(summary(l).gov);
    }
  });
});
