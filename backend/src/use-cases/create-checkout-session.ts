import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import type { Storage } from './ports/storage.js';
import type { OrdersRepository } from '../external/repositories/orders-repository.js';

type CreateCheckoutSessionResponse = {
  checkoutUrl: string;
  sessionId: string;
};

const log = getLogger('create-checkout-session');

class CreateCheckoutSessionUseCase {
  private stripe: Stripe;
  private storage: Storage;
  private ordersRepository: OrdersRepository;

  constructor(storage: Storage, ordersRepository: OrdersRepository) {
    this.stripe = new Stripe(config.STRIPE_SECRET_KEY);
    this.storage = storage;
    this.ordersRepository = ordersRepository;
  }

  async execute(orderId: string): Promise<CreateCheckoutSessionResponse> {
    const order = await this.ordersRepository.findById(orderId);
    if (!order) {
      throw new Error('order not found');
    }

    const { url } = await this.storage.loadGeneratedImage(order.cardId);

    try {
      const session = await this.stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        customer_creation: 'always',
        line_items: [
          {
            price_data: {
              currency: order.currencyCode.toLowerCase(),
              product_data: {
                name: 'Greeting Card + Shipping',
                description: `Custom greeting card with shipping method: ${order.shippingMethod}`,
                images: [url],
              },
              unit_amount: order.totalCostCents,
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${config.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}&card_id=${order.cardId}`,
        cancel_url: `${config.FRONTEND_URL}/cancel?card_id=${order.cardId}`,
        metadata: {
          orderId: order.id,
          cardId: order.cardId,
          shippingMethod: order.shippingMethod,
          currencyCode: order.currencyCode,
          destinationCountryCode: order.destinationCountryCode,
        },
      });

      if (!session.url) {
        throw new Error('failed to create checkout session url');
      }

      await this.ordersRepository.setStripeSession(order.id, session.id);

      return { checkoutUrl: session.url, sessionId: session.id };
    } catch (err) {
      log.error(err, 'failed to create checkout session for order');
      throw new Error('failed to create checkout session');
    }
  }
}

export { CreateCheckoutSessionUseCase };
