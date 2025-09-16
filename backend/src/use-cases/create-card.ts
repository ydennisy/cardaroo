import { randomUUID } from 'node:crypto';
import { File } from 'node:buffer';
import { getLogger } from '../logger.js';
import { extractImageMeta } from '../utils.js';
import type { AIClient } from '../clients/index.js';
import type { Storage } from './ports/storage.js';
import type { CardsRepository } from '../external/repositories/cards-repository.js';

const log = getLogger('create-card');

interface CreateCardInput {
  description: string;
  occasion: string;
  artStyle: string;
  customOccasion?: string | undefined;
  customStyle?: string | undefined;
  image: File;
}

class CreateCardUseCase {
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
    input: CreateCardInput
  ): Promise<{ id: string; image: string; url: string }> {
    const id = randomUUID();

    log.info({ id }, 'starting card creation');

    const originalBuffer = await input.image.arrayBuffer();
    const originalBase64 = Buffer.from(originalBuffer).toString('base64');
    const originalImageMeta = await extractImageMeta(originalBase64);
    await this.storage.saveOriginalImage(id, originalBase64, originalImageMeta);

    const prompt = this.createPrompt(input);
    const generated = await this.aiClient.generateContent({
      prompt,
      image: input.image,
    });
    log.info({ id }, 'card creation completed successfully');
    const generatedImageMeta = await extractImageMeta(generated.image);
    await this.storage.saveGeneratedImage(
      id,
      generated.image,
      generatedImageMeta
    );

    const upscaled = await this.aiClient.upscaleImage(generated.image);
    const upscaledImageMeta = await extractImageMeta(upscaled.image);
    await this.storage.saveUpscaledImage(id, upscaled.image, upscaledImageMeta);
    const { url } = await this.storage.loadUpscaledImage(id);

    await this.cardsRepository.create({
      id,
      description: input.description,
      occasion: input.occasion,
      customOccasion: input.customOccasion ?? null,
      artStyle: input.artStyle,
      customStyle: input.customStyle ?? null,
    });

    return { id, image: upscaled.image, url };
  }

  private createPrompt(input: Omit<CreateCardInput, 'image'>): string {
    const occasion = input.customOccasion?.trim()
      ? input.customOccasion.trim()
      : input.occasion.trim();
    const artStyle = input.customStyle?.trim()
      ? input.customStyle.trim()
      : input.artStyle.trim();
    const description = input.description.trim();

    const sections: string[] = [
      'You are designing the front cover for a printed greeting card.',
      'Use the first uploaded photo as the visual reference and match the framing of the second image for final dimensions.',
    ];

    if (occasion) {
      sections.push(`This card celebrates ${occasion}.`);
    }

    if (description) {
      sections.push(`Spotlight this concept: ${description}.`);
    }

    if (artStyle) {
      sections.push(
        `Render the artwork in a ${artStyle} aesthetic with cohesive colors, lighting, and depth.`
      );
    }

    sections.push(
      'Deliver a polished, print-ready card design with thoughtful composition and typography when appropriate.'
    );

    const prompt = sections.join('\n');
    log.debug({ prompt }, 'generated prompt for ai');
    return prompt;
  }
}

export { CreateCardUseCase };
