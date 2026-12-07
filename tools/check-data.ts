// データ検査: npm run check:data
// - 都道府県が47件そろい、地図の形がある
// - 事実データ(src/data の配列JSON)に id・出典(source)・状態(status)があり、参照先の県が存在する
// - verified なのに出典のURLがないものはエラー
import { readdirSync, readFileSync } from 'node:fs';
import { PREF } from '../src/data/prefectures';
import { MAP } from '../src/data/map';

const errors: string[] = [];
const ids = new Set(PREF.map((p: any) => p.id));
if (ids.size !== 47) errors.push(`都道府県が47件ではありません(${ids.size}件)`);
for (let i = 1; i <= 47; i++) {
  if (!ids.has(i)) errors.push(`都道府県ID ${i} がありません`);
  if (!MAP.paths[String(i)]) errors.push(`地図に県 ${i} の形がありません`);
}

const skip = new Set(['map.json', 'prefectures.json', 'terms.json']);
const summary: string[] = [];
for (const f of readdirSync('src/data').filter((f) => f.endsWith('.json') && !skip.has(f)).sort()) {
  const rows = JSON.parse(readFileSync('src/data/' + f, 'utf8'));
  if (!Array.isArray(rows)) continue;
  const seen = new Set<string>();
  let draft = 0;
  rows.forEach((r: any, i: number) => {
    const at = `${f}[${i}]${r.name ? ' ' + r.name : r.title ? ' ' + r.title : ''}`;
    if (!r.id || seen.has(r.id)) errors.push(`${at}: id がないか重複しています`);
    seen.add(r.id);
    if ('prefId' in r && !ids.has(r.prefId)) errors.push(`${at}: prefId ${r.prefId} が存在しません`);
    for (const a of r.alsoPrefIds ?? []) if (!ids.has(a)) errors.push(`${at}: alsoPrefIds ${a} が存在しません`);
    if (!r.source || !r.source.title || !r.source.asOf) errors.push(`${at}: 出典(source の title と asOf)がありません`);
    if (r.status !== 'draft' && r.status !== 'verified') errors.push(`${at}: status は draft か verified にしてください`);
    if (r.status === 'verified' && !r.source?.url) errors.push(`${at}: verified なのに出典のURLがありません`);
    if (r.status === 'draft') draft++;
  });
  summary.push(`${f}: ${rows.length}件(確認済み ${rows.length - draft}、下書き ${draft})`);
}
console.log(summary.join('\n'));
if (errors.length) { console.error('エラー:\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('データ検査 OK');
