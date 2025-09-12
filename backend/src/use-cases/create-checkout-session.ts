import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type { Storage } from './ports/storage.js';

type CurrencyCode = 'GBP' | 'USD' | 'EUR';
type ShippingMethod =
  | 'budget'
  | 'standard'
  | 'standardplus'
  | 'express'
  | 'overnight';

type CreateCheckoutSessionInput = {
  shippingMethod: ShippingMethod;
  currencyCode: CurrencyCode;
  destinationCountryCode: string;
  cardCost: number;
  shippingCost: number;
  taxCost: number;
  totalCost: number;
  cardImageId: string;
};

type CreateCheckoutSessionResponse = {
  checkoutUrl: string;
  sessionId: string;
};

const log = getLogger('create-checkout-session');

class CreateCheckoutSessionUseCase {
  private stripe: Stripe;
  private storage: Storage;

  constructor(storage: Storage) {
    this.stripe = new Stripe(config.STRIPE_SECRET_KEY);
    this.storage = storage;
  }

  async execute(
    input: CreateCheckoutSessionInput
  ): Promise<CreateCheckoutSessionResponse> {
    try {
      const { url } = await this.storage.loadUpscaledImage(input.cardImageId);

      const session = await this.stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: input.currencyCode.toLowerCase(),
              product_data: {
                name: 'Greeting Card + Shipping',
                description: `Custom greeting card with shipping: ${this.getShippingMethodDisplayName(
                  input.shippingMethod
                )}`,
                images: [url],
              },
              unit_amount: Math.round(input.totalCost * 100), // Convert to cents
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${config.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${config.FRONTEND_URL}/cancel`,
        metadata: {
          shippingMethod: input.shippingMethod,
          destinationCountryCode: input.destinationCountryCode,
          currencyCode: input.currencyCode,
          imageId: input.cardImageId,
        },
        shipping_address_collection: {
          allowed_countries: [
            input.destinationCountryCode.toUpperCase() as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry,
          ],
        },
      });

      if (!session.url) {
        throw new Error('Failed to create checkout session URL');
      }

      return {
        checkoutUrl: session.url,
        sessionId: session.id,
      };
    } catch (err) {
      log.error(err, 'Failed to create checkout session');

      if (err instanceof Error) {
        throw new Error(`Failed to create checkout session: ${err.message}`);
      }

      throw new Error('Failed to create checkout session');
    }
  }

  private getShippingMethodDisplayName(method: ShippingMethod): string {
    const displayNames = {
      budget: 'Budget (7-14 days)',
      standard: 'Standard (5-7 days)',
      standardplus: 'Standard Plus (3-5 days)',
      express: 'Express (2-3 days)',
      overnight: 'Overnight (1-2 days)',
    };
    return displayNames[method] || method;
  }
}

export { CreateCheckoutSessionUseCase };
