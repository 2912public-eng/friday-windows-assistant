# FRIDAY Mobile

An installable, responsive web app for Android and iPhone browsers. It runs its own chat, tasks, notes and timers on the phone. Desktop FRIDAY remains unchanged.

## Android APK

The Android project uses Capacitor. Build the web assets, then sync them into the Android project.

~~~sh
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
~~~

On Windows, use `gradlew.bat assembleDebug`. The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. It is debug-signed for direct testing. Android builds use Java 17 and Android SDK 34.

The APK includes the interface and local task, note and timer features. Local Qwen still requires WebGPU support in the phone's Android System WebView and a first model download. Some WebViews do not expose WebGPU. The microphone button uses Android's on-device recognizer on supported Android 12+ devices. Read-aloud uses an installed local English voice. Background wake listening is unavailable in the APK.

## Build and preview

Use Node.js 20 or newer.

~~~sh
npm ci
npm test
npm run build
npm start
~~~

Open http://localhost:4173 on the computer. The generated static app is in `mobile/dist`.

## Install on a phone

Host the contents of `dist` on an HTTPS static site. Open that URL on the phone and use the browser's **Install app** or **Add to Home Screen** option. A plain HTTP LAN address generally cannot use service workers or WebGPU. The included preview server is intended for the computer's localhost.

For general questions, open Settings, choose Qwen 2.5 and tap **Download / load**. The first load downloads model weights and a WebGPU runtime. Keep the page open during download. Later loads can use the browser's cached files while offline. Storage eviction, clearing site data, or private browsing can remove them. WebGPU support and available memory vary by device. Start with 0.5B.

## Voice and limits

Voice input and foreground “Hey Friday” listening require browser support for on-device Web Speech recognition and an installed English speech pack. The app checks for local processing before starting recognition. If unavailable, use typing. Voice input may be unavailable on some phones. Read-aloud uses an installed local voice when one exists.

The page must remain open for wake listening and timer alerts. Browser speech recognition is used for foreground wake detection, so it does not have the desktop's lightweight keyword spotter. Background listening, speaker enrollment, device automation, image generation and desktop synchronization are not included in this first mobile version. Tasks, notes and chat are stored in the browser on that device.

WebLLM model identifiers refer to MLC artifacts, not the desktop GGUF files. The app uses the WebLLM worker API to keep inference off the UI thread.
