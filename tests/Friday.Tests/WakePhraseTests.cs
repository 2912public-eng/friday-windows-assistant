using Friday.Voice;

namespace Friday.Tests;

public class WakePhraseTests
{
    [Theory]
    [InlineData("Hey Friday, what time is it?", true)]
    [InlineData("Hey, Friday", true)]
    [InlineData("Friday, open notes", false)]
    [InlineData("Okay Friday", false)]
    [InlineData("It is Friday", false)]
    [InlineData("Hey Fridays", false)]
    public void Requires_the_requested_phrase(string text, bool expected) =>
        Assert.Equal(expected, Conversation.WakePhrase(text));

    [Fact]
    public async Task Tiny_asr_reports_missing_files()
    {
        var asr = new TinyAsr(new VoicePipelineConfig { Engine = "tinyasr" });
        await Assert.ThrowsAsync<InvalidOperationException>(() => asr.Read(new float[512], default));
    }
}
