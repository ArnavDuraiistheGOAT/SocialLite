const $ = (id) => document.getElementById(id);
async function refresh() {
  try {
    const status = await chrome.runtime.sendMessage({ type: "sociallite:getStatus" });
    $("dot").classList.toggle("on", status.active && !status.paused);
    $("status").textContent = !status.connected ? "No active study session" : status.paused ? "Blocking paused" : status.active ? "Blocking is active" : "Session connected · no rules";
    $("rules").textContent = status.ruleCount; $("count").textContent = status.blockedCount;
    $("toggle").disabled = !status.connected; $("toggle").textContent = status.paused ? "Resume blocking" : "Pause blocking";
    $("toggle").dataset.paused = String(status.paused);
  } catch { $("status").textContent = "Could not connect to the study session"; }
}
$("toggle").addEventListener("click", async () => { await chrome.runtime.sendMessage({ type: "sociallite:setPaused", paused: $("toggle").dataset.paused !== "true" }); refresh(); });
refresh();