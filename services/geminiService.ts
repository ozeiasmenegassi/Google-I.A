import { GoogleGenAI, Type } from "@google/genai";
import { ImageSize } from "../types";

// Helper to get client with current key
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment");
  }
  return new GoogleGenAI({ apiKey });
};

// --- TikTok Creator Logic ---

export const generatePhrases = async (sentiment: string): Promise<string[]> => {
  const ai = getClient();
  
  const prompt = `Gere 10 frases curtas (máximo 150 caracteres), impactantes e sentimentais (estilo 'Dark Profile', autoajuda estoica ou reflexiva) baseadas no tema/sentimento: "${sentiment}". 
  As frases devem ser em Português.
  Retorne APENAS um JSON array de strings.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error) {
    console.error("Error generating phrases:", error);
    throw error;
  }
};

export const generateVideoPromptFromPhrase = async (phrase: string, theme?: string): Promise<string> => {
  const ai = getClient();
  
  let promptText = `You are a cinematic director. Convert the following Portuguese phrase into a highly atmospheric, detailed VISUAL description for a background video.
  Phrase: "${phrase}"
  `;
  
  if (theme) {
    promptText += `\nConstraint: The video MUST be based on the theme: "${theme}".`;
  }

  promptText += `\nRules:
  1. No text in the video.
  2. Focus on mood, lighting, weather, and scenery (e.g., rain on window, sunrise, lonely street, ocean waves).
  3. Style: Cinematic, 4k, moody, lo-fi aesthetic, slow motion.
  4. Output ONLY the visual description in English.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: promptText,
  });

  return response.text || "Cinematic moody background, slow motion, 4k";
};

export const generateVeoVideo = async (prompt: string, aspectRatio: '9:16' | '16:9' = '9:16'): Promise<string> => {
  const ai = getClient();

  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      resolution: '1080p',
      aspectRatio: aspectRatio
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video generation failed");

  return `${videoUri}&key=${process.env.API_KEY}`;
};

export const generateVeoVideoFromImage = async (imageBase64: string, mimeType: string): Promise<string> => {
  const ai = getClient();

  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    image: {
      imageBytes: imageBase64,
      mimeType: mimeType
    },
    config: {
      numberOfVideos: 1,
      resolution: '1080p',
      aspectRatio: '9:16' // TikTok format preferred
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video generation failed");

  return `${videoUri}&key=${process.env.API_KEY}`;
};

// Helper to fetch video as blob to avoid CORS during canvas export
export const fetchVideoBlob = async (url: string): Promise<Blob> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch video blob");
  return response.blob();
};


// --- Image Studio Logic ---

export const generateHighQualityImage = async (prompt: string, size: ImageSize): Promise<string> => {
  const ai = getClient();

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "9:16",
        imageSize: size
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

export const editImageWithPrompt = async (
  imageBase64: string, 
  mimeType: string, 
  prompt: string
): Promise<string> => {
  const ai = getClient();
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: imageBase64,
            mimeType: mimeType
          }
        },
        { text: prompt }
      ]
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Image editing failed");
};