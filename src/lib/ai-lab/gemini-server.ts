import { createServerFn } from "@tanstack/react-start";
import { GoogleGenAI } from "@google/genai";

export const analyzeWithGemini = createServerFn({ method: "POST" })
  .validator((data: { mode: "analyze" | "compare"; text1: string; text2?: string; images?: { base64: string; mimeType: string }[] }) => data)
  .handler(async ({ data }) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("Missing GEMINI_API_KEY environment variable on server.");
    }

    const ai = new GoogleGenAI({ apiKey });

    if (data.mode === "analyze") {
      const prompt = `
You are an expert academic integrity AI assistant. Analyze the following document for potential plagiarism, visual reuse (if images are provided), structural similarities, or citation issues.
Do NOT give a final plagiarism verdict. Instead, provide structured observations.

Document Text:
${data.text1}

Respond strictly in JSON format matching this exact structure:
{
  "overallSimilarity": 0,
  "originalContent": 100,
  "textSimilarity": 0,
  "paraphraseSimilarity": 0,
  "semanticSimilarity": 0,
  "structuralSimilarity": 0,
  "citationConcern": 0,
  "riskLevel": "Low | Moderate | High",
  "confidence": "Low | Medium | High",
  "flaggedPassages": [
    {
      "text": "...",
      "reason": "...",
      "similarity": 0,
      "type": "Exact | Paraphrased | Semantic | Structural | Citation",
      "confidence": "Low | Medium | High",
      "source": "..."
    }
  ],
  "sources": [
    {
      "name": "...",
      "similarity": 0,
      "matchType": "...",
      "confidence": "Low | Medium | High"
    }
  ],
  "visualFindings": ["..."],
  "citationFindings": ["..."],
  "writingPatterns": ["..."],
  "executiveSummary": "...",
  "facultyQuestions": ["..."]
}
`;
      
      const contents = [{ role: 'user', parts: [{ text: prompt }] }];
      if (data.images && data.images.length > 0) {
        for (const img of data.images) {
          contents[0].parts.push({
            inlineData: {
              data: img.base64,
              mimeType: img.mimeType
            }
          } as any);
        }
      }
      let currentModel = "gemini-3.8-flash";
      
      try {
        const response = await ai.models.generateContent({
          model: currentModel,
          contents: contents as any,
          config: {
              responseMimeType: "application/json",
          }
        });
        return JSON.parse(response.text || "{}");
      } catch (err: any) {
        const status = err?.status || err?.response?.status;
        const msg = err.message || "";
        
        // Fallback for 503
        if (status === 503 || msg.includes("503") || msg.includes("UNAVAILABLE")) {
          console.log("[Gemini API] 3.8-flash unavailable, falling back to gemini-3.5-flash-lite");
          currentModel = "gemini-3.5-flash-lite";
          try {
            const fallbackResponse = await ai.models.generateContent({
              model: currentModel,
              contents: contents as any,
              config: {
                  responseMimeType: "application/json",
              }
            });
            return JSON.parse(fallbackResponse.text || "{}");
          } catch (fallbackErr: any) {
             const fallbackMsg = fallbackErr.message || "";
             if (fallbackMsg.includes("503") || fallbackMsg.includes("429") || fallbackMsg.includes("500") || [503, 429, 500].includes(fallbackErr?.status)) {
               console.warn(`[Gemini API] Transient error in analyze mode: ${fallbackMsg}`);
               throw new Error("TRANSIENT_ERROR: " + fallbackMsg);
             }
             throw new Error("Failed to analyze with Gemini");
          }
        }
        
        if (msg.includes("429") || msg.includes("500") || [429, 500].includes(status)) {
          console.warn(`[Gemini API] Transient error in analyze mode: ${msg}`);
          throw new Error("TRANSIENT_ERROR: " + msg);
        }
        console.error(`[Gemini API] Non-transient error in analyze mode:`, msg);
        throw new Error("Failed to analyze with Gemini");
      }
    } else {
      const prompt = `
You are an expert academic integrity AI assistant. Compare the following two documents (Student A and Student B) for potential plagiarism, paraphrasing, structural similarities, or citation issues.
Do NOT give a final plagiarism verdict. Instead, provide structured observations.

Student A Document Text:
${data.text1}

Student B Document Text:
${data.text2}

Respond strictly in JSON format matching this exact structure:
{
  "overallSimilarity": 0,
  "originalContent": 100,
  "textSimilarity": 0,
  "paraphraseSimilarity": 0,
  "semanticSimilarity": 0,
  "structuralSimilarity": 0,
  "citationConcern": 0,
  "riskLevel": "Low | Moderate | High",
  "confidence": "Low | Medium | High",
  "flaggedPassages": [
    {
      "text": "...",
      "reason": "...",
      "similarity": 0,
      "type": "Exact | Paraphrased | Semantic | Structural | Citation",
      "confidence": "Low | Medium | High",
      "source": "..."
    }
  ],
  "sources": [
    {
      "name": "...",
      "similarity": 0,
      "matchType": "...",
      "confidence": "Low | Medium | High"
    }
  ],
  "visualFindings": ["..."],
  "citationFindings": ["..."],
  "writingPatterns": ["..."],
  "executiveSummary": "...",
  "facultyQuestions": ["..."]
}
`;

      let currentModel = "gemini-3.8-flash";
      try {
        const response = await ai.models.generateContent({
          model: currentModel,
          contents: prompt,
          config: {
              responseMimeType: "application/json",
          }
        });
        return JSON.parse(response.text || "{}");
      } catch (err: any) {
        const status = err?.status || err?.response?.status;
        const msg = err.message || "";
        
        if (status === 503 || msg.includes("503") || msg.includes("UNAVAILABLE")) {
          console.log("[Gemini API] 3.8-flash unavailable, falling back to gemini-3.5-flash-lite");
          currentModel = "gemini-3.5-flash-lite";
          try {
            const fallbackResponse = await ai.models.generateContent({
              model: currentModel,
              contents: prompt,
              config: {
                  responseMimeType: "application/json",
              }
            });
            return JSON.parse(fallbackResponse.text || "{}");
          } catch (fallbackErr: any) {
             const fallbackMsg = fallbackErr.message || "";
             if (fallbackMsg.includes("503") || fallbackMsg.includes("429") || fallbackMsg.includes("500") || [503, 429, 500].includes(fallbackErr?.status)) {
               console.warn(`[Gemini API] Transient error in compare mode: ${fallbackMsg}`);
               throw new Error("TRANSIENT_ERROR: " + fallbackMsg);
             }
             throw new Error("Failed to analyze with Gemini");
          }
        }

        if (msg.includes("429") || msg.includes("500") || [429, 500].includes(status)) {
          console.warn(`[Gemini API] Transient error in compare mode: ${msg}`);
          throw new Error("TRANSIENT_ERROR: " + msg);
        }
        console.error(`[Gemini API] Non-transient error in compare mode:`, msg);
        throw new Error("Failed to analyze with Gemini");
      }
    }
  });
