import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';

const log = getLogger('handle-stripe-webhooks');

class HandleCheckoutWebhooks {
  private stripe: Stripe;

  constructor() {
    this.stripe = new Stripe(config.STRIPE_SECRET_KEY);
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
      console.log(event);
      const id = event.data.object.id;
    }
  }
}

export { HandleCheckoutWebhooks };
