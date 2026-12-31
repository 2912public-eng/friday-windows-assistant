# FRIDAY 0.10.0

This update makes model setup easier and improves Gemini connection checks.

## New features

- Add and keep multiple local `.gguf` models in Settings → Offline. Choose files with the built-in picker, select a model, or remove entries. Changing the selected model reloads the local runtime for its next request.
- Settings has a Windows frosted backdrop, rounded translucent rows, and a clearer selected-model state.
- Gemini setup now checks the key, selects a model from the models offered by Google, and makes a real tool-calling request before enabling online AI. Models that answer text but cannot call FRIDAY tools are reported as incompatible.
- Fix the “Friday ruk jao” Hinglish stop phrase and reduce FFmpeg memory use on recordings with hundreds of cuts.

## Notes

Gemini uses Google's OpenAI-compatible API with a Gemini API key from Google AI Studio. Free-tier quotas and model availability are controlled by Google and can change. The selected model must support function calling for FRIDAY's assistant tools.

Local model files stay on this PC. FRIDAY stores the selected file path and lets you manage several choices; it does not copy large model files into the installer.

## Windows installer

`FRIDAY-Setup-0.10.0.exe` (Windows x64, 90 MB)
SHA-256: `49BE4A72442B1D0AE267FD19D6EE907DF593F5F8AD92BEF33A04AC7BC3EEC4D5`
