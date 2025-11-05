import { randomUUID } from 'node:crypto';
import { File } from 'node:buffer';
import { getLogger } from '../logger.js';
import { extractImageMeta } from '../utils.js';
import {
  buildCardPrompt,
  buildPromptTweaksSystemPrompt,
  buildPromptTweaksUserPrompt,
} from '../domain/prompt.js';
import type { AIClient } from '../clients/index.js';
import type { Storage } from './ports/storage.js';
import type { CardsRepository } from '../external/repositories/cards-repository.js';

const log = getLogger('generate-card-variations');

interface GenerateCardVariationsInput {
  description: string;
  occasion: string;
  artStyle: string;
  image: File;
  prompt?: string | undefined;
}

interface CardVariation {
  id: string;
  image: string;
  prompt: string;
}

interface GenerateCardVariationsOutput {
  variations: CardVariation[];
}

class GenerateCardVariationsUseCase {
  private aiClient: AIClient;
  private storage: Storage;
  private cardsRepository: CardsRepository;

  constructor(
    aiClient: AIClient,
    storage: Storage,
    cardsRepository: CardsRepository
  ) {
    this.aiClient = aiClient;
    this.storage = storage;
    this.cardsRepository = cardsRepository;
  }

  async execute(
    input: GenerateCardVariationsInput
  ): Promise<GenerateCardVariationsOutput> {
    log.info('starting card variations generation');

    const basePrompt = buildCardPrompt({
      description: input.description,
      occasion: input.occasion,
      artStyle: input.artStyle,
      prompt: input.prompt,
    });

    log.debug({ basePrompt }, 'generated base prompt');

    const systemPrompt = buildPromptTweaksSystemPrompt();
    const userPrompt = buildPromptTweaksUserPrompt(basePrompt);

    const { variations: promptVariations } =
      await this.aiClient.generatePromptVariations({
        systemPrompt,
        userPrompt,
      });

    log.info({ count: promptVariations.length }, 'generated prompt variations');

    const variations: CardVariation[] = [];

    for (let i = 0; i < promptVariations.length; i++) {
      const id = randomUUID();
      const prompt = promptVariations[i];

      if (!prompt) {
        log.error({ index: i }, 'prompt variation is undefined, skipping');
        continue;
      }

      log.info({ id, index: i }, 'generating card variation');

      const originalBuffer = await input.image.arrayBuffer();
      const originalBase64 = Buffer.from(originalBuffer).toString('base64');
      const originalImageMeta = await extractImageMeta(originalBase64);
      await this.storage.saveOriginalImage(
        id,
        originalBase64,
        originalImageMeta
      );

      const generated = await this.aiClient.generateContent({
        prompt,
        image: input.image,
      });

      log.info({ id, index: i }, 'card variation generated successfully');

      const generatedImageMeta = await extractImageMeta(generated.image);
      await this.storage.saveGeneratedImage(
        id,
        generated.image,
        generatedImageMeta
      );

      await this.cardsRepository.create({
        id,
        description: input.description,
        occasion: input.occasion,
        artStyle: input.artStyle,
        prompt,
      });

      variations.push({
        id,
        image: generated.image,
        prompt,
      });
    }

    log.info(
      { count: variations.length },
      'all card variations generated successfully'
    );

    return { variations };
  }
}

export { GenerateCardVariationsUseCase };
