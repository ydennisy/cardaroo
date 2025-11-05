import { GoogleGenAI, Modality, Type } from '@google/genai';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  UpscaleImageOutput,
  CopyForImageOutput,
  GeneratePromptVariationsInput,
  GeneratePromptVariationsOutput,
} from './ai-client.js';
import { createSceneryImage } from '../utils.js';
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
    // We create a blank scenery image of the correct card dimensions,
    // to coerce the model to output an image of the correct dimensions.
    const sceneryImage = await createSceneryImage();

    const result = await this.llm.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { data: base64Image, mimeType: input.image.type } },
            {
              inlineData: {
                data: sceneryImage.base64,
                mimeType: sceneryImage.mime,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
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

  async upscaleImage(image: string): Promise<UpscaleImageOutput> {
    try {
      const result = await this.llm.models.upscaleImage({
        model: 'imagen-3.0-generate-002',
        image: { imageBytes: image },
        upscaleFactor: 'x2',
        config: {
          includeRaiReason: true,
        },
      });

      const upscaledImage = result.generatedImages?.[0]?.image?.imageBytes;
      if (!upscaledImage) {
        log.error('no upscaled image was produced from the api');
        throw new Error('no upscaled image was produced from the api');
      }

      log.info('successfully upscaled image');
      return { image: upscaledImage };
    } catch (err) {
      log.error(err, 'failed to upscale image');
      throw new Error('failed to upscale image');
    }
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

  async generatePromptVariations(
    input: GeneratePromptVariationsInput
  ): Promise<GeneratePromptVariationsOutput> {
    const result = await this.llm.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      config: {
        systemInstruction: input.systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            variations: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description:
                'Array of exactly 4 prompt variations, each a complete greeting card prompt.',
            },
          },
        },
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: input.userPrompt }],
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

    log.info('successfully generated prompt variations');
    const parsed = JSON.parse(text);
    const variations = parsed.variations as string[];

    if (!Array.isArray(variations) || variations.length !== 4) {
      log.error(
        { variations },
        'expected 4 variations but got different count'
      );
      throw new Error('expected 4 variations from api');
    }

    return { variations };
  }
}

export { GoogleAIClient };
