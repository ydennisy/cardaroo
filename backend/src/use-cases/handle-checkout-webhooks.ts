import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import { CreateOrderUseCase, type ShippingMethod } from './create-order.js';

const log = getLogger('handle-stripe-webhooks');

class HandleCheckoutWebhooks {
  private stripe: Stripe;
  private createOrderUseCase: CreateOrderUseCase;

  constructor(createOrderUseCase: CreateOrderUseCase) {
    this.stripe = new Stripe(config.STRIPE_SECRET_KEY);
    this.createOrderUseCase = createOrderUseCase;
  }

  async execute(input: { payload: string; signature: string }) {
    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(
        input.payload,
        input.signature,
        config.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      log.error(err);
      return;
    }

    if (
      event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded'
    ) {
      const obj = event.data.object;
      if (!this.isCheckoutSession(obj)) {
        log.warn('unexpected object type');
        return;
      }

      const session = obj;
      const customer = session.customer_details;

      if (!customer || !customer.address) {
        log.error('missing customer details');
        return;
      }

      const recipient = {
        name: customer.name ?? 'unknown',
        address: {
          line1: customer.address.line1 ?? '',
          line2: customer.address.line2 ?? null,
          postalOrZipCode: customer.address.postal_code ?? '',
          countryCode: customer.address.country ?? 'US',
          townOrCity: customer.address.city ?? '',
          stateOrCounty: customer.address.state ?? null,
        },
      };

      const metadataMethod = session.metadata?.['shippingMethod'] ?? 'standard';
      const shippingMethod: ShippingMethod =
        this.parseShippingMethod(metadataMethod);
      const imageId = session.metadata?.['imageId'];
      if (!imageId) {
        log.error('missing image id');
        return;
      }

      try {
        await this.createOrderUseCase.execute({
          shippingMethod,
          recipient,
          imageId,
        });
      } catch (err) {
        log.error(err, 'failed to create order');
      }
    }
  }

  private isCheckoutSession(obj: unknown): obj is Stripe.Checkout.Session {
    return (
      !!obj &&
      typeof obj === 'object' &&
      'object' in obj &&
      (obj as { object?: string }).object === 'checkout.session'
    );
  }

  private parseShippingMethod(value: string): ShippingMethod {
    const allowed: ShippingMethod[] = [
      'budget',
      'standard',
      'standardplus',
      'express',
      'overnight',
    ];
    return (allowed as readonly string[]).includes(value)
      ? (value as ShippingMethod)
      : 'standard';
  }
}

export { HandleCheckoutWebhooks };
