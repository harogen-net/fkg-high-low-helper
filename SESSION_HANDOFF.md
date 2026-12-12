# Session Handoff

最終更新: 2026-12-12

## 完了した作業

- Firefox拡張機能の最小プロジェクトを作成
- Manifest V3相当のマニフェストを作成
- 対象URL判定のプレースホルダーを設定
- ポップアップ、サイドバー、Background、Content Scriptを作成
- セッション開始・終了メッセージを追加
- Canvas数確認の疎通を追加
- 静的ビルドで `dist/` を生成
- ビルド成功と主要エントリーポイントを確認

## Git状態

- 初回コミット作成済み: `be80e43 Initial commit: Firefox extension scaffold`
- リモートリポジトリ: `origin` / `https://github.com/harogen-net/fkg-high-low-helper.git`
- 作業ツリーはクリーン

## ゲームルール確定状況

[GAME_RULES.md](GAME_RULES.md) に確定ルールとデータモデルを記録済み。

確定済み:

- 52枚、ランク1から13、スート4種類
- 同ランク勝利
- ハイ、ロー、パス
- 負けでゲーム終了
- 残り0枚でゲームセット

未確定:

- パス後の処理
- パスにペナルティや回数制限があるか

## 画面座標実装

1136×640基準の座標プロファイルを `extension/src/shared/gameScreen.js` に追加済み。

実装済み:

- 最大Canvas矩形の検出
- タブ可視領域のキャプチャ
- 画面領域の正規化
- スート表52セルの暗色検出
- 公開カード・伏せカード領域のスート色推定
- ハイロー候補確率の仮計算

追加SSにより、4種類の伏せカードスートを固定テストへ登録済みです。

- 黄/ダイヤ: 公開ダイヤ8、伏せダイヤ
- 青/スピード: 公開ダイヤ6、伏せスピード
- 緑/クラブ: 公開クラブ9、伏せクラブ
- 赤/ハート: 公開クラブ10、伏せハート

各SSのスート表状態もテストフィクスチャへ記録済みです。

公開ランクは手動入力を残し、実画面で座標精度とセル解析精度を検証します。

## 現在の制約

- 対象URLは `https://play.games.dmm.co.jp/game/flower-x`
- 対象ホスト設定が複数ファイルに重複
- カード認識は未実装
- ゲームルールは未確認
- 確率計算は未実装
- タブ全体キャプチャではなくCanvas領域キャプチャも未実装

## 次セッションでやること

実URLと画面取得方式を確認した時点で、次を実装する。

1. 対象URLを設定へ反映
2. 対象ページのCanvas情報を取得
3. 実画面を基準にカード領域座標を定義
4. 手動カード入力と状態管理を追加

ルール確定前は、確率エンジンへゲーム固有分岐を追加しない。

## 再開コマンド

```powershell
cd X:\myDocument\workInProgress\high_low\extension
npm run build
```

読み込み先:

```text
about:debugging#/runtime/this-firefox
```

選択ファイル:

```text
X:\myDocument\workInProgress\high_low\extension\dist\manifest.json
```
