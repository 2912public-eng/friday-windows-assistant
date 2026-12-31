# FRIDAY 0.11.0

## New features and fixes

- Prevent speaker playback from triggering the microphone loop. Headphones mode still allows interruptions while speaking.
- Preserve long offline voice sequences and improve handling of empty audio.
- Download a CPU runtime for local GGUF chat and offline speech recognition. NVIDIA acceleration remains optional.
- Correct the offline voice download fingerprint and show server errors when downloads fail.
- Generate images through a local ComfyUI server. FRIDAY can start a configured ComfyUI environment on demand and retain multiple image model choices. Use a standard checkpoint with the built-in workflow or select an API workflow for other models and image editing.
- Connect a local multimodal vision server to describe images. Settings includes connection checks for both image services.
- Download the optional Stable Diffusion 1.5 checkpoint from Offline settings.

## Local model setup

Choose chat GGUF files under Settings → Offline. For image generation, run ComfyUI locally and choose a compatible checkpoint or API workflow under Offline images and vision. HiDream E1.1 is an image editing model and requires a compatible workflow, text encoders and VAE. See [the setup guide](docs/OFFLINE-IMAGES.md) for details.

Gemini continues to use a Google AI Studio API key. Google controls free-tier model availability and quotas.

## Windows installer

The release includes the Windows x64 installer. Large models and external image runtimes are installed separately.

`FRIDAY-Setup-0.11.0.exe`

SHA-256: `63FDF8499F2AA668E917EFEB372BC6AF6BBBEFE396CFB375520654CC1AEA9AD2`
