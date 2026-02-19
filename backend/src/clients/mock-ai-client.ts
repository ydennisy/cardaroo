import sharp from 'sharp';
import { getLogger } from '../logger.js';
import { addTextOverlay } from '../utils.js';
import type {
  AIClient,
  GenerateImageInput,
  GenerateImageOutput,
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

    // Return a white 2:3 portrait image matching the card panel aspect ratio
    const buffer = await sharp({
      create: {
        width: 200,
        height: 300,
        channels: 3,
        background: '#ffffff',
      },
    })
      .png()
      .toBuffer();
    const base64 = buffer.toString('base64');
    const imageWithText = await addTextOverlay(base64, 'generated');

    log.info('mock ai client returning test image');

    return {
      image: imageWithText,
    };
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
