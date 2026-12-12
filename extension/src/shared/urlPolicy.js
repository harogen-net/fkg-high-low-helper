export const URL_POLICY = {
  enabledHosts: ["play.games.dmm.co.jp"],
  enabledPaths: ["/game/flower-x"]
};

export function isEnabledUrl(url) {
  if (!url) return false;

  try {
    const target = new URL(url);
    const hostEnabled = URL_POLICY.enabledHosts.includes(target.hostname);
    const pathEnabled = URL_POLICY.enabledPaths.some((path) =>
      target.pathname === path || target.pathname.startsWith(`${path}/`)
    );

    return hostEnabled && pathEnabled;
  } catch {
    return false;
  }
}
