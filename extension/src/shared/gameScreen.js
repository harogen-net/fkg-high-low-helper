const BASE_WIDTH = 1136;
const BASE_HEIGHT = 640;

const SUITS = ["spade", "heart", "diamond", "club"];

const SCREEN_PROFILE = {
  baseWidth: BASE_WIDTH,
  baseHeight: BASE_HEIGHT,
  publicCard: { x: 0.186, y: 0.350, width: 0.139, height: 0.347 },
  hiddenCard: { x: 0.511, y: 0.347, width: 0.135, height: 0.351 },
  suitTable: { x: 0.716, y: 0.022, width: 0.277, height: 0.275 },
  actions: {
    high: { x: 0.070, y: 0.745, width: 0.205, height: 0.125 },
    low: { x: 0.340, y: 0.745, width: 0.205, height: 0.125 },
    pass: { x: 0.610, y: 0.745, width: 0.205, height: 0.125 }
  }
};

function rectAt(rect) {
  return {
    x: rect.x * BASE_WIDTH,
    y: rect.y * BASE_HEIGHT,
    width: rect.width * BASE_WIDTH,
    height: rect.height * BASE_HEIGHT
  };
}

function suitTableCells() {
  const table = rectAt(SCREEN_PROFILE.suitTable);
  const columnWidth = table.width / 13;
  const rowHeight = table.height / 4;

  return SUITS.flatMap((suit, row) =>
    Array.from({ length: 13 }, (_, index) => ({
      suit,
      rank: index + 1,
      x: table.x + columnWidth * (index + 0.5),
      y: table.y + rowHeight * (row + 0.5),
      width: columnWidth,
      height: rowHeight
    }))
  );
}

function classifySuit(context, normalizedRect) {
  const rect = rectAt(normalizedRect);
  const pixels = context.getImageData(
    Math.floor(rect.x),
    Math.floor(rect.y),
    Math.max(1, Math.floor(rect.width)),
    Math.max(1, Math.floor(rect.height))
  ).data;

  const scores = { spade: 0, heart: 0, diamond: 0, club: 0 };

  for (let index = 0; index < pixels.length; index += 16) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];

    if (blue > red * 1.25 && blue > green * 1.15) scores.spade += 1;
    if (red > green * 1.20 && red > blue * 1.20) scores.heart += 1;
    if (red > 150 && green > 100 && blue < 130) scores.diamond += 1;
    if (green > red * 1.15 && green > blue * 1.10) scores.club += 1;
  }

  const [suit] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0] ?? [""];
  return scores[suit] > 20 ? suit : "";
}

const GameScreen = Object.freeze({
  baseWidth: BASE_WIDTH,
  baseHeight: BASE_HEIGHT,
  profile: SCREEN_PROFILE,
  suitTableCells,
  rectAt,
  classifySuit
});

if (typeof globalThis !== "undefined") {
  globalThis.GameScreen = GameScreen;
}
