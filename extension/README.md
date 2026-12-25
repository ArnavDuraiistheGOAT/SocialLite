# SocialLite Chrome extension

A SocialLite-branded version of the Latent extension. It connects to an active Latent study session, receives the session's block rules, locally redirects matching tabs, and offers an optional camera-guided movement break.

## Install in Chrome

1. Download and extract the extension ZIP (or this repository).
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this `extension` folder (the folder containing `manifest.json`).
4. Open https://latentex.vercel.app/session.html and start a session with blocking rules configured.
5. Open the SocialLite toolbar popup to check connection status or pause/resume blocking.

## Movement break and privacy

A blocked page offers a movement break with squats, push-ups, or sit-ups. The user can grant camera permission and use local MediaPipe pose tracking to estimate repetitions. Skipping is always available. Video is processed in the browser tab and is not uploaded or saved by this extension. The pose model and MediaPipe library are downloaded from public CDNs when the camera feature starts.

Blocking and URL matching stay on the device and are active only while a Latent study session is connected and supplying rules. This is an unpacked developer-mode extension, not a Chrome Web Store release.
