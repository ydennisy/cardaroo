import { getImageMimeType } from '../../utils.js';
import type { AIClient } from '../../clients/ai-client.js';
import type { Storage } from '../../use-cases/ports/storage.js';

type Deps = {
  aiClient: AIClient;
  storage: Storage;
};

type CreateFacebookPostCopyOutput = {
  copy: string;
  image: {
    base64: string;
    mimeType: string;
    url: string;
  };
};

const makeCreateFacebookPostCopy =
  (deps: Deps) =>
  async (id: string): Promise<CreateFacebookPostCopyOutput> => {
    const image = await deps.storage.loadGeneratedImage(id);
    const imageMimeType = await getImageMimeType(image.image);
    const copy = await deps.aiClient.generateCopyForImage(
      image.image,
      imageMimeType
    );

    return {
      copy: copy.copy,
      image: {
        base64: image.image,
        mimeType: imageMimeType,
        url: image.url,
      },
    };
  };

export { makeCreateFacebookPostCopy };
export type { CreateFacebookPostCopyOutput };
