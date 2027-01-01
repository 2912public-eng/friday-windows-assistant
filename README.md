<p align="center">
  <img src="assets/friday-logo.png" alt="FRIDAY logo" width="96" height="96">
</p>

<h1 align="center">FRIDAY</h1>

<p align="center">
  A voice-first Windows assistant you can talk to, type to, and give permission to act.
</p>

<p align="center">
  <img alt="Windows 10 and 11" src="https://img.shields.io/badge/Windows-10%20(2004%2B)%20%7C%2011-0078D4?logo=windows&logoColor=white">
  <img alt="Version 0.12.0" src="https://img.shields.io/badge/version-0.12.0-57C7E8">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-8BC98B">
</p>

<p align="center">
  <img src="assets/social/friday-live-preview.png" alt="FRIDAY live Windows HUD preview; personal greeting and system statistics redacted" width="100%">
</p>

## Get FRIDAY

For phones, the separate [FRIDAY Mobile](mobile/README.md) project provides an installable web app for Android and iPhone. It requires HTTPS hosting and a compatible browser for local Qwen inference.

Download **FRIDAY-Setup-0.12.0.exe** from the [0.12.0 release](../../releases/tag/v0.12.0), then open it and choose **Install**. The installer is for 64-bit Windows 10 version 2004 or newer and Windows 11. It installs for your Windows account and does not need administrator access.

The installer includes the app and its small wake-word and audio models. Larger optional offline voice and AI models are downloaded only when you choose those features. This build is not digitally signed, so Windows may show an unknown-publisher prompt.

> **Release status:** This is an early public build. Windows 10 compatibility and hardware-dependent offline models have not been tested across a broad range of PCs. See the [changelog](CHANGELOG.md) and [known limitations](docs/SECURITY.md) before use.

## What it can do

- **Talk or type.** Use English, Hindi, or Hinglish, with an optional “Friday” wake word.
- **Plan your day.** Create reminders, keep notes and memory, and ask for research with sources or visual explanations.
- **Work with your PC.** Open apps and files, control media, and interact with other windows through a permission system that records actions and includes an emergency stop.
- **Choose an AI provider.** Connect Gemini, OpenAI, Anthropic, OpenRouter, Groq, or an OpenAI-compatible server. An optional offline model is available on supported hardware.
- **Set up Gemini with a real connection check.** Paste a Google AI Studio key, choose a listed model, and FRIDAY checks that the model can call its tools before enabling it. Google controls free-tier limits and availability.
- **Manage several local models.** Add multiple `.gguf` files with the file picker, keep them in the Offline settings list, and switch models without typing paths.
- **Use the glass settings window.** Settings now uses a Windows frosted backdrop, rounded translucent controls, and clear selected-model status.
- **Use voice features.** Voice detection, wake-word detection, noise reduction, and offline speech features are available; some optional models require extra downloads.

FRIDAY is designed to ask before actions that need permission. Review its permissions and activity log in Settings before enabling system control.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl` + `Alt` + `V` | Start or stop talking |
| `Ctrl` + `Alt` + `Space` | Open the typing panel (`Ctrl` + `Alt` + `I` if another app uses this shortcut) |
| `Ctrl` + `Alt` + `H` | Open or close the cockpit |
| `Ctrl` + `Alt` + `X` | Dismiss the current interface |
| `Ctrl` + `Alt` + `End` | Emergency stop |

## Privacy and safety

Your AI provider receives the messages or context you choose to send to it. Provider data practices differ; check the provider’s terms before connecting an account or key. Secrets entered in FRIDAY are protected for your Windows account. Local models and data are stored on your PC. FRIDAY’s controls for other apps can make real changes, so keep permissions limited and use the emergency stop if needed.

Read [SECURITY.md](docs/SECURITY.md) and [INTEGRATIONS.md](docs/INTEGRATIONS.md) for details.

## Build from source

Requirements: 64-bit Windows, Git for Windows, and the .NET 10 SDK.

1. Clone this repository and open its folder in PowerShell.
2. Run `BUILD-SETUP.cmd` to download the small build-time voice models and create the standalone installer in `dist\release`.
3. Run `.\setup.ps1 -Desktop` to build and launch a development copy instead.

The setup script can optionally download additional local models with `.\setup.ps1 -Models`; those downloads are large. Read the script comments before enabling optional downloads.

## License and attribution

FRIDAY is a modified and renamed version of ITACHI 0.9.0. The original MIT copyright notice and license are included in [`LICENSE`](LICENSE), and the project attribution is in [`NOTICE.md`](NOTICE.md). Third-party components and assets retain their own terms; see [`docs/THIRD_PARTY_LICENSES.md`](docs/THIRD_PARTY_LICENSES.md).

The name FRIDAY and some optional eye references have separate trademark or character associations and are not covered by the MIT license. See [`NOTICE.md`](NOTICE.md) before redistributing or using the name commercially.




