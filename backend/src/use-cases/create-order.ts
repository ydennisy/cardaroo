import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type { Storage, ImageOutput } from './ports/storage.js';
import type { Mailer } from './ports/mailer.js';
import type { ShippingMethod, CurrencyCode } from '../domain/commerce.js';

const log = getLogger('create-order');

const shippingMethodLabels: Record<ShippingMethod, string> = {
  budget: 'Budget',
  standard: 'Standard',
  standardplus: 'Standard Plus',
  express: 'Express',
  overnight: 'Overnight',
};

type OrderRecipient = {
  firstName?: string | null;
  lastName?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  stateOrCounty?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
};

type CreateOrderInput = {
  orderId: string;
  cardId: string;
  shippingMethod: ShippingMethod;
  currencyCode: CurrencyCode;
  cardCostCents: number;
  shippingCostCents: number;
  taxCostCents: number;
  totalCostCents: number;
  buyerEmail?: string | null;
  recipient: OrderRecipient;
};

type ProdigiOrder = {
  outcome: string;
  order: {
    id: string;
  };
};

type CreateOrderOutput = { id: string };

class CreateOrderUseCase {
  private storage: Storage;
  private mailer: Mailer;

  constructor(storage: Storage, mailer: Mailer) {
    this.storage = storage;
    this.mailer = mailer;
  }

  async execute(input: CreateOrderInput): Promise<CreateOrderOutput> {
    const { url } = await this.loadPrintAsset(input.cardId);
    const payload = {
      merchantReference: `order-${input.orderId}-${Date.now()}`,
      shippingMethod: input.shippingMethod,
      recipient: {
        name: this.buildRecipientName(input.recipient),
        address: {
          line1: input.recipient.addressLine1 ?? '',
          line2: this.compact(input.recipient.addressLine2),
          postalOrZipCode: input.recipient.postalCode ?? '',
          countryCode: input.recipient.countryCode ?? '',
          townOrCity: input.recipient.city ?? '',
          stateOrCounty: this.compact(input.recipient.stateOrCounty),
        },
      },
      items: [
        {
          merchantReference: 'item-1',
          sku: 'GLOBAL-GRE-GLOS-6X4-DIR',
          copies: 1,
          sizing: 'fillPrintArea',
          assets: [
            {
              printArea: 'default',
              url,
            },
          ],
        },
      ],
    };

    try {
      log.info({ orderId: input.orderId }, 'creating prodigi order');
      const response = await fetch(`${config.PRODIGI_API_URL}/Orders`, {
        method: 'POST',
        headers: {
          'X-API-Key': config.PRODIGI_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`prodigi API error status: ${response.status}`);
      }

      const order = (await response.json()) as ProdigiOrder;
      log.info(
        { orderId: input.orderId, prodigiOrderId: order.order.id },
        'prodigi order created'
      );

      await this.sendReceiptEmail(input);

      return { id: order.order.id };
    } catch (err) {
      log.error(err, 'failed to create prodigi order');
      throw new Error('failed to create prodigi order');
    }
  }

  private buildRecipientName(recipient: OrderRecipient): string {
    const name = `${this.compact(recipient.firstName) ?? ''} ${
      this.compact(recipient.lastName) ?? ''
    }`.trim();
    return name || 'unknown';
  }

  private async loadPrintAsset(cardId: string): Promise<ImageOutput> {
    try {
      return await this.storage.loadPrintImage(cardId);
    } catch (error) {
      log.error(
        { cardId, error },
        'failed to load print-ready image for order submission'
      );
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('failed to load print-ready image for order submission');
    }
  }

  private async sendReceiptEmail(input: CreateOrderInput): Promise<void> {
    const buyerEmail = this.compact(input.buyerEmail);
    if (!buyerEmail) {
      log.warn(
        { orderId: input.orderId },
        'skipping receipt email without buyer email'
      );
      return;
    }

    try {
      await this.mailer.sendEmail({
        to: buyerEmail,
        subject: 'Your Cardaroo order receipt',
        html: this.buildHtml(input),
        text: this.buildText(input),
      });
      log.info({ orderId: input.orderId }, 'order receipt email sent');
    } catch (err) {
      log.error(err, 'failed to send order receipt email');
    }
  }

  private buildHtml(input: CreateOrderInput): string {
    const currency = input.currencyCode;
    const cardAmount = this.formatCurrency(input.cardCostCents, currency);
    const shippingAmount = this.formatCurrency(
      input.shippingCostCents,
      currency
    );
    const taxAmount = this.formatCurrency(input.taxCostCents, currency);
    const totalAmount = this.formatCurrency(input.totalCostCents, currency);

    const shippingMethod = this.escapeHtml(
      shippingMethodLabels[input.shippingMethod] ?? input.shippingMethod
    );

    const shippingAddressLines = this.buildShippingAddressLines(
      input.recipient
    );
    const shippingAddressHtml = shippingAddressLines.length
      ? shippingAddressLines
          .map((line) => `<div>${this.escapeHtml(line)}</div>`)
          .join('')
      : '<div>Shipping address not provided</div>';

    return [
      '<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">',
      '<h1 style="font-size: 24px; margin-bottom: 16px;">Thank you for your order!</h1>',
      '<p style="margin-bottom: 16px;">We\'re getting your greetings card ready for delivery.</p>',
      `<p style="margin-bottom: 16px;"><strong>Card reference:</strong> ${this.escapeHtml(
        input.cardId
      )}</p>`,
      '<h2 style="font-size: 20px; margin: 24px 0 12px 0;">Receipt summary</h2>',
      '<table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">',
      '<tbody>',
      this.buildAmountRow('Card', cardAmount),
      this.buildAmountRow('Shipping', shippingAmount),
      this.buildAmountRow('Tax', taxAmount),
      this.buildAmountRow('Total', totalAmount, true),
      '</tbody>',
      '</table>',
      '<h2 style="font-size: 20px; margin: 24px 0 12px 0;">Shipping details</h2>',
      `<p style="margin-bottom: 8px;"><strong>Shipping method:</strong> ${shippingMethod}</p>`,
      `<div style="margin-bottom: 16px;">${shippingAddressHtml}</div>`,
      '<p style="margin-top: 24px;">Thank you for choosing Cardaroo – we hope the recipient loves their card!</p>',
      '</div>',
    ].join('');
  }

  private buildText(input: CreateOrderInput): string {
    const lines: string[] = [];
    const currency = input.currencyCode;

    lines.push('Thank you for your order!');
    lines.push("We're getting your greetings card ready for delivery.");
    lines.push('');
    lines.push(`Card reference: ${input.cardId}`);
    lines.push('');
    lines.push('Receipt summary:');
    lines.push(`  Card: ${this.formatCurrency(input.cardCostCents, currency)}`);
    lines.push(
      `  Shipping: ${this.formatCurrency(input.shippingCostCents, currency)}`
    );
    lines.push(`  Tax: ${this.formatCurrency(input.taxCostCents, currency)}`);
    lines.push(
      `  Total: ${this.formatCurrency(input.totalCostCents, currency)}`
    );
    lines.push('');

    const shippingMethodLabel =
      shippingMethodLabels[input.shippingMethod] ?? input.shippingMethod;
    lines.push(`Shipping method: ${shippingMethodLabel}`);
    lines.push('Shipping address:');

    const shippingLines = this.buildShippingAddressLines(input.recipient);
    if (shippingLines.length > 0) {
      shippingLines.forEach((line) => {
        lines.push(`  ${line}`);
      });
    } else {
      lines.push('  Not provided');
    }

    lines.push('');
    lines.push(
      'Thank you for choosing Cardaroo – we hope the recipient loves their card!'
    );

    return lines.join('\n');
  }

  private buildShippingAddressLines(recipient: OrderRecipient): string[] {
    const lines: string[] = [];

    const name = `${this.compact(recipient.firstName) ?? ''} ${
      this.compact(recipient.lastName) ?? ''
    }`.trim();
    if (name) {
      lines.push(name);
    }

    const address1 = this.compact(recipient.addressLine1);
    if (address1) {
      lines.push(address1);
    }

    const address2 = this.compact(recipient.addressLine2);
    if (address2) {
      lines.push(address2);
    }

    const localityParts = [
      this.compact(recipient.city),
      this.compact(recipient.stateOrCounty),
      this.compact(recipient.postalCode),
    ].filter((value) => value !== null);

    if (localityParts.length > 0) {
      lines.push(localityParts.join(', '));
    }

    const country = this.compact(recipient.countryCode);
    if (country) {
      lines.push(country);
    }

    return lines;
  }

  private buildAmountRow(
    label: string,
    amount: string,
    isTotal: boolean = false
  ): string {
    const fontWeight = isTotal ? 'font-weight: 600;' : '';
    return [
      '<tr>',
      `<td style="padding: 8px; border-bottom: 1px solid #e5e7eb; ${fontWeight}">${label}</td>`,
      `<td style="padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right; ${fontWeight}">${amount}</td>`,
      '</tr>',
    ].join('');
  }

  private formatCurrency(amountCents: number, currency: CurrencyCode): string {
    const formatter = new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency,
    });
    return formatter.format(amountCents / 100);
  }

  private compact(value: string | null | undefined): string | null {
    if (typeof value !== 'string') {
      return null;
    }

    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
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

export { CreateOrderUseCase };
export type { ShippingMethod };
