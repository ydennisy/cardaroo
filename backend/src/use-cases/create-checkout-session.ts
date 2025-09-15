import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type { Storage } from './ports/storage.js';
import type { OrdersRepository } from '../repositories/orders-repository.js';
import type { ShippingMethod } from '../external/database/schema.js';

type CreateCheckoutSessionResponse = {
  checkoutUrl: string;
  sessionId: string;
};

const log = getLogger('create-checkout-session');

class CreateCheckoutSessionUseCase {
  private stripe: Stripe;
  private storage: Storage;
  private ordersRepo: OrdersRepository | undefined;

  constructor(storage: Storage, ordersRepo?: OrdersRepository) {
    this.stripe = new Stripe(config.STRIPE_SECRET_KEY);
    this.storage = storage;
    this.ordersRepo = ordersRepo;
  }

  // New API: create checkout session from an existing order
  async executeForOrder(
    orderId: string
  ): Promise<CreateCheckoutSessionResponse> {
    const repo = this.ordersRepo;
    if (!repo) {
      throw new Error('orders repository not configured');
    }

    const order = await repo.findById(orderId);
    if (!order) {
      throw new Error('order not found');
    }

    const { url } = await this.storage.loadUpscaledImage(order.cardId);

    try {
      const session = await this.stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: order.currencyCode.toLowerCase(),
              product_data: {
                name: 'Greeting Card + Shipping',
                description: `Custom greeting card with shipping: ${this.getShippingMethodDisplayName(
                  order.shippingMethod as ShippingMethod
                )}`,
                images: [url],
              },
              unit_amount: order.totalCostCents,
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${config.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${config.FRONTEND_URL}/cancel`,
        metadata: {
          orderId: order.id,
          cardId: order.cardId,
          shippingMethod: order.shippingMethod,
          currencyCode: order.currencyCode,
          destinationCountryCode: order.destinationCountryCode,
        },
        // we already collected the recipient address in our UI
        // do not collect shipping in Stripe to avoid confusion
      });

      if (!session.url) {
        throw new Error('failed to create checkout session url');
      }

      await repo.setStripeSession(order.id, session.id);

      return { checkoutUrl: session.url, sessionId: session.id };
    } catch (err) {
      log.error(err, 'failed to create checkout session for order');
      throw new Error('failed to create checkout session');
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
