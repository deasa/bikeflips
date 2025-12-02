import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { AiAnalysisResult, ChatMessage, WebSource, Comparable } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Schema for the structured analysis (kept for Chat Tool usage)
const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    estimatedValueLow: { type: Type.NUMBER, description: "Conservative resale value estimate" },
    estimatedValueHigh: { type: Type.NUMBER, description: "Optimistic resale value estimate" },
    repairCostEstimateLow: { type: Type.NUMBER, description: "Low end of repair costs based on issues found" },
    repairCostEstimateHigh: { type: Type.NUMBER, description: "High end of repair costs" },
    verdict: { type: Type.STRING, enum: ['GREAT_DEAL', 'GOOD_DEAL', 'FAIR', 'RISKY', 'AVOID'] },
    flipStrategy: { type: Type.STRING, enum: ['QUICK_FLIP', 'TUNE_UP', 'RESTORATION', 'PART_OUT', 'PASS'], description: "Best strategy to maximize profit" },
    summary: { type: Type.STRING, description: "A 2-sentence summary of the bike" },
    redFlags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of potential mechanical or financial red flags" },
    questionsForSeller: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Specific questions to ask the seller to reveal hidden issues" },
    mechanicNotes: { type: Type.STRING, description: "Technical analysis of components and condition" }
  },
  required: ["estimatedValueLow", "estimatedValueHigh", "verdict", "flipStrategy", "summary", "redFlags", "questionsForSeller"]
};

// Tool definition for chat updates
const updateAnalysisTool: FunctionDeclaration = {
  name: "update_bike_analysis",
  description: "Updates the bike analysis structured data. Call this when new information changes the value, repairs, red flags, or verdict.",
  parameters: analysisSchema,
};

export const analyzeBikeListing = async (
  description: string,
  price: number,
  images: string[],
  userNotes?: string
): Promise<AiAnalysisResult> => {
  // Using gemini-3-pro-preview for complex reasoning as requested
  const model = "gemini-3-pro-preview"; 

  // We explicitly describe the JSON structure in the prompt because 
  // responseSchema is not supported when using Google Search tools in the same request.
  const prompt = `
    You are a cynical, profit-driven bike flipper with 20 years of mechanic experience.
    Your GOAL is to determine if this bike can be re-sold for a PROFIT.
    The asking price is $${price}.
    
    ${userNotes ? `USER NOTES / FOCUS AREAS: "${userNotes}" (Pay special attention to this)` : ''}

    Step 1: SEARCH & IDENTIFY
    You MUST use Google Search to identify the EXACT Make, Model, Year, and Trim Level.
    - Trust the user's title/description for the model name if provided.
    - Verify standard specs.
    
    Step 2: FLIP ANALYSIS
    - Calculate the spread between Asking Price and Market Value.
    - Identify "Deal Killers" (cracked frames, seized suspension).
    - Estimate "Hassle Factor" (how much work to get it saleable?).
    - Determine the best Flip Strategy:
       * QUICK_FLIP: Buy, wash, list immediately.
       * TUNE_UP: Needs cables, pads, adjustments.
       * RESTORATION: Needs bearings, suspension service, deep clean.
       * PART_OUT: Frame dead, parts valuable.
       * PASS: No margin.
    
    Step 3: OUTPUT
    You MUST output valid JSON matching this structure exactly. Do not wrap in markdown (no \`\`\`json).
    {
      "estimatedValueLow": number,
      "estimatedValueHigh": number,
      "repairCostEstimateLow": number,
      "repairCostEstimateHigh": number,
      "verdict": "GREAT_DEAL" | "GOOD_DEAL" | "FAIR" | "RISKY" | "AVOID",
      "flipStrategy": "QUICK_FLIP" | "TUNE_UP" | "RESTORATION" | "PART_OUT" | "PASS",
      "summary": "string",
      "redFlags": ["string"],
      "questionsForSeller": ["string"],
      "mechanicNotes": "string"
    }
  `;

  const parts: any[] = [{ text: prompt }];
  
  // Add description if exists
  if (description) {
    parts.push({ text: `Listing Description: ${description}` });
  }

  // Add images
  images.forEach(base64 => {
    // Strip prefix if present (data:image/jpeg;base64,)
    const cleanBase64 = base64.split(',')[1] || base64;
    parts.push({
      inlineData: {
        mimeType: "image/jpeg", // Assuming JPEGs for simplicity from input
        data: cleanBase64
      }
    });
  });

  let attempts = 0;
  const maxAttempts = 2;
  let lastError;

  while (attempts < maxAttempts) {
    attempts++;
    console.log(`Analysis attempt ${attempts}`);

    try {
      const response = await ai.models.generateContent({
        model: model,
        contents: { parts },
        config: {
          // We use Google Search to prevent hallucinations about bike specs
          tools: [{ googleSearch: {} }],
          // responseSchema cannot be used with googleSearch, so we rely on prompt engineering
          systemInstruction: "You are a bike flipper. You MUST use Google Search to verify the bike details and find REAL market prices. Output ONLY raw JSON."
        }
      });

      // Check for grounding
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const hasGrounding = groundingMetadata?.groundingChunks && groundingMetadata.groundingChunks.length > 0;

      // If no grounding occurred, and we have retries left, loop again.
      if (!hasGrounding && attempts < maxAttempts) {
        console.warn("No grounding metadata found, retrying analysis to force search...");
        continue;
      }

      let jsonString = response.text || "{}";
      // Sanitize markdown if the model ignores instructions
      jsonString = jsonString.replace(/```json/g, '').replace(/```/g, '').trim();
      
      let result: AiAnalysisResult;
      try {
        result = JSON.parse(jsonString);
      } catch (parseError) {
        console.error("Failed to parse JSON:", jsonString);
        if (attempts < maxAttempts) {
            console.warn("JSON parsing failed, retrying...");
            continue;
        }
        throw new Error("AI analysis failed to produce structured data.");
      }

      // Extract Google Search Sources
      const sources: WebSource[] = [];
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      
      if (chunks) {
        chunks.forEach((chunk: any) => {
          if (chunk.web?.uri && chunk.web?.title) {
            sources.push({
              title: chunk.web.title,
              uri: chunk.web.uri
            });
          }
        });
      }
      result.webSources = sources;

      return result;
    } catch (error) {
      console.error(`Gemini Analysis Attempt ${attempts} Failed:`, error);
      lastError = error;
      if (attempts === maxAttempts) {
        throw error;
      }
    }
  }
  
  throw lastError || new Error("Analysis failed after retries");
};

export const performDeepResearch = async (bikeName: string): Promise<Comparable[]> => {
    const model = "gemini-3-pro-preview";
    const prompt = `
      Find 3-5 active or recently sold listings for a used "${bikeName}".
      Search on Pinkbike, eBay, The Pro's Closet, and general classifieds.
      Focus on bikes in similar condition (used).
      
      Output ONLY valid JSON in this exact format:
      [
        {
          "title": "listing title",
          "price": 1234,
          "url": "url to listing",
          "source": "Pinkbike/eBay/etc",
          "conditionMatch": "Brief note on how it compares (e.g. 'Newer model', 'Same spec')"
        }
      ]
      Do not include any explanation or markdown formatting.
    `;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: [{ text: prompt }] },
            config: {
                tools: [{ googleSearch: {} }],
                systemInstruction: "You are a market researcher. Output ONLY JSON array."
            }
        });

        let jsonString = response.text || "[]";
        jsonString = jsonString.replace(/```json/g, '').replace(/```/g, '').trim();
        const comparables: Comparable[] = JSON.parse(jsonString);
        return comparables;
    } catch (e) {
        console.error("Deep research failed", e);
        return [];
    }
};

export const sendChatMessage = async (
  bikeContext: any,
  history: ChatMessage[],
  newMessage: string
): Promise<{ text: string; analysisUpdate?: AiAnalysisResult }> => {
  const model = "gemini-2.5-flash";

  // Construct history for the chat model
  // We include the full bike context in the system prompt so the model knows the current state
  const contextPrompt = `
    Context: We are discussing a specific bike flip project.
    Current Bike Analysis Data: ${JSON.stringify(bikeContext)}
    
    You are a helpful assistant helping me fix up and sell this bike for a profit.
    Keep answers concise and actionable.
    
    IMPORTANT: If the user provides new information that changes the valuation, condition assessment, repair estimates, or verdict, you MUST use the 'update_bike_analysis' tool to update the structured data to match your new perspective.
  `;

  const contents = [
    { role: 'user', parts: [{ text: contextPrompt }] },
    ...history.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.text }]
    })),
    { role: 'user', parts: [{ text: newMessage }] }
  ];

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents,
      config: {
        // Enable both updateAnalysisTool AND googleSearch for chat
        // Note: Some models may restrict mixing tools, but gemini-2.5-flash often handles it.
        // If errors persist in chat, we may need to separate these concerns.
        tools: [{ functionDeclarations: [updateAnalysisTool] }, { googleSearch: {} }],
      }
    });
    
    const text = response.text || "";
    let analysisUpdate: AiAnalysisResult | undefined;

    // Check for function calls
    if (response.functionCalls && response.functionCalls.length > 0) {
      const toolCall = response.functionCalls.find(fc => fc.name === "update_bike_analysis");
      if (toolCall) {
        // The args should match the AiAnalysisResult structure
        analysisUpdate = toolCall.args as unknown as AiAnalysisResult;
      }
    }

    return { text, analysisUpdate };
  } catch (error) {
    console.error("Chat Failed:", error);
    return { text: "Error communicating with AI.", analysisUpdate: undefined };
  }
};