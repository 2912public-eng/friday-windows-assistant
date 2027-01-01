using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using Friday.Core;
using Friday.Service;

namespace Friday.Voice;

/// <summary>Optional local speech settings. Read once at startup from the app data directory.</summary>
public sealed record VoicePipelineConfig
{
    public string Engine { get; init; } = "whisper";
    public string TinyLibrary { get; init; } = "";
    public string TinyModel { get; init; } = "";
    public string SileroModel { get; init; } = "";
    public string Language { get; init; } = "en";
    public double WakeSensitivity { get; init; } = .9;
    public double SilenceSeconds { get; init; } = 1.7;

    public static VoicePipelineConfig Load()
    {
        var path = Path.Combine(Paths.Data, "voice-pipeline.json");
        if (!File.Exists(path)) return new();
        try
        {
            return JsonSerializer.Deserialize<VoicePipelineConfig>(File.ReadAllText(path),
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new();
        }
        catch (Exception e) when (e is IOException or JsonException)
        {
            Log.Error("voice pipeline configuration", e);
            return new();
        }
    }
}

/// <summary>Local TinyASR C API v10. Each turn owns its session and model handles.</summary>
public sealed class TinyAsr(VoicePipelineConfig config)
{
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate uint Version();
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate nint Load(
        [MarshalAs(UnmanagedType.LPUTF8Str)] string model,
        [MarshalAs(UnmanagedType.LPUTF8Str)] string vad, [Out] byte[] error, nuint size);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate void Free(nint model);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate void Threads(nint model, uint count);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate nint Session(
        nint model, [MarshalAs(UnmanagedType.LPUTF8Str)] string language, nint clock,
        uint beam, int lowCpu, [Out] byte[] error, nuint size);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate nint Push(nint session, float[] samples, nuint count);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate nint Finish(nint session);

    public bool Selected => string.Equals(config.Engine, "tinyasr", StringComparison.OrdinalIgnoreCase);
    public Task<Heard> Read(float[] audio, CancellationToken cancel) => Task.Run(() => ReadTurn(audio, cancel), cancel);

    Heard ReadTurn(float[] audio, CancellationToken cancel)
    {
        var watch = Stopwatch.StartNew();
        if (!File.Exists(config.TinyLibrary) || !File.Exists(config.TinyModel) || !File.Exists(config.SileroModel))
            throw new InvalidOperationException("TinyASR library, model or Silero model is missing. Check voice-pipeline.json.");
        var library = NativeLibrary.Load(Path.GetFullPath(config.TinyLibrary));
        nint model = 0, session = 0;
        T Export<T>(string name) where T : Delegate =>
            Marshal.GetDelegateForFunctionPointer<T>(NativeLibrary.GetExport(library, name));
        try
        {
            if (Export<Version>("tinyasr_version")() != 10)
                throw new InvalidOperationException("TinyASR C API version 10 is required.");
            var load = Export<Load>("tinyasr_load_file");
            var create = Export<Session>("tinyasr_session_new");
            var push = Export<Push>("tinyasr_session_push");
            var finish = Export<Finish>("tinyasr_session_finish");
            var freeSession = Export<Free>("tinyasr_session_free");
            var freeModel = Export<Free>("tinyasr_free");
            var error = new byte[512];
            string Error() => Encoding.UTF8.GetString(error).TrimEnd('\0');
            try
            {
                cancel.ThrowIfCancellationRequested();
                model = load(Path.GetFullPath(config.TinyModel), Path.GetFullPath(config.SileroModel), error, (nuint)error.Length);
                if (model == 0) throw new InvalidOperationException("TinyASR load failed: " + Error());
                Export<Threads>("tinyasr_set_threads")(model, 2);
                Array.Clear(error);
                session = create(model, config.Language, 0, 4, 0, error, (nuint)error.Length);
                if (session == 0) throw new InvalidOperationException("TinyASR session failed: " + Error());
                var words = new List<string>();
                void Apply(nint ptr)
                {
                    var json = Marshal.PtrToStringUTF8(ptr);
                    if (string.IsNullOrEmpty(json)) return;
                    using var doc = JsonDocument.Parse(json);
                    foreach (var e in doc.RootElement.EnumerateArray())
                    {
                        if (!e.TryGetProperty("type", out var type)) continue;
                        var kind = type.GetString();
                        if (kind is not ("commit" or "replace") || !e.TryGetProperty("words", out var items)) continue;
                        if (kind == "replace") words.Clear();
                        foreach (var word in items.EnumerateArray())
                            if (word.TryGetProperty("text", out var text)) words.Add(text.GetString() ?? "");
                    }
                }
                for (var offset = 0; offset < audio.Length; offset += 3200)
                {
                    cancel.ThrowIfCancellationRequested();
                    var count = Math.Min(3200, audio.Length - offset);
                    var chunk = new float[count];
                    Array.Copy(audio, offset, chunk, 0, count);
                    Apply(push(session, chunk, (nuint)count));
                }
                Apply(finish(session));
                return new(string.Join(" ", words).Trim(), config.Language, watch.Elapsed.TotalMilliseconds);
            }
            finally
            {
                if (session != 0) freeSession(session);
                if (model != 0) freeModel(model);
            }
        }
        finally { NativeLibrary.Free(library); }
    }
}
