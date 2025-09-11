import { GoogleGenAI, Modality } from '@google/genai';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type {
  AIClient,
  GenerateCardInput,
  GenerateCardOutput,
} from './ai-client.js';

const log = getLogger('google-ai-client');

export class GoogleAIClient implements AIClient {
  private genAI: GoogleGenAI;

  constructor() {
    this.genAI = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
  }

  async generateContent(input: GenerateCardInput): Promise<GenerateCardOutput> {
    const prompt = this.createPrompt(input);
    const buffer = Buffer.from(await input.image.arrayBuffer());
    const base64Image = buffer.toString('base64');

    try {
      const result = await this.genAI.models.generateContent({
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
        throw new Error('No image was produced from the API');
      }

      log.info('Successfully generated image via Google GenAI');
      return { image };
    } catch (error) {
      log.error(error, 'Failed to generate content via Google GenAI');
      throw new Error('Failed to generate card image');
    }
  }

  private createPrompt(input: Omit<GenerateCardInput, 'image'>): string {
    const description = Object.entries(input)
      .filter(([k, _]) => k !== 'image')
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');

    const prompt = `Create a greetings card using the uploaded image. ${description}`;
    log.debug({ prompt }, 'Generated prompt for AI');
    return prompt;
  }
}
