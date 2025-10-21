import { randomUUID } from 'node:crypto';
import { File } from 'node:buffer';
import { getLogger } from '../logger.js';
import { extractImageMeta } from '../utils.js';
import { createPrintReadyCard } from '../image/print-ready-card.js';
import { config } from '../config.js';
import type { AIClient } from '../clients/index.js';
import type { Storage } from './ports/storage.js';
import type { CardsRepository } from '../external/repositories/cards-repository.js';

const log = getLogger('test-prompt');

interface TestPromptInput {
  prompt: string;
  image: File;
}

class TestPromptUseCase {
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
    input: TestPromptInput
  ): Promise<{ id: string; image: string; url: string }> {
    const id = randomUUID();

    log.info({ id }, 'starting prompt test card creation');

    const originalBuffer = await input.image.arrayBuffer();
    const originalBase64 = Buffer.from(originalBuffer).toString('base64');
    const originalImageMeta = await extractImageMeta(originalBase64);
    await this.storage.saveOriginalImage(id, originalBase64, originalImageMeta);

    log.debug({ prompt: input.prompt }, 'using custom prompt for ai');
    const generated = await this.aiClient.generateContent({
      prompt: input.prompt,
      image: input.image,
    });
    log.info({ id }, 'prompt test card creation completed successfully');
    const generatedImageMeta = await extractImageMeta(generated.image);
    await this.storage.saveGeneratedImage(
      id,
      generated.image,
      generatedImageMeta
    );

    const upscaled = await this.aiClient.upscaleImage(generated.image);
    const upscaledImageMeta = await extractImageMeta(upscaled.image);
    await this.storage.saveUpscaledImage(id, upscaled.image, upscaledImageMeta);

    const printReadyOptions = config.CARDEROO_LOGO_URL
      ? { logoUrl: config.CARDEROO_LOGO_URL }
      : undefined;

    const printReadyBuffer = await createPrintReadyCard(
      upscaled.image,
      printReadyOptions
    );
    const printReadyBase64 = printReadyBuffer.toString('base64');
    const printReadyMeta = await extractImageMeta(printReadyBase64);
    await this.storage.savePrintImage(id, printReadyBase64, printReadyMeta);
    const { url } = await this.storage.loadUpscaledImage(id);

    await this.cardsRepository.create({
      id,
      description: 'Prompt Test',
      occasion: 'test',
      artStyle: 'custom',
      prompt: input.prompt,
    });

    return { id, image: upscaled.image, url };
  }
}

export { TestPromptUseCase };
