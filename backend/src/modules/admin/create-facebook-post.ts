import { getImageMimeType } from '../../utils.js';
import type { Storage } from '../../use-cases/ports/storage.js';
import type { Facebook } from '../../external/facebook/index.js';

type Deps = {
  storage: Storage;
  facebook: Facebook;
};

type CreateFacebookPostInput = {
  id: string;
  message: string;
  publishAt: Date | null;
};

const makeCreateFacebookPost =
  (deps: Deps) => async (input: CreateFacebookPostInput) => {
    const image = await deps.storage.loadGeneratedImage(input.id);
    const imageMimeType = await getImageMimeType(image.image);

    return deps.facebook.createPhotoPost({
      message: input.message,
      image: image.image,
      mimeType: imageMimeType,
      publishAt: input.publishAt,
    });
  };

export { makeCreateFacebookPost };
