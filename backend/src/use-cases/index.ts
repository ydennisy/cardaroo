import { config } from '../config.js';
import { GenerateCardUseCase } from './generate-card.js';
import { GetQuoteUseCase } from './get-quote.js';
import { CreateCheckoutSessionUseCase } from './create-checkout-session.js';
import { HandleStripeWebhooks } from './handle-stripe-webhooks.js';
import { GetProductDetailsUseCase } from './get-product-details.js';
import { createAIClient } from '../clients/index.js';
import { createStorage } from '../external/index.js';
import { GetImageUseCase } from './get-image.js';
import { CreateOrderUseCase } from './create-order.js';
import { CreateOrderDraftUseCase } from './create-order-draft.js';
import { createDatabaseClient } from '../external/database/client.js';
import { OrdersRepository } from '../external/repositories/orders-repository.js';
import { WebhookEventsRepository } from '../external/repositories/webhook-events-repository.js';
import { SendEcardUseCase } from './send-ecard.js';
import { ResendMailer } from '../external/email/resend-mailer.js';

const aiClient = createAIClient();
const storage = createStorage();
const db = createDatabaseClient(config.DATABASE_URL, config.DATABASE_TOKEN);
const mailer = new ResendMailer(config.RESEND_API_KEY, 'hello@cardaroo.shop');
const ordersRepository = new OrdersRepository(db);
const webhookEventsRepository = new WebhookEventsRepository(db);

// Use cases
const generateCardUseCase = new GenerateCardUseCase(aiClient, storage);
const getQuoteUseCase = new GetQuoteUseCase();
const createCheckoutSessionUseCase = new CreateCheckoutSessionUseCase(
  storage,
  ordersRepository
);
const createOrderUseCase = new CreateOrderUseCase(storage);
const handleStripeWebhooks = new HandleStripeWebhooks(
  createOrderUseCase,
  ordersRepository,
  webhookEventsRepository
);
const getProductDetailsUseCase = new GetProductDetailsUseCase();
const getImageUseCase = new GetImageUseCase(storage);
const createOrderDraftUseCase = new CreateOrderDraftUseCase(ordersRepository);
const sendEcardUseCase = new SendEcardUseCase(storage, mailer);

export {
  generateCardUseCase,
  getQuoteUseCase,
  createCheckoutSessionUseCase,
  handleStripeWebhooks,
  createOrderUseCase,
  getProductDetailsUseCase,
  getImageUseCase,
  createOrderDraftUseCase,
  ordersRepository,
  sendEcardUseCase,
};
