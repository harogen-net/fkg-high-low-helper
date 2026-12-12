export const SUITS = Object.freeze(["spade", "heart", "diamond", "club"]);

export function createInitialDeck() {
  const deck = new Map();

  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank += 1) {
      deck.set(`${suit}-${rank}`, "remaining");
    }
  }

  return deck;
}

export function setCardState(deck, suit, rank, state) {
  deck.set(`${suit}-${rank}`, state);
}

export function calculateDecision(deck, publicCard, hiddenSuit) {
  if (!publicCard || !hiddenSuit) {
    throw new Error("Public card and hidden suit are required");
  }

  const candidates = [];

  for (let rank = 1; rank <= 13; rank += 1) {
    if (deck.get(`${hiddenSuit}-${rank}`) === "remaining") {
      candidates.push({ suit: hiddenSuit, rank });
    }
  }

  const high = candidates.filter((card) => card.rank > publicCard.rank).length;
  const low = candidates.filter((card) => card.rank < publicCard.rank).length;
  const equal = candidates.filter((card) => card.rank === publicCard.rank).length;
  const highWin = high + equal;
  const lowWin = low + equal;

  return {
    candidates,
    highCandidateCount: high,
    lowCandidateCount: low,
    equalCandidateCount: equal,
    highWinProbability: candidates.length ? highWin / candidates.length : 0,
    lowWinProbability: candidates.length ? lowWin / candidates.length : 0,
    recommendation:
      candidates.length === 0
        ? "game-set"
        : highWin === lowWin
          ? "equal"
          : highWin > lowWin
            ? "high"
            : "low"
  };
}
