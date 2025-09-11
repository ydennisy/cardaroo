import { getLogger } from '../logger.js';
import type { AIClient, GenerateCardInput } from '../clients/index.js';

const log = getLogger('generate-card');

class GenerateCardUseCase {
  private aiClient: AIClient;

  constructor(aiClient: AIClient) {
    this.aiClient = aiClient;
  }

  async execute(input: GenerateCardInput): Promise<{ image: string }> {
    try {
      log.info('Starting card generation');
      const result = await this.aiClient.generateContent(input);
      log.info('Card generation completed successfully');
      return { image: result.image };
    } catch (error) {
      log.error(error, 'Failed to generate card');
      throw new Error('Failed to generate card');
    }
  }
}

export { GenerateCardUseCase };
