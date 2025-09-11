import { getLogger } from '../logger.js';
import type {
  AIClient,
  GenerateCardInput,
  GenerateCardOutput,
} from './ai-client.js';

const log = getLogger('mock-ai-client');

export class MockAIClient implements AIClient {
  // A simple base64 encoded 1x1 transparent PNG for testing
  private readonly mockImageBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  async generateContent(input: GenerateCardInput): Promise<GenerateCardOutput> {
    // Log the input for debugging purposes
    log.info(
      {
        description: input.description,
        occasion: input.occasion,
        artStyle: input.artStyle,
        customOccasion: input.customOccasion,
        customStyle: input.customStyle,
        imageType: input.image.type,
        imageSize: input.image.size,
      },
      'Mock AI client received request'
    );

    // Simulate some processing time (optional)
    await new Promise((resolve) => setTimeout(resolve, 100));

    log.info('Mock AI client returning test image');

    return {
      image: this.mockImageBase64,
    };
  }
}
