importScripts("rules.js");
const ports = new Set();
const EXERCISE = chrome.runtime.getURL("exercise.html");
const BLOCKED = chrome.runtime.getURL("blocked.html");
let rules = [], paused = false, blockedCount = 0;
let sessionUrl = "https://latentex.vercel.app/session.html";
function isInternal(url) { return typeof url === "string" && (url.startsWith(chrome.runtime.getURL("")) || url.startsWith("chrome://") || url.startsWith("chrome-extension://")); }
async function enforce(tab) {
  if (paused || !rules.length || !tab?.id || !tab.url || isInternal(tab.url)) return;
  const rule = rules.find((item) => matchesRule(item, tab.url));
  if (!rule) return;
  const dest = `${EXERCISE}?rule=${encodeURIComponent(rule.text)}&u=${encodeURIComponent(tab.url.slice(0, 500))}&return=${encodeURIComponent(sessionUrl)}`;
  try { blockedCount++; await chrome.tabs.update(tab.id, { url: dest }); } catch { /* tab may close */ }
}
async function sweep() { for (const tab of await chrome.tabs.query({})) await enforce(tab); }
async function report() {
  let blocked = false, rule = null;
  try {
    const win = await chrome.windows.getLastFocused({ populate: true });
    const tab = win.focused && win.tabs.find((item) => item.active);
    if (tab?.url?.startsWith(EXERCISE) || tab?.url?.startsWith(BLOCKED)) { blocked = true; rule = new URL(tab.url).searchParams.get("rule"); }
  } catch { /* no focused window */ }
  for (const port of ports) { try { port.postMessage({ blocked, rule }); } catch { /* disconnected */ } }
}
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "latent") return;
  ports.add(port);
  try { sessionUrl = new URL(port.sender.url).href; } catch { /* default URL */ }
  port.onMessage.addListener((message) => { if (message && Array.isArray(message.rules)) { rules = message.rules.map(parseRule).filter(Boolean).slice(0, 100); sweep().then(report); } });
  port.onDisconnect.addListener(() => { ports.delete(port); if (!ports.size) { rules = []; paused = false; } });
  report();
});
chrome.tabs.onUpdated.addListener((id, info, tab) => { if (info.url || info.status === "loading") enforce(tab).then(report); else report(); });
chrome.tabs.onActivated.addListener(async ({ tabId }) => { try { await enforce(await chrome.tabs.get(tabId)); } catch { /* closed */ } report(); });
chrome.windows.onFocusChanged.addListener(report);
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type === "sociallite:closeTab") { if (sender.tab?.id) chrome.tabs.remove(sender.tab.id); reply({ ok: true }); return true; }
  if (message?.type === "sociallite:getStatus") { reply({ connected: ports.size > 0, active: ports.size > 0 && rules.length > 0, paused, ruleCount: rules.length, blockedCount }); return true; }
  if (message?.type === "sociallite:setPaused") { paused = !!message.paused; if (!paused) sweep().then(report); report(); reply({ ok: true, paused }); return true; }
});