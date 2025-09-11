import { GenerateCardUseCase } from './generate-card.js';
import { GetQuoteUseCase } from './get-quote.js';

const generateCardUseCase = new GenerateCardUseCase();
const getQuoteUseCase = new GetQuoteUseCase();

export { generateCardUseCase, getQuoteUseCase };
