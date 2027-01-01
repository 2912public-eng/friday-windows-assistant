# Offline voice pipeline

FRIDAY uses the existing Windows WASAPI capture, Sherpa keyword spotter and Silero VAD. The standby spotter recognizes “Hey Friday”. The active turn uses a 1.5–2 second silence window and a 15 second speech cap. A manual listen action also starts a turn. Local TTS remains the existing Kokoro/Windows path.

The default recognizer is the existing Whisper installation. The optional TinyASR adapter targets C API version 10. It currently transcribes captured turns in chunks after recording ends. Live partial captions and persistent model caching are not implemented. The native adapter needs testing against the actual library on Windows.

## Optional TinyASR setup

Install Rust with the MSVC toolchain and Visual Studio C++ build tools, Python, and the Hugging Face CLI. In a separate working directory run these PowerShell commands.

~~~powershell
git clone https://github.com/dkaraush/tinyasr.git
Set-Location tinyasr
cargo rustc --release --features c-api --lib -- --crate-type cdylib
hf download TelegramMessenger/TinyASR models/en-es-it-pt.tzf.gz models/silero_vad.onnx.gz --local-dir .
python -c "import gzip,pathlib; [p.with_suffix('').write_bytes(gzip.decompress(p.read_bytes())) for p in pathlib.Path('models').glob('*.gz')]"
~~~

The English pack supports language code en. For Hindi download models/hi-mr-ur.tzf.gz and decompress it the same way, then use hi. Keep the library and model files on local storage. The Windows DLL should be under target/release; confirm the build produced it before configuring FRIDAY.

## Configuration

Create voice-pipeline.json in the FRIDAY data directory used by Paths.Data. Restart FRIDAY after editing. Example

~~~json
{
  "engine": "tinyasr",
  "tinyLibrary": "C:/models/tinyasr.dll",
  "tinyModel": "C:/models/en-es-it-pt.tzf",
  "sileroModel": "C:/models/silero_vad.onnx",
  "language": "en",
  "wakeSensitivity": 0.9,
  "silenceSeconds": 1.7
}
~~~

Use engine whisper to retain the existing recognizer. The existing mind.path setting selects the Qwen GGUF and the local runtime chooses its loopback endpoint automatically. Voice requests use the local model for deep reasoning. Set voice.pipeline to legacy in existing settings to opt into the prior Gemini Live voice path. The text interface retains its existing routing.

## Checks

- Enable wake listening and say “Hey Friday, what time is it?” Confirm one response and return to standby.
- Say “Friday” alone and check that it does not start a turn. Try the manual listen button.
- Pause for two seconds during speech and check the turn boundary.
- Disconnect the microphone and reconnect it. Check the status and recovery.
- With network disconnected, select TinyASR and local Qwen and ask a general question. Check the answer and local recognizer status.

Speaker enrollment, voiceprint storage and speaker rejection are not implemented. Do not treat wake-word detection as speaker verification.
