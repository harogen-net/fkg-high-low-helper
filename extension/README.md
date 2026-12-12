# High-Low Assistant Firefox Extension

対象ページでのみユーザー操作により起動する、ハイロー補助ツールの最小プロジェクトです。

プロジェクト全体の再開情報:

- [PROJECT_OVERVIEW.md](../PROJECT_OVERVIEW.md)
- [SESSION_HANDOFF.md](../SESSION_HANDOFF.md)
- [MEMORY.md](../MEMORY.md)

作業再開時は、まず上記のプロジェクト文書を確認します。

## 開発読み込み

1. Firefoxで `about:debugging#/runtime/this-firefox` を開く
2. `Load Temporary Add-on` を選択
3. `dist/manifest.json` を選択する

## ビルド

```powershell
cd extension
npm run build
```

ビルド結果は `dist/` に生成されます。

## 対象URL設定

対象URLは `https://play.games.dmm.co.jp/game/flower-x` と [src/shared/urlPolicy.js](src/shared/urlPolicy.js) に設定されています。
ホストは `play.games.dmm.co.jp`、パスは `/game/flower-x` を基準に判定します。

## 現在含まれる機能

- ツールバーポップアップ
- サイドバー
- 対象URL判定の骨組み
- セッション開始・終了
- Canvas数の疎通確認

現在はゲーム固有ルールと確率計算を実装していません。
