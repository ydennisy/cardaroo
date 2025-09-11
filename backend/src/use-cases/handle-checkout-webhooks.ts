import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import { CreateOrderUseCase, type ShippingMethod } from './create-order.js';

const log = getLogger('handle-stripe-webhooks');

class HandleCheckoutWebhooks {
  private stripe: Stripe;
  private createOrderUseCase: CreateOrderUseCase;

  constructor() {
    this.stripe = new Stripe(config.STRIPE_SECRET_KEY);
    this.createOrderUseCase = new CreateOrderUseCase();
  }

  async execute(input: { payload: string; signature: string }) {
    let event;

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
      if (event.data.object.object !== 'checkout.session') {
        log.warn('unexpected object type');
        return;
      }

      const session = event.data.object as Stripe.Checkout.Session;

      const shipping = session.shipping_details;
      if (!shipping || !shipping.address) {
        log.error('missing shipping details');
        return;
      }

      const recipient = {
        name: shipping.name || 'unknown',
        address: {
          line1: shipping.address.line1 || '',
          line2: shipping.address.line2 || undefined,
          postalOrZipCode: shipping.address.postal_code || '',
          countryCode: shipping.address.country || 'US',
          townOrCity: shipping.address.city || '',
          stateOrCounty: shipping.address.state || undefined,
        },
      };

      const shippingMethod = (
        session.metadata?.shippingMethod || 'standard'
      ) as ShippingMethod;

      try {
        await this.createOrderUseCase.execute({
          shippingMethod,
          recipient,
          assetUrl:
            'https://pwintyimages.blob.core.windows.net/samples/stars/test-sample-grey.png',
        });
      } catch (err) {
        log.error(err, 'failed to create order');
      }
    }
  }
}

export { HandleCheckoutWebhooks };
