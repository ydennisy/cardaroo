import { config } from '../config.js';
import { CreateCardUseCase } from './create-card.js';
import { GetQuoteUseCase } from './get-quote.js';
import { CreateCheckoutSessionUseCase } from './create-checkout-session.js';
import { HandleStripeWebhooks } from './handle-stripe-webhooks.js';
import { HandleProdigiWebhooks } from './handle-prodigi-webhooks.js';
import { GetProductDetailsUseCase } from './get-product-details.js';
import { createAIClient } from '../clients/index.js';
import { createStorage } from '../external/index.js';
import { GetImageUseCase } from './get-image.js';
import { CreateOrderUseCase } from './create-order.js';
import { CreateOrderDraftUseCase } from './create-order-draft.js';
import { createDatabaseClient } from '../external/database/client.js';
import { OrdersRepository } from '../external/repositories/orders-repository.js';
import { StripeWebhookEventsRepository } from '../external/repositories/stripe-webhook-events-repository.js';
import { ProdigiWebhookEventsRepository } from '../external/repositories/prodigi-webhook-events-repository.js';
import { CardsRepository } from '../external/repositories/cards-repository.js';
import { EcardsRepository } from '../external/repositories/ecards-repository.js';
import { SendEcardUseCase } from './send-ecard.js';
import { GetEcardUseCase } from './get-ecard.js';
import { ResendMailer } from '../external/email/resend-mailer.js';
import { ListCardsUseCase } from './list-cards.js';
import { GenerateCardVariationsUseCase } from './generate-card-variations.js';
import { FinalizeCardVariationUseCase } from './finalize-card-variation.js';

const aiClient = createAIClient();
const storage = createStorage();
const db = createDatabaseClient(config.DATABASE_URL, config.DATABASE_TOKEN);
const mailer = new ResendMailer(config.RESEND_API_KEY, 'hello@cardaroo.shop');
const ordersRepository = new OrdersRepository(db);
const cardsRepository = new CardsRepository(db);
const stripeWebhookEventsRepository = new StripeWebhookEventsRepository(db);
const prodigiWebhookEventsRepository = new ProdigiWebhookEventsRepository(db);
const ecardsRepository = new EcardsRepository(db);

// Use cases
const createCardUseCase = new CreateCardUseCase(
  aiClient,
  storage,
  cardsRepository
);
const getQuoteUseCase = new GetQuoteUseCase();
const createCheckoutSessionUseCase = new CreateCheckoutSessionUseCase(
  storage,
  ordersRepository
);
const createOrderUseCase = new CreateOrderUseCase(storage, mailer);
const handleStripeWebhooks = new HandleStripeWebhooks(
  createOrderUseCase,
  ordersRepository,
  stripeWebhookEventsRepository
);
const handleProdigiWebhooks = new HandleProdigiWebhooks(
  prodigiWebhookEventsRepository
);
const getProductDetailsUseCase = new GetProductDetailsUseCase();
const getImageUseCase = new GetImageUseCase(storage);
const createOrderDraftUseCase = new CreateOrderDraftUseCase(ordersRepository);
const sendEcardUseCase = new SendEcardUseCase(mailer, ecardsRepository);
const getEcardUseCase = new GetEcardUseCase(ecardsRepository, storage);
const listCardsUseCase = new ListCardsUseCase(cardsRepository, storage);
const generateCardVariationsUseCase = new GenerateCardVariationsUseCase(
  aiClient,
  storage,
  cardsRepository
);
const finalizeCardVariationUseCase = new FinalizeCardVariationUseCase(
  aiClient,
  storage
);

export {
  createCardUseCase,
  getQuoteUseCase,
  createCheckoutSessionUseCase,
  handleStripeWebhooks,
  handleProdigiWebhooks,
  createOrderUseCase,
  getProductDetailsUseCase,
  getImageUseCase,
  createOrderDraftUseCase,
  ordersRepository,
  sendEcardUseCase,
  getEcardUseCase,
  listCardsUseCase,
  generateCardVariationsUseCase,
  finalizeCardVariationUseCase,
};
