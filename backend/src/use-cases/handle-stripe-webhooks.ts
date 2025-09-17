import Stripe from 'stripe';
import { getLogger } from '../logger.js';
import { config } from '../config.js';
import { CreateOrderUseCase } from './create-order.js';
import type { OrdersRepository } from '../external/repositories/orders-repository.js';
import type { StripeWebhookEventsRepository } from '../external/repositories/stripe-webhook-events-repository.js';

const log = getLogger('handle-stripe-webhooks');

class HandleStripeWebhooks {
  private stripe: Stripe;
  private createOrderUseCase: CreateOrderUseCase;
  private ordersRepo: OrdersRepository;
  private eventsRepo: StripeWebhookEventsRepository;

  constructor(
    createOrderUseCase: CreateOrderUseCase,
    ordersRepo: OrdersRepository,
    eventsRepo: StripeWebhookEventsRepository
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
        const existing = await this.ordersRepo.findByStripeSessionId(
          session.id
        );
        if (existing) orderId = existing.id;
      }
      if (!orderId) {
        log.error('missing order id on stripe session');
        await this.eventsRepo.markProcessed(
          event.id,
          event.type,
          JSON.stringify(event)
        );
        return;
      }

      try {
        // try to capture buyer email from the session/customer/payment intent
        let buyerEmail: string | null =
          session.customer_details?.email ?? session.customer_email ?? null;

        if (
          !buyerEmail &&
          session.customer &&
          typeof session.customer === 'string'
        ) {
          try {
            const customer = await this.stripe.customers.retrieve(
              session.customer
            );
            if (customer && !('deleted' in customer)) {
              buyerEmail = customer.email ?? null;
            }
          } catch (err) {
            log.error(err, 'failed to retrieve customer for email');
          }
        }

        // mark as paid
        const paymentIntentId =
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id;

        if (!buyerEmail && paymentIntentId) {
          try {
            const pi = await this.stripe.paymentIntents.retrieve(
              paymentIntentId,
              {
                expand: ['latest_charge'],
              }
            );
            const chargeObj =
              typeof pi.latest_charge === 'string' ? null : pi.latest_charge;
            buyerEmail =
              chargeObj?.billing_details?.email ?? pi.receipt_email ?? null;
          } catch (e) {
            log.warn('failed to retrieve payment intent for email');
          }
        }

        if (paymentIntentId) {
          await this.ordersRepo.markPaid(orderId, paymentIntentId);
        }
        if (buyerEmail) {
          await this.ordersRepo.setBuyerEmail(orderId, buyerEmail);
        }

        const order = await this.ordersRepo.findById(orderId);
        if (!order) {
          log.error('order not found when handling webhook');
          await this.eventsRepo.markProcessed(
            event.id,
            event.type,
            JSON.stringify(event)
          );
          return;
        }

        const prodigi = await this.createOrderUseCase.execute({
          orderId: order.id,
          cardId: order.cardId,
          shippingMethod: order.shippingMethod,
          currencyCode: order.currencyCode,
          cardCostCents: order.cardCostCents,
          shippingCostCents: order.shippingCostCents,
          taxCostCents: order.taxCostCents,
          totalCostCents: order.totalCostCents,
          buyerEmail: order.buyerEmail ?? null,
          recipient: {
            firstName: order.recipientFirstName ?? null,
            lastName: order.recipientLastName ?? null,
            addressLine1: order.recipientAddressLine1 ?? null,
            addressLine2: order.recipientAddressLine2 ?? null,
            city: order.recipientCity ?? null,
            stateOrCounty: order.recipientStateOrCounty ?? null,
            postalCode: order.recipientPostalCode ?? null,
            countryCode: order.recipientCountryCode ?? null,
          },
        });

        const prodigiOrderId = prodigi.id;
        await this.ordersRepo.setFulfillment(
          order.id,
          prodigiOrderId,
          'submitted'
        );
      } catch (err) {
        log.error(err, 'failed to create order');
        await this.ordersRepo.setFulfillmentFailed(orderId);
      } finally {
        await this.eventsRepo.markProcessed(
          event.id,
          event.type,
          JSON.stringify(event)
        );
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
}

export { HandleStripeWebhooks };
