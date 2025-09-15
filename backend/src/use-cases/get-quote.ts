import { getLogger } from '../logger.js';
import { config } from '../config.js';

type CurrencyCode = 'GBP' | 'USD' | 'EUR';

type GetQuoteInput = {
  destinationCountryCode: string;
  currencyCode: CurrencyCode;
};

type QuoteItem = {
  sku: string;
  copies: number;
  attributes: Record<string, any>;
  assets: { printArea: string }[];
};

type ShippingMethod =
  | 'budget'
  | 'standard'
  | 'standardplus'
  | 'express'
  | 'overnight';

type QuoteResponse = {
  shippingMethod: ShippingMethod;
  currencyCode: CurrencyCode;
  carrier: { name: string; service: string };
  cost: {
    card: number;
    shipping: number;
    tax: number;
    total: number;
  };
};

type ProdigiQuoteResponse = {
  outcome: 'Created' | 'NotAvailable' | string;
  issues: any;
  quotes: Array<{
    shipmentMethod: ShippingMethod;
    shipments: Array<{
      carrier: { name: string; service: string };
    }>;
    costSummary: {
      items: { amount: number; currency: CurrencyCode };
      shipping: { amount: number; currency: CurrencyCode };
      totalTax: { amount: number; currency: CurrencyCode };
      totalCost: { amount: number; currency: CurrencyCode };
    };
  }>;
};

const log = getLogger('get-quote');

const HARDCODED_ITEMS: QuoteItem[] = [
  {
    sku: 'GLOBAL-GRE-GLOS-7X5-DIR',
    copies: 1,
    attributes: {},
    assets: [{ printArea: 'default' }],
  },
];

class GetQuoteUseCase {
  async execute(input: GetQuoteInput): Promise<QuoteResponse[]> {
    const shippingMethods: ShippingMethod[] = [
      'budget',
      'standard',
      'standardplus',
      'express',
      'overnight',
    ];
    const quotes: QuoteResponse[] = [];

    for (const shippingMethod of shippingMethods) {
      try {
        const quote = await this.getQuoteForShippingMethod(
          input,
          shippingMethod
        );

        // Expected status when shipping method is not available
        if (quote.outcome === 'NotAvailable') continue;

        if (quote.outcome !== 'Created') {
          log.warn(quote, 'unexpected quote outcome');
          continue;
        }

        const PROFIT = 1.3;
        const quoteDetails = quote.quotes[0];
        if (!quoteDetails) {
          log.warn(quote, 'missing quote details');
          continue;
        }

        const firstShipment = quoteDetails.shipments?.[0];
        if (!firstShipment?.carrier) {
          log.warn(quoteDetails, 'missing shipment carrier info');
          continue;
        }

        quotes.push({
          shippingMethod,
          // TODO check values and handle errors
          currencyCode: input.currencyCode,
          carrier: firstShipment.carrier,
          cost: {
            card: Number(quoteDetails.costSummary.items.amount) + PROFIT,
            shipping: Number(quoteDetails.costSummary.shipping.amount),
            tax: Number(quoteDetails.costSummary.totalTax.amount),
            total: Number(quoteDetails.costSummary.totalCost.amount) + PROFIT,
          },
        });
      } catch (err) {
        log.error(err, `failed to get quote for ${shippingMethod}`);
        throw new Error(`Failed to get quote for ${shippingMethod}`);
      }
    }

    return quotes;
  }

  private async getQuoteForShippingMethod(
    input: GetQuoteInput,
    shippingMethod: ShippingMethod
  ): Promise<ProdigiQuoteResponse> {
    const payload = {
      shippingMethod,
      destinationCountryCode: input.destinationCountryCode,
      currencyCode: input.currencyCode,
      items: HARDCODED_ITEMS,
    };

    const response = await fetch(
      'https://api.sandbox.prodigi.com/v4.0/quotes',
      {
        method: 'POST',
        headers: {
          'X-API-Key': config.PRODIGI_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return (await response.json()) as ProdigiQuoteResponse;
  }
}

export { GetQuoteUseCase };
