(() => {
  const isBlockedRoute = (url, enabled) => {
    const path = url.pathname.toLowerCase();
    const host = url.hostname.toLowerCase();
    const instagramHost = host === "instagram.com" || host.endsWith(".instagram.com");
    const youtubeHost = host === "youtube.com" || host.endsWith(".youtube.com");
    if (enabled.instagram && instagramHost && (path.includes("/reel/") || path.includes("/reels/") || path === "/reels")) return true;
    if (enabled.tiktok && (host === "tiktok.com" || host.endsWith(".tiktok.com"))) return true;
    if (enabled.youtube && youtubeHost && (path === "/shorts" || path.startsWith("/shorts/"))) return true;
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
      if (state && state.activeUntil > Date.now() && isBlockedRoute(new URL(current), state.enabled || {})) {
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
  addEventListener("popstate", checkRoute);
  addEventListener("pageshow", checkRoute);
  // Catch route changes made by app routers that bypass the wrapped history methods.
  setInterval(checkRoute, 400);
  checkRoute();
})();
