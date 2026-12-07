# 国づくり 試作版(1枚のHTML)

- index.html: 試作版の本体。ブラウザで開くと動く(画像は img/ face/ icon/ を相対パスで読む)。
- 計算部分は index.html 内の /*LOGIC_START*/ から /*LOGIC_END*/ まで。
- tools/sim.js: 30年シミュレーション(計算部分を取り出して実行)。
- tools/build_map.py: 地図データ(SVGパス)の生成。元データは https://github.com/dataofjapan/land の japan.geojson(地球地図日本由来)。
- tools/build_data.py: 47都道府県の統計(2020年国勢調査の人口・高齢化率、2019年度の財政力指数)。
開発仕様書: https://claude.ai/artifact/ACqEQgZCTmBMHbUVdkbKqy
