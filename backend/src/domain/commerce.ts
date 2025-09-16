const shippingMethods = [
  'budget',
  'standard',
  'standardplus',
  'express',
  'overnight',
] as const;

const currencyCodes = ['GBP', 'USD', 'EUR'] as const;

type ShippingMethod = (typeof shippingMethods)[number];
type CurrencyCode = (typeof currencyCodes)[number];

export { shippingMethods, currencyCodes };
export type { ShippingMethod, CurrencyCode };
