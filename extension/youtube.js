(()=> {
  const marker="data-sociallite-shorts-hidden";
  const navSelector="ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer,ytd-pivot-bar-item-renderer,ytm-pivot-bar-item-renderer,ytm-guide-entry-renderer,tp-yt-paper-tab";
  function isShortsLink(a){
    try{
      const u=new URL(a.href,location.href);
      if(u.hostname.endsWith("youtube.com")&&(u.pathname==="/shorts"||u.pathname.startsWith("/shorts/")))return true;
    }catch(_){}
    const label=[a.getAttribute("aria-label"),a.getAttribute("title"),a.innerText,a.textContent].filter(Boolean).join(" ").trim();
    return /^shorts$/i.test(label);
  }
  function setHidden(el,on){
    if(!el)return;
    if(on){
      if(!el.hasAttribute(marker)){
        el.setAttribute(marker,"1");
        el.dataset.slOldDisplay=el.style.getPropertyValue("display");
        el.dataset.slOldPriority=el.style.getPropertyPriority("display");
      }
      el.style.setProperty("display","none","important");
    }else if(el.hasAttribute(marker)){
      const old=el.dataset.slOldDisplay||"",priority=el.dataset.slOldPriority||"";
      if(old)el.style.setProperty("display",old,priority);else el.style.removeProperty("display");
      el.removeAttribute(marker);delete el.dataset.slOldDisplay;delete el.dataset.slOldPriority;
    }
  }
  function update(){
    chrome.storage.local.get("focusState").then(({focusState:s={}})=>{
      const active=Number(s.activeUntil)>Date.now(),on=active&&!!s.enabled?.youtubeShorts;
      document.querySelectorAll("a[href]").forEach(a=>{
        if(!isShortsLink(a))return;
        const target=a.closest(navSelector)||a.closest("ytd-rich-section-renderer")||a.parentElement||a;
        setHidden(target,on);
      });
      document.querySelectorAll("ytd-reel-shelf-renderer,ytm-reel-shelf-renderer").forEach(el=>setHidden(el,on));
      if(active&&s.enabled?.highestVideoQuality){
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
  let queued=false;
  const observer=new MutationObserver(()=>{if(queued)return;queued=true;setTimeout(()=>{queued=false;update();},100);});
  observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["href","aria-label","title"]});
  chrome.storage.onChanged.addListener((c,a)=>{if(a==="local"&&c.focusState)update();});
  setInterval(update,1000);update();
})();