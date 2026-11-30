# クラシック名曲フレーズクイズ（モバイル PWA 版）

クラシック名曲の実演奏（全 77 曲）を聴いて **曲名** と **作曲家** を記述式で答える、Android Chrome / PWA 対応のモバイル版 Web アプリです。  
FSRS（Free Spaced Repetition Scheduler）忘却曲線による復習スケジューリング・三大名曲の聴き比べ・豆知識・Wikipedia リンクを備え、**GitHub Pages のみ** で無料ホスティングできます。

## 主な特徴

- **全 77 曲のパブリックドメイン / CC 音源（MP3）収録**: Wikimedia Commons 由来・96kbps ステレオ・冒頭無音カット＆ラウドネス正規化済み。広告やネタバレなしで再生・シークできます。
- **Android Chrome / PWA 最適化**:
  - ホーム画面に追加してネイティブアプリのように全画面起動可能（`manifest.webmanifest` + オンライン専用 Service Worker）。
  - **通知領域ネタバレ防止**: Media Session API により出題中は曲名・作曲家を非表示にし、答え合わせ後にのみ表示します。
  - **ソフトキーボード最適化**: `enterKeyHint="next"` / `"done"` と 16px 入力欄でスムーズな記述解答が可能。
- **記述式判定（表記ゆれ許容・誤字厳格判定）**: 「ベートーヴェン／ベートーベン」「運命／交響曲第5番」などの表記ゆれを正解とし、1文字違いは「△ 1文字違い」として判定します。
- **FSRS 忘却曲線 + データ引き継ぎ**: 学習進捗は端末ブラウザ（`localStorage`）に保存。設定画面から JSON の書き出し・読み込みができ、PC 版の `fsrs-state.json` からの移行読み込みにも対応しています。

## ローカル開発・実機テスト

```powershell
npm install
npm run dev      # 開発サーバー起動（同一 Wi-Fi のスマホから http://<PCのIP>:5180 でアクセス可）
npm run typecheck
npm test
npm run build
npm run preview  # 本番ビルドのプレビュー（http://<PCのIP>:4180）
```

## GitHub Pages への公開手順

1. GitHub で新しい公開リポジトリ（例：`classic-music-quiz-mobile`）を作成します。
2. このフォルダで Git を初期化し、`main` ブランチへプッシュします（初回は `public/audio/*.mp3` 約 306 MB を含むため数分かかります）：
   ```powershell
   git init -b main
   git add .
   git commit -m "Initial mobile PWA release"
   git remote add origin https://github.com/<あなたのユーザー名>/classic-music-quiz-mobile.git
   git push -u origin main
   ```
3. GitHub リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** に変更します。
4. Actions の完了後、`https://<あなたのユーザー名>.github.io/classic-music-quiz-mobile/` を Android Chrome で開き、メニューの **「アプリをインストール」**（または「ホーム画面に追加」）からインストールできます。
