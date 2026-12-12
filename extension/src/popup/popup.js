const status = document.querySelector("#status");
const activate = document.querySelector("#activate");

async function initialize() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];

  if (!tab?.url) {
    status.textContent = "対象タブを確認できません。";
    activate.disabled = true;
    return;
  }

  let hostname = "";
  try {
    hostname = new URL(tab.url).hostname;
  } catch {
    hostname = tab.url;
  }

  status.textContent = `現在のホスト: ${hostname}`;
  activate.dataset.tabId = String(tab.id);
}

activate.addEventListener("click", async () => {
  const tabId = Number(activate.dataset.tabId);
  let sidebarOpen;

  try {
    sidebarOpen = browser.sidebarAction.open();
  } catch (error) {
    console.error(error);
  }

  try {
    const response = await browser.runtime.sendMessage({
      type: "ACTIVATE_SESSION",
      tabId
    });

    if (!response?.active) {
      status.textContent = "このページでは利用できません。対象URLを確認してください。";
      return;
    }

    activate.disabled = true;

    await browser.runtime.sendMessage({
      type: "SESSION_CHANGED",
      active: true,
      tabId
    }).catch(() => undefined);

    try {
      await sidebarOpen;
      status.textContent = "セッションを開始し、サイドバーを開きました。";
    } catch (error) {
      console.error(error);
      status.textContent = "セッション開始済み。サイドバーを手動で開いてください。";
    }
  } catch (error) {
    console.error(error);
    status.textContent = "起動処理に失敗しました。拡張機能を再読み込みしてください。";
  }
});

initialize();
