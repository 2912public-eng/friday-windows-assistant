# Changelog

Versions follow [Semantic Versioning](https://semver.org).

## 0.11.0, December 2026

- Keep speaker playback from feeding back into the microphone and preserve long offline speech sequences.
- Add a CPU runtime download for local GGUF chat and speech recognition, and correct the offline voice download fingerprint.
- Add local ComfyUI image generation and editing, plus an optional local vision server.
- Add a downloadable Stable Diffusion 1.5 checkpoint and on-demand startup for configured ComfyUI environments.
- Show download server errors directly and clarify offline setup in Settings.

## 0.10.0, December 2026

- Add multiple local `.gguf` models with a file picker and switch between them in Offline settings.
- Reload the local model when its selected file or size changes.
- Give FRIDAY Settings a Windows frosted glass backdrop with translucent rounded controls.
- Verify Gemini setup with a real tool-calling request before turning cloud AI on; show model compatibility failures directly.
- Fix the Hinglish wake phrase “Friday ruk jao” and reduce memory use when editing recordings with hundreds of cuts.

## 0.9.0, December 2026

First public version.

- Talk or type in English, Hindi and Hinglish, with an optional wake word.
- Day planning, reminders, memory, research with sources, and visual explanations.
- Opens apps and files, controls media, and presses buttons in other windows, under a permission system with a full record and an emergency stop.
- Choice of AI: Gemini, OpenAI, Anthropic, OpenRouter, Groq, any OpenAI-format server, or an offline model.
- Offline voice, hearing and AI models, downloaded inside the app and checked before use.
- Installer for Windows 11 and Windows 10 (version 2004 or newer). Not yet tested on a real Windows 10 PC.
- An original eye design as an alternative to the default one.
