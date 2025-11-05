import { getLogger } from '../logger.js';
import { extractImageMeta } from '../utils.js';
import { createPrintReadyCard } from '../image/print-ready-card.js';
import { config } from '../config.js';
import type { AIClient } from '../clients/index.js';
import type { Storage } from './ports/storage.js';

const log = getLogger('finalize-card-variation');

interface FinalizeCardVariationInput {
  id: string;
}

interface FinalizeCardVariationOutput {
  id: string;
  image: string;
  url: string;
}

class FinalizeCardVariationUseCase {
  private aiClient: AIClient;
  private storage: Storage;

  constructor(aiClient: AIClient, storage: Storage) {
    this.aiClient = aiClient;
    this.storage = storage;
  }

  async execute(
    input: FinalizeCardVariationInput
  ): Promise<FinalizeCardVariationOutput> {
    const { id } = input;

    log.info({ id }, 'starting card variation finalization');

    const { image: generatedImage } = await this.storage.loadGeneratedImage(id);

    const upscaled = await this.aiClient.upscaleImage(generatedImage);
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

    log.info({ id }, 'card variation finalized successfully');

    return { id, image: upscaled.image, url };
  }
}

export { FinalizeCardVariationUseCase };
