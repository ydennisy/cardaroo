import { getLogger } from '../logger.js';
import type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
} from './ai-client.js';

const log = getLogger('mock-ai-client');

class MockAIClient implements AIClient {
  // A simple base64 encoded 1x1 transparent PNG for testing
  private readonly mockImageBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  async generateContent(
    input: GenerateImageInput
  ): Promise<GenerateImageOutput> {
    // log the input for debugging purposes
    log.info(
      {
        prompt: input.prompt,
        imageType: input.image.type,
        imageSize: input.image.size,
      },
      'mock ai client received request'
    );

    // Simulate some processing time (optional)
    await new Promise((resolve) => setTimeout(resolve, 100));

    log.info('mock ai client returning test image');

    return {
      image: this.mockImageBase64,
    };
  }
}

export { MockAIClient };
