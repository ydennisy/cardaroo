import { GenerateCardUseCase } from './generate-card.js';
import { GetQuoteUseCase } from './get-quote.js';
import { CreateCheckoutSessionUseCase } from './create-checkout-session.js';
import { HandleCheckoutWebhooks } from './handle-checkout-webhooks.js';
import { createAIClient } from '../clients/index.js';

const aiClient = createAIClient();
const generateCardUseCase = new GenerateCardUseCase(aiClient);
const getQuoteUseCase = new GetQuoteUseCase();
const createCheckoutSessionUseCase = new CreateCheckoutSessionUseCase();
const handleCheckoutWebhooks = new HandleCheckoutWebhooks();

export {
  generateCardUseCase,
  getQuoteUseCase,
  createCheckoutSessionUseCase,
  handleCheckoutWebhooks,
};
