import { getLogger } from '../logger.js';
import type { AIClient } from '../clients/index.js';
import { File } from 'node:buffer';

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
    try {
      log.info('starting card generation');

      const prompt = this.createPrompt(input);
      const result = await this.aiClient.generateContent({
        prompt,
        image: input.image,
      });

      log.info('card generation completed successfully');
      return { image: result.image };
    } catch (error) {
      log.error(error, 'failed to generate card');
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

    const prompt = `create a greeting card using the uploaded image. ${details}`;
    log.debug({ prompt }, 'generated prompt for ai');
    return prompt;
  }
}

export { GenerateCardUseCase };
