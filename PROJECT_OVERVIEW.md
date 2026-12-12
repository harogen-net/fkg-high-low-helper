# High-Low Assistant Project Overview

最終更新: 2026-12-12

## 目的

ブラウザーゲーム内の高低ミニゲームに対し、判断ポイントごとの状況を分析し、ハイまたはローの推奨選択を支援するFirefox拡張機能を作る。

ゲームはCanvas内で展開される。ツールは常時監視せず、対象URLを開いたユーザーが明示的に起動する。

## 技術方針

- Firefox WebExtension
- Manifest V3
- TypeScriptではなく、現在は静的JavaScript/HTML/CSS
- ユーザー操作時だけキャプチャと状態確認を行う
- 特定URLのみ有効化
- ゲーム固有ルールと確率計算を分離
- 自動認識より手動補正可能な状態を優先
- 個人情報や外部通信を使用しない

## 現在の状態

最小の拡張機能の箱が作成済み。

現在実装済み:

- ツールバーポップアップ
- サイドバー
- 対象URL判定の骨組み
- セッション開始・終了
- タブからのCanvas数確認要求
- 静的ビルドスクリプト
- ビルド済み `dist/` 出力

実装済み:

- 1136×640基準の相対座標プロファイル
- 最大Canvas矩形の検出
- タブ可視領域のキャプチャ
- Canvas領域の正規化プレビュー
- スート表のセル明暗解析
- スート色推定
- Canvasへ重ねるマウス透過オーバレイ
- ハイ・ロー・パス領域へ推奨サインを表示
- ハイロー確率の仮計算
- 基準勝率と動的勝率閾値によるハイロー／パス判定
- 蓄積勝利数と勝利ごとの閾値上昇設定
- 確率エンジンのユニットテスト
- 4スーツの添付SS固定テストケース

未実装:

- 実画面でのスート表解析精度検証
- 公開カードランクのOCRまたはテンプレート認識
- パス選択後の進行処理と山札更新
- 認識修正UIの改善
- セッション履歴保存

## ディレクトリ

```text
project-root/
├── PROJECT_OVERVIEW.md
└── extension/
    ├── manifest.json
    ├── package.json
    ├── README.md
    ├── scripts/build.mjs
    ├── src/
    │   ├── background/
    │   ├── content/
    │   ├── popup/
    │   ├── shared/
    │   └── sidepanel/
    └── dist/
```

## アーキテクチャ

```text
Popup
  ↓ セッション開始要求
Background
  ↓ 対象URL確認とセッション管理
Sidebar
  ↓ キャプチャ/認識要求
Content Script
  ↓ Canvas存在確認
Recognition
  ↓ 将来実装
GameState
  ↓ 将来実装
RuleEngine
  ↓ 将来実装
ProbabilityEngine
  ↓ 将来実装
Sidebarへ判断結果を表示
```

責務:

- Popup: 対象URL確認とセッション開始
- Background: URLポリシー、セッションライフサイクル、メッセージ仲介
- Content Script: 対象ページ内でCanvas等の状態確認
- Sidebar: キャプチャ操作、判断表示、手動修正
- Recognition: Canvas画像からカード情報へ変換
- GameState: 残りカード、公開カード、ターン履歴を保持
- RuleEngine: ミニゲーム固有ルールを処理
- ProbabilityEngine: ハイロー選択肢の確率と期待値を計算

## 起動フロー

1. ツールバーのポップアップを開く
2. 現在のタブURLが対象か確認する
3. 対象ならセッションを開始する
4. サイドバーを開く
5. ユーザーがキャプチャ確認または入力を行う
6. 認識結果を確認・修正する
7. 判断結果を表示する

常時監視やCanvasイベント監視は行わない。

## ビルドと開発読み込み

拡張機能ディレクトリへ移動してビルドする:

```powershell
cd extension
npm run build
```

Firefoxの `about:debugging#/runtime/this-firefox` を開き、`Load Temporary Add-on` から `extension/dist/manifest.json` を選択する。

## 対象URL設定

対象URLは `https://play.games.dmm.co.jp/game/flower-x` に設定済みです。

- ホスト: `play.games.dmm.co.jp`
- パス: `/game/flower-x`
- 設定箇所:
  - `extension/manifest.json`
  - `extension/src/shared/urlPolicy.js`
  - `extension/src/background/background.js`

Firefox拡張のビルド後は、対象ページを再読み込みまたは拡張機能を再読み込みします。

## 確定したゲームルール

詳細は [GAME_RULES.md](GAME_RULES.md) を参照。

- 52枚を使用するハイローゲーム
- ランクは1から13
- スートは4種類
- 最初に公開カードを1枚出す
- 次のカードは伏せるがスートだけ判明する
- ハイ、ロー、パスの選択肢がある
- 同ランクは勝利
- 一度負けるとゲーム終了
- 出札済みカードは画面上の表で黒枠として扱う
- 残りカードが0枚ならゲームセット

## 決定済み事項

- Firefox拡張機能にする
- 特定URLのみ有効化する
- ユーザー操作を起点に起動する
- サイドバーを主画面にする
- ミニゲームのルール確定まではルール計算を実装しない
- 認識と確率計算を分離する
- 将来的な手動修正に対応する

## Git状態

- リポジトリ初期化済み
- 初回コミット済み: `be80e43 Initial commit: Firefox extension scaffold`
- 現在のブランチ: `master`
- リモートリポジトリ: `origin` / `https://github.com/harogen-net/fkg-high-low-helper.git`
- 作業ツリーがクリーンな状態で開始できる

## 未決事項

- 公開カードランクのOCRまたはテンプレート認識精度
- スート表解析の実画面精度検証
- パス時のペナルティまたは回数制限
- パス後に伏せカードを更新するか
- パス後に公開カードを変えず進行するか
- 初期山札構成以外に山札へカードが戻る処理があるか
- 使用済みカードの除外タイミング
- Canvasキャプチャ方式
- 自動認識と手動入力の優先度
- 高低以外のスコアや特殊効果
- セッション履歴の保存期間

## 次の作業候補

最優先は実ゲームのルール確定ではなく、対象ページのCanvas取得を検証すること。

1. 対象URLでポップアップを起動する
3. サイドバーを開く
4. ページ内のCanvas要素数を取得する
5. 取得可能な画像領域を確認する
6. カード領域の座標プロファイルを追加する

## 再開時の最初の確認

- この文書とREADMEを読む
- 対象URLが `https://play.games.dmm.co.jp/game/flower-x` に設定済みか確認する
- `npm run build` を実行する
- ブラウザーの一時アドオンとして読み込む
- 対象URLでポップアップとサイドバーの動作を確認する
