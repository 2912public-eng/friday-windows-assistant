# FRIDAY 0.9.0

FRIDAY is a voice-first personal assistant for Windows. This release includes a standalone 64-bit installer for Windows 11 and Windows 10 version 2004 or newer.

## Highlights

- Talk or type in English, Hindi, and Hinglish, with an optional wake word.
- Plan the day with reminders, memory, research with sources, and visual explanations.
- Open apps and files, control media, and interact with other windows through a permission system with an action record and emergency stop.
- Connect Gemini, OpenAI, Anthropic, OpenRouter, Groq, or an OpenAI-compatible server; optional offline AI is available on supported hardware.
- Use local wake-word detection, voice activity detection, and noise reduction. Larger offline models are optional downloads.
- Install for the current Windows account without administrator rights.

## Download

**Asset:** `FRIDAY-Setup-0.9.0.exe`  
**Platform:** Windows x64, Windows 10 (2004+) or Windows 11  
**Installer size:** approximately 90 MB  
**SHA-256:** see `SHA256SUMS.txt` attached to this release. The installer is not digitally signed, so Windows may show an unknown-publisher prompt.

Download the installer from the release assets, run it, and follow the setup window. The installer includes the application and the small voice models; it does not include large offline AI or speech models.

## Notes

This is the first public release. Compatibility and optional offline model behavior vary by hardware; Windows 10 has not been broadly tested. An AI provider may process what you choose to send to it. Check provider terms before connecting an account or key. FRIDAY can interact with other apps when permission is enabled, so review its permission settings and activity history.

FRIDAY is a modified and renamed version of ITACHI 0.9.0. The included MIT license and `NOTICE.md` govern attribution and redistribution; third-party assets have separate license terms. See the repository README and `docs/THIRD_PARTY_LICENSES.md` for details.

