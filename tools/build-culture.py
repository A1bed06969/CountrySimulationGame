# 県の文化データ(src/data の specialties / crafts / events / history)を tools/data-src から作る。
# 使い方: python3 tools/build-culture.py
import json, re, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'data-src')
DATA = os.path.join(ROOT, 'src', 'data')
prefs = json.load(open(os.path.join(DATA, 'prefectures.json')))['prefectures']
byname = {}
for p in prefs:
    n = p['n']; byname[n] = p['id']; byname[re.sub('[都道府県]$', '', n)] = p['id']
byname['北海道'] = 1
topics = json.load(open(os.path.join(SRC, 'prototype-topics.json')))  # 試作版の県トピック(下書き)
def lines(f):
    return [l.rstrip('\n') for l in open(os.path.join(SRC, f), encoding='utf8') if l.strip() and not l.startswith('#')]

SRC_METI = {'title': '経済産業省 伝統的工芸品の指定一覧(令和4年11月16日現在)および以降の指定の報道発表',
            'url': 'https://www.kanto.meti.go.jp/press/data/20221116densan_sankou.pdf', 'asOf': '2025-10-27'}
SRC_MAFF = {'title': '農林水産省 地理的表示(GI)登録産品一覧', 'url': 'https://www.maff.go.jp/j/shokusan/gi_act/register/index.html', 'asOf': '2026-07-10'}
SRC_BUNKA = {'title': '文化遺産オンライン 山・鉾・屋台行事', 'url': 'https://online.bunka.go.jp/index.php/special_content/ilink1', 'asOf': '2026-12-07'}
SRC_PROTO = {'title': '試作版の下書き(一般的な知識から作成。出典の確認が必要)', 'url': '', 'asOf': '2026-12-06'}
LATER = {'2023-10-26': 'https://www.meti.go.jp/press/2023/10/20231026001/20231026001.html',
         '2024-10-17': 'https://www.meti.go.jp/press/2024/10/20241017001/20241017001.html',
         '2025-10-27': 'https://www.meti.go.jp/press/2025/10/20251027001/20251027001.html'}

# 伝統的工芸品
crafts, cid = [], 0
for l in lines('crafts.txt'):
    pref, items = l.split(':', 1)
    for it in [x.strip() for x in items.split(',')]:
        designated = None
        if '!' in it: it, designated = it.split('!')
        also = []
        if '@' in it:
            it, ps = it.split('@'); ids = [byname[x] for x in ps.split('+')]
            also = [i for i in ids if i != byname[pref]]
        cid += 1
        src = dict(SRC_METI)
        if designated: src = {'title': f'経済産業省 報道発表({designated} 指定)', 'url': LATER[designated], 'asOf': designated}
        crafts.append({'id': f'craft-{cid:03d}', 'prefId': byname[pref], 'alsoPrefIds': also, 'name': it,
                       'designated': 'national', 'designatedOn': designated, 'source': src, 'status': 'verified'})

# 特産品: GI(確認済み) + 試作版の旬(下書き)
NONFOOD = {'くまもと県産い草', 'くまもと県産い草畳表', '伊予生糸', 'くにさき七島藺表', '岩手木炭', '浄法寺漆', 'えらぶゆり',
           '昭和かすみ草', '種子島レザーリーフファン', 'くまもと踊る丹頂', '豊橋花穂'}
specialties = []
for l in lines('gi.txt'):
    no, name, pref = l.split('|')
    specialties.append({'id': f'gi-{int(no):03d}', 'prefId': byname[pref], 'name': name,
                        'kind': 'agri' if name in NONFOOD else 'food', 'gi': int(no), 'season': None,
                        'source': SRC_MAFF, 'status': 'verified'})
gi_names = {s['name'] for s in specialties}
for pid, t in topics.items():
    for i, (name, a, b) in enumerate(t['s']):
        if name in gi_names: continue
        specialties.append({'id': f'sp-{int(pid):02d}-{i+1}', 'prefId': int(pid), 'name': name, 'kind': 'food', 'gi': None,
                            'season': [a, b], 'source': SRC_PROTO, 'status': 'draft'})
# GI と同名の旬は、旬の月を GI 側に移す(旬の月そのものは未確認)
for pid, t in topics.items():
    for name, a, b in t['s']:
        for s in specialties:
            if s['name'] == name and s['gi']: s['season'] = [a, b]; s['seasonStatus'] = 'draft'

# 行事: 山・鉾・屋台行事(名称と県は確認済み、月は未確認) + 試作版の行事(下書き)
events = []
for i, l in enumerate(lines('yamahoko.txt')):
    name, pref, m, msrc = l.split('|')
    mt, mu, ma = msrc.split(';')
    events.append({'id': f'yhy-{i+1:02d}', 'prefId': byname[pref], 'name': name, 'kind': 'festival', 'months': [int(x) for x in m.split(',')],
                   'monthStatus': 'verified', 'monthSource': {'title': mt, 'url': mu, 'asOf': ma}, 'heritage': 'unesco-intangible', 'createdBy': 'builtin',
                   'source': SRC_BUNKA, 'status': 'verified'})
KEY = lambda s: re.sub(r'(の山鉾行事|の曳山行事|の屋台行事|の山車行事|行事|まつり|祭り|祭)$', '', s)
for pid, t in topics.items():
    for i, (name, m) in enumerate(t['f']):
        dup = next((e for e in events if e['prefId'] == int(pid) and (KEY(name) in e['name'] or KEY(e['name']) in name)), None)
        if dup:
            dup.setdefault('aka', []).append(name)
            if m not in dup['months']: dup['months'].append(m)
            continue
        events.append({'id': f'ev-{int(pid):02d}-{i+1}', 'prefId': int(pid), 'name': name, 'kind': 'festival', 'months': [m],
                       'monthStatus': 'draft', 'heritage': None, 'createdBy': 'builtin', 'source': SRC_PROTO, 'status': 'draft'})

# 出典で確認した下書き(verified.txt)を反映する
for l in lines('verified.txt'):
    kind, pid, name, val, src = l.split('|'); pid = int(pid)
    if kind == 'alias':  # 試作版の行事が、確認済みの行事と同じものだったとき(名前を別名に移して下書きを消す)
        tgt = next(e for e in events if e['prefId'] == pid and e['name'] == val)
        dup = next(e for e in events if e['prefId'] == pid and e['name'] == name)
        tgt.setdefault('aka', []).append(name); events.remove(dup); continue
    t, u, a = src.split(';'); source = {'title': t, 'url': u, 'asOf': a}
    rows = events if kind == 'event' else specialties
    hit = [r for r in rows if r['prefId'] == pid and (r['name'] == name or name in r.get('aka', []))]
    if not hit: raise SystemExit(f'verified.txt: 見つかりません {kind} {pid} {name}')
    r = hit[0]
    if kind == 'event':
        r['months'] = [int(x) for x in val.split(',')]; r['monthStatus'] = 'verified'
        if r['status'] == 'draft': r['source'] = source; r['status'] = 'verified'
        else: r['monthSource'] = source
    else:
        a_, b_ = map(int, val.split('-')); r['season'] = [a_, b_]; r['seasonStatus'] = 'verified'
        if r['status'] == 'draft': r['source'] = source; r['status'] = 'verified'
        else: r['seasonSource'] = source

# 歴史: 旧国名(下書き)
history = []
for l in lines('kuni.txt'):
    pid, kuni, *rest = l.split('|')
    url = rest[0] if rest else ''
    src = {'title': 'nippon.com 都道府県紹介「at a Glance」(旧国名)', 'url': url, 'asOf': '2026-12-07'} if url else SRC_PROTO
    history.append({'id': f'hist-{int(pid):02d}-kuni', 'prefId': int(pid), 'era': '古代〜江戸', 'title': '昔の国の名前',
                    'summary': f'おおむね{kuni}' + ('' if '(' in kuni else '国') + 'にあたる地域です。', 'source': src,
                    'status': 'verified' if url else 'draft'})
for h in history:  # 「蝦夷地(…)国」のような不自然な語尾を避ける
    h['summary'] = h['summary'].replace('・', '国・') if '(' not in h['summary'] else h['summary']

def w(name, rows):
    with open(os.path.join(DATA, name), 'w', encoding='utf8') as f:
        json.dump(rows, f, ensure_ascii=False, indent=1); f.write('\n')
w('crafts.json', crafts); w('specialties.json', specialties); w('events.json', events); w('history.json', history)
cnt = lambda rows: (len(rows), sum(r['status'] == 'verified' for r in rows))
print('crafts', cnt(crafts), 'specialties', cnt(specialties), 'events', cnt(events), 'history', cnt(history))
missing = [p['n'] for p in prefs if not any(c['prefId'] == p['id'] or p['id'] in c['alsoPrefIds'] for c in crafts)]
print('県ごとの工芸品がない:', missing)
print('GIがない県:', [p['n'] for p in prefs if not any(s['prefId'] == p['id'] and s['gi'] for s in specialties)])
print('重複扱いの行事:', [(e['name'], e['aka']) for e in events if 'aka' in e])
