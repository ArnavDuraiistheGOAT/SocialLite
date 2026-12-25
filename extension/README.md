# SocialLite Chrome extension

Standalone website blocker. It does not connect to Latent or any other website.

## What it blocks
- Instagram Reels paths (regular Instagram pages remain available).
- TikTok on the web.
- YouTube Shorts paths (regular YouTube pages remain available).

## Install
1. Download and extract the extension ZIP.
2. Open chrome://extensions and enable Developer mode.
3. Click Load unpacked and select this extension folder (the folder containing manifest.json).
4. Pin SocialLite from Chrome's extensions menu if desired.

## Use
1. Open the SocialLite popup.
2. Switch ON the services you want blocked.
3. Choose a focus duration and select Start focus timer.
4. The selected sites/feeds are blocked until the timer expires. You can switch services on or off during the active timer, or end the session early.
5. When the timer expires or is ended, all blocking switches turn OFF.

This extension blocks websites in Chrome only. It cannot block content inside native iOS or Android apps. Settings and timer state are stored locally using Chrome storage. Matching main-frame URLs are redirected to the bundled blocked page using Chrome's Declarative Net Request API.
