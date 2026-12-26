const FEATURES={
 instagramReels:{filters:["||instagram.com/reels","||instagram.com/reel"]},
 instagramExplore:{filters:["||instagram.com/explore"]},
 youtubeShorts:{filters:["||youtube.com/shorts"]},
 snapchatSpotlight:{filters:["||snapchat.com/spotlight"]},
 tiktokFeed:{filters:[]}
};
const ALARM="sociallite-focus-end";
const DEFAULT={enabled:{instagramReels:false,instagramStories:false,instagramExplore:false,youtubeShorts:false,snapchatSpotlight:false,tiktokFeed:false,highestVideoQuality:false},blockedSites:[],activeUntil:0,durationMinutes:25,sessionPaused:false,pausedRemaining:0};
async function getState(){const d=await chrome.storage.local.get("focusState"),s=d.focusState||{},enabled={...DEFAULT.enabled,...(s.enabled||{})};delete enabled.blockWebsites;return {...DEFAULT,...s,enabled,blockedSites:Array.isArray(s.blockedSites)?s.blockedSites:[]};}
function normalizeDomain(v){try{const raw=String(v||"").trim();if(!raw)return null;const u=new URL(raw.includes("://")?raw:"https://"+raw),h=u.hostname.toLowerCase().replace(/^www\./,"");if(!h||!h.includes(".")||/[^a-z0-9.-]/.test(h)||h.startsWith(".")||h.endsWith("."))return null;return h;}catch(_){return null;}}
function onHost(h,d){return h===d||h.endsWith("."+d);}
function isBlockedUrl(raw,s){try{const u=new URL(raw),h=u.hostname.toLowerCase(),p=u.pathname.toLowerCase();if(s.blockedSites.some(d=>onHost(h,d)))return true;if(s.enabled.instagramReels&&onHost(h,"instagram.com")&&/^\/reels?(\/|$)/.test(p))return true;if(s.enabled.instagramExplore&&onHost(h,"instagram.com")&&p.startsWith("/explore"))return true;if(s.enabled.youtubeShorts&&onHost(h,"youtube.com")&&(p==="/shorts"||p.startsWith("/shorts/")))return true;if(s.enabled.snapchatSpotlight&&onHost(h,"snapchat.com")&&p.startsWith("/spotlight"))return true;if(s.enabled.tiktokFeed&&onHost(h,"tiktok.com")&&(p==="/"||p.startsWith("/foryou")))return true;}catch(_){}return false;}
async function applyRules(s){const rules=[];if(s.activeUntil>Date.now()){let id=1;const add=f=>rules.push({id:id++,priority:1,action:{type:"redirect",redirect:{extensionPath:"/blocked.html"}},condition:{urlFilter:f,resourceTypes:["main_frame"]}});for(const [k,v] of Object.entries(FEATURES))if(s.enabled[k])v.filters.forEach(add);s.blockedSites.forEach(d=>add("||"+d+"/"));}const old=await chrome.declarativeNetRequest.getDynamicRules();await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:old.map(x=>x.id),addRules:rules});}
async function enforceOpenTabs(s){if(s.activeUntil<=Date.now())return;const tabs=await chrome.tabs.query({}),page=chrome.runtime.getURL("blocked.html");await Promise.all(tabs.map(async t=>{if(t.id&&t.url&&!t.url.startsWith("chrome-extension:")&&isBlockedUrl(t.url,s))try{await chrome.tabs.update(t.id,{url:page});}catch(_){}}));}
async function save(s){await chrome.storage.local.set({focusState:s});await applyRules(s);await enforceOpenTabs(s);}
async function expire(){const s=await getState();if(s.activeUntil&&s.activeUntil<=Date.now()){s.activeUntil=0;s.sessionPaused=false;s.pausedRemaining=0;s.enabled={...DEFAULT.enabled};await save(s);await chrome.alarms.clear(ALARM);}return s;}
async function restore(){const s=await expire();if(s.activeUntil>Date.now())chrome.alarms.create(ALARM,{when:s.activeUntil});await applyRules(s);await enforceOpenTabs(s);}
chrome.runtime.onInstalled.addListener(restore);chrome.runtime.onStartup.addListener(restore);
chrome.alarms.onAlarm.addListener(async a=>{if(a.name!==ALARM)return;const s=await getState();s.activeUntil=0;s.sessionPaused=false;s.pausedRemaining=0;s.enabled={...DEFAULT.enabled};await save(s);});
chrome.runtime.onMessage.addListener((m,sender,reply)=>{(async()=>{const s=await expire();
 if(m?.type==="sociallite:getState"){reply({ok:true,...s,now:Date.now()});return;}
 if(m?.type==="sociallite:addSite"){const d=normalizeDomain(m.site);if(!d)throw Error("Enter a valid domain, such as example.com.");if(!s.blockedSites.includes(d))s.blockedSites.push(d);s.blockedSites=s.blockedSites.slice(0,50);await save(s);reply({ok:true,...s});return;}
 if(m?.type==="sociallite:removeSite"){s.blockedSites=s.blockedSites.filter(x=>x!==m.site);await save(s);reply({ok:true,...s});return;}
 if(m?.type==="sociallite:start"){const n=Math.max(1,Math.min(240,Number(m.minutes)||25));if(!Object.values(s.enabled).some(Boolean)&&!s.blockedSites.length)throw Error("Choose at least one app feature or add a website first.");s.durationMinutes=n;s.activeUntil=Date.now()+n*60000;s.sessionPaused=false;s.pausedRemaining=0;await save(s);await chrome.alarms.clear(ALARM);chrome.alarms.create(ALARM,{when:s.activeUntil});reply({ok:true,...s});return;}
 if(m?.type==="sociallite:pause"){if(s.activeUntil<=Date.now())throw Error("There is no running session to pause.");s.pausedRemaining=Math.max(0,s.activeUntil-Date.now());s.activeUntil=0;s.sessionPaused=true;await chrome.alarms.clear(ALARM);await save(s);reply({ok:true,...s});return;}
 if(m?.type==="sociallite:resume"){if(!s.sessionPaused||s.pausedRemaining<=0)throw Error("There is no paused session to resume.");s.activeUntil=Date.now()+s.pausedRemaining;s.pausedRemaining=0;s.sessionPaused=false;await save(s);await chrome.alarms.clear(ALARM);chrome.alarms.create(ALARM,{when:s.activeUntil});reply({ok:true,...s});return;}
 if(m?.type==="sociallite:toggleGroup"){if(!Array.isArray(m.features)||!m.features.length||m.features.some(k=>!Object.hasOwn(DEFAULT.enabled,k)))throw Error("Unknown app feature.");for(const k of m.features)s.enabled[k]=!!m.enabled;await save(s);reply({ok:true,...s});return;}
 if(m?.type==="sociallite:toggle"){if(!Object.hasOwn(DEFAULT.enabled,m.feature))throw Error("Unknown feature.");s.enabled[m.feature]=!!m.enabled;await save(s);reply({ok:true,...s});return;}
 if(m?.type==="sociallite:stop"){s.activeUntil=0;s.sessionPaused=false;s.pausedRemaining=0;s.enabled={...DEFAULT.enabled};await chrome.alarms.clear(ALARM);await save(s);reply({ok:true,...s});return;}
 throw Error("Unsupported request.");
 })().catch(e=>reply({ok:false,error:e.message}));return true;});