import { getLogger } from '../logger.js';
import type { ProdigiWebhookEventsRepository } from '../external/repositories/prodigi-webhook-events-repository.js';

type ProdigiEvent = {
  id: string;
  type: string;
  time?: string;
};

const log = getLogger('handle-prodigi-webhooks');

class HandleProdigiWebhooks {
  private eventsRepo: ProdigiWebhookEventsRepository;

  constructor(eventsRepo: ProdigiWebhookEventsRepository) {
    this.eventsRepo = eventsRepo;
  }

  async execute(input: {
    event: unknown;
    rawPayload: string;
  }): Promise<'stored' | 'duplicate' | 'invalid'> {
    const parsed = this.parseEvent(input.event);
    if (!parsed) {
      log.warn('invalid prodigi webhook event received');
      return 'invalid';
    }

    const alreadyStored = await this.eventsRepo.isStored(parsed.id);
    if (alreadyStored) {
      log.info('prodigi webhook event already stored');
      return 'duplicate';
    }

    const timestamp = this.resolveTimestamp(parsed.time);
    await this.eventsRepo.store(
      parsed.id,
      parsed.type,
      timestamp,
      input.rawPayload
    );
    return 'stored';
  }

  private parseEvent(event: unknown): ProdigiEvent | null {
    if (!event || typeof event !== 'object') {
      return null;
    }

    const { id, type, time } = event as {
      id?: unknown;
      type?: unknown;
      time?: unknown;
    };

    if (typeof id !== 'string' || id.length === 0) {
      return null;
    }
    if (typeof type !== 'string' || type.length === 0) {
      return null;
    }

    const result: ProdigiEvent = {
      id,
      type,
    };

    if (typeof time === 'string') {
      result.time = time;
    }

    return result;
  }

  private resolveTimestamp(time?: string): number {
    if (!time) {
      return Date.now();
    }

    const parsed = Date.parse(time);
    if (Number.isNaN(parsed)) {
      log.warn('invalid prodigi webhook timestamp, using current time');
      return Date.now();
    }

    return parsed;
  }
}

export { HandleProdigiWebhooks };
