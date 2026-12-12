const sessionStatus = document.querySelector("#sessionStatus");
const canvasCount = document.querySelector("#canvasCount");
const captureButton = document.querySelector("#capture");
const closeButton = document.querySelector("#closeSession");
const preview = document.querySelector("#preview");
const publicRankInput = document.querySelector("#publicRank");
const publicSuitInput = document.querySelector("#publicSuit");
const hiddenSuitInput = document.querySelector("#hiddenSuit");
const calculateButton = document.querySelector("#calculate");
const tableStatus = document.querySelector("#tableStatus");
const result = document.querySelector(".empty-result");

const cellStates = new Map();

for (const cell of globalThis.GameScreen.suitTableCells()) {
  cellStates.set(`${cell.suit}-${cell.rank}`, "remaining");
}

function renderTable() {
  tableStatus.replaceChildren();

  for (const suit of ["spade", "heart", "diamond", "club"]) {
    for (let rank = 1; rank <= 13; rank += 1) {
      const cell = document.createElement("span");
      cell.className = "table-cell";
      cell.title = `${suit} ${rank}`;

      if (cellStates.get(`${suit}-${rank}`) === "revealed") {
        cell.classList.add("revealed");
      }

      tableStatus.appendChild(cell);
    }
  }
}

function isDarkCell(context, cell) {
  const left = Math.max(0, Math.floor(cell.x - cell.width * 0.28));
  const top = Math.max(0, Math.floor(cell.y - cell.height * 0.28));
  const width = Math.max(1, Math.floor(cell.width * 0.56));
  const height = Math.max(1, Math.floor(cell.height * 0.56));
  const pixels = context.getImageData(left, top, width, height).data;
  let dark = 0;

  for (let index = 0; index < pixels.length; index += 16) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const luminance = (red + green + blue) / 3;

    if (luminance < 90) dark += 1;
  }

  return dark / (pixels.length / 16) > 0.35;
}

function analyzeTable(context) {
  for (const cell of globalThis.GameScreen.suitTableCells()) {
    const key = `${cell.suit}-${cell.rank}`;
    cellStates.set(key, isDarkCell(context, cell) ? "revealed" : "remaining");
  }

  renderTable();
}

function calculateDecision() {
  const publicRank = Number(publicRankInput.value);
  const publicSuit = publicSuitInput.value;
  const hiddenSuit = hiddenSuitInput.value;

  if (!Number.isInteger(publicRank) || publicRank < 1 || publicRank > 13 || !hiddenSuit) {
    result.textContent = "公開ランクと伏せカードのスートを入力してください。";
    return;
  }

  if (publicSuit) {
    cellStates.set(`${publicSuit}-${publicRank}`, "revealed");
  }
  renderTable();

  const candidates = [];
  for (let rank = 1; rank <= 13; rank += 1) {
    if (cellStates.get(`${hiddenSuit}-${rank}`) === "remaining") {
      candidates.push({ suit: hiddenSuit, rank });
    }
  }

  if (candidates.length === 0) {
    result.textContent = "このスートでは残り候補カードがありません。ゲームセットを確認してください。";
    return;
  }

  const equal = candidates.filter((card) => card.rank === publicRank).length;
  const high = candidates.filter((card) => card.rank > publicRank).length;
  const low = candidates.filter((card) => card.rank < publicRank).length;
  const highWin = high + equal;
  const lowWin = low + equal;
  const highProbability = highWin / candidates.length;
  const lowProbability = lowWin / candidates.length;
  const recommended = highProbability === lowProbability ? "どちらでも同確率" : highProbability > lowProbability ? "ハイ" : "ロー";

  result.innerHTML = `
    <strong>推奨: ${recommended}</strong><br>
    ハイ勝率 ${(highProbability * 100).toFixed(1)}% / ロー勝率 ${(lowProbability * 100).toFixed(1)}%<br>
    候補 ${candidates.length}枚（ハイ${high}・ロー${low}・同数${equal}）
  `;
}

async function initialize() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];

  if (!tab?.id) {
    sessionStatus.textContent = "非アクティブ";
    captureButton.disabled = true;
    return;
  }

  const response = await browser.runtime.sendMessage({
    type: "SESSION_STATUS",
    tabId: tab.id
  });

  sessionStatus.textContent = response?.active ? "稼働中" : "未開始";
}

captureButton.addEventListener("click", async () => {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];

  if (!tab?.id) return;

  try {
    const captureInfo = await browser.tabs.sendMessage(tab.id, {
      type: "REQUEST_CAPTURE"
    });
    canvasCount.textContent = String(captureInfo?.canvasCount ?? 0);

    if (!captureInfo?.screenRect) {
      canvasCount.textContent = "Canvas矩形なし";
      return;
    }

    const capture = await browser.runtime.sendMessage({
      type: "CAPTURE_VISIBLE_TAB",
      tabId: tab.id
    });

    const image = new Image();
    image.onload = () => {
      const context = preview.getContext("2d", { willReadFrequently: true });
      const rect = captureInfo.screenRect;
      context.clearRect(0, 0, preview.width, preview.height);
      context.drawImage(
        image,
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        0,
        0,
        preview.width,
        preview.height
      );
      analyzeTable(context);

      const publicSuit = globalThis.GameScreen.classifySuit(
        context,
        globalThis.GameScreen.profile.publicCard
      );
      const hiddenSuit = globalThis.GameScreen.classifySuit(
        context,
        globalThis.GameScreen.profile.hiddenCard
      );

      if (publicSuit) publicSuitInput.value = publicSuit;
      if (hiddenSuit) hiddenSuitInput.value = hiddenSuit;
    };
    image.src = capture.dataUrl;
  } catch (error) {
    canvasCount.textContent = "取得不可";
    console.error(error);
  }
});

calculateButton.addEventListener("click", calculateDecision);

closeButton.addEventListener("click", async () => {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];

  if (tab?.id) {
    await browser.runtime.sendMessage({
      type: "DEACTIVATE_SESSION",
      tabId: tab.id
    });
  }

  sessionStatus.textContent = "終了";
  captureButton.disabled = true;
});

renderTable();
initialize();
