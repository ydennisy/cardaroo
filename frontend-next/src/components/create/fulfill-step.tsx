'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useCreateFlow } from '@/hooks/use-create-flow';
import { apiUrl } from '@/lib/api';
import type {
  QuoteResponse,
  ShippingAddress,
  CurrencyCode,
  EcardData,
} from '@/types';

const SUPPORTED_COUNTRIES = [
  { code: 'GB', label: 'United Kingdom' },
  { code: 'US', label: 'United States' },
  { code: 'CA', label: 'Canada' },
  { code: 'AU', label: 'Australia' },
  { code: 'DE', label: 'Germany' },
  { code: 'FR', label: 'France' },
  { code: 'IT', label: 'Italy' },
  { code: 'ES', label: 'Spain' },
  { code: 'NL', label: 'Netherlands' },
  { code: 'JP', label: 'Japan' },
];

const SUPPORTED_CURRENCIES: {
  code: CurrencyCode;
  label: string;
  symbol: string;
}[] = [
  { code: 'GBP', label: 'GBP (£)', symbol: '£' },
  { code: 'USD', label: 'USD ($)', symbol: '$' },
  { code: 'EUR', label: 'EUR (€)', symbol: '€' },
];

function formatCurrency(amount: number, currency: CurrencyCode): string {
  const symbols: Record<CurrencyCode, string> = {
    GBP: '£',
    USD: '$',
    EUR: '€',
  };
  return `${symbols[currency]} ${amount.toFixed(2)}`;
}

const VALID_CURRENCY_CODES: CurrencyCode[] = ['GBP', 'USD', 'EUR'];

function isCurrencyCode(value: unknown): value is CurrencyCode {
  return (
    typeof value === 'string' &&
    VALID_CURRENCY_CODES.includes(value as CurrencyCode)
  );
}

function isQuoteResponse(value: unknown): value is QuoteResponse {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (typeof v.shippingMethod !== 'string') return false;
  if (!isCurrencyCode(v.currencyCode)) return false;
  if (!v.carrier || typeof v.carrier !== 'object') return false;
  const carrier = v.carrier as Record<string, unknown>;
  if (typeof carrier.name !== 'string' || typeof carrier.service !== 'string')
    return false;
  if (!v.cost || typeof v.cost !== 'object') return false;
  const cost = v.cost as Record<string, unknown>;
  return (
    typeof cost.card === 'number' &&
    typeof cost.shipping === 'number' &&
    typeof cost.tax === 'number' &&
    typeof cost.total === 'number'
  );
}

type FulfillOption = 'ecard' | 'physical' | null;
type PhysicalSubStep = 'shipping-details' | 'address';

function FulfillStep() {
  const { state, dispatch } = useCreateFlow();

  const [selectedOption, setSelectedOption] = useState<FulfillOption>(null);
  const [physicalSubStep, setPhysicalSubStep] =
    useState<PhysicalSubStep>('shipping-details');

  // e-card state
  const [ecardData, setEcardData] = useState<EcardData>({
    from: '',
    to: '',
    message: '',
  });

  // physical card state
  const [country, setCountry] = useState('GB');
  const [currency, setCurrency] = useState<CurrencyCode>('GBP');
  const [quotes, setQuotes] = useState<QuoteResponse[]>([]);
  const [isLoadingQuotes, setIsLoadingQuotes] = useState(false);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<
    string | null
  >(null);

  // address state
  const [address, setAddress] = useState<ShippingAddress>({
    firstName: '',
    lastName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    stateProvince: '',
    postalCode: '',
    country: 'GB',
  });

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const hasFetchedRef = useRef(false);

  const selectedQuote =
    quotes.find((q) => q.shippingMethod === selectedShippingMethod) ?? null;

  const fetchQuotes = useCallback(
    async (destCountry: string, curr: CurrencyCode) => {
      if (!destCountry || !curr) return;
      setIsLoadingQuotes(true);
      setQuotes([]);
      setSelectedShippingMethod(null);
      try {
        const res = await fetch(
          apiUrl(
            `/quotes?destinationCountryCode=${destCountry}&currencyCode=${curr}`
          )
        );
        if (!res.ok) throw new Error('failed to fetch quotes');
        const data: unknown = await res.json();
        if (Array.isArray(data)) {
          const valid = data.filter(isQuoteResponse);
          setQuotes(valid);
        }
      } catch {
        setQuotes([]);
      } finally {
        setIsLoadingQuotes(false);
      }
    },
    []
  );

  const handleSelectPhysical = () => {
    setSelectedOption('physical');
    setPhysicalSubStep('shipping-details');
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchQuotes(country, currency);
    }
  };

  const handleCountryChange = (newCountry: string) => {
    setCountry(newCountry);
    hasFetchedRef.current = true;
    fetchQuotes(newCountry, currency);
  };

  const handleCurrencyChange = (newCurrency: CurrencyCode) => {
    setCurrency(newCurrency);
    hasFetchedRef.current = true;
    fetchQuotes(country, newCurrency);
  };

  const handleGoToAddress = () => {
    if (!selectedShippingMethod || !selectedQuote) return;
    setAddress((prev) => ({ ...prev, country }));
    setPhysicalSubStep('address');
  };

  const isAddressValid =
    address.firstName.trim() !== '' &&
    address.lastName.trim() !== '' &&
    address.addressLine1.trim() !== '' &&
    address.city.trim() !== '' &&
    address.postalCode.trim() !== '' &&
    address.country !== '';

  const handleSendEcard = async () => {
    if (state.ecardStatus === 'loading') return;
    const cardId = state.selectedCard?.id;
    if (!cardId) return;

    const trimmed = {
      from: ecardData.from.trim(),
      to: ecardData.to.trim(),
      message: ecardData.message.trim(),
    };
    if (!trimmed.from || !trimmed.to || !trimmed.message) return;

    dispatch({ type: 'SET_ECARD_STATUS', status: 'loading' });

    try {
      const res = await fetch(apiUrl('/ecards'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId, ...trimmed }),
      });

      if (!res.ok) {
        let message = 'We could not send your e-card. Please try again.';
        try {
          const data = await res.json();
          if (typeof data?.error === 'string') message = data.error;
          else if (typeof data?.error?.message === 'string')
            message = data.error.message;
        } catch {
          // ignore parse error
        }
        throw new Error(message);
      }

      if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
        window.gtag('event', 'ecard_sent', { card_id: cardId });
      }

      dispatch({ type: 'SET_ECARD_STATUS', status: 'success' });
    } catch (err) {
      dispatch({
        type: 'SET_ECARD_STATUS',
        status: 'error',
        error:
          err instanceof Error
            ? err.message
            : 'We could not send your e-card. Please try again.',
      });
    }
  };

  const handleCheckout = async () => {
    const cardId = state.selectedCard?.id;
    if (!cardId || !selectedQuote || !selectedShippingMethod) return;

    setIsCheckingOut(true);

    try {
      const orderRes = await fetch(apiUrl('/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId,
          shippingMethod: selectedShippingMethod,
          destinationCountryCode: address.country,
          currencyCode: selectedQuote.currencyCode,
          cardCost: selectedQuote.cost.card,
          shippingCost: selectedQuote.cost.shipping,
          taxCost: selectedQuote.cost.tax,
          totalCost: selectedQuote.cost.total,
          recipient: {
            firstName: address.firstName.trim(),
            lastName: address.lastName.trim(),
            addressLine1: address.addressLine1.trim(),
            addressLine2: address.addressLine2?.trim() || undefined,
            city: address.city.trim(),
            stateProvince: address.stateProvince?.trim() || undefined,
            postalCode: address.postalCode.trim(),
            countryCode: address.country,
          },
        }),
      });

      if (!orderRes.ok) throw new Error('failed to create order');
      const orderData = (await orderRes.json()) as { order?: { id?: string } };
      const orderId = orderData?.order?.id;
      if (!orderId) throw new Error('missing order id');

      const checkoutRes = await fetch(apiUrl(`/orders/${orderId}/checkout`), {
        method: 'POST',
      });
      if (!checkoutRes.ok) throw new Error('failed to create checkout session');
      const checkoutData = (await checkoutRes.json()) as {
        result?: { checkoutUrl?: string };
      };
      const checkoutUrl = checkoutData?.result?.checkoutUrl;
      if (!checkoutUrl) throw new Error('missing checkout url');

      window.location.href = checkoutUrl;
    } catch {
      toast.error('Failed to start checkout. Please try again.');
      setIsCheckingOut(false);
    }
  };

  // selected card preview
  const cardPreviewSrc = state.selectedCard?.base64
    ? `data:image/png;base64,${state.selectedCard.base64}`
    : (state.selectedCard?.imageUrl ?? '');

  // initial selection view
  if (!selectedOption) {
    return (
      <div>
        <h3 className="font-display mb-2 text-2xl font-bold">
          How would you like to send your card?
        </h3>
        <p className="mb-6 text-muted-foreground">
          Choose how to deliver your personalised greeting card.
        </p>

        {cardPreviewSrc && (
          <div className="mb-6 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cardPreviewSrc}
              alt="Your selected card"
              className="h-40 rounded-lg border border-border object-contain shadow-sm"
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setSelectedOption('ecard')}
            className="group rounded-xl border-2 border-border p-6 text-left transition-all hover:border-primary/50 hover:shadow-md"
          >
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <svg
                className="h-6 w-6 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                />
              </svg>
            </div>
            <h4 className="font-display mb-1 text-lg font-semibold">
              Send E-Card
            </h4>
            <p className="mb-3 text-sm text-muted-foreground">
              Send instantly via email
            </p>
            <span className="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-700">
              FREE
            </span>
          </button>

          <button
            type="button"
            onClick={handleSelectPhysical}
            className="group rounded-xl border-2 border-border p-6 text-left transition-all hover:border-accent/50 hover:shadow-md"
          >
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent/10">
              <svg
                className="h-6 w-6 text-accent-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 109.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1114.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
                />
              </svg>
            </div>
            <h4 className="font-display mb-1 text-lg font-semibold">
              Physical Card
            </h4>
            <p className="mb-3 text-sm text-muted-foreground">
              Premium printed &amp; shipped
            </p>
            <span className="inline-block rounded-full bg-accent/20 px-3 py-0.5 text-xs font-semibold text-accent-foreground">
              From £2.99
            </span>
          </button>
        </div>

        <div className="mt-8 flex justify-start">
          <Button
            variant="outline"
            onClick={() => dispatch({ type: 'SET_STEP', step: 'generate' })}
          >
            Back
          </Button>
        </div>
      </div>
    );
  }

  // e-card form
  if (selectedOption === 'ecard') {
    return (
      <div>
        <div className="mb-6 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedOption(null)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
              />
            </svg>
          </button>
          <h3 className="font-display text-2xl font-bold">Send E-Card</h3>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="ecard-from">Your email</Label>
            <Input
              id="ecard-from"
              type="email"
              value={ecardData.from}
              onChange={(e) =>
                setEcardData((d) => ({ ...d, from: e.target.value }))
              }
              placeholder="you@example.com"
            />
          </div>

          <div>
            <Label htmlFor="ecard-to">Recipient email</Label>
            <Input
              id="ecard-to"
              type="email"
              value={ecardData.to}
              onChange={(e) =>
                setEcardData((d) => ({ ...d, to: e.target.value }))
              }
              placeholder="friend@example.com"
            />
          </div>

          <div>
            <Label htmlFor="ecard-message">Personal message</Label>
            <Textarea
              id="ecard-message"
              value={ecardData.message}
              onChange={(e) =>
                setEcardData((d) => ({ ...d, message: e.target.value }))
              }
              placeholder="Write a heartfelt message..."
              rows={5}
              maxLength={500}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {ecardData.message.length}/500 characters
            </p>
          </div>

          {state.ecardStatus === 'success' && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <p className="font-medium text-emerald-800">
                E-card sent successfully! Your recipient will receive it
                shortly.
              </p>
            </div>
          )}

          {state.ecardStatus === 'error' && state.ecardError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <p className="font-medium text-destructive">{state.ecardError}</p>
            </div>
          )}

          <Button
            size="lg"
            className="w-full"
            disabled={
              !ecardData.from.trim() ||
              !ecardData.to.trim() ||
              !ecardData.message.trim() ||
              state.ecardStatus === 'loading'
            }
            onClick={handleSendEcard}
          >
            {state.ecardStatus === 'loading' ? 'Sending...' : 'Send E-Card'}
          </Button>
        </div>
      </div>
    );
  }

  // physical card - shipping details
  if (selectedOption === 'physical' && physicalSubStep === 'shipping-details') {
    return (
      <div>
        <div className="mb-6 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedOption(null);
              setPhysicalSubStep('shipping-details');
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
              />
            </svg>
          </button>
          <h3 className="font-display text-2xl font-bold">Shipping Details</h3>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ship-country">Delivery country</Label>
              <select
                id="ship-country"
                value={country}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="ship-currency">Currency</Label>
              <select
                id="ship-currency"
                value={currency}
                onChange={(e) => {
                  const value = e.target.value;
                  if (isCurrencyCode(value)) handleCurrencyChange(value);
                }}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoadingQuotes && (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
          )}

          {!isLoadingQuotes && quotes.length > 0 && (
            <div className="space-y-3">
              <Label>Shipping options</Label>
              {quotes.map((quote) => {
                const isSelected =
                  selectedShippingMethod === quote.shippingMethod;
                return (
                  <button
                    key={quote.shippingMethod}
                    type="button"
                    onClick={() =>
                      setSelectedShippingMethod(quote.shippingMethod)
                    }
                    className={`w-full rounded-lg border-2 p-4 text-left transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{quote.carrier.service}</p>
                        <p className="text-sm text-muted-foreground">
                          Card{' '}
                          {formatCurrency(quote.cost.card, quote.currencyCode)}{' '}
                          + Shipping{' '}
                          {formatCurrency(
                            quote.cost.shipping,
                            quote.currencyCode
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-primary">
                          {formatCurrency(quote.cost.total, quote.currencyCode)}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!isLoadingQuotes && quotes.length === 0 && country && currency && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-center">
              <svg
                className="mx-auto mb-2 h-8 w-8 text-amber-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
              <p className="text-sm text-amber-800">
                No shipping options available for the selected country.
              </p>
            </div>
          )}

          <Button
            size="lg"
            className="w-full"
            disabled={!selectedShippingMethod}
            onClick={handleGoToAddress}
          >
            Continue to Delivery Address
          </Button>
        </div>
      </div>
    );
  }

  // physical card - address form
  if (selectedOption === 'physical' && physicalSubStep === 'address') {
    return (
      <div>
        <div className="mb-6 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPhysicalSubStep('shipping-details')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
              />
            </svg>
          </button>
          <h3 className="font-display text-2xl font-bold">Delivery Address</h3>
        </div>

        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          <p>
            Enter the address where the card should be delivered. You can send
            it to yourself or directly to the recipient. Billing details will be
            entered separately at checkout.
          </p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="addr-first">First name</Label>
              <Input
                id="addr-first"
                value={address.firstName}
                onChange={(e) =>
                  setAddress((a) => ({ ...a, firstName: e.target.value }))
                }
                placeholder="John"
              />
            </div>
            <div>
              <Label htmlFor="addr-last">Last name</Label>
              <Input
                id="addr-last"
                value={address.lastName}
                onChange={(e) =>
                  setAddress((a) => ({ ...a, lastName: e.target.value }))
                }
                placeholder="Doe"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="addr-line1">Address line 1</Label>
            <Input
              id="addr-line1"
              value={address.addressLine1}
              onChange={(e) =>
                setAddress((a) => ({ ...a, addressLine1: e.target.value }))
              }
              placeholder="123 Main Street"
            />
          </div>

          <div>
            <Label htmlFor="addr-line2">Address line 2</Label>
            <Input
              id="addr-line2"
              value={address.addressLine2}
              onChange={(e) =>
                setAddress((a) => ({ ...a, addressLine2: e.target.value }))
              }
              placeholder="Apartment, suite, etc. (optional)"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="addr-city">City</Label>
              <Input
                id="addr-city"
                value={address.city}
                onChange={(e) =>
                  setAddress((a) => ({ ...a, city: e.target.value }))
                }
                placeholder="London"
              />
            </div>
            <div>
              <Label htmlFor="addr-state">
                {country === 'US' ? 'State' : 'State / Province'}
              </Label>
              <Input
                id="addr-state"
                value={address.stateProvince}
                onChange={(e) =>
                  setAddress((a) => ({ ...a, stateProvince: e.target.value }))
                }
                placeholder={country === 'US' ? 'CA' : 'Optional'}
              />
            </div>
            <div>
              <Label htmlFor="addr-postal">
                {country === 'US' ? 'ZIP code' : 'Postal code'}
              </Label>
              <Input
                id="addr-postal"
                value={address.postalCode}
                onChange={(e) =>
                  setAddress((a) => ({ ...a, postalCode: e.target.value }))
                }
                placeholder={country === 'US' ? '90210' : 'SW1A 1AA'}
              />
            </div>
          </div>

          <div>
            <Label>Country</Label>
            <Input
              value={
                SUPPORTED_COUNTRIES.find((c) => c.code === country)?.label ??
                country
              }
              disabled
              className="bg-muted"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Must match shipping country selected
            </p>
          </div>

          {selectedQuote && (
            <div className="rounded-lg bg-muted p-4">
              <h4 className="mb-3 font-display font-semibold">Order summary</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Card + Printing</span>
                  <span>
                    {formatCurrency(
                      selectedQuote.cost.card,
                      selectedQuote.currencyCode as CurrencyCode
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping ({selectedQuote.carrier.service})</span>
                  <span>
                    {formatCurrency(
                      selectedQuote.cost.shipping,
                      selectedQuote.currencyCode as CurrencyCode
                    )}
                  </span>
                </div>
                {selectedQuote.cost.tax > 0 && (
                  <div className="flex justify-between">
                    <span>Tax</span>
                    <span>
                      {formatCurrency(
                        selectedQuote.cost.tax,
                        selectedQuote.currencyCode as CurrencyCode
                      )}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 font-bold">
                  <span>Total</span>
                  <span className="text-primary">
                    {formatCurrency(
                      selectedQuote.cost.total,
                      selectedQuote.currencyCode as CurrencyCode
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          <Button
            size="lg"
            className="w-full"
            disabled={!isAddressValid || isCheckingOut}
            onClick={handleCheckout}
          >
            {isCheckingOut ? 'Processing...' : 'Proceed to Payment'}
          </Button>
        </div>
      </div>
    );
  }

  return null;
}

export { FulfillStep };
