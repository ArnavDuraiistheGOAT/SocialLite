(()=> {
  // Match the same simple hide/restore behavior used for Instagram Reels.
  const shortsSelector=[
    'a[href^="/shorts"]',
    'a[href*="youtube.com/shorts"]',
    'a[title="Shorts"]',
    'a[aria-label="Shorts"]'
  ].join(",");
  const containers=[
    "ytd-guide-entry-renderer",
    "ytd-mini-guide-entry-renderer",
    "ytd-pivot-bar-item-renderer",
    "ytm-pivot-bar-item-renderer",
    "ytm-guide-entry-renderer",
    "tp-yt-paper-tab",
    "li",
    '[role="presentation"]'
  ].join(",");
  function update(){
    chrome.storage.local.get("focusState").then(({focusState:s={}})=>{
      const on=Number(s.activeUntil)>Date.now()&&!!s.enabled?.youtubeShorts;
      document.querySelectorAll(shortsSelector).forEach(a=>{
        const item=a.closest(containers)||a;
        if(on)item.style.setProperty("display","none","important");
        else item.style.removeProperty("display");
      });
      document.querySelectorAll("ytd-reel-shelf-renderer,ytm-reel-shelf-renderer").forEach(el=>{
        if(on)el.style.setProperty("display","none","important");
        else el.style.removeProperty("display");
      });
      if(s.activeUntil>Date.now()&&s.enabled?.highestVideoQuality){
        const v=document.querySelector("video");
        if(v&&!v.dataset.slQuality){
          v.dataset.slQuality="1";
          const b=document.querySelector(".ytp-settings-button");if(b)b.click();
          setTimeout(()=>{
            const q=[...document.querySelectorAll(".ytp-menuitem")].find(x=>/quality/i.test(x.innerText||""));
            if(q){q.click();setTimeout(()=>{
              const h=[...document.querySelectorAll(".ytp-menuitem")].find(x=>/higher picture quality|2160p|1440p|1080p/i.test(x.innerText||""));
              if(h)h.click();
            },300);}
          },300);
        }
      }
    }).catch(()=>{});
  }
  new MutationObserver(update).observe(document.documentElement,{childList:true,subtree:true});
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==="local"&&changes.focusState)update();
  });
  update();
})();