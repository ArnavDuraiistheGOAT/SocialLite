document.getElementById("close").addEventListener("click", () => chrome.runtime.sendMessage({ type: "sociallite:closeTab" }));
