import test from "node:test";
import assert from "node:assert";
import {
  calculateDecision,
  createInitialDeck,
  setCardState
} from "../src/game/gameEngine.js";
import { readFileSync } from "node:fs";

const fixture = JSON.parse(
  readFileSync(new URL("./attachedScreenshot.fixture.json", import.meta.url), "utf8")
);

test("tie wins for high and low", () => {
  const deck = createInitialDeck();
  const decision = calculateDecision(deck, { suit: "diamond", rank: 8 }, "diamond");

  assert.equal(decision.equalCandidateCount, 1);
  assert.equal(decision.highCandidateCount, 5);
  assert.equal(decision.lowCandidateCount, 7);
  assert.equal(decision.recommendation, "low");
});

test("diamond 5 and below revealed makes high certain", () => {
  const deck = createInitialDeck();

  for (let rank = 1; rank <= 5; rank += 1) {
    setCardState(deck, "diamond", rank, "revealed");
  }

  const decision = calculateDecision(deck, { suit: "club", rank: 5 }, "diamond");

  assert.equal(decision.highCandidateCount, 8);
  assert.equal(decision.lowCandidateCount, 0);
  assert.equal(decision.equalCandidateCount, 0);
  assert.equal(decision.highWinProbability, 1);
  assert.equal(decision.recommendation, "high");
});

test("attached screenshot fixture marks diamond 8 and revealed table cells", () => {
  const deck = createInitialDeck();

  for (const [suit, ranks] of Object.entries(fixture.revealed)) {
    for (const rank of ranks) {
      setCardState(deck, suit, rank, "revealed");
    }
  }

  const publicCard = fixture.publicCard;
  const diamondDecision = calculateDecision(deck, publicCard, "diamond");

  assert.equal(publicCard.suit, "diamond");
  assert.equal(publicCard.rank, 8);
  assert.equal(diamondDecision.candidates.length, 6);
  assert.equal(diamondDecision.highCandidateCount, 2);
  assert.equal(diamondDecision.lowCandidateCount, 4);
});

test("no remaining candidates indicates game set", () => {
  const deck = createInitialDeck();

  for (let rank = 1; rank <= 13; rank += 1) {
    setCardState(deck, "heart", rank, "revealed");
  }

  const decision = calculateDecision(deck, { suit: "spade", rank: 1 }, "heart");

  assert.equal(decision.recommendation, "game-set");
  assert.equal(decision.candidates.length, 0);
});
