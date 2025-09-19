import { getLogger } from '../logger.js';
import type { Storage, ImageOutput } from './ports/storage.js';

type Stage = 'original' | 'generated' | 'upscaled' | 'print';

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

  async execute(input: GetImageInput): Promise<ImageOutput> {
    const { id, stage } = input;

    try {
      let result: ImageOutput;
      switch (stage) {
        case 'original':
          result = await this.storage.loadOriginalImage(id);
          break;
        case 'generated':
          result = await this.storage.loadGeneratedImage(id);
          break;
        case 'upscaled':
          result = await this.storage.loadUpscaledImage(id);
          break;
        case 'print':
          result = await this.storage.loadPrintImage(id);
          break;
        default: {
          // exhaustive guard — should be unreachable due to validation
          const _exhaustiveCheck: never = stage;
          void _exhaustiveCheck;
          throw new Error('invalid stage');
        }
      }

      return result;
    } catch (err) {
      log.error({ id, stage, err }, 'failed to load image');
      throw new Error('failed to load image');
    }
  }
}

export { GetImageUseCase };
