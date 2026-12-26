(()=>{
  const shortsLinks='a[href^="/shorts"],a[href*="youtube.com/shorts"],a[href*="m.youtube.com/shorts"]';
  const navParents='ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer,ytd-pivot-bar-item-renderer,ytm-pivot-bar-item-renderer,tp-yt-paper-tab,yt-tab-shape,li';
  function hideShortsLink(a,on){
    const parent=a.closest(navParents)||a;
    if(on)parent.style.setProperty("display","none","important");
    else parent.style.removeProperty("display");
  }
  function update(){
    chrome.storage.local.get("focusState").then(({focusState:s={}})=>{
      const on=s.activeUntil>Date.now()&&!!s.enabled?.youtubeShorts;
      document.querySelectorAll(shortsLinks).forEach(a=>hideShortsLink(a,on));
      document.querySelectorAll("ytd-reel-shelf-renderer").forEach(el=>{
        if(on)el.style.setProperty("display","none","important");
        else el.style.removeProperty("display");
      });
      if(s.activeUntil>Date.now()&&s.enabled?.highestVideoQuality){
        const v=document.querySelector("video");
        if(v&&!v.dataset.slQuality){
          v.dataset.slQuality="1";
          const b=document.querySelector(".ytp-settings-button");
          if(b)b.click();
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
  chrome.storage.onChanged.addListener((c,a)=>{if(a==="local"&&c.focusState)update();});
  setInterval(update,1200);
  update();
})();