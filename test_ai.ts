import { analyzeWithGemini } from "./src/lib/ai-lab/gemini-server.js";

async function test() {
  try {
    const result = await analyzeWithGemini({
      data: {
        mode: "analyze",
        text1: "This is a test document by Aditya Gupta. We are checking if Gemini responds correctly."
      }
    });
    console.log("SUCCESS");
    console.log(JSON.stringify(result, null, 2));
  } catch (e) {
    console.error("FAILED");
    console.error(e);
  }
}

test();
