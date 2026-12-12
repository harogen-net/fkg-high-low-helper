const BASE_WIDTH = 1136;
const BASE_HEIGHT = 689;

const SUITS = ["spade", "heart", "diamond", "club"];

const SCREEN_PROFILE = {
  baseWidth: BASE_WIDTH,
  baseHeight: BASE_HEIGHT,
  publicCard: { x: 0.244, y: 0.406, width: 0.154, height: 0.363 },
  hiddenCard: { x: 0.563, y: 0.392, width: 0.158, height: 0.377 },
  suitTable: { x: 0.845, y: 0.025, width: 0.155, height: 0.345 },
  actions: {
    high: { x: 0.343, y: 0.220, width: 0.110, height: 0.100 },
    low: { x: 0.285, y: 0.760, width: 0.150, height: 0.100 },
    pass: { x: 0.490, y: 0.520, width: 0.150, height: 0.120 }
  }
};

function rectAt(rect, width = BASE_WIDTH, height = BASE_HEIGHT) {
  return {
    x: rect.x * width,
    y: rect.y * height,
    width: rect.width * width,
    height: rect.height * height
  };
}

function suitTableCells(width = BASE_WIDTH, height = BASE_HEIGHT) {
  const table = rectAt(SCREEN_PROFILE.suitTable, width, height);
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

function classifySuit(context, normalizedRect, width = BASE_WIDTH, height = BASE_HEIGHT) {
  const rect = rectAt(normalizedRect, width, height);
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
