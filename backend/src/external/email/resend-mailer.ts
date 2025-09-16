import { Resend } from 'resend';
import { getLogger } from '../../logger.js';
import type { Mailer, SendEmailInput } from '../../use-cases/ports/mailer.js';

const log = getLogger('resend-mailer');

class ResendMailer implements Mailer {
  private client: Resend;
  private fromEmail: string;

  constructor(apiKey: string, fromEmail: string) {
    this.client = new Resend(apiKey);
    this.fromEmail = fromEmail;
  }

  async sendEmail(input: SendEmailInput): Promise<void> {
    const { attachments } = input;

    const replyTo = input.replyTo ?? this.fromEmail;

    let response;
    try {
      response = await this.client.emails.send({
        from: this.fromEmail,
        to: input.to,
        subject: input.subject,
        html: input.html,
        ...(input.text !== undefined ? { text: input.text } : {}),
        ...(replyTo ? { replyTo } : {}),
        ...(attachments ? { attachments } : {}),
      });
    } catch (err) {
      log.error({ err }, 'failed to send email via resend');
      throw new Error('failed to send email');
    }

    if (response.error) {
      log.error({ error: response.error }, 'failed to send email via resend');
      throw new Error('failed to send email');
    }

    log.info({ to: input.to, id: response.data?.id }, 'email sent via resend');
  }
}

export { ResendMailer };
