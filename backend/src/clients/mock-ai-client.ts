import { getLogger } from '../logger.js';
import { createSceneryImage } from '../utils.js';
import type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  UpscaleImageOutput,
} from './ai-client.js';

const log = getLogger('mock-ai-client');

class MockAIClient implements AIClient {
  async generateContent(
    input: GenerateImageInput
  ): Promise<GenerateImageOutput> {
    log.info(
      {
        prompt: input.prompt,
        imageType: input.image.type,
        imageSize: input.image.size,
      },
      'mock ai client received request'
    );

    // Simulate some processing time
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Return a white image of the expected size
    const { base64 } = await createSceneryImage();

    log.info('mock ai client returning test image');

    return {
      image: base64,
    };
  }

  async upscaleImage(image: string): Promise<UpscaleImageOutput> {
    log.info('mock ai client returning upscaled image');
    // Simulate some processing time
    await new Promise((resolve) => setTimeout(resolve, 50));
    return { image };
  }
}

export { MockAIClient };
