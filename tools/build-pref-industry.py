#!/usr/bin/env python3
"""tools/data-src/pref-industry.txt から src/data/pref-industry.json を作る。"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = {'title': '令和2年国勢調査 産業3部門別就業者割合(不詳補完値)。第3次は国立社会保障・人口問題研究所「人口統計資料集」表12-55、'
                '第1次は厚生労働省 雇用政策研究会 資料3(総務省「国勢調査」により作成)。第2次は残り',
       'url': 'https://www.ipss.go.jp/syoushika/tohkei/Data/Popular2023RE/T12-55.files/sheet003.htm',
       'url2': 'https://www.mhlw.go.jp/content/11601000/001203300.pdf', 'asOf': '2020-10-01'}
out = []
for l in open(os.path.join(ROOT, 'tools/data-src/pref-industry.txt'), encoding='utf-8'):
    l = l.strip()
    if not l or l.startswith('#'): continue
    pid, a, c, main = l.split('|')
    a, c = float(a), float(c)
    out.append({'id': f'pi-{int(pid):02d}', 'prefId': int(pid), 'shares': [a, round(100 - a - c, 1), c], 'main': main,
                'source': SRC, 'status': 'verified'})
assert len(out) == 47
json.dump(out, open(os.path.join(ROOT, 'src/data/pref-industry.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('pref-industry.json:', len(out))
