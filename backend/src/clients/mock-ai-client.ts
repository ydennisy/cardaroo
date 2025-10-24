import { getLogger } from '../logger.js';
import { createSceneryImage, addTextOverlay } from '../utils.js';
import type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  UpscaleImageOutput,
  CopyForImageOutput,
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
    const imageWithText = await addTextOverlay(base64, 'generated');

    log.info('mock ai client returning test image');

    return {
      image: imageWithText,
    };
  }

  async upscaleImage(image: string): Promise<UpscaleImageOutput> {
    log.info('mock ai client returning upscaled image');
    // Simulate some processing time
    await new Promise((resolve) => setTimeout(resolve, 50));
    const imageWithText = await addTextOverlay(image, 'upscaled', 'bottom');
    return { image: imageWithText };
  }

  async generateCopyForImage(
    _image: string,
    mimeType: string
  ): Promise<CopyForImageOutput> {
    log.info({ mimeType }, 'mock ai client returning copy for image');
    return {
      copy: 'Celebrate every moment with Cardaroo! 🎉',
    };
  }
}

export { MockAIClient };
