import { GenerateCardUseCase } from './generate-card.js';
import { GetQuoteUseCase } from './get-quote.js';
import { CreateCheckoutSessionUseCase } from './create-checkout-session.js';
import { HandleCheckoutWebhooks } from './handle-checkout-webhooks.js';
import { GetProductDetailsUseCase } from './get-product-details.js';
import { createAIClient } from '../clients/index.js';
import { createStorage } from '../external/index.js';
import { GetImageUseCase } from './get-image.js';
import { CreateOrderUseCase } from './create-order.js';

const aiClient = createAIClient();
const storage = createStorage();
const generateCardUseCase = new GenerateCardUseCase(aiClient, storage);
const getQuoteUseCase = new GetQuoteUseCase();
const createCheckoutSessionUseCase = new CreateCheckoutSessionUseCase(storage);
const createOrderUseCase = new CreateOrderUseCase(storage);
const handleCheckoutWebhooks = new HandleCheckoutWebhooks(createOrderUseCase);
const getProductDetailsUseCase = new GetProductDetailsUseCase();
const getImageUseCase = new GetImageUseCase(storage);

export {
  generateCardUseCase,
  getQuoteUseCase,
  createCheckoutSessionUseCase,
  handleCheckoutWebhooks,
  createOrderUseCase,
  getProductDetailsUseCase,
  getImageUseCase,
};
