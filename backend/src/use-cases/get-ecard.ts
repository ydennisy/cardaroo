import { getLogger } from '../logger.js';
import type { Storage } from './ports/storage.js';
import type { EcardsRepository } from '../external/repositories/ecards-repository.js';

type GetEcardInput = {
  id: string;
};

type GetEcardOutput = {
  id: string;
  cardId: string;
  from: string;
  to: string;
  message: string;
  image: string;
  imageUrl: string;
  sentAt: string;
};

const log = getLogger('get-ecard');

class GetEcardUseCase {
  private ecardsRepository: EcardsRepository;
  private storage: Storage;

  constructor(ecardsRepository: EcardsRepository, storage: Storage) {
    this.ecardsRepository = ecardsRepository;
    this.storage = storage;
  }

  async execute(input: GetEcardInput): Promise<GetEcardOutput | null> {
    try {
      const record = await this.ecardsRepository.findById(input.id);
      if (!record) {
        return null;
      }

      const { image, url } = await this.storage.loadGeneratedImage(
        record.cardId
      );

      return {
        id: record.id,
        cardId: record.cardId,
        from: record.senderEmail,
        to: record.recipientEmail,
        message: record.message,
        image,
        imageUrl: url,
        sentAt: new Date(record.sentAt).toISOString(),
      };
    } catch (err) {
      log.error(err, 'failed to get ecard');
      throw new Error('failed to get ecard');
    }
  }
}

export { GetEcardUseCase };
