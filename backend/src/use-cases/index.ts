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
import { OrdersRepository } from '../repositories/orders-repository.js';
import { WebhookEventsRepository } from '../repositories/webhook-events-repository.js';
import { config } from '../config.js';

const aiClient = createAIClient();
const storage = createStorage();
const db = createDatabaseClient(config.DATABASE_URL, config.DATABASE_TOKEN);
const ordersRepository = new OrdersRepository(db);
const webhookEventsRepository = new WebhookEventsRepository(db);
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
};
