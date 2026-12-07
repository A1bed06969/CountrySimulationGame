# 国づくり (CountrySimulationGame)

日本をモデルにした国家運営シミュレーション。1か月ずつ進め、季節を楽しみ、終わりなく続ける。

## 動かし方

```sh
npm install
npm run dev        # 開発サーバー
npm test           # 計算のテスト(試作版と同じ結果になるかも確かめる)
npm run sim        # 30年の自動シミュレーション
npm run check:data # データ検査
npm run build      # 公開用に dist/ へ出力
```

- `src/`: 本体(Vite + TypeScript + Svelte)。
- `prototype/`: 1枚のHTMLの試作版。フェーズ0の動きの基準。
- `CLAUDE.md`: 開発の指示書。

地図データは「地球地図日本」(国土地理院)をもとにした dataofjapan/land の japan.geojson から作っています。
