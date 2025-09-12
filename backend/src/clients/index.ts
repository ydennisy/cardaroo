import { config } from '../config.js';
import { getLogger } from '../logger.js';
import { GoogleAIClient } from './google-ai-client.js';
import { MockAIClient } from './mock-ai-client.js';
import type { AIClient } from './ai-client.js';

const log = getLogger('ai-client-factory');

export function createAIClient(): AIClient {
  if (config.USE_MOCK_AI) {
    log.info('creating mock ai client for testing');
    return new MockAIClient();
  } else {
    log.info('creating google ai client for production');
    return new GoogleAIClient();
  }
}

export type {
  GenerateImageInput,
  GenerateImageOutput,
  AIClient,
  UpscaleImageOutput,
} from './ai-client.js';
