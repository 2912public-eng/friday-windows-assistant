# FRIDAY 0.12.0

## Offline voice improvements

- Say “Hey Friday” to begin a turn. FRIDAY returns to standby after replying.
- Local Silero VAD ends a turn after 1.5–2 seconds of silence, with a 15-second speech cap.
- Spoken reasoning uses the configured local model. Gemini Live remains available through legacy mode.
- An experimental TinyASR adapter and setup guide are included. Its native Windows runtime has not yet been validated.

## Windows installer

Download FRIDAY-Setup-0.12.0.exe. Existing settings and downloaded models are retained during installation.

The default speech recognizer is Whisper. CPU-only transcription can be slow. See docs/VOICE-PIPELINE.md for configuration and limitations.

SHA-256: 76D24DD2F7311813FEFCAE891267C00D71E2223079FE36236AEF1E05224E5BB6
