const SERVICES = {
  instagram: { title: "Instagram", filters: ["||instagram.com/"] },
  tiktok: { title: "TikTok", filters: ["||tiktok.com/"] },
  youtube: { title: "YouTube Shorts", filters: ["||youtube.com/shorts"] }
};

const ALARM = "sociallite-focus-end";
const DEFAULT_STATE = {
  enabled: { instagram: false, tiktok: false, youtube: false },
  activeUntil: 0,
  durationMinutes: 25
};

async function getState() {
  const data = await chrome.storage.local.get("focusState");
  return {
    ...DEFAULT_STATE,
    ...(data.focusState || {}),
    enabled: { ...DEFAULT_STATE.enabled, ...(data.focusState?.enabled || {}) }
  };
}

function isBlockedUrl(rawUrl, state) {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    const path = url.pathname.toLowerCase();
    const onHost = domain => host === domain || host.endsWith("." + domain);

    if (state.enabled.instagram && onHost("instagram.com")) return true;
    if (state.enabled.tiktok && onHost("tiktok.com")) return true;
    if (state.enabled.youtube && onHost("youtube.com") &&
        (path === "/shorts" || path.startsWith("/shorts/"))) return true;
  } catch (_) {
    return false;
  }
  return false;
}

async function applyRules(state) {
  const rules = [];
  if (state.activeUntil > Date.now()) {
    let id = 1;
    for (const [key, service] of Object.entries(SERVICES)) {
      if (!state.enabled[key]) continue;
      for (const filter of service.filters) {
        rules.push({
          id: id++,
          priority: 1,
          action: {
            type: "redirect",
            redirect: { extensionPath: "/blocked.html" }
          },
          condition: {
            urlFilter: filter,
            resourceTypes: ["main_frame"]
          }
        });
      }
    }
  }

  // Remove every previous dynamic rule so old versions cannot leave stale rules behind.
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map(rule => rule.id),
    addRules: rules
  });
}

async function enforceOpenTabs(state) {
  if (state.activeUntil <= Date.now()) return;
  const tabs = await chrome.tabs.query({});
  const blockedPage = chrome.runtime.getURL("blocked.html");

  await Promise.all(tabs.map(async tab => {
    if (!tab.id || !tab.url || tab.url.startsWith("chrome-extension:")) return;
    if (isBlockedUrl(tab.url, state)) {
      try {
        await chrome.tabs.update(tab.id, { url: blockedPage });
      } catch (_) {
        // A tab may close or navigate while enforcement is running.
      }
    }
  }));
}

async function saveState(state) {
  await chrome.storage.local.set({ focusState: state });
  await applyRules(state);
  await enforceOpenTabs(state);
}

async function expireIfNeeded() {
  const state = await getState();
  if (state.activeUntil && state.activeUntil <= Date.now()) {
    state.activeUntil = 0;
    state.enabled = { instagram: false, tiktok: false, youtube: false };
    await saveState(state);
    await chrome.alarms.clear(ALARM);
  }
  return state;
}

chrome.runtime.onInstalled.addListener(async () => {
  const state = await expireIfNeeded();
  if (state.activeUntil > Date.now()) chrome.alarms.create(ALARM, { when: state.activeUntil });
  await applyRules(state);
  await enforceOpenTabs(state);
});

chrome.runtime.onStartup.addListener(async () => {
  const state = await expireIfNeeded();
  if (state.activeUntil > Date.now()) chrome.alarms.create(ALARM, { when: state.activeUntil });
  await applyRules(state);
  await enforceOpenTabs(state);
});

chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== ALARM) return;
  const state = await getState();
  state.activeUntil = 0;
  state.enabled = { instagram: false, tiktok: false, youtube: false };
  await saveState(state);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    const state = await expireIfNeeded();

    if (message?.type === "sociallite:getState") {
      sendResponse({ ok: true, ...state, now: Date.now() });
      return;
    }

    if (message?.type === "sociallite:start") {
      const minutes = Math.max(1, Math.min(240, Number(message.minutes) || 25));
      if (!Object.values(state.enabled).some(Boolean)) {
        throw new Error("Turn on at least one service first.");
      }
      state.durationMinutes = minutes;
      state.activeUntil = Date.now() + minutes * 60000;
      await saveState(state);
      await chrome.alarms.clear(ALARM);
      chrome.alarms.create(ALARM, { when: state.activeUntil });
      sendResponse({ ok: true, ...state });
      return;
    }

    if (message?.type === "sociallite:toggle") {
      if (!Object.hasOwn(SERVICES, message.service)) throw new Error("Unknown service.");
      state.enabled[message.service] = !!message.enabled;
      await saveState(state);
      sendResponse({ ok: true, ...state });
      return;
    }

    if (message?.type === "sociallite:stop") {
      state.activeUntil = 0;
      state.enabled = { instagram: false, tiktok: false, youtube: false };
      await chrome.alarms.clear(ALARM);
      await saveState(state);
      sendResponse({ ok: true, ...state });
      return;
    }

    if (message?.type === "sociallite:closeTab" && sender.tab?.id) {
      await chrome.tabs.remove(sender.tab.id);
      sendResponse({ ok: true });
      return;
    }

    throw new Error("Unsupported request.");
  })().catch(error => sendResponse({ ok: false, error: error.message }));
  return true;
});
