import { describe, expect, it } from 'vitest';
import { isCurrencyCode, isQuoteResponse } from './quotes';

describe('isCurrencyCode', () => {
  it('accepts supported currency codes', () => {
    expect(isCurrencyCode('GBP')).toBe(true);
    expect(isCurrencyCode('USD')).toBe(true);
    expect(isCurrencyCode('EUR')).toBe(true);
  });

  it('rejects unsupported currency codes', () => {
    expect(isCurrencyCode('JPY')).toBe(false);
    expect(isCurrencyCode('')).toBe(false);
  });
});

describe('isQuoteResponse', () => {
  it('accepts a valid quote payload', () => {
    expect(
      isQuoteResponse({
        shippingMethod: 'express',
        currencyCode: 'GBP',
        carrier: {
          name: 'Royal Mail',
          service: 'Express',
        },
        cost: {
          card: 2.99,
          shipping: 1.99,
          tax: 0.5,
          total: 5.48,
        },
      })
    ).toBe(true);
  });

  it('rejects payloads with invalid cost values', () => {
    expect(
      isQuoteResponse({
        shippingMethod: 'express',
        currencyCode: 'GBP',
        carrier: {
          name: 'Royal Mail',
          service: 'Express',
        },
        cost: {
          card: '2.99',
          shipping: 1.99,
          tax: 0.5,
          total: 5.48,
        },
      })
    ).toBe(false);
  });

  it('rejects payloads with unknown shipping methods', () => {
    expect(
      isQuoteResponse({
        shippingMethod: 'priority',
        currencyCode: 'GBP',
        carrier: {
          name: 'Royal Mail',
          service: 'Express',
        },
        cost: {
          card: 2.99,
          shipping: 1.99,
          tax: 0.5,
          total: 5.48,
        },
      })
    ).toBe(false);
  });
});
