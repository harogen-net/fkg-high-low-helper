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
  const response = await browser.runtime.sendMessage({
    type: "ACTIVATE_SESSION",
    tabId
  });

  if (response?.active) {
    status.textContent = "セッションを開始しました。";
    activate.disabled = true;
  } else {
    status.textContent = "このページでは利用できません。対象URLを設定してください。";
  }
});

initialize();
