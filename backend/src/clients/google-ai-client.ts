import { GoogleGenAI, Modality, Type } from '@google/genai';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  CopyForImageOutput,
} from './ai-client.js';
import { ProhibitedContentError } from '../errors.js';

const log = getLogger('google-ai-client');

class GoogleAIClient implements AIClient {
  private llm: GoogleGenAI;

  constructor() {
    this.llm = new GoogleGenAI({
      vertexai: true,
      project: config.GOOGLE_CLOUD_PROJECT,
      location: config.GOOGLE_CLOUD_LOCATION,
    });
  }

  async generateContent(
    input: GenerateImageInput
  ): Promise<GenerateImageOutput> {
    const prompt = input.prompt;
    const buffer = Buffer.from(await input.image.arrayBuffer());
    const base64Image = buffer.toString('base64');

    const result = await this.llm.models.generateContent({
      model: 'gemini-3-pro-image-preview',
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
        responseModalities: [Modality.IMAGE, Modality.TEXT],
        imageConfig: {
          aspectRatio: '2:3',
          imageSize: '2K',
        },
      },
    });

    if (
      result.candidates?.some((c) => c.finishReason === 'PROHIBITED_CONTENT')
    ) {
      log.error('generation blocked due to prohibited content');
      throw new ProhibitedContentError();
    }

    const image = result.data;
    if (!image) {
      log.error({ text: result.text }, 'no image was produced from the api');
      throw new Error('no image was produced from the api');
    }

    log.info('successfully generated image');
    return { image };
  }

  async generateCopyForImage(
    image: string,
    mimeType: string
  ): Promise<CopyForImageOutput> {
    const result = await this.llm.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      config: {
        systemInstruction: [
          'You are a creative AI marketer.',
          'You are creating a facebook post to drive traffic to our website for custom greetings cards.',
          'You are not creating the copy for the greeting card itself.',
          'Always include a link to our website: https://cardaroo.shop?utm_source=facebook',
        ],
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            copy: {
              type: Type.STRING,
              description: 'The facebook post copy.',
            },
          },
        },
      },
      contents: [
        {
          role: 'user',
          parts: [
            { text: 'Make a punchy facebook post for this greetings card.' },
            { inlineData: { data: image, mimeType } },
          ],
        },
      ],
    });

    if (
      result.candidates?.some((c) => c.finishReason === 'PROHIBITED_CONTENT')
    ) {
      log.error('generation blocked due to prohibited content');
      throw new ProhibitedContentError();
    }

    const text = result.text;
    if (!text) {
      log.error({ text }, 'no text was produced from the api');
      throw new Error('no text was produced from the api');
    }

    log.info('successfully generated copy for image');
    const copy = JSON.parse(result.text).copy;
    return { copy };
  }
}

export { GoogleAIClient };
