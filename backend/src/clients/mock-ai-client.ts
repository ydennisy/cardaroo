import { getLogger } from '../logger.js';
import { createSceneryImage, addTextOverlay } from '../utils.js';
import type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
  UpscaleImageOutput,
  CopyForImageOutput,
  GeneratePromptVariationsInput,
  GeneratePromptVariationsOutput,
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

  async generatePromptVariations(
    input: GeneratePromptVariationsInput
  ): Promise<GeneratePromptVariationsOutput> {
    log.info('mock ai client returning prompt variations');
    await new Promise((resolve) => setTimeout(resolve, 50));

    return {
      variations: [
        `${input.userPrompt} - Variation 1: With dramatic lighting and bold colors`,
        `${input.userPrompt} - Variation 2: With soft pastels and whimsical details`,
        `${input.userPrompt} - Variation 3: With close-up focus and elegant composition`,
        `${input.userPrompt} - Variation 4: With playful elements and modern style`,
      ],
    };
  }
}

export { MockAIClient };
