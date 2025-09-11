import { GenerateCardUseCase } from './generate-card.js';
import { GetQuoteUseCase } from './get-quote.js';
import { CreateCheckoutSessionUseCase } from './create-checkout-session.js';
import { createAIClient } from '../clients/index.js';

const aiClient = createAIClient();
const generateCardUseCase = new GenerateCardUseCase(aiClient);
const getQuoteUseCase = new GetQuoteUseCase();
const createCheckoutSessionUseCase = new CreateCheckoutSessionUseCase();

export { generateCardUseCase, getQuoteUseCase, createCheckoutSessionUseCase };
