import { getLogger } from '../logger.js';
import { config } from '../config.js';

const log = getLogger('get-product-details');

type GetProductDetailsInput = {
  sku: string;
};

class GetProductDetailsUseCase {
  async execute(input: GetProductDetailsInput): Promise<unknown> {
    try {
      const url = `https://api.sandbox.prodigi.com/v4.0/products/${encodeURIComponent(
        input.sku
      )}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-API-Key': config.PRODIGI_API_KEY,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      log.error(err, 'failed to fetch product details');
      throw new Error('failed to fetch product details');
    }
  }
}

export { GetProductDetailsUseCase };
