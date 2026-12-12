export const URL_POLICY = {
  enabledHosts: ["example.invalid"],
  enabledPaths: ["/"]
};

export function isEnabledUrl(url) {
  if (!url) return false;

  try {
    const target = new URL(url);
    return URL_POLICY.enabledHosts.includes(target.hostname);
  } catch {
    return false;
  }
}
