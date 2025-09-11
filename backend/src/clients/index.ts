import { config } from '../config.js';
import { getLogger } from '../logger.js';
import { GoogleAIClient } from './google-ai-client.js';
import { MockAIClient } from './mock-ai-client.js';
import type { AIClient } from './ai-client.js';

const log = getLogger('ai-client-factory');

export function createAIClient(): AIClient {
  if (config.USE_MOCK_AI) {
    log.info('Creating mock AI client for testing');
    return new MockAIClient();
  } else {
    log.info('Creating Google AI client for production');
    return new GoogleAIClient();
  }
}

export type {
  GenerateCardInput,
  GenerateCardOutput,
  AIClient,
} from './ai-client.js';
