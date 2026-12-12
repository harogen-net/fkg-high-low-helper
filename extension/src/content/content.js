const OVERLAY_ID = "high-low-assistant-overlay";

function getPageRelativeRect(rect) {
  let currentWindow = window;
  let x = rect.x;
  let y = rect.y;

  while (currentWindow !== currentWindow.parent) {
    try {
      const frame = currentWindow.frameElement;
      if (!frame) break;
      const frameRect = frame.getBoundingClientRect();
      x += frameRect.x;
      y += frameRect.y;
      currentWindow = currentWindow.parent;
    } catch {
      break;
    }
  }

  const width = rect.width;
  const height = rect.height;
  const aspectRatio = height > 0 ? width / height : 0;

  return {
    x,
    y,
    width,
    height,
    area: width * height,
    aspectRatio,
    baseMatch: Math.abs(aspectRatio - 1136 / 640)
  };
}

function getLargestCanvasRect() {
  const canvases = [...document.querySelectorAll("canvas")];

  return canvases
    .map((canvas) => {
      const rect = canvas.getBoundingClientRect();
      return getPageRelativeRect(rect);
    })
    .filter((rect) => rect.width > 10 && rect.height > 10)
    .sort((a, b) => a.baseMatch - b.baseMatch || b.area - a.area)[0] ?? null;
}

function ensureOverlay(canvasRect) {
  let overlay = document.getElementById(OVERLAY_ID);

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.setAttribute("aria-live", "polite");
    overlay.style.position = "fixed";
    overlay.style.zIndex = "2147483646";
    overlay.style.pointerEvents = "none";
    overlay.style.userSelect = "none";
    document.documentElement.appendChild(overlay);
  }

  overlay.style.left = `${canvasRect.x}px`;
  overlay.style.top = `${canvasRect.y}px`;
  overlay.style.width = `${canvasRect.width}px`;
  overlay.style.height = `${canvasRect.height}px`;

  return overlay;
}

function clearOverlaySign() {
  const overlay = document.getElementById(OVERLAY_ID);
  if (!overlay) return;

  overlay.replaceChildren();
}

function renderOverlaySign(action) {
  const canvasRect = getLargestCanvasRect();
  if (!canvasRect || !["high", "low", "pass"].includes(action)) {
    clearOverlaySign();
    return;
  }

  const overlay = ensureOverlay(canvasRect);
  overlay.replaceChildren();

  const actionRegion = globalThis.GameScreen?.profile?.actions?.[action];
  if (!actionRegion) return;

  const sign = document.createElement("div");
  sign.style.position = "absolute";
  sign.style.left = `${actionRegion.x * canvasRect.width}px`;
  sign.style.top = `${actionRegion.y * canvasRect.height}px`;
  sign.style.width = `${actionRegion.width * canvasRect.width}px`;
  sign.style.height = `${actionRegion.height * canvasRect.height}px`;
  sign.style.boxSizing = "border-box";
  sign.style.border = "clamp(4px, 0.7vw, 10px) solid #ffd400";
  sign.style.borderRadius = "14px";
  sign.style.background = "rgba(255, 212, 0, 0.18)";
  sign.style.boxShadow = "0 0 18px 8px rgba(255, 212, 0, 0.75)";
  sign.style.pointerEvents = "none";
  sign.animate(
    [
      { transform: "scale(0.96)", opacity: 0.72 },
      { transform: "scale(1.04)", opacity: 1 },
      { transform: "scale(0.96)", opacity: 0.72 }
    ],
    { duration: 900, iterations: 5 }
  );

  const label = document.createElement("div");
  label.textContent = { high: "ハイ", low: "ロー", pass: "パス" }[action];
  label.style.position = "absolute";
  label.style.left = "50%";
  label.style.top = "50%";
  label.style.transform = "translate(-50%, -50%)";
  label.style.padding = "0.25em 0.55em";
  label.style.border = "3px solid #1b1b1b";
  label.style.borderRadius = "8px";
  label.style.color = "#111";
  label.style.background = "#ffd400";
  label.style.fontFamily = "sans-serif";
  label.style.fontSize = "clamp(18px, 2.4vw, 34px)";
  label.style.fontWeight = "800";
  label.style.whiteSpace = "nowrap";
  label.style.pointerEvents = "none";

  sign.appendChild(label);
  overlay.appendChild(sign);
}

window.addEventListener("resize", () => {
  const overlay = document.getElementById(OVERLAY_ID);
  if (!overlay) return;

  const canvasRect = getLargestCanvasRect();
  if (canvasRect) ensureOverlay(canvasRect);
});

browser.runtime.onMessage.addListener((message) => {
  if (message.type === "SHOW_ACTION_OVERLAY") {
    renderOverlaySign(message.action);
    return Promise.resolve({ shown: ["high", "low", "pass"].includes(message.action) });
  }

  if (message.type === "CLEAR_ACTION_OVERLAY") {
    clearOverlaySign();
    return Promise.resolve({ cleared: true });
  }

  if (message.type === "REQUEST_CAPTURE") {
    const gameFrame = document.querySelector("iframe#game_frame");
    const gameFrameRect = gameFrame
      ? (() => {
          const rect = getPageRelativeRect(gameFrame.getBoundingClientRect());
          const left = Math.max(0, rect.x);
          const top = Math.max(0, rect.y);
          const right = Math.min(window.innerWidth, rect.x + rect.width);
          const bottom = Math.min(window.innerHeight, rect.y + rect.height);
          const width = Math.max(0, right - left);
          const height = Math.max(0, bottom - top);

          return {
            x: left,
            y: top,
            width,
            height,
            area: width * height,
            visible: width > 10 && height > 10
          };
        })()
      : null;

    const canvases = [...document.querySelectorAll("canvas")];
    const candidates = canvases
      .map((canvas) => {
        const rect = canvas.getBoundingClientRect();
        return getPageRelativeRect(rect);
      })
      .filter((rect) => rect.width > 10 && rect.height > 10)
      .sort((a, b) => a.baseMatch - b.baseMatch || b.area - a.area);

    const fallbackRect = null;

    const visibleCanvas = candidates.find((candidate) =>
      candidate.x >= -1 &&
      candidate.y >= -1 &&
      candidate.x + candidate.width <= window.innerWidth + 1 &&
      candidate.y + candidate.height <= window.innerHeight + 1
    ) ?? null;

    return Promise.resolve({
      ready: visibleCanvas !== null,
      canvasCount: canvases.length,
      canvasCandidates: candidates,
      screenRect: visibleCanvas,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      frameUrl: location.href,
      frameInTab: window !== window.parent,
      gameFrameRect,
      baseWidth: globalThis.GameScreen?.baseWidth ?? 1136,
      baseHeight: globalThis.GameScreen?.baseHeight ?? 640
    });
  }

  return undefined;
});
