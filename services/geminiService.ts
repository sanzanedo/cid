import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Scenario } from "../types";

const apiKey = process.env.API_KEY;

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: apiKey });

// Helper to decode Base64
const decode = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

// Helper to decode Audio Data from raw PCM
const decodeAudioData = async (
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
};

export const generateScenario = async (topic: string, difficulty: string = "B2"): Promise<Scenario> => {
  const modelId = "gemini-2.5-flash";
  
  const prompt = `
    Eres un juglar medieval castellano (de España). Genera un minijuego narrativo sobre "El Poema de Mío Cid".
    
    Episodio actual: "${topic}".
    Nivel de español: ${difficulty} (Intermedio-Alto).
    
    Instrucciones:
    1. Escribe un texto narrativo breve (60-80 palabras) que relate este evento con emoción. IMPORTANTE: Usa español de España (Castellano), utilizando 'vos', 'os', 'vuestra merced' cuando sea apropiado para dar sabor histórico.
    2. Formula una pregunta que requiera comprensión lectora O una decisión estratégica basada en el honor medieval.
    3. Provee 3 opciones. Solo una es la correcta según la obra o la lógica del honor castellano.
    
    Output JSON strict format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            narrativeText: { type: Type.STRING },
            question: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  text: { type: Type.STRING },
                  isCorrect: { type: Type.BOOLEAN },
                  feedback: { type: Type.STRING, description: "Explicación breve." }
                },
                required: ["id", "text", "isCorrect", "feedback"]
              }
            }
          },
          required: ["title", "narrativeText", "question", "options"]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No text returned from Gemini");
    
    return JSON.parse(jsonText) as Scenario;
  } catch (error) {
    console.error("Error generating scenario:", error);
    return {
      title: "El Silencio del Juglar",
      narrativeText: "La conexión con la historia se ha interrumpido momentáneamente. Los vientos de la red no soplan a favor.",
      question: "¿Qué deseas hacer?",
      options: [
        { id: "1", text: "Reintentar conexión", isCorrect: true, feedback: "Sabia decisión." },
      ]
    };
  }
};

export const playNarratorAudio = async (text: string): Promise<void> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            // Charon tiene un tono más grave y narrativo, adecuado para un juglar.
            prebuiltVoiceConfig: { voiceName: 'Charon' }, 
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) throw new Error("No audio data returned");

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      audioContext,
      24000,
      1
    );

    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    
    // Return a promise that resolves only when the audio ends
    return new Promise((resolve) => {
      source.onended = () => {
        resolve();
      };
      source.start();
    });

  } catch (error) {
    console.error("Error playing audio:", error);
    // Silent fail so game continues even if audio fails
  }
};