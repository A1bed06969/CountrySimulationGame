# 収集マップのデータ(src/data/landmarks.json)を tools/data-src から作る。
# 使い方: python3 tools/build-landmarks.py
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'data-src'); DATA = os.path.join(ROOT, 'src', 'data')
M = json.load(open(os.path.join(DATA, 'map.json'))); P = M['proj']; OK = P['okinawa']
prefs = json.load(open(os.path.join(DATA, 'prefectures.json')))['prefectures']
byname = {re.sub('[都道府県]$', '', p['n']): p['id'] for p in prefs}; byname['北海道'] = 1

def xy(lat, lon, pid):
    if pid == 47 or (lat < 27.5 and lon < 131.5):  # 沖縄県の範囲は左下の枠に拡大して移す
        lon = OK['cx'] + (lon - OK['cx']) * OK['s'] + OK['dx']; lat = OK['cy'] + (lat - OK['cy']) * OK['s'] + OK['dy']
    x = (lon - P['lon0']) * P['cos'] * P['k']; y = (P['lat0'] - lat) * P['k']
    edge = y > M['h'] - 6  # 地図の外(小笠原など)は下端に寄せて置く
    return [round(min(x, M['w'] - 8), 1), round(min(y, M['h'] - 8), 1)], edge

SRC_WH = {'title': '文化庁 日本の世界遺産一覧', 'url': 'https://www.bunka.go.jp/seisaku/bunkazai/shokai/sekai_isan/ichiran/', 'asOf': '2026-12-07'}
rows = []
for l in open(os.path.join(SRC, 'heritage.txt'), encoding='utf8'):
    if l.startswith('#') or not l.strip(): continue
    no, name, kind, year, ps, ll, rarity, spot = l.rstrip('\n').split('|')
    ids = [byname[x] for x in ps.split('+')]; lat, lon = map(float, ll.split(','))
    pos, edge = xy(lat, lon, ids[0])
    rows.append({'id': f'wh-{int(no):02d}', 'prefId': ids[0], 'alsoPrefIds': ids[1:], 'name': name, 'kind': 'worldHeritage',
                 'heritageType': 'cultural' if kind == '文化' else 'natural', 'registeredYear': int(year), 'spot': spot,
                 'lat': lat, 'lon': lon, 'xy': pos, 'offMap': edge, 'rarity': rarity, 'source': SRC_WH, 'status': 'verified'})
json.dump(rows, open(os.path.join(DATA, 'landmarks.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
open(os.path.join(DATA, 'landmarks.json'), 'a').write('\n')
print(len(rows), 'landmarks', {r: sum(x['rarity'] == r for x in rows) for r in ['RARE', 'EPIC', 'LEGENDARY']}, [x['name'] for x in rows if x['offMap']])
