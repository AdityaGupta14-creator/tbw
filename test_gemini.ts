import { GoogleGenAI } from "@google/genai";

async function testModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("No API key");
    return;
  }
  const ai = new GoogleGenAI({ apiKey });

  const modelsToTest = ["gemini-2.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-2.5-pro"];
  for (const model of modelsToTest) {
    try {
      const response = await ai.models.generateContent({
        model: model,
        contents: "Return the word 'SUCCESS' as JSON.",
        config: {
            responseMimeType: "application/json",
        }
      });
      console.log(`[${model}] SUCCESS:`, response.text);
    } catch (e: any) {
      console.error(`[${model}] ERROR:`, e.message);
    }
  }
}
testModels();
