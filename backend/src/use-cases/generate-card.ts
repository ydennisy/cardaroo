import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { File } from 'node:buffer';
import { getLogger } from '../logger.js';
import { extractImageMeta } from '../utils.js';
import type { AIClient } from '../clients/index.js';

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

  constructor(aiClient: AIClient) {
    this.aiClient = aiClient;
  }

  async execute(input: GenerateCardInput): Promise<{ image: string }> {
    const id = randomUUID();

    try {
      log.info({ id }, 'starting card generation');

      // Store the original image and name
      await fs.mkdir(`data/${id}`, { recursive: true });
      const buf = Buffer.from(await input.image.arrayBuffer());
      await fs.writeFile(`data/${id}/${input.image.name}`, buf);

      // Generate the new image using the LLM
      const prompt = this.createPrompt(input);
      const generated = await this.aiClient.generateContent({
        prompt,
        image: input.image,
      });
      log.info({ id }, 'card generation completed successfully');

      // Save the generated image as a .jpg
      await fs.writeFile(`data/${id}/generated.jpg`, generated.image, {
        encoding: 'base64',
      });
      await fs.writeFile(
        `data/${id}/generated-meta.json`,
        await extractImageMeta(generated.image)
      );

      const upscaled = await this.aiClient.upscaleImage(generated.image);

      await fs.writeFile(`data/${id}/upscaled.jpg`, upscaled.image, {
        encoding: 'base64',
      });
      await fs.writeFile(
        `data/${id}/upscaled-meta.json`,
        await extractImageMeta(upscaled.image)
      );
      return { image: upscaled.image };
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
