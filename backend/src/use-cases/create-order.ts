import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type { Storage } from './ports/storage.js';

const log = getLogger('create-order');

type ShippingMethod =
  | 'budget'
  | 'standard'
  | 'standardplus'
  | 'express'
  | 'overnight';

type CreateOrderInput = {
  shippingMethod: ShippingMethod;
  recipient: {
    name: string;
    address: {
      line1: string;
      line2?: string | null;
      postalOrZipCode: string;
      countryCode: string;
      townOrCity: string;
      stateOrCounty?: string | null;
    };
  };
  imageId: string;
};

class CreateOrderUseCase {
  private storage: Storage;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  async execute(input: CreateOrderInput) {
    const { url } = await this.storage.loadUpscaledImage(input.imageId);
    const payload = {
      merchantReference: `order-${Date.now()}`,
      shippingMethod: input.shippingMethod,
      recipient: input.recipient,
      items: [
        {
          merchantReference: 'item-1',
          sku: 'GLOBAL-GRE-GLOS-7X5-DIR',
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
      log.info('creating prodigi order');
      const response = await fetch(
        'https://api.sandbox.prodigi.com/v4.0/Orders',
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

      log.info('prodigi order created');
      return response.json();
    } catch (err) {
      log.error(err, 'failed to create prodigi order');
      throw new Error('failed to create prodigi order');
    }
  }
}

export { CreateOrderUseCase };
export type { ShippingMethod };
