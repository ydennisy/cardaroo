import { describe, expect, test, vi } from 'vitest';
import { makeCreateFacebookPost } from './create-facebook-post.js';
import type { Storage } from '../../use-cases/ports/storage.js';
import type { Facebook } from '../../external/facebook/index.js';

const PNG_PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';

describe('makeCreateFacebookPost', () => {
  test('creates a Facebook photo post immediately', async () => {
    const storage: Pick<Storage, 'loadGeneratedImage'> = {
      loadGeneratedImage: vi.fn().mockResolvedValue({
        image: PNG_PIXEL,
        url: 'https://example.test/image.png',
      }),
    };
    const facebook: Pick<Facebook, 'createPhotoPost'> = {
      createPhotoPost: vi.fn().mockResolvedValue({ id: '123' }),
    };

    const createFacebookPost = makeCreateFacebookPost({
      storage: storage as Storage,
      facebook: facebook as Facebook,
    });

    const result = await createFacebookPost({
      id: 'image-1',
      message: 'Hello world',
      publishAt: null,
    });

    expect(storage.loadGeneratedImage).toHaveBeenCalledWith('image-1');
    expect(facebook.createPhotoPost).toHaveBeenCalledWith({
      message: 'Hello world',
      image: PNG_PIXEL,
      mimeType: 'image/png',
      publishAt: null,
    });
    expect(result).toEqual({ id: '123' });
  });

  test('creates a scheduled Facebook photo post', async () => {
    const publishAt = new Date('2030-01-01T12:00:00.000Z');
    const storage: Pick<Storage, 'loadGeneratedImage'> = {
      loadGeneratedImage: vi.fn().mockResolvedValue({
        image: PNG_PIXEL,
        url: 'https://example.test/image.png',
      }),
    };
    const facebook: Pick<Facebook, 'createPhotoPost'> = {
      createPhotoPost: vi.fn().mockResolvedValue({ success: true }),
    };

    const createFacebookPost = makeCreateFacebookPost({
      storage: storage as Storage,
      facebook: facebook as Facebook,
    });

    await createFacebookPost({
      id: 'image-2',
      message: 'Schedule me',
      publishAt,
    });

    expect(facebook.createPhotoPost).toHaveBeenCalledWith({
      message: 'Schedule me',
      image: PNG_PIXEL,
      mimeType: 'image/png',
      publishAt,
    });
  });
});
