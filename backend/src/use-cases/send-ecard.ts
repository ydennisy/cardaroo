import { randomUUID } from 'node:crypto';
import { getLogger } from '../logger.js';
import type { Mailer } from './ports/mailer.js';
import type { EcardsRepository } from '../external/repositories/ecards-repository.js';
import { config } from '../config.js';

type SendEcardInput = {
  cardId: string;
  to: string;
  from: string;
  message: string;
};

type SendEcardOutput = void;

const log = getLogger('send-ecard');

class SendEcardUseCase {
  private mailer: Mailer;
  private ecardsRepository: EcardsRepository;

  constructor(mailer: Mailer, ecardsRepository: EcardsRepository) {
    this.mailer = mailer;
    this.ecardsRepository = ecardsRepository;
  }

  async execute(input: SendEcardInput): Promise<SendEcardOutput> {
    try {
      const id = randomUUID();

      log.info({ ...input, id }, 'sending ecard email');

      const viewUrl = new URL(`/ecards/${id}`, config.FRONTEND_URL).toString();
      const storeUrl = 'https://carderoo.shop';

      await this.mailer.sendEmail({
        to: input.to,
        subject: "You've received a Carderoo e-card!",
        html: this.buildHtml({
          message: input.message,
          sender: input.from,
          viewUrl,
          storeUrl,
        }),
        text: this.buildText({
          message: input.message,
          sender: input.from,
          viewUrl,
          storeUrl,
        }),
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

  private buildHtml({
    message,
    sender,
    viewUrl,
    storeUrl,
  }: {
    message: string;
    sender: string;
    viewUrl: string;
    storeUrl: string;
  }): string {
    const safeMessage = this.escapeHtml(message).replace(/\r?\n/g, '<br />');
    const safeSender = this.escapeHtml(sender);
    const safeViewUrl = this.escapeHtml(viewUrl);
    const safeStoreUrl = this.escapeHtml(storeUrl);

    return [
      '<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">',
      '<h1 style="font-size: 24px; margin-bottom: 16px;">You\'ve received a Carderoo e-card!</h1>',
      `<p style="margin-bottom: 16px;"><strong>${safeSender}</strong> wanted to brighten your day with a custom card.</p>`,
      `<p style="margin-bottom: 16px;">${safeMessage}</p>`,
      `<p style="margin-top: 16px;">View your card: <a href="${safeViewUrl}" style="color: #2563eb;">Open e-card</a></p>`,
      `<p style="margin-top: 16px; font-size: 14px; color: #6b7280;">Carderoo creates bespoke greetings cards. <a href="${safeStoreUrl}" style="color: #2563eb;">Create yours at carderoo.shop</a>.</p>`,
      '</div>',
    ].join('');
  }

  private buildText({
    message,
    sender,
    viewUrl,
    storeUrl,
  }: {
    message: string;
    sender: string;
    viewUrl: string;
    storeUrl: string;
  }): string {
    const normalizedMessage = message.replace(/\r?\n/g, '\n');

    return [
      "You've received a Carderoo e-card!",
      '',
      `${sender} wanted to brighten your day with a custom card.`,
      '',
      normalizedMessage,
      '',
      `View your card: ${viewUrl}`,
      '',
      `Create your own at Carderoo: ${storeUrl}`,
      '',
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
