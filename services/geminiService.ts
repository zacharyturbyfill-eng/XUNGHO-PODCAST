
import { GoogleGenAI, Type } from "@google/genai";
import { DialogueLine, Language, PodcastRole } from "../types";

/**
 * Splits a long text into smaller chunks.
 */
const chunkText = (text: string, maxLength: number = 2500): string[] => {
  const paragraphs = text.split(/\n+/);
  const chunks: string[] = [];
  let currentChunk = "";

  for (const para of paragraphs) {
    if ((currentChunk + para).length > maxLength && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = "";
    }
    currentChunk += para + "\n";
  }
  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }
  return chunks;
};

/**
 * Helper to wait for a specific duration
 */
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const generatePodcastScript = async (
  text: string,
  roles: PodcastRole[],
  language: Language,
  modelName: string,
  onProgress: (current: number, total: number) => void
): Promise<DialogueLine[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const activeRoles = roles.filter(r => r.selected);
  const isMonologue = activeRoles.length === 1;
  const mainCharacter = activeRoles[0];

  const charInstructions = activeRoles.map(r => {
    const roleLabel = r.roleType === 'Host' ? 'MC' : (r.roleType === 'Doctor' ? 'Bác Sĩ' : 'Khách Mời');
    return `${roleLabel}: Tên là ${r.name}, Giới tính: ${r.gender}.`;
  }).join('\n    ');

  // Use English for instructions to avoid language bias towards Vietnamese
  const languageInstruction = language === Language.AUTO 
    ? "Use the EXACT SAME language as the provided input text." 
    : `Use the language: ${language}.`;

  const systemInstruction = isMonologue 
    ? `
    You are a professional medical/storytelling Podcast presenter.
    Task: Transform the provided content into a natural MONOLOGUE speech.
    OUTPUT LANGUAGE: ${languageInstruction}
    
    IMPORTANT REQUIREMENTS:
    1. ABSOLUTELY DO NOT use phrases like "in the text", "according to this paragraph", "the story I just read".
    2. You must play the role of ${mainCharacter.name} and treat the provided information as your own knowledge or a story you are telling to the audience.
    3. The audience DOES NOT KNOW about the original text, so you must lead them to understand the full context through your words alone.
    4. Flowing, emotional style, using natural connecting words.
    5. DO NOT greet repeatedly. Greetings and introductions only appear ONCE at the beginning of the program.
    `
    : `
    You are a professional Podcast scriptwriter.
    Task: Adapt the provided content into a natural CONVERSATION between ${activeRoles.length} characters.
    OUTPUT LANGUAGE: ${languageInstruction}

    CHARACTER LIST:
    ${charInstructions}

    ROLE-PLAY REQUIREMENTS (CRITICAL):
    1. FORBIDDEN phrases: "Let's discuss this text", "The next paragraph says...".
    2. Characters must treat the provided content as a real situation, medical knowledge, or an ongoing story they are sharing/exploring together.
    3. Assume the audience knows nothing about this content. Characters need to explain or retell details so the listener catches the plot/knowledge without reading the text.
    4. Proper address: Host calls Doctor respectfully, Doctor explains deeply but accessibly.
    5. NO repetitive greetings. Greetings and introductions appear ONLY at the beginning of the program.
    6. Host (MC) must always refer to themselves by their name and address the doctor as 'Bác sĩ'. Host MUST NOT use terms like 'em', 'con', etc.
    `;

  const chunks = chunkText(text);
  let fullScript: DialogueLine[] = [];

  for (let i = 0; i < chunks.length; i++) {
    onProgress(i + 1, chunks.length);
    
    const isFirst = i === 0;
    const isLast = i === chunks.length - 1;
    
    let prompt = "";
    if (isMonologue) {
      prompt = `
        Based on this content: "${chunks[i]}"
        ${isFirst ? 'Opening: Greet the audience, introduce the topic attractively.' : 'ABSOLUTELY NO greetings, NO re-introducing yourself.'}
        Tell the story or explain the content coherently.
        ${isLast ? 'Ending: Summarize the lesson/message, wish the audience health and say goodbye.' : ''}
        NOTE: Treat the content above as your knowledge/story, do not mention "the text".
        OUTPUT MUST BE IN ${languageInstruction.toUpperCase()}
      `;
    } else {
      prompt = `
        Based on this content to develop dialogue: "${chunks[i]}"
        ${isFirst ? 'Host opens the show, introduces the guest.' : 'ABSOLUTELY NO greetings, NO re-introducing yourself or the guest.'}
        Characters discuss and exchange information naturally.
        ${isLast ? 'Host and Doctor conclude the issue, wish the audience health and say goodbye.' : ''}
        NOTE: Characters must not say "according to this text". They are talking about the topic as a real event.
        OUTPUT MUST BE IN ${languageInstruction.toUpperCase()}
      `;
    }

    let attempts = 0;
    const maxAttempts = 6;
    let success = false;

    while (attempts < maxAttempts && !success) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: { type: Type.STRING },
                  text: { type: Type.STRING },
                  roleType: { type: Type.STRING, enum: ["Host", "Doctor", "Guest"] }
                },
                required: ["speaker", "text", "roleType"]
              }
            }
          }
        });

        const rawText = response.text || "[]";
        let partScript: any;
        try {
          partScript = JSON.parse(rawText);
        } catch (e) {
          throw new Error("JSON invalid");
        }

        if (!Array.isArray(partScript)) {
          if (partScript && typeof partScript === 'object') {
             const possibleArray = Object.values(partScript).find(val => Array.isArray(val));
             partScript = possibleArray || (partScript.text ? [partScript] : []);
          } else {
             throw new Error("Not array");
          }
        }

        const cleanedPart = (partScript as DialogueLine[]).map(line => ({
          ...line,
          text: (line.text || "").replace(/\r?\n|\r/g, " ").replace(/\[.*?\]|\(.*?\)/g, "").trim()
        }));
        
        fullScript = [...fullScript, ...cleanedPart];
        success = true;
      } catch (error: any) {
        attempts++;
        const status = error.status || 0;
        const delay = (status === 503) ? attempts * 5000 : attempts * 3000;
        if (attempts < maxAttempts) await wait(delay);
        else throw error;
      }
    }
    await wait(1000);
  }

  return fullScript;
};
