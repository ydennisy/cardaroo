import type { CurrencyCode, QuoteResponse, ShippingMethod } from '@/types';

const VALID_CURRENCY_CODES: CurrencyCode[] = ['GBP', 'USD', 'EUR'];
const VALID_SHIPPING_METHODS: ShippingMethod[] = [
  'budget',
  'standard',
  'standardplus',
  'express',
  'overnight',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCurrencyCode(value: unknown): value is CurrencyCode {
  return (
    typeof value === 'string' &&
    VALID_CURRENCY_CODES.includes(value as CurrencyCode)
  );
}

function isShippingMethod(value: unknown): value is ShippingMethod {
  return (
    typeof value === 'string' &&
    VALID_SHIPPING_METHODS.includes(value as ShippingMethod)
  );
}

function isQuoteResponse(value: unknown): value is QuoteResponse {
  if (!isRecord(value)) return false;
  if (!isShippingMethod(value.shippingMethod)) return false;
  if (!isCurrencyCode(value.currencyCode)) return false;
  if (!isRecord(value.carrier)) return false;
  if (typeof value.carrier.name !== 'string') return false;
  if (typeof value.carrier.service !== 'string') return false;
  if (!isRecord(value.cost)) return false;
  if (typeof value.cost.card !== 'number') return false;
  if (typeof value.cost.shipping !== 'number') return false;
  if (typeof value.cost.tax !== 'number') return false;
  if (typeof value.cost.total !== 'number') return false;
  return true;
}

export { isQuoteResponse, isCurrencyCode };
