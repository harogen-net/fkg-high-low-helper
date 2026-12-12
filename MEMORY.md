# Project Memory

## Preferences

- ツール名: GitHub Copilot
- Platform: Firefox WebExtension
- OS: Windows
- Language: プロジェクト文書は日本語
- User interface: サイドバーを主表示領域
- Activation: ユーザー操作時のみ
- Scope: 特定URLのみ

## Stable Decisions

- 常時監視しない
- ゲームルールと確率計算を分離する
- 最初は自動認識よりユーザー修正可能な入力を優先する
- 対象URLは `https://play.games.dmm.co.jp/game/flower-x` に設定済み

## Known Placeholder

- `play.games.dmm.co.jp/game/flower-x`
- `high-low-assistant@harogen-net.github.io`

## Source Image

`ss/Screenshot 2026-12-12 at 20-31-00 FLOWER KNIGHT GIRL ～X指定～ - FANZA GAMES.png`

画像から確認できる要素:

- 4種類のスート一覧
- 残りカードを示す数字一覧
- 現在カードと思われる中央カード
- HIGH/LOW/PASS選択要素
- スタート・進行表示

## Resume Rule

作業再開時は、次の順序で確認する。

1. PROJECT_OVERVIEW.md
2. SESSION_HANDOFF.md
3. 実装ファイルと未決事項
