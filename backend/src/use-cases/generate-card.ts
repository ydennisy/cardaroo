import { File } from 'node:buffer';
import { GoogleGenAI, Modality } from '@google/genai';
import { getLogger } from '../logger.js';
import { config } from '../config.js';

type GenerateCardInput = {
  description: string;
  occasion: string;
  artStyle: string;
  customOccasion?: string | undefined;
  customStyle?: string | undefined;
  image: File;
};

const log = getLogger('generate-card');

// TODO: inject the logger and an LLM client

class GenerateCardUseCase {
  //  private llm: GoogleGenAI

  constructor() {
    // this.llm = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
  }

  async execute(input: GenerateCardInput): Promise<{ image: string }> {
    const genAI = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
    const prompt = this.createPrompt(input);
    const buffer = Buffer.from(await input.image.arrayBuffer());
    const base64Image = buffer.toString('base64');
    const result = await genAI.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { data: base64Image, mimeType: input.image.type } },
          ],
        },
      ],
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const image = result.data;
    if (!image) {
      throw new Error('no image was produced from the API');
    }
    return { image };
  }

  private createPrompt(input: Omit<GenerateCardInput, 'image'>) {
    const description = Object.entries(input)
      .filter(([k, _]) => k !== 'image')
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    const prompt = `Create a greetings card using the uploaded image. ${description}`;
    console.log(prompt);
    return prompt;
  }
}

export { GenerateCardUseCase };
