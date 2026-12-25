const $ = id => document.getElementById(id);
const keys = ["instagram", "tiktok", "youtube"];
let state = null, tick = null;
function remainingText(ms) { const seconds = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0"); }
function render(next) {
  state = next;
  const active = state.activeUntil > Date.now();
  for (const key of keys) { $(key).checked = !!state.enabled[key]; $(key).disabled = !active; }
  $("minutes").disabled = active;
  $("start").hidden = active;
  $("stop").hidden = !active;
  $("state").textContent = active ? "Focus session active" : "Not blocking";
  $("remaining").textContent = active ? remainingText(state.activeUntil - Date.now()) : "--:--";
  if (tick) clearInterval(tick);
  if (active) tick = setInterval(() => { const left = state.activeUntil - Date.now(); $("remaining").textContent = remainingText(left); if (left <= 0) refresh(); }, 1000);
}
async function request(message) { const response = await chrome.runtime.sendMessage(message); if (!response?.ok) throw new Error(response?.error || "Request failed"); return response; }
async function refresh() { try { render(await request({ type: "sociallite:getState" })); } catch (error) { $("status").textContent = error.message; } }
for (const key of keys) $(key).addEventListener("change", async () => {
  try { render(await request({ type: "sociallite:toggle", service: key, enabled: $(key).checked })); $("status").textContent = ""; }
  catch (error) { $("status").textContent = error.message; refresh(); }
});
$("start").addEventListener("click", async () => {
  try { render(await request({ type: "sociallite:start", minutes: Number($("minutes").value) })); $("status").textContent = "Focus timer started. Selected feeds are blocked."; }
  catch (error) { $("status").textContent = error.message; }
});
$("stop").addEventListener("click", async () => {
  try { render(await request({ type: "sociallite:stop" })); $("status").textContent = "Focus session ended. Blocking is off."; }
  catch (error) { $("status").textContent = error.message; }
});
refresh();