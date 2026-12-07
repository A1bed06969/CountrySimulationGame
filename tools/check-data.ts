// データ検査: npm run check:data
// - 都道府県が47件そろい、地図・トピックの参照先が存在する
// - src/data/*.json のうち事実データ(配列で prefId を持つもの)に source と status があるか
import { readdirSync, readFileSync } from 'node:fs';
import { PREF } from '../src/data/prefectures';
import { MAP } from '../src/data/map';
import { PTOP } from '../src/data/topics';

const errors: string[] = [];
const warns: string[] = [];
const ids = new Set(PREF.map((p: any) => p.id));
if (ids.size !== 47) errors.push(`都道府県が47件ではありません(${ids.size}件)`);
for (let i = 1; i <= 47; i++) {
  if (!ids.has(i)) errors.push(`都道府県ID ${i} がありません`);
  if (!MAP.paths[String(i)]) errors.push(`地図に県 ${i} の形がありません`);
  if (!PTOP[String(i)]) errors.push(`トピックに県 ${i} がありません`);
}
for (const k of Object.keys(PTOP)) if (!ids.has(Number(k))) errors.push(`トピックの県ID ${k} は存在しません`);

// フェーズ1以降の事実データ(specialties.json など)を検査する
const skip = new Set(['map.json', 'prefectures.json', 'terms.json', 'topics.json']);
for (const f of readdirSync('src/data').filter((f) => f.endsWith('.json') && !skip.has(f))) {
  const rows = JSON.parse(readFileSync('src/data/' + f, 'utf8'));
  if (!Array.isArray(rows)) continue;
  rows.forEach((r: any, i: number) => {
    const at = `${f}[${i}]${r.name ? ' ' + r.name : ''}`;
    if ('prefId' in r && !ids.has(r.prefId)) errors.push(`${at}: prefId ${r.prefId} が存在しません`);
    if (!r.source) errors.push(`${at}: 出典(source)がありません`);
    if (r.status !== 'draft' && r.status !== 'verified') errors.push(`${at}: status は draft か verified にしてください`);
    if (r.status === 'draft') warns.push(at);
  });
}
// 試作版から引き継いだ県トピック(topics.json)は出典未確認の下書き
warns.push('topics.json(試作版の県トピック全体。出典の確認がまだ)');

if (warns.length) console.log(`下書き(draft)のデータ: ${warns.length}件\n  ` + warns.slice(0, 10).join('\n  '));
if (errors.length) { console.error('エラー:\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('データ検査 OK');
