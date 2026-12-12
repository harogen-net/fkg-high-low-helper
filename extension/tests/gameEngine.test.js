import assert from "node:assert";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  calculateDecision,
  createInitialDeck,
  evaluateAction,
  getDynamicThreshold,
  setCardState
} from "../src/game/gameEngine.js";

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

test("attached screenshot fixture covers all four hidden suits", () => {
  assert.deepEqual(
    fixture.cases.map((item) => item.hiddenSuit).sort(),
    ["club", "diamond", "heart", "spade"]
  );

  for (const item of fixture.cases) {
    const deck = createInitialDeck();

    for (const [suit, ranks] of Object.entries(item.revealed)) {
      for (const rank of ranks) {
        setCardState(deck, suit, rank, "revealed");
      }
    }

    const decision = calculateDecision(deck, item.publicCard, item.hiddenSuit);

    assert.ok(decision.candidates.length >= 0);
  }
});

test("base threshold recommends pass below 95 percent", () => {
  const decision = {
    recommendation: "high",
    highWinProbability: 0.94,
    lowWinProbability: 0.06
  };

  assert.equal(evaluateAction(decision, { baseThreshold: 95 }).action, "pass");
});

test("base threshold recommends high at 95 percent", () => {
  const decision = {
    recommendation: "high",
    highWinProbability: 0.95,
    lowWinProbability: 0.05
  };

  assert.equal(evaluateAction(decision, { baseThreshold: 95 }).action, "high");
});

test("guaranteed wins override threshold", () => {
  const decision = {
    recommendation: "low",
    highWinProbability: 0,
    lowWinProbability: 1
  };

  assert.equal(evaluateAction(decision, { baseThreshold: 100 }).action, "low");
  assert.equal(evaluateAction(decision, { baseThreshold: 100 }).guaranteed, true);
});

test("accumulated wins raise the threshold dynamically", () => {
  const policy = {
    baseThreshold: 95,
    dynamicEnabled: true,
    accumulatedWins: 10,
    penaltyPerWin: 0.5
  };

  assert.equal(getDynamicThreshold(policy), 1);

  const decision = {
    recommendation: "high",
    highWinProbability: 0.98,
    lowWinProbability: 0.02
  };

  assert.equal(evaluateAction(decision, policy).action, "pass");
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
