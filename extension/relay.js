let port = null, wanted = false, timer = null, rules = [];
const toPage = (message) => window.postMessage({ source: "latent-ext", ...message }, location.origin);
const send = (message) => { try { if (port) port.postMessage(message); } catch { /* reconnect */ } };
const clean = (items) => Array.isArray(items) ? items.filter((item) => typeof item === "string").slice(0, 100).map((item) => item.slice(0, 200)) : [];
function connect() {
  if (port || !wanted) return;
  port = chrome.runtime.connect({ name: "latent" });
  port.onMessage.addListener((message) => toPage({ type: "site", blocked: !!message.blocked, rule: message.rule || null }));
  port.onDisconnect.addListener(() => { port = null; if (wanted) setTimeout(connect, 500); });
  send({ rules }); clearInterval(timer); timer = setInterval(() => send({ ping: 1 }), 20000);
}
window.addEventListener("message", (event) => {
  const message = event.data;
  if (event.source !== window || !message || message.target !== "latent-ext") return;
  if (message.type === "ping") toPage({ type: "ready" });
  if (message.type === "subscribe") { wanted = true; rules = clean(message.rules); if (port) send({ rules }); else connect(); }
  if (message.type === "rules") { rules = clean(message.rules); send({ rules }); }
  if (message.type === "unsubscribe") { wanted = false; clearInterval(timer); send({ rules: [] }); if (port) port.disconnect(); port = null; }
});
toPage({ type: "ready" });