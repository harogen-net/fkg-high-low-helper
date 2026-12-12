import {
  calculateDecision as calculateGameDecision,
  evaluateAction
} from "../game/gameEngine.js";

const sessionStatus = document.querySelector("#sessionStatus");
const canvasCount = document.querySelector("#canvasCount");
const captureButton = document.querySelector("#capture");
const exportCaptureButton = document.querySelector("#exportCapture");
const closeButton = document.querySelector("#closeSession");
const preview = document.querySelector("#preview");
const publicRankInput = document.querySelector("#publicRank");
const publicSuitInput = document.querySelector("#publicSuit");
const hiddenSuitInput = document.querySelector("#hiddenSuit");
const baseThresholdInput = document.querySelector("#baseThreshold");
const accumulatedWinsInput = document.querySelector("#accumulatedWins");
const penaltyPerWinInput = document.querySelector("#penaltyPerWin");
const dynamicEnabledInput = document.querySelector("#dynamicEnabled");
const calculateButton = document.querySelector("#calculate");
const tableStatus = document.querySelector("#tableStatus");
const result = document.querySelector(".empty-result");
const sessionWorkspace = document.querySelector("#sessionWorkspace");
const sessionInactiveMessage = document.querySelector("#sessionInactiveMessage");

function setSessionActive(active) {
  sessionWorkspace.hidden = !active;
  sessionInactiveMessage.hidden = active;
  closeButton.disabled = !active;
  sessionStatus.textContent = active ? "稼働中" : "未開始";

  if (!active) {
    exportCaptureButton.disabled = true;
    canvasCount.textContent = "未取得";
    preview.width = 1136;
    preview.height = 640;
    publicRankInput.value = "";
    publicSuitInput.value = "";
    hiddenSuitInput.value = "";
    result.textContent = "セッション開始後にハイロー判定を表示します。";
  }
}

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

function drawCalibrationOverlay(context) {
  const regions = [
    ["公開", globalThis.GameScreen.profile.publicCard, "#ff4057"],
    ["伏せ", globalThis.GameScreen.profile.hiddenCard, "#8e5cff"],
    ["スート表", globalThis.GameScreen.profile.suitTable, "#22a06b"],
    ["ハイ", globalThis.GameScreen.profile.actions.high, "#ffb000"],
    ["ロー", globalThis.GameScreen.profile.actions.low, "#00a6ff"],
    ["パス", globalThis.GameScreen.profile.actions.pass, "#e94f37"]
  ];

  context.save();
  context.lineWidth = Math.max(2, preview.width / 400);

  for (const [label, normalized, color] of regions) {
    const rect = globalThis.GameScreen.rectAt(
      normalized,
      preview.width,
      preview.height
    );

    context.strokeStyle = color;
    context.fillStyle = color;
    context.strokeRect(rect.x, rect.y, rect.width, rect.height);

    context.font = `700 ${Math.max(12, preview.width / 70)}px sans-serif`;
    context.fillRect(rect.x, rect.y, Math.max(55, context.measureText(label).width + 12), 24);
    context.fillStyle = "#111";
    context.fillText(label, rect.x + 6, rect.y + 17);
  }

  context.restore();
}

function analyzeTable(context) {
  for (const cell of globalThis.GameScreen.suitTableCells(preview.width, preview.height)) {
    const key = `${cell.suit}-${cell.rank}`;
    cellStates.set(key, isDarkCell(context, cell) ? "revealed" : "remaining");
  }

  renderTable();
}

async function calculateDecision() {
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

  const decision = calculateGameDecision(
    cellStates,
    { suit: publicSuit, rank: publicRank },
    hiddenSuit
  );

  const policy = {
    baseThreshold: Number(baseThresholdInput.value),
    accumulatedWins: Number(accumulatedWinsInput.value),
    penaltyPerWin: Number(penaltyPerWinInput.value),
    dynamicEnabled: dynamicEnabledInput.value === "true"
  };

  await browser.storage.local.set({ decisionPolicy: policy });

  const action = evaluateAction(decision, policy);
  const candidates = decision.candidates;

  if (action.action === "game-set") {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];

    if (tab?.id) {
      await browser.tabs.sendMessage(tab.id, {
        type: "CLEAR_ACTION_OVERLAY"
      }).catch(() => undefined);
    }

    result.textContent = "このスートでは残り候補カードがありません。ゲームセットを確認してください。";
    return;
  }

  const labels = {
    high: "ハイ",
    low: "ロー",
    pass: "パス",
    equal: "どちらでも同確率"
  };

  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];

  if (tab?.id) {
    if (["high", "low", "pass"].includes(action.action)) {
      await browser.tabs.sendMessage(tab.id, {
        type: "SHOW_ACTION_OVERLAY",
        action: action.action
      }).catch(() => undefined);
    } else {
      await browser.tabs.sendMessage(tab.id, {
        type: "CLEAR_ACTION_OVERLAY"
      }).catch(() => undefined);
    }
  }

  result.innerHTML = `
    <strong>推奨: ${labels[action.action]}</strong>${action.guaranteed ? "（勝利確定）" : ""}<br>
    ハイ勝率 ${(decision.highWinProbability * 100).toFixed(1)}% / ロー勝率 ${(decision.lowWinProbability * 100).toFixed(1)}%<br>
    判定閾値 ${(action.threshold * 100).toFixed(1)}%<br>
    候補 ${candidates.length}枚（ハイ${decision.highCandidateCount}・ロー${decision.lowCandidateCount}・同数${decision.equalCandidateCount}）
  `;
}

async function initialize() {
  const stored = await browser.storage.local.get("decisionPolicy");
  const policy = stored.decisionPolicy;

  if (policy) {
    baseThresholdInput.value = String(policy.baseThreshold ?? 95);
    accumulatedWinsInput.value = String(policy.accumulatedWins ?? 0);
    penaltyPerWinInput.value = String(policy.penaltyPerWin ?? 0);
    dynamicEnabledInput.value = policy.dynamicEnabled ? "true" : "false";
  }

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

  setSessionActive(Boolean(response?.active));
}

captureButton.addEventListener("click", async () => {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];

  if (!tab?.id) return;

  try {
    const frames = await browser.webNavigation.getAllFrames({ tabId: tab.id });
    console.log("All tab frames", frames);
    const frameResponses = [];

    for (const frame of frames ?? []) {
      try {
        const response = await browser.tabs.sendMessage(tab.id, {
          type: "REQUEST_CAPTURE"
        }, { frameId: frame.frameId });
        if (response) frameResponses.push(response);
      } catch {
        // A frame may not have the content script or may be restricted.
      }
    }

    const canvasResponse = frameResponses
      .filter((response) => response.canvasCandidates?.length)
      .sort((a, b) => (b.canvasCandidates[0]?.area ?? 0) - (a.canvasCandidates[0]?.area ?? 0))[0];

    const gameFrameResponse = frameResponses.find((response) => response.gameFrameRect?.visible);

    const captureInfo = canvasResponse
      ? {
          ...canvasResponse,
          screenRect: canvasResponse.canvasCandidates[0]
        }
      : gameFrameResponse
        ? {
            ...gameFrameResponse,
            screenRect: gameFrameResponse.gameFrameRect
          }
        : null;

    const canvasCountValue = frameResponses.reduce(
      (total, response) => total + (response.canvasCount ?? 0),
      0
    );
    const candidateCount = frameResponses.reduce(
      (total, response) => total + (response.canvasCandidates?.length ?? 0),
      0
    );
    const frameCount = frameResponses.length;
    const framesWithCandidates = frameResponses
      .filter((response) => response.canvasCandidates?.length)
      .map((response) => `${response.frameInTab ? "iframe" : "top"}:${response.frameUrl ?? ""}`);
    canvasCount.textContent = `${canvasCountValue} (候補${candidateCount}, フレーム${frameCount})`;

    if (framesWithCandidates.length) {
      console.log("Canvas frame candidates", framesWithCandidates);
    }

    if (!captureInfo?.screenRect) {
      canvasCount.textContent = gameFrameResponse?.gameFrameRect
        ? "ゲームiframeが画面外または見切れ"
        : "Canvas矩形なし";
      if (canvasCountValue === 0) {
        result.textContent = "Canvas要素が見つかりません。ページをリロードし、ミニゲーム表示後に再試行してください。";
      } else if (candidateCount === 0) {
        result.textContent = "Canvas要素はありますが、解析可能な矩形が10×10px未満です。ウィンドウを広げて再試行してください。";
      } else {
        result.textContent = "Canvas候補はありますが、完全に画面内へ収まっていません。ミニゲーム全体を表示して再試行してください。";
      }
      return;
    }

    const rect = captureInfo.screenRect;

    if (!rect.width || !rect.height) {
      canvasCount.textContent = "Canvas矩形が不正";
      result.textContent = "Canvas矩形の幅または高さが取得できませんでした。";
      return;
    }

canvasCount.textContent = `${canvasCountValue} (解析領域 ${Math.round(rect.width)}×${Math.round(rect.height)}${captureInfo.screenRect.fullViewportFallback ? ", 全画面" : ""})`;

    canvasCount.textContent = `${canvasCountValue} (解析領域 ${Math.round(rect.width)}×${Math.round(rect.height)}, 取得中)`;

    const capture = await browser.runtime.sendMessage({
      type: "CAPTURE_VISIBLE_TAB",
      tabId: tab.id
    });

    const image = new Image();
    image.onerror = () => {
      canvasCount.textContent = "スクリーンショット取得失敗";
      result.textContent = "可視タブのスクリーンショットを取得できませんでした。拡張機能の権限またはタブの状態を確認してください。";
    };
    image.onload = () => {
      canvasCount.textContent = `${canvasCountValue} (解析領域 ${Math.round(rect.width)}×${Math.round(rect.height)}, 取得済み)`;
      const previewWidth = Math.max(320, Math.min(1136, Math.round(rect.width)));
      const previewHeight = Math.max(180, Math.round(rect.height * previewWidth / rect.width));
      preview.width = previewWidth;
      preview.height = previewHeight;
      preview.style.aspectRatio = `${previewWidth} / ${previewHeight}`;

      const context = preview.getContext("2d", { willReadFrequently: true });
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
      context.save();
      context.fillStyle = "rgba(0, 0, 0, 0.75)";
      context.fillRect(0, 0, preview.width, 24);
      context.fillStyle = "#fff";
      context.font = "700 12px sans-serif";
      context.fillText(
        captureInfo.screenRect.fullViewportFallback
          ? "取得領域: ブラウザー可視ページ全体"
          : "取得領域: ゲームCanvasまたはiframe",
        8,
        16
      );
      context.restore();

      drawCalibrationOverlay(context);
      analyzeTable(context);

      const publicSuit = globalThis.GameScreen.classifySuit(
        context,
        globalThis.GameScreen.profile.publicCard,
        preview.width,
        preview.height
      );
      const hiddenSuit = globalThis.GameScreen.classifySuit(
        context,
        globalThis.GameScreen.profile.hiddenCard,
        preview.width,
        preview.height
      );

      publicRankInput.value = "";

      const detectionStatus = document.querySelector("#detectionStatus");
      exportCaptureButton.disabled = false;

      if (detectionStatus) {
        detectionStatus.textContent = `推定スート候補: 公開=${publicSuit || "不明"}、伏せ=${hiddenSuit || "不明"}。公開ランクは手動入力し、スートも入力欄で確認してください。`;
      }
    };
    image.src = capture.dataUrl;
  } catch (error) {
    canvasCount.textContent = "取得不可";
    console.error(error);
  }
});

exportCaptureButton.addEventListener("click", () => {
  preview.toBlob((blob) => {
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `high-low-calibration-${new Date().toISOString().replace(/[:.]/g, "-")}.png`;
    link.click();
    URL.revokeObjectURL(url);
  }, "image/png");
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

    await browser.tabs.sendMessage(tab.id, {
      type: "CLEAR_ACTION_OVERLAY"
    }).catch(() => undefined);
  }

  setSessionActive(false);
  sessionStatus.textContent = "終了";
});

setSessionActive(false);
async function refreshSessionState() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];

  if (!tab?.id) {
    setSessionActive(false);
    return;
  }

  const response = await browser.runtime.sendMessage({
    type: "SESSION_STATUS",
    tabId: tab.id
  });

  setSessionActive(Boolean(response?.active));
}

browser.runtime.onMessage.addListener((message) => {
  if (message.type === "SESSION_CHANGED") {
    refreshSessionState();
  }
  return undefined;
});

window.addEventListener("focus", refreshSessionState);
browser.tabs.onActivated.addListener(refreshSessionState);

renderTable();
initialize();
