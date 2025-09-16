import type { Buffer } from 'node:buffer';

interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
  contentId?: string;
}

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
  replyTo?: string | undefined;
  attachments?: EmailAttachment[];
}

interface Mailer {
  sendEmail(input: SendEmailInput): Promise<void>;
}

export type { Mailer, SendEmailInput };
