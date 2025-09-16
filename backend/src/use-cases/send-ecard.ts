import { randomUUID } from 'node:crypto';
import { getLogger } from '../logger.js';
import type { Storage } from './ports/storage.js';
import type { Mailer } from './ports/mailer.js';
import type { EcardsRepository } from '../external/repositories/ecards-repository.js';

type SendEcardInput = {
  cardId: string;
  to: string;
  from: string;
  message: string;
};

type SendEcardOutput = void;

const log = getLogger('send-ecard');

class SendEcardUseCase {
  private storage: Storage;
  private mailer: Mailer;
  private ecardsRepository: EcardsRepository;

  constructor(
    storage: Storage,
    mailer: Mailer,
    ecardsRepository: EcardsRepository
  ) {
    this.storage = storage;
    this.mailer = mailer;
    this.ecardsRepository = ecardsRepository;
  }

  async execute(input: SendEcardInput): Promise<SendEcardOutput> {
    try {
      const id = randomUUID();

      log.info({ ...input, id }, 'sending ecard email');

      const { image, url } = await this.storage.loadUpscaledImage(input.cardId);

      await this.mailer.sendEmail({
        to: input.to,
        subject: "You've received a greetings card!",
        html: this.buildHtml(input.message, url),
        text: this.buildText(input.message, url),
        attachments: [
          {
            filename: 'cardaroo-greetings-card.png',
            content: Buffer.from(image, 'base64'),
            contentType: 'image/png',
            contentId: 'cardaroo-card-image',
          },
        ],
      });

      await this.ecardsRepository.create({
        id,
        cardId: input.cardId,
        senderEmail: input.from,
        recipientEmail: input.to,
        message: input.message,
      });

      log.info({ ...input, id }, 'ecard email sent successfully');
    } catch (err) {
      log.error(err, 'failed to send ecard');
      throw new Error('failed to send ecard');
    }
  }

  private buildHtml(message: string, url: string): string {
    const safeMessage = this.escapeHtml(message).replace(/\r?\n/g, '<br />');
    const safeUrl = this.escapeHtml(url);

    return [
      '<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">',
      '<h1 style="font-size: 24px; margin-bottom: 16px;">You\'ve received a greetings card!</h1>',
      `<p style="margin-bottom: 16px;">${safeMessage}</p>`,
      '<img src="cid:card-image" alt="Greetings card" style="width: 100%; max-width: 600px; border-radius: 12px; display: block;" />',
      `<p style="margin-top: 16px;">Can't see the image? <a href="${safeUrl}" style="color: #2563eb;">View it in your browser</a>.</p>`,
      '</div>',
    ].join('');
  }

  private buildText(message: string, url: string): string {
    const normalizedMessage = message.replace(/\r?\n/g, '\n');

    return [
      "You've received a greetings card!",
      '',
      normalizedMessage,
      '',
      `View the card online: ${url}`,
      '',
      'Your card is also attached as greetings-card.png.',
    ].join('\n');
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

export { SendEcardUseCase };
