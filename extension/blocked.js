const names = { instagram: "Instagram Reels", tiktok: "TikTok", youtube: "YouTube Shorts" };
const service = new URLSearchParams(location.search).get("service");
document.getElementById("message").textContent = (names[service] || "This feed") + " is paused while your SocialLite focus timer is running. You can return when your session ends.";
document.getElementById("close").addEventListener("click", () => chrome.runtime.sendMessage({ type: "sociallite:closeTab" }));