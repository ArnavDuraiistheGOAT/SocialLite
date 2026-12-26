(() => {
  const isBlockedRoute = (url, enabled) => {
    const host = url.hostname.toLowerCase();
    const path = url.pathname.toLowerCase();
    const onHost = domain => host === domain || host.endsWith("." + domain);

    if (enabled.instagram && onHost("instagram.com")) return true;
    if (enabled.tiktok && onHost("tiktok.com")) return true;
    if (enabled.youtube && onHost("youtube.com") &&
        (path === "/shorts" || path.startsWith("/shorts/"))) return true;
    return false;
  };

  let lastCheckedUrl = "";
  let checking = false;
  let rerunRequested = false;

  async function checkRoute() {
    if (location.protocol === "chrome-extension:") return;
    if (checking) {
      rerunRequested = true;
      return;
    }

    const current = location.href;
    if (current === lastCheckedUrl) return;
    checking = true;

    try {
      const data = await chrome.storage.local.get("focusState");
      const state = data.focusState;
      if (state && state.activeUntil > Date.now() &&
          isBlockedRoute(new URL(current), state.enabled || {})) {
        location.replace(chrome.runtime.getURL("blocked.html"));
        return;
      }
      lastCheckedUrl = current;
    } catch (_) {
      lastCheckedUrl = current;
    } finally {
      checking = false;
      if (rerunRequested || location.href !== lastCheckedUrl) {
        rerunRequested = false;
        setTimeout(checkRoute, 0);
      }
    }
  }

  const originalPushState = history.pushState;
  history.pushState = function(...args) {
    const result = originalPushState.apply(this, args);
    setTimeout(checkRoute, 0);
    return result;
  };

  const originalReplaceState = history.replaceState;
  history.replaceState = function(...args) {
    const result = originalReplaceState.apply(this, args);
    setTimeout(checkRoute, 0);
    return result;
  };

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.focusState) {
      lastCheckedUrl = "";
      checkRoute();
    }
  });

  addEventListener("popstate", checkRoute);
  addEventListener("pageshow", checkRoute);
  setInterval(checkRoute, 500);
  checkRoute();
})();
