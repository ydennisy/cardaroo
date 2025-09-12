import { GenerateCardUseCase } from './generate-card.js';
import { GetQuoteUseCase } from './get-quote.js';
import { CreateCheckoutSessionUseCase } from './create-checkout-session.js';
import { HandleCheckoutWebhooks } from './handle-checkout-webhooks.js';
import { GetProductDetailsUseCase } from './get-product-details.js';
import { createAIClient } from '../clients/index.js';
import { createStorage } from '../external/index.js';

const aiClient = createAIClient();
const storage = createStorage();
const generateCardUseCase = new GenerateCardUseCase(aiClient, storage);
const getQuoteUseCase = new GetQuoteUseCase();
const createCheckoutSessionUseCase = new CreateCheckoutSessionUseCase();
const handleCheckoutWebhooks = new HandleCheckoutWebhooks();
const getProductDetailsUseCase = new GetProductDetailsUseCase();

export {
  generateCardUseCase,
  getQuoteUseCase,
  createCheckoutSessionUseCase,
  handleCheckoutWebhooks,
  getProductDetailsUseCase,
};
