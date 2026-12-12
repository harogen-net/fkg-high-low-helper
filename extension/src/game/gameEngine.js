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

export function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function getDynamicThreshold(policy) {
  const baseThreshold = clamp(Number(policy?.baseThreshold ?? 95) / 100, 0, 1);
  const accumulatedWins = clamp(Number(policy?.accumulatedWins ?? 0), 0, 100000);
  const penaltyPerWin = clamp(Number(policy?.penaltyPerWin ?? 0) / 100, 0, 1);

  if (!policy?.dynamicEnabled) return baseThreshold;

  return clamp(baseThreshold + accumulatedWins * penaltyPerWin, baseThreshold, 1);
}

export function evaluateAction(decision, policy = {}) {
  if (decision.recommendation === "game-set") {
    return { action: "game-set", threshold: 1, guaranteed: true };
  }

  const threshold = getDynamicThreshold(policy);
  const highGuaranteed = decision.highWinProbability === 1;
  const lowGuaranteed = decision.lowWinProbability === 1;

  if (highGuaranteed || lowGuaranteed) {
    return {
      action: highGuaranteed ? "high" : "low",
      threshold,
      guaranteed: true
    };
  }

  const highMeetsThreshold = decision.highWinProbability >= threshold;
  const lowMeetsThreshold = decision.lowWinProbability >= threshold;

  if (!highMeetsThreshold && !lowMeetsThreshold) {
    return { action: "pass", threshold, guaranteed: false };
  }

  if (decision.highWinProbability === decision.lowWinProbability) {
    return { action: "equal", threshold, guaranteed: false };
  }

  return {
    action: decision.highWinProbability > decision.lowWinProbability ? "high" : "low",
    threshold,
    guaranteed: false
  };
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
