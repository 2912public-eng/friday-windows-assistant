using Friday.Core.Mind;
using Friday.Service;
using System.Text.Json.Nodes;

namespace Friday.Tests;

public sealed class LocalImageTests
{
    [Theory]
    [InlineData("Generate an image of a mountain at dawn", "a mountain at dawn")]
    [InlineData("Please draw a picture of a blue cat", "a blue cat")]
    [InlineData("Can you create an illustration of a garden", "a garden")]
    public void Image_requests_keep_the_description(string words, string prompt)
    {
        var intent = Router.Read(words);
        Assert.Equal("image.generate", intent?.Name);
        Assert.Equal(prompt, intent!["prompt"]);
    }

    [Fact]
    public void Workflow_inserts_text_as_json_values()
    {
        const string workflow = """{"1":{"inputs":{"text":"{{prompt}}","model":"{{model}}","image":"{{image}}"}}}""";
        var result = LocalImages.Workflow(workflow, "a \"quoted\" cat", "model.gguf", "input.png");
        Assert.Equal("a \"quoted\" cat", result["1"]!["inputs"]!["text"]!.GetValue<string>());
        Assert.Equal("model.gguf", result["1"]!["inputs"]!["model"]!.GetValue<string>());
        Assert.Equal("input.png", result["1"]!["inputs"]!["image"]!.GetValue<string>());
    }

    [Fact]
    public void Workflow_requires_a_prompt_input() =>
        Assert.Throws<ArgumentException>(() => LocalImages.Workflow("""{"1":{"inputs":{"text":"hello"}}}""", "cat", "", ""));
}
