interface CardData {
  description: string;
  occasion: string;
  artStyle: string;
}

interface GeneratedCard {
  id: string;
  imageUrl: string;
  base64: string;
}

interface CardHistoryEntry {
  id: string;
  imageUrl: string;
  description: string;
  occasion: string;
  artStyle: string;
  createdAt: string;
}

type StepId = 'upload' | 'customize' | 'generate' | 'fulfill';

type ShippingMethod =
  | 'budget'
  | 'standard'
  | 'standardplus'
  | 'express'
  | 'overnight';

type CurrencyCode = 'GBP' | 'USD' | 'EUR';

interface ShippingAddress {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
}

interface QuoteResponse {
  shippingMethod: ShippingMethod;
  currencyCode: CurrencyCode;
  carrier: { name: string; service: string };
  cost: { card: number; shipping: number; tax: number; total: number };
}

interface CheckoutData {
  shippingMethod: ShippingMethod;
  shippingAddress: ShippingAddress;
  quote: QuoteResponse;
}

interface EcardData {
  from: string;
  to: string;
  message: string;
}

type EcardStatus = 'idle' | 'loading' | 'success' | 'error';

export type {
  CardData,
  GeneratedCard,
  CardHistoryEntry,
  StepId,
  ShippingMethod,
  CurrencyCode,
  ShippingAddress,
  QuoteResponse,
  CheckoutData,
  EcardData,
  EcardStatus,
};
