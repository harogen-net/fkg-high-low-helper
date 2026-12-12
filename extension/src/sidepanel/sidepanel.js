const sessionStatus = document.querySelector("#sessionStatus");
const canvasCount = document.querySelector("#canvasCount");
const captureButton = document.querySelector("#capture");
const closeButton = document.querySelector("#closeSession");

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
    const response = await browser.tabs.sendMessage(tab.id, {
      type: "REQUEST_CAPTURE"
    });
    canvasCount.textContent = String(response?.canvasCount ?? 0);
  } catch {
    canvasCount.textContent = "取得不可";
  }
});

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

initialize();
