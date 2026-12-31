# Offline images and vision

Open Settings → Offline → Offline images and vision. FRIDAY connects to a locally running ComfyUI server at the address shown. Install ComfyUI using its [installation guide](https://docs.comfy.org/installation). Select its folder if it has a .venv Python environment and FRIDAY can start it on demand. Enable the CPU option when the installed PyTorch cannot use your graphics card. The server and model must work on your hardware.

## Generate an image

For a standard Stable Diffusion checkpoint, place the .safetensors file in ComfyUI's models/checkpoints folder and select it in FRIDAY. The built-in workflow generates a 512 × 512 image. Ask FRIDAY to generate an image of your subject. CPU generation can take several minutes.

For other model families, export a working ComfyUI workflow in API format. In the exported JSON, replace the positive text input with {{prompt}}. If needed, replace the model filename with {{model}} and the Load Image input with {{image}}. Select the JSON, model and optional source image in FRIDAY. Keep the model and its companion files in the locations expected by ComfyUI. Selecting a file in FRIDAY records its path and does not install it into ComfyUI.

HiDream E1.1 is an image editing model. Its GGUF variants need compatible ComfyUI nodes, text encoders, a VAE and a matching workflow. See [ComfyUI's HiDream E1.1 guide](https://blog.comfy.org/p/comfyui-hidream-e11-native-support) and the [HiDream workflow](https://github.com/Comfy-Org/workflow_templates/blob/main/templates/hidream_e1_1.json). The published template is a UI workflow and must be exported as API JSON after loading it in ComfyUI. GGUF loaders may require additional nodes.

## Understand an image

Start a local multimodal server with an OpenAI-compatible /v1/chat/completions endpoint. Set its address and model name in Settings. Select a source image and ask “Describe this image”, or supply an image path and question to the image inspection tool. PNG, JPEG and WebP files up to 12 MB are supported.

Image generation and vision require their respective local runtimes and compatible models. A text-only GGUF cannot perform vision.
