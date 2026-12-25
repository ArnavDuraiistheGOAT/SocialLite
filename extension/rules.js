function parseRule(line) {
  let s = String(line).trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/^www\./, "");
  s = s.split(/[?#]/)[0].replace(/\/+$/, "");
  const i = s.indexOf("/"), host = (i < 0 ? s : s.slice(0, i)).split(":")[0];
  if (!host || !/^[a-z0-9.-]+$/.test(host)) return null;
  return { host, path: i < 0 ? "" : s.slice(i), text: s };
}
function matchesRule(rule, url) {
  let u; try { u = new URL(url); } catch { return false; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (host !== rule.host && !host.endsWith("." + rule.host)) return false;
  if (!rule.path) return true;
  const path = u.pathname.toLowerCase();
  return path === rule.path || path.startsWith(rule.path + "/");
}