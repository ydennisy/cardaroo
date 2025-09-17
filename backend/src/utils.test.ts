import { afterEach, describe, expect, it } from 'vitest';

import {
  createSceneryImage,
  __setCreateSceneryImageFactory,
} from './utils.js';

type SceneryImage = Awaited<ReturnType<typeof createSceneryImage>>;

afterEach(() => {
  __setCreateSceneryImageFactory();
});

describe('createSceneryImage', () => {
  it('caches the generated result', async () => {
    let invocationCount = 0;
    const sceneryImage: SceneryImage = {
      base64: 'cached-base64',
      mime: 'image/png',
    };

    __setCreateSceneryImageFactory(async () => {
      invocationCount += 1;
      return sceneryImage;
    });

    const first = await createSceneryImage();
    const second = await createSceneryImage();

    expect(invocationCount).toBe(1);
    expect(first).toBe(second);
    expect(first.base64).toBe(sceneryImage.base64);
    expect(first.mime).toBe(sceneryImage.mime);
  });

  it('reuses the in-flight promise', async () => {
    let invocationCount = 0;
    let resolveFactory: (() => void) | undefined;
    const sceneryImage: SceneryImage = {
      base64: 'in-flight-base64',
      mime: 'image/png',
    };

    __setCreateSceneryImageFactory(() => {
      invocationCount += 1;
      return new Promise<SceneryImage>((resolve) => {
        resolveFactory = () => resolve(sceneryImage);
      });
    });

    const firstPromise = createSceneryImage();
    const secondPromise = createSceneryImage();

    expect(resolveFactory).toBeTypeOf('function');
    resolveFactory?.();

    const [first, second] = await Promise.all([firstPromise, secondPromise]);

    expect(invocationCount).toBe(1);
    expect(first).toBe(second);
  });
});
