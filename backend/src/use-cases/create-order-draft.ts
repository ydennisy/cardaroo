import { randomUUID } from 'node:crypto';
import { getLogger } from '../logger.js';
import type { OrdersRepository } from '../repositories/orders-repository.js';

const log = getLogger('create-order-draft');

type CurrencyCode = 'GBP' | 'USD' | 'EUR';
type ShippingMethod =
  | 'budget'
  | 'standard'
  | 'standardplus'
  | 'express'
  | 'overnight';

type CreateOrderDraftInput = {
  cardId: string;
  shippingMethod: ShippingMethod;
  destinationCountryCode: string;
  currencyCode: CurrencyCode;
  cardCost: number;
  shippingCost: number;
  taxCost: number;
  totalCost: number;
  recipient: {
    firstName: string;
    lastName: string;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    stateOrCounty?: string | null;
    postalCode: string;
    countryCode: string;
  };
};

type CreateOrderDraftResponse = {
  id: string;
};

class CreateOrderDraftUseCase {
  private repo: OrdersRepository;

  constructor(repo: OrdersRepository) {
    this.repo = repo;
  }

  async execute(input: CreateOrderDraftInput): Promise<CreateOrderDraftResponse> {
    try {
      const id = randomUUID();
      await this.repo.createDraft({
        id,
        cardId: input.cardId,
        shippingMethod: input.shippingMethod,
        destinationCountryCode: input.destinationCountryCode,
        currencyCode: input.currencyCode,
        cardCostCents: Math.round(input.cardCost * 100),
        shippingCostCents: Math.round(input.shippingCost * 100),
        taxCostCents: Math.round(input.taxCost * 100),
        totalCostCents: Math.round(input.totalCost * 100),
        recipient: input.recipient,
      });

      return { id };
    } catch (err) {
      log.error(err, 'failed to create order draft');
      throw new Error('failed to create order draft');
    }
  }
}

export { CreateOrderDraftUseCase };

