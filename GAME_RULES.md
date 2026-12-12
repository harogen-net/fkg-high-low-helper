# Game Rules

最終更新: 2026-12-12

## 基本構造

- 13ランク × 4スート = 52枚を使用
- ランクは1から13
- スートはスピード、ハート、ダイヤ、クラブなどゲーム画面の4色として扱う
- 最初に公開カードを1枚出す
- 次のカードは伏せるが、スートは表示される
- ユーザーはハイ、ロー、パスから選ぶ
- 同ランクは勝利
- 一度でも負けるとゲーム終了
- 伏せカードが出た後、公開カードになる
- 表示中の出札済カードは画面上で黒枠として表示される
- 残りカード数が0になったらゲームセット

## 判定

公開カードを `currentRank`、伏せカードのスートを `hiddenSuit` とする。

### ハイ

伏せカードが次のいずれかなら勝利。

- `hiddenRank === currentRank`
- `hiddenRank > currentRank`

### ロー

伏せカードが次のいずれかなら勝利。

- `hiddenRank === currentRank`
- `hiddenRank < currentRank`

### パス

パスを選択した場合の処理は、現在のルール提示では確定していない。

## スート別残りカード

画面上の表から、各スート・各ランクの残り状態を保持する。

状態:

- `remaining`: 山札に残っている可能性がある
- `revealed`: 出されたカード
- `hiddenCandidate`: 現在伏せられている候補

現在伏せカードのスートだけ判明しているため、ハイ/ロー候補は同スートかつ未出札カードのランクで絞り込む。

## 勝利確定の判定例

公開カードが緑の5、伏せカードのスートが赤、赤スートのランク1から5までが全て出札済みの場合:

- ハイ候補は赤スートの残りランク6から13
- ハイ確率は100%
- ロー候補は0枚
- 引き分け候補は0枚

## 確率計算

伏せカードのスートが確定している場合:

```text
候補 = 該当スートの未出札カード

ハイ候補数 = 候補のうちランク > currentRank の枚数
ロー候補数 = 候補のうちランク < currentRank の枚数
同数候補数 = 候補のうちランク === currentRank の枚数

ハイ勝率 = (ハイ候補数 + 同数候補数) / 候補数
ロー勝率 = (ロー候補数 + 同数候候補数) / 候補数
パス勝率 = パスのルール確定後に計算
```

## 必須データモデル

```text
Suit
  spade | heart | diamond | club

Rank
  1-13

Card
  suit: Suit
  rank: Rank

CardCellState
  remaining | revealed | unknown

GameState
  currentCard: Card | null
  hiddenSuit: Suit | null
  deckBySuitAndRank: CardCellState[]
  remainingCardCount: number
  turn: number
  gameStatus: active | lost | cleared

Decision
  choice: high | low | pass
  winProbability: number
  loseProbability: number
  candidateCards: Card[]
  explanation: string
```

## 未確定事項

- パスにペナルティまたは回数制限があるか
- パス後にカードを更新せず次ターンへ進むか
- パス後の伏せカードスートが再抽選されるか
- パスに期待値上の利点があるか
- 使用済みカード以外に山札へ戻るカードがあるか
- ゲーム開始時に全52枚が表示候補になるか
- ターン中に他カードのスート・ランクが追加で判明するか
- ブラックフレームは公開済みカードと特定スート除外の両方を表すか

パスと山札更新ルールは確定後に `RuleEngine`へ追加し、確率計算の汎用ロジックから分離する。
