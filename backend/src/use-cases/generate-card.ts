import { randomUUID } from 'node:crypto';
import { File } from 'node:buffer';
import { getLogger } from '../logger.js';
import { extractImageMeta } from '../utils.js';
import type { AIClient } from '../clients/index.js';
import type { Storage } from './ports/storage.js';

const log = getLogger('generate-card');

interface GenerateCardInput {
  description: string;
  occasion: string;
  artStyle: string;
  customOccasion?: string | undefined;
  customStyle?: string | undefined;
  image: File;
}

class GenerateCardUseCase {
  private aiClient: AIClient;
  private storage: Storage;

  constructor(aiClient: AIClient, storage: Storage) {
    this.aiClient = aiClient;
    this.storage = storage;
  }

  async execute(
    input: GenerateCardInput
  ): Promise<{ id: string; image: string; url: string }> {
    const id = randomUUID();

    try {
      log.info({ id }, 'starting card generation');

      const originalBuffer = await input.image.arrayBuffer();
      const originalBase64 = Buffer.from(originalBuffer).toString('base64');
      const originalImageMeta = await extractImageMeta(originalBase64);
      await this.storage.saveOriginalImage(id, originalBase64, originalImageMeta);

      const prompt = this.createPrompt(input);
      const generated = await this.aiClient.generateContent({
        prompt,
        image: input.image,
      });
      log.info({ id }, 'card generation completed successfully');
      const generatedImageMeta = await extractImageMeta(generated.image);
      await this.storage.saveGeneratedImage(
        id,
        generated.image,
        generatedImageMeta
      );

      const upscaled = await this.aiClient.upscaleImage(generated.image);
      const upscaledImageMeta = await extractImageMeta(upscaled.image);
      await this.storage.saveUpscaledImage(
        id,
        upscaled.image,
        upscaledImageMeta
      );
      const { url } = await this.storage.loadUpscaledImage(id);

      return { id, image: upscaled.image, url };
    } catch (err) {
      log.error({ id, err }, 'failed to generate card');
      throw new Error('failed to generate card');
    }
  }

  private createPrompt(input: Omit<GenerateCardInput, 'image'>): string {
    const details = [
      ['description', input.description],
      ['occasion', input.occasion],
      ['customOccasion', input.customOccasion],
      ['artStyle', input.artStyle],
      ['customStyle', input.customStyle],
    ]
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');

    const prompt = `create a greeting card using the uploaded image, use the second image as the scene dimensions, follow these edits: ${details}`;
    log.debug({ prompt }, 'generated prompt for ai');
    return prompt;
  }
}

export { GenerateCardUseCase };
