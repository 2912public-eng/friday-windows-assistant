using System.Net.Http.Json;
using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Nodes;
using Friday.Core;
using Friday.Core.Store;

namespace Friday.Service;

/// <summary>Connects to a locally running ComfyUI or OpenAI-compatible vision server.</summary>
public sealed class LocalImages(Settings settings)
{
    static readonly HttpClient Http = new(new HttpClientHandler { AllowAutoRedirect = false }) { Timeout = TimeSpan.FromMinutes(20) };
    static readonly SemaphoreSlim StartGate = new(1);
    static Process? _comfy;
    // A standard checkpoint workflow. Other model families need their own API workflow.
    const string Checkpoint = """
        {
          "1":{"class_type":"CheckpointLoaderSimple","inputs":{"ckpt_name":"{{model}}"}},
          "2":{"class_type":"CLIPTextEncode","inputs":{"text":"{{prompt}}","clip":["1",1]}},
          "3":{"class_type":"CLIPTextEncode","inputs":{"text":"","clip":["1",1]}},
          "4":{"class_type":"EmptyLatentImage","inputs":{"width":512,"height":512,"batch_size":1}},
          "5":{"class_type":"KSampler","inputs":{"seed":12345,"steps":20,"cfg":7,"sampler_name":"euler","scheduler":"normal","denoise":1,"model":["1",0],"positive":["2",0],"negative":["3",0],"latent_image":["4",0]}},
          "6":{"class_type":"VAEDecode","inputs":{"samples":["5",0],"vae":["1",2]}},
          "7":{"class_type":"SaveImage","inputs":{"filename_prefix":"FRIDAY","images":["6",0]}}
        }
        """;

    static Uri Local(string value)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var u) || u.Scheme != "http" || !u.IsLoopback || u.UserInfo.Length > 0 || u.Query.Length > 0 || u.Fragment.Length > 0)
            throw new ArgumentException("Enter a local HTTP server address, such as http://127.0.0.1:8188.");
        return new Uri(u.AbsoluteUri.TrimEnd('/') + "/");
    }

    static async Task<bool> ComfyReady(Uri url, CancellationToken cancel)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancel);
        timeout.CancelAfter(TimeSpan.FromSeconds(3));
        try { using var r = await Http.GetAsync(new Uri(url, "system_stats"), timeout.Token); return r.IsSuccessStatusCode; }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException && !cancel.IsCancellationRequested) { return false; }
    }

    async Task EnsureComfy(Uri url, CancellationToken cancel)
    {
        await StartGate.WaitAsync(cancel);
        try
        {
            if (await ComfyReady(url, cancel)) return;
            var folder = settings.Get("image.comfy.folder", "");
            var python = Path.Combine(folder, ".venv", "Scripts", "python.exe");
            if (string.IsNullOrWhiteSpace(folder) || !File.Exists(python) || !File.Exists(Path.Combine(folder, "main.py")))
                throw new InvalidOperationException("Start ComfyUI or select its folder with a .venv Python environment in Settings → Offline.");
            if (_comfy == null || _comfy.HasExited)
            {
                _comfy?.Dispose();
                var start = new ProcessStartInfo(Path.GetFullPath(python)) { WorkingDirectory = Path.GetFullPath(folder), UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
                foreach (var arg in new[] { "main.py", "--listen", "127.0.0.1", "--port", url.Port.ToString() }) start.ArgumentList.Add(arg);
                var model = settings.Get("image.model", "");
                if (File.Exists(model) && Path.GetDirectoryName(Path.GetFullPath(model)) is { } modelDir)
                {
                    var config = Paths.In("comfy-models.yaml");
                    var paths = new { friday = new { base_path = modelDir, checkpoints = ".", diffusion_models = ".", unet = "." } };
                    await File.WriteAllTextAsync(config, System.Text.Json.JsonSerializer.Serialize(paths), cancel);
                    start.ArgumentList.Add("--extra-model-paths-config"); start.ArgumentList.Add(config);
                }
                if (settings.Flag("image.comfy.cpu", true)) start.ArgumentList.Add("--cpu");
                _comfy = Process.Start(start) ?? throw new IOException("ComfyUI could not start.");
                Leash.Hold(_comfy);
                _comfy.OutputDataReceived += (_, _) => { }; _comfy.ErrorDataReceived += (_, _) => { };
                _comfy.BeginOutputReadLine(); _comfy.BeginErrorReadLine();
            }
            for (int i = 0; i < 180; i++)
            {
                if (_comfy.HasExited) throw new IOException("ComfyUI stopped while starting. Check its Python environment.");
                if (await ComfyReady(url, cancel)) return;
                await Task.Delay(1000, cancel);
            }
            throw new TimeoutException("ComfyUI took too long to start.");
        }
        finally { StartGate.Release(); }
    }

    public static void Stop()
    {
        var p = _comfy; _comfy = null;
        if (p is { HasExited: false }) { p.Kill(); p.WaitForExit(4000); }
        p?.Dispose();
    }

    public async Task<string> Check(bool vision, CancellationToken cancel)
    {
        var url = Local(settings.Get(vision ? "vision.url" : "image.url", vision ? "http://127.0.0.1:8080" : "http://127.0.0.1:8188"));
        if (!vision) { await EnsureComfy(url, cancel); return "ComfyUI is reachable."; }
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancel);
        timeout.CancelAfter(TimeSpan.FromSeconds(8));
        try
        {
            using var r = await Http.GetAsync(new Uri(url, vision ? "v1/models" : "system_stats"), timeout.Token);
            r.EnsureSuccessStatusCode();
            return vision ? "Vision server is reachable." : "ComfyUI is reachable.";
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException && !cancel.IsCancellationRequested)
        {
            throw new InvalidOperationException(vision ? "The local vision server did not respond." : "ComfyUI did not respond. Start it on this PC and check its address.");
        }
    }

    internal static JsonNode Workflow(string json, string prompt, string model, string image)
    {
        var root = JsonNode.Parse(json) ?? throw new ArgumentException("The workflow is empty.");
        var hasPrompt = false;
        void Replace(JsonNode? n)
        {
            if (n is JsonObject obj)
            {
                foreach (var key in obj.Select(x => x.Key).ToArray())
                {
                    var v = obj[key];
                    if (v is JsonValue j && j.TryGetValue<string>(out var s))
                    {
                        hasPrompt |= s.Contains("{{prompt}}", StringComparison.Ordinal);
                        obj[key] = s.Replace("{{prompt}}", prompt).Replace("{{model}}", model).Replace("{{image}}", image);
                    }
                    else Replace(v);
                }
            }
            else if (n is JsonArray arr)
            {
                for (int i = 0; i < arr.Count; i++)
                {
                    if (arr[i] is JsonValue j && j.TryGetValue<string>(out var s))
                    {
                        hasPrompt |= s.Contains("{{prompt}}", StringComparison.Ordinal);
                        arr[i] = s.Replace("{{prompt}}", prompt).Replace("{{model}}", model).Replace("{{image}}", image);
                    }
                    else Replace(arr[i]);
                }
            }
        }
        Replace(root);
        if (root is not JsonObject || !hasPrompt) throw new ArgumentException("Use a ComfyUI API workflow containing {{prompt}} in its text input.");
        return root;
    }

    public async Task<string> Generate(string prompt, CancellationToken cancel)
    {
        var file = settings.Get("image.workflow", "");
        var url = Local(settings.Get("image.url", "http://127.0.0.1:8188"));
        var model = Path.GetFileName(settings.Get("image.model", ""));
        if (!File.Exists(file) && !model.EndsWith(".safetensors", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Choose a ComfyUI API workflow in Settings → Offline → Images. The built-in workflow requires a standard .safetensors checkpoint.");
        var input = settings.Get("image.input", "");
        var json = File.Exists(file) ? await File.ReadAllTextAsync(file, cancel) : Checkpoint;
        var workflow = Workflow(json, prompt, model, "");
        await EnsureComfy(url, cancel);
        var image = "";
        if (json.Contains("{{image}}", StringComparison.Ordinal))
        {
            if (!File.Exists(input)) throw new InvalidOperationException("Choose a source image for this editing workflow.");
            using var form = new MultipartFormDataContent();
            using var stream = File.OpenRead(input);
            form.Add(new StreamContent(stream), "image", Path.GetFileName(input));
            using var upload = await Http.PostAsync(new Uri(url, "upload/image"), form, cancel);
            upload.EnsureSuccessStatusCode();
            var uploaded = await upload.Content.ReadFromJsonAsync<JsonObject>(cancellationToken: cancel);
            image = uploaded?["name"]?.GetValue<string>() ?? throw new IOException("ComfyUI did not return an image name.");
            var folder = uploaded?["subfolder"]?.GetValue<string>();
            if (!string.IsNullOrEmpty(folder)) image = folder + "/" + image;
        }
        workflow = Workflow(json, prompt, model, image);
        if (!File.Exists(file)) workflow["5"]!["inputs"]!["seed"] = Random.Shared.NextInt64(1, long.MaxValue);
        using var response = await Http.PostAsJsonAsync(new Uri(url, "prompt"), new { prompt = workflow }, cancel);
        var queued = await response.Content.ReadFromJsonAsync<JsonObject>(cancellationToken: cancel);
        var id = queued?["prompt_id"]?.GetValue<string>();
        if (!response.IsSuccessStatusCode || string.IsNullOrEmpty(id)) throw new IOException("ComfyUI rejected the workflow: " + (queued?["error"]?.ToJsonString() ?? response.StatusCode.ToString()));
        var deadline = DateTime.UtcNow.AddMinutes(20);
        while (DateTime.UtcNow < deadline)
        {
            await Task.Delay(1000, cancel);
            using var history = await Http.GetAsync(new Uri(url, "history/" + Uri.EscapeDataString(id)), cancel);
            history.EnsureSuccessStatusCode();
            var data = await history.Content.ReadFromJsonAsync<JsonObject>(cancellationToken: cancel);
            var entry = data?[id];
            if (entry?["status"]?["status_str"]?.GetValue<string>() == "error") throw new IOException("ComfyUI could not run the workflow. Check its console for the missing model or node.");
            if (entry?["outputs"] is not JsonObject outputs) continue;
            foreach (var output in outputs)
                if (output.Value?["images"] is JsonArray images)
                    foreach (var item in images)
                    {
                        var name = item?["filename"]?.GetValue<string>();
                        var ext = Path.GetExtension(name);
                        if (string.IsNullOrEmpty(name) || ext?.ToLowerInvariant() is not (".png" or ".jpg" or ".jpeg" or ".webp")) continue;
                        var query = "view?filename=" + Uri.EscapeDataString(name) + "&subfolder=" + Uri.EscapeDataString(item?["subfolder"]?.GetValue<string>() ?? "") + "&type=" + Uri.EscapeDataString(item?["type"]?.GetValue<string>() ?? "output");
                        using var result = await Http.GetAsync(new Uri(url, query), HttpCompletionOption.ResponseHeadersRead, cancel);
                        result.EnsureSuccessStatusCode();
                        var folder = Paths.In("media"); Directory.CreateDirectory(folder);
                        var dest = Path.Combine(folder, Guid.NewGuid().ToString("N") + ext);
                        await using var source = await result.Content.ReadAsStreamAsync(cancel);
                        await using var target = File.Create(dest);
                        await source.CopyToAsync(target, cancel);
                        return dest;
                    }
        }
        throw new TimeoutException("ComfyUI did not finish within 20 minutes.");
    }

    public async Task<string> Inspect(string path, string question, CancellationToken cancel)
    {
        var url = Local(settings.Get("vision.url", "http://127.0.0.1:8080"));
        var ext = Path.GetExtension(path).ToLowerInvariant();
        var mime = ext switch { ".png" => "image/png", ".jpg" or ".jpeg" => "image/jpeg", ".webp" => "image/webp", _ => throw new ArgumentException("Choose a PNG, JPEG or WebP image.") };
        if (!File.Exists(path) || new FileInfo(path).Length > 12 * 1024 * 1024) throw new ArgumentException("Choose an existing image smaller than 12 MB.");
        var image = "data:" + mime + ";base64," + Convert.ToBase64String(await File.ReadAllBytesAsync(path, cancel));
        var body = new { model = settings.Get("vision.model", "local"), messages = new[] { new { role = "user", content = new object[] { new { type = "text", text = question }, new { type = "image_url", image_url = new { url = image } } } } }, max_tokens = 600 };
        using var response = await Http.PostAsJsonAsync(new Uri(url, "v1/chat/completions"), body, cancel);
        response.EnsureSuccessStatusCode();
        var reply = await response.Content.ReadFromJsonAsync<JsonObject>(cancellationToken: cancel);
        return reply?["choices"]?[0]?["message"]?["content"]?.GetValue<string>() ?? throw new IOException("The vision server returned no answer.");
    }
}
