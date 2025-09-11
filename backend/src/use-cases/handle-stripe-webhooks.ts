import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';

class HandleStripeWebhooks {
  private stripe: Stripe;

  constructor() {
    this.stripe = new Stripe(config.STRIPE_SECRET_KEY);
  }

  async execute(input: { payload: any; signature: string }) {
    let event;

    console.log('got event!');

    try {
      event = this.stripe.webhooks.constructEvent(
        input.payload,
        input.signature,
        config.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      console.error(err);
      return;
    }

    if (
      event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded'
    ) {
      console.log(event);
    }
  }
}

export { HandleStripeWebhooks };
