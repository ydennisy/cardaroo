import { getImageMimeType } from '../../utils.js';
import type { Storage } from '../../use-cases/ports/storage.js';
import type { AIClient } from '../../clients/ai-client.js';
import type { Facebook } from '../../external/facebook/index.js';

type Deps = {
  aiClient: AIClient;
  storage: Storage;
  facebook: Facebook;
};

const makeCreateFacebookPost = (deps: Deps) => async (id: string) => {
  const image = await deps.storage.loadGeneratedImage(id);
  const imageMimeType = await getImageMimeType(image.image);
  const copy = await deps.aiClient.generateCopyForImage(
    image.image,
    imageMimeType
  );
  // const post = await deps.facebook.createPost({
  //   message: copy.copy,
  //   link: 'https://cardaroo.shop',
  //   image: image.image,
  // });

  const post = await deps.facebook.createPhotoPost({
    message: copy.copy,
    image: image.image,
  });
  return { copy };
};

export { makeCreateFacebookPost };
