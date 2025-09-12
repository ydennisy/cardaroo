import { getLogger } from '../logger.js';
import type { Storage } from './ports/storage.js';

type Stage = 'original' | 'generated' | 'upscaled';

interface GetImageInput {
  id: string;
  stage: Stage;
}

const log = getLogger('get-image');

class GetImageUseCase {
  private storage: Storage;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  async execute(input: GetImageInput): Promise<{ image: string }> {
    const { id, stage } = input;

    try {
      let image: string;
      switch (stage) {
        case 'original':
          image = await this.storage.loadOriginalImage(id);
          break;
        case 'generated':
          image = await this.storage.loadGeneratedImage(id);
          break;
        case 'upscaled':
          image = await this.storage.loadUpscaledImage(id);
          break;
        default: {
          // exhaustive guard — should be unreachable due to validation
          const _exhaustiveCheck: never = stage;
          void _exhaustiveCheck;
          throw new Error('invalid stage');
        }
      }

      return { image };
    } catch (err) {
      log.error({ id, stage, err }, 'failed to load image');
      throw new Error('failed to load image');
    }
  }
}

export { GetImageUseCase };
