# K点の向こう（ski-jump）

朝の雪山を指1本で飛ぶ、スキージャンプの3Dゲーム（試作）。
あそぶ： https://sorafjah.github.io/ski-jump/

- 雪山と音は、その場で計算して作っています。会場は架空のものです。
- 選手4人は 3Dモデルズ（sorafjah/threejs）から。`tools/bake.py` で `model/` にまとめ直しています（モデルが変わったら もう一度 実行）。
- 調整する値は `js/cfg.js`。`js/sim.js`（遊びの中身）と `js/hill.js`（台の形）は node だけでも動きます。
- 更新するときは `?v=日付` を index.html と js/*.js でそろえ、cfg.js の VERSION も上げます。
