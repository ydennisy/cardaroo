import { getLogger } from '../logger.js';
import { describeImage } from '../utils.js';
import { buildCardPrompt } from '../domain/prompt.js';
import type { CardsRepository } from '../external/repositories/cards-repository.js';
import type { Storage, ImageOutput } from './ports/storage.js';

const log = getLogger('list-cards');

type Stage = 'original' | 'generated' | 'upscaled' | 'print';

type ImageMetadata = Awaited<ReturnType<typeof describeImage>>;

type AdminCardStage = {
  stage: Stage;
  image: string;
  meta: ImageMetadata;
};

type AdminCard = {
  id: string;
  description: string;
  occasion: string;
  customOccasion: string | null;
  artStyle: string;
  customStyle: string | null;
  createdAt: number;
  updatedAt: number;
  prompt: string;
  stages: AdminCardStage[];
};

type ListCardsInput = {
  offset?: number;
  limit?: number;
};

type ListCardsResult = {
  totalCount: number;
  cards: AdminCard[];
};

class ListCardsUseCase {
  private cardsRepository: CardsRepository;
  private storage: Storage;

  constructor(cardsRepository: CardsRepository, storage: Storage) {
    this.cardsRepository = cardsRepository;
    this.storage = storage;
  }

  async execute(input: ListCardsInput = {}): Promise<ListCardsResult> {
    const offset = Math.max(0, input.offset ?? 0);
    const rawLimit = input.limit ?? 1;
    const limit = Math.min(Math.max(1, rawLimit), 10);

    const [records, totalCount] = await Promise.all([
      this.cardsRepository.findPage(offset, limit),
      this.cardsRepository.countAll(),
    ]);

    const results = [] as AdminCard[];
    for (const card of records) {
      const prompt = buildCardPrompt({
        description: card.description,
        occasion: card.occasion,
        customOccasion: card.customOccasion,
        artStyle: card.artStyle,
        customStyle: card.customStyle,
      });

      const stages = await Promise.all(
        (['original', 'generated', 'upscaled', 'print'] as const).map((stage) =>
          this.loadStage(card.id, stage)
        )
      );

      results.push({
        id: card.id,
        description: card.description,
        occasion: card.occasion,
        customOccasion: card.customOccasion ?? null,
        artStyle: card.artStyle,
        customStyle: card.customStyle ?? null,
        createdAt: card.createdAt,
        updatedAt: card.updatedAt,
        prompt,
        stages,
      });
    }

    return { totalCount, cards: results };
  }

  private async loadStage(id: string, stage: Stage): Promise<AdminCardStage> {
    try {
      const output = await this.loadImage(id, stage);
      const meta = await describeImage(output.image);
      return { stage, image: output.image, meta };
    } catch (error) {
      log.error({ id, stage, error }, 'failed to load admin image stage');
      throw new Error('failed to load admin image stage');
    }
  }

  private async loadImage(id: string, stage: Stage): Promise<ImageOutput> {
    switch (stage) {
      case 'original':
        return this.storage.loadOriginalImage(id);
      case 'generated':
        return this.storage.loadGeneratedImage(id);
      case 'upscaled':
        return this.storage.loadUpscaledImage(id);
      case 'print':
        return this.storage.loadPrintImage(id);
      default: {
        const exhaustiveStage: never = stage;
        void exhaustiveStage;
        throw new Error('invalid stage');
      }
    }
  }
}

export { ListCardsUseCase };
export type { AdminCard, AdminCardStage, ListCardsInput, ListCardsResult };
