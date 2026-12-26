# SocialLite Chrome extension

Standalone local-first Manifest V3 extension. It does not connect to Latent or a remote service.

## Feed controls
- Instagram Reels: hide navigation and block Reels routes.
- Instagram Explore: hide navigation and block Explore routes.
- YouTube Shorts: hide Shorts navigation/sections and block Shorts routes.
- Snapchat Spotlight: hide Spotlight navigation.
- TikTok: best-effort hiding of For You/recommended feed elements.
- YouTube: best-effort preference for higher available player quality.

## Focus controls
- Add up to 50 custom website domains.
- Set a focus duration from 1 to 240 minutes.
- Selected restrictions run during the timer; ending or expiring resets all switches.
- Preferences are stored locally in Chrome storage.

## Install
1. Open chrome://extensions and enable Developer mode.
2. Choose Load unpacked and select the extension folder containing manifest.json.
3. Pin SocialLite if desired.

## Limitations
This affects websites in Chrome, not native mobile apps. Feed selectors are best-effort because platform interfaces change. Higher video quality is best-effort and only attempts YouTube's exposed player settings; adaptive playback may override it. Test each feature after installing.
