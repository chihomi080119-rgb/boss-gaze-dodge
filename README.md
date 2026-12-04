# 上司の視線避け

社内あるある回避ミニゲーム。30秒間、落ちてくる「進捗どう？」を左右によけて生き残ろう。

## 遊び方

1. `index.html` をブラウザで開く（または静的サーバで配信）
2. **はじめる** を押す
3. 左右キー / A·D、または画面下の左右ボタンで移動
4. 吹き出しに当たると失敗。30秒生存でクリア
5. クリア後に **ブラックモード** 解放（催促がエスカレート）

```bash
python3 -m http.server 8080 --bind 127.0.0.1
# → http://127.0.0.1:8080
```

## 構成

- `index.html` — 画面シェル
- `assets/style.css` — オフィス吹き出しUI
- `assets/game.js` — 通常／ブラックモードのゲームロジック

## 公開URL（GitHub Pages）

設定後のプレイURL:

https://chihomi080119-rgb.github.io/boss-gaze-dodge/

Pages ソース: GitHub Actions（`.github/workflows/pages.yml`）または `main` / （ルート）。
プライベートリポジトリの無料枠では Pages が使えないため、公開（public）化が必要。

