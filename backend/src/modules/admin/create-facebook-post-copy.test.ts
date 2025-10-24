import { describe, expect, test, vi } from 'vitest';
import { makeCreateFacebookPostCopy } from './create-facebook-post-copy.js';
import type { Storage } from '../../use-cases/ports/storage.js';
import type { AIClient } from '../../clients/ai-client.js';

const PNG_PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';

describe('makeCreateFacebookPostCopy', () => {
  test('returns copy and image preview details', async () => {
    const storage: Pick<Storage, 'loadGeneratedImage'> = {
      loadGeneratedImage: vi.fn().mockResolvedValue({
        image: PNG_PIXEL,
        url: 'https://example.test/generated.png',
      }),
    };
    const aiClient: Pick<AIClient, 'generateCopyForImage'> = {
      generateCopyForImage: vi.fn().mockResolvedValue({ copy: 'Test copy' }),
    };

    const createCopy = makeCreateFacebookPostCopy({
      storage: storage as Storage,
      aiClient: aiClient as AIClient,
    });

    const result = await createCopy('image-1');

    expect(storage.loadGeneratedImage).toHaveBeenCalledWith('image-1');
    expect(aiClient.generateCopyForImage).toHaveBeenCalledWith(
      PNG_PIXEL,
      'image/png'
    );
    expect(result).toEqual({
      copy: 'Test copy',
      image: {
        base64: PNG_PIXEL,
        mimeType: 'image/png',
        url: 'https://example.test/generated.png',
      },
    });
  });
});
