const $ = id => document.getElementById(id);
const keys = ["instagram", "tiktok", "youtube"];
let state = null, tick = null;
function remainingText(ms) { const seconds = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0"); }
function readableDuration(value) { const minutes = Number(value) || 1; const hours = Math.floor(minutes / 60); const remainder = minutes % 60; return hours ? (remainder ? hours + " hr " + remainder + " min" : hours + (hours === 1 ? " hour" : " hours")) : minutes + " min"; }
function setDuration(value) {
  const minutes = Math.max(1, Math.min(240, Math.round(Number(value) || 1)));
  $("minutes").value = minutes;
  $("duration-range").value = minutes;
  $("duration-readable").textContent = "· " + readableDuration(minutes);
}
function render(next) {
  state = next;
  const active = state.activeUntil > Date.now();
  for (const key of keys) { $(key).checked = !!state.enabled[key]; $(key).disabled = false; }
  $("minutes").disabled = active;
  $("duration-range").disabled = active;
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
$("minutes").addEventListener("input", () => setDuration($("minutes").value));
$("minutes").addEventListener("change", () => setDuration($("minutes").value));
$("duration-range").addEventListener("input", () => setDuration($("duration-range").value));
$("start").addEventListener("click", async () => {
  try { setDuration($("minutes").value); render(await request({ type: "sociallite:start", minutes: Number($("minutes").value) })); $("status").textContent = "Focus timer started. Selected feeds are blocked."; }
  catch (error) { $("status").textContent = error.message; }
});
$("stop").addEventListener("click", async () => {
  try { render(await request({ type: "sociallite:stop" })); $("status").textContent = "Focus session ended. Blocking is off."; }
  catch (error) { $("status").textContent = error.message; }
});
setDuration(25);
refresh();