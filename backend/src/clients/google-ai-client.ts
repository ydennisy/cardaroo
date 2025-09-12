import { GoogleGenAI, Modality } from '@google/genai';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  UpscaleImageOutput,
} from './ai-client.js';
import { createSceneryImage } from '../utils.js';

const log = getLogger('google-ai-client');

class GoogleAIClient implements AIClient {
  private llm: GoogleGenAI;
  private upscaler: GoogleGenAI;

  constructor() {
    this.llm = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
    this.vllm = new GoogleGenAI({
      apiKey: config.GEMINI_API_KEY,
      vertexai: true,
    });
  }

  async generateContent(
    input: GenerateImageInput
  ): Promise<GenerateImageOutput> {
    const prompt = input.prompt;
    const buffer = Buffer.from(await input.image.arrayBuffer());
    const base64Image = buffer.toString('base64');
    // TODO: improve naming
    // This is used to coerce the model into creating an image of the correct dimensions
    const sceneryImage = await createSceneryImage();

    try {
      const result = await this.llm.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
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
          responseModalities: [Modality.IMAGE],
        },
      });

      const image = result.data;
      if (!image) {
        console.log(result);
        console.log(result.text);
        log.error({ text: result.text }, 'no image was produced from the api');
        throw new Error('no image was produced from the api');
      }

      log.info('successfully generated image via google genai');
      return { image };
    } catch (err) {
      log.error(err, 'failed to generate content via google genai');
      throw new Error('failed to generate card image');
    }
  }

  async upscaleImage(image: string): Promise<UpscaleImageOutput> {
    try {
      const result = await this.vllm.models.upscaleImage({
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

      log.info('successfully upscaled image via google genai');
      return { image: upscaledImage };
    } catch (err) {
      log.error(err, 'failed to upscale image via google genai');
      throw new Error('failed to upscale image');
    }
  }
}

export { GoogleAIClient };
