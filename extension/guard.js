(() => {
  const isBlockedRoute = (url, enabled) => {
    if (!enabled) return false;
    const path = url.pathname.toLowerCase();
    const host = url.hostname.toLowerCase();
    if (enabled.instagram && (host === "instagram.com" || host.endsWith(".instagram.com")) && /^\\/(reel|reels)(\\/|$)/.test(path)) return true;
    if (enabled.tiktok && (host === "tiktok.com" || host.endsWith(".tiktok.com"))) return true;
    if (enabled.youtube && (host === "youtube.com" || host.endsWith(".youtube.com")) && /^\\/shorts(\\/|$)/.test(path)) return true;
    return false;
  };
  let lastUrl = "";
  let checking = false;
  async function checkRoute() {
    if (checking || location.protocol === "chrome-extension:") return;
    const current = location.href;
    if (current === lastUrl) return;
    lastUrl = current;
    checking = true;
    try {
      const data = await chrome.storage.local.get("focusState");
      const state = data.focusState;
      if (!state || !state.activeUntil || state.activeUntil <= Date.now()) return;
      if (isBlockedRoute(new URL(current), state.enabled || {})) {
        location.replace(chrome.runtime.getURL("blocked.html"));
      }
    } catch (_) {
      // Leave the page unchanged if extension storage is unavailable.
    } finally {
      checking = false;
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
  addEventListener("popstate", checkRoute);
  addEventListener("pageshow", checkRoute);
  checkRoute();
})();
