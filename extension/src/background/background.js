const enabledHosts = ["play.games.dmm.co.jp"];
const enabledPaths = ["/game/flower-x"];

function isEnabledUrl(url) {
  if (!url) return false;

  try {
    const target = new URL(url);
    const hostEnabled = enabledHosts.includes(target.hostname);
    const pathEnabled = enabledPaths.some((path) =>
      target.pathname === path || target.pathname.startsWith(`${path}/`)
    );

    return hostEnabled && pathEnabled;
  } catch {
    return false;
  }
}

const activeSessions = new Map();

browser.runtime.onMessage.addListener(async (message, sender) => {
  if (message.type === "ACTIVATE_SESSION") {
    const tab = await browser.tabs.get(message.tabId);

    if (!isEnabledUrl(tab.url)) {
      return { active: false, reason: "unsupported-url" };
    }

    activeSessions.set(message.tabId, {
      tabId: message.tabId,
      url: tab.url,
      startedAt: Date.now()
    });

    await browser.runtime.sendMessage({
      type: "SESSION_CHANGED",
      active: true,
      tabId: message.tabId
    }).catch(() => undefined);

    return { active: true };
  }

  if (message.type === "DEACTIVATE_SESSION") {
    activeSessions.delete(message.tabId);
    await browser.runtime.sendMessage({
      type: "SESSION_CHANGED",
      active: false,
      tabId: message.tabId
    }).catch(() => undefined);
    return { active: false };
  }

  if (message.type === "SESSION_STATUS") {
    return { active: activeSessions.has(message.tabId) };
  }

  if (message.type === "CAPTURE_VISIBLE_TAB") {
    const tab = await browser.tabs.get(message.tabId);
    return {
      dataUrl: await browser.tabs.captureVisibleTab(tab.windowId, { format: "png" })
    };
  }

  return undefined;
});

browser.tabs.onRemoved.addListener((tabId) => activeSessions.delete(tabId));
