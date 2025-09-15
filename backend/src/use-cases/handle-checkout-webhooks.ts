import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import { CreateOrderUseCase, type ShippingMethod } from './create-order.js';
import type { OrdersRepository } from '../repositories/orders-repository.js';
import type { WebhookEventsRepository } from '../repositories/webhook-events-repository.js';

const log = getLogger('handle-stripe-webhooks');

class HandleCheckoutWebhooks {
  private stripe: Stripe;
  private createOrderUseCase: CreateOrderUseCase;
  private ordersRepo: OrdersRepository;
  private eventsRepo: WebhookEventsRepository;

  constructor(
    createOrderUseCase: CreateOrderUseCase,
    ordersRepo: OrdersRepository,
    eventsRepo: WebhookEventsRepository
  ) {
    this.stripe = new Stripe(config.STRIPE_SECRET_KEY);
    this.createOrderUseCase = createOrderUseCase;
    this.ordersRepo = ordersRepo;
    this.eventsRepo = eventsRepo;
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

    // ensure idempotency
    const alreadyProcessed = await this.eventsRepo.isProcessed(event.id);
    if (alreadyProcessed) {
      log.info('webhook event already processed');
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
      const orderIdFromMeta = session.metadata?.['orderId'];

      let orderId = orderIdFromMeta;
      if (!orderId) {
        // fallback: try to find by stripe session id
        const existing = await this.ordersRepo.findByStripeSessionId(session.id);
        if (existing) orderId = existing.id;
      }
      if (!orderId) {
        log.error('missing order id on stripe session');
        await this.eventsRepo.markProcessed(event.id, event.type);
        return;
      }

      try {
        // mark as paid
        const paymentIntentId =
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id;
        if (paymentIntentId) {
          await this.ordersRepo.markPaid(orderId, paymentIntentId);
        }

        const order = await this.ordersRepo.findById(orderId);
        if (!order) {
          log.error('order not found when handling webhook');
          await this.eventsRepo.markProcessed(event.id, event.type);
          return;
        }

        const recipient = {
          name: `${order.recipientFirstName ?? ''} ${order.recipientLastName ?? ''}`.trim() || 'unknown',
          address: {
            line1: order.recipientAddressLine1 ?? '',
            line2: order.recipientAddressLine2 ?? null,
            postalOrZipCode: order.recipientPostalCode ?? '',
            countryCode: order.recipientCountryCode ?? 'US',
            townOrCity: order.recipientCity ?? '',
            stateOrCounty: order.recipientStateOrCounty ?? null,
          },
        };

        const shippingMethod: ShippingMethod = this.parseShippingMethod(
          order.shippingMethod
        );

        const prodigi = await this.createOrderUseCase.execute({
          shippingMethod,
          recipient,
          imageId: order.cardId, // uses upscaled image of the card
        });

        const prodigiOrderId = (prodigi as any)?.id ?? 'unknown';
        await this.ordersRepo.setFulfillment(order.id, prodigiOrderId, 'submitted');
      } catch (err) {
        log.error(err, 'failed to create order');
        await this.ordersRepo.setFulfillmentFailed(orderId);
      } finally {
        await this.eventsRepo.markProcessed(event.id, event.type);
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
