import { GenerateCardUseCase } from './generate-card.js';
import { GetQuoteUseCase } from './get-quote.js';
import { CreateCheckoutSessionUseCase } from './create-checkout-session.js';
import { HandleStripeWebhooks } from './handle-stripe-webhooks.js';
import { createAIClient } from '../clients/index.js';

const aiClient = createAIClient();
const generateCardUseCase = new GenerateCardUseCase(aiClient);
const getQuoteUseCase = new GetQuoteUseCase();
const createCheckoutSessionUseCase = new CreateCheckoutSessionUseCase();
const handleStripeWebhooks = new HandleStripeWebhooks();

export {
  generateCardUseCase,
  getQuoteUseCase,
  createCheckoutSessionUseCase,
  handleStripeWebhooks,
};
