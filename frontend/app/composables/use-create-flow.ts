import { ref, watch } from 'vue';
import { apiUrl } from '~/composables/use-api';

const stepDefinitions = [
  { id: 'upload', label: 'Upload' },
  { id: 'customize', label: 'Customize' },
  { id: 'generate', label: 'Generate' },
  { id: 'fulfill', label: 'Send' },
] as const;

type StepDefinition = (typeof stepDefinitions)[number];
type StepId = StepDefinition['id'];

type ShippingMethod =
  | 'budget'
  | 'standard'
  | 'standardplus'
  | 'express'
  | 'overnight';

type CurrencyCode = 'GBP' | 'USD' | 'EUR';

type QuoteResponse = {
  shippingMethod: ShippingMethod;
  currencyCode: CurrencyCode;
  carrier: { name: string; service: string };
  cost: {
    card: number;
    shipping: number;
    tax: number;
    total: number;
  };
};

type CardData = {
  description: string;
  occasion: string;
  customOccasion: string;
  artStyle: string;
  customStyle: string;
};

type ShippingAddress = {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
};

type CheckoutData = {
  shippingMethod: ShippingMethod;
  shippingAddress: ShippingAddress;
  quote: QuoteResponse;
};

type EcardData = {
  from: string;
  to: string;
  message: string;
};

type EcardStatus = 'idle' | 'loading' | 'success' | 'error';

const defaultCardData: CardData = {
  description: '',
  occasion: '',
  customOccasion: '',
  artStyle: '',
  customStyle: '',
};

function isStepId(value: string): value is StepId {
  return stepDefinitions.some((step) => step.id === value);
}

function useCreateFlow() {
  const route = useRoute();
  const router = useRouter();

  const defaultStep: StepId = stepDefinitions[0].id;
  const queryStep = route.query.step;
  const currentStep = ref<StepId>(
    typeof queryStep === 'string' && isStepId(queryStep)
      ? queryStep
      : defaultStep
  );

  const uploadedImage = ref<string | null>(null);
  const uploadedFile = ref<File | null>(null);
  const generatedCard = ref<string | null>(null);
  const generatedCardId = ref<string | null>(null);
  const cardData = ref<CardData>({ ...defaultCardData });
  const ecardStatus = ref<EcardStatus>('idle');
  const ecardError = ref<string | null>(null);

  const steps: readonly StepDefinition[] = stepDefinitions;

  const getStepClass = (stepId: StepId) => {
    const currentIndex = steps.findIndex(
      (step) => step.id === currentStep.value
    );
    const stepIndex = steps.findIndex((step) => step.id === stepId);

    if (stepIndex < currentIndex) return 'bg-green-500 text-white';
    if (stepIndex === currentIndex) return 'bg-blue-600 text-white';
    return 'bg-gray-200 text-gray-500';
  };

  const nextStep = () => {
    const currentIndex = steps.findIndex(
      (step) => step.id === currentStep.value
    );
    if (currentIndex < steps.length - 1) {
      const next = steps[currentIndex + 1];
      if (next) {
        currentStep.value = next.id;
      }
    }
  };

  const prevStep = () => {
    const currentIndex = steps.findIndex(
      (step) => step.id === currentStep.value
    );
    if (currentIndex > 0) {
      const prev = steps[currentIndex - 1];
      if (prev) {
        currentStep.value = prev.id;
      }
    }
  };

  function handleUpload(payload: { file: File; preview: string }) {
    uploadedFile.value = payload.file;
    uploadedImage.value = payload.preview;
  }

  function handleClear() {
    uploadedFile.value = null;
    uploadedImage.value = null;
    ecardStatus.value = 'idle';
    ecardError.value = null;
  }

  function handleGenerated(payload: {
    image: string | null;
    id: string | null;
  }) {
    const { gtag } = useGtag();
    generatedCard.value = payload.image;
    generatedCardId.value = payload.id;
    ecardStatus.value = 'idle';
    ecardError.value = null;
    gtag('event', 'card_generated', { card_id: generatedCardId.value });
  }

  function handleCardDataUpdate(payload: CardData) {
    cardData.value = { ...payload };
  }

  async function handleSendEcard(payload: EcardData) {
    const { gtag } = useGtag();
    const trimmedPayload = {
      from: payload.from.trim(),
      to: payload.to.trim(),
      message: payload.message.trim(),
    };

    if (!trimmedPayload.from || !trimmedPayload.to || !trimmedPayload.message) {
      ecardStatus.value = 'error';
      ecardError.value = 'Please complete all e-card details before sending.';
      return;
    }

    if (!generatedCardId.value) {
      ecardStatus.value = 'error';
      ecardError.value =
        'Please generate your card before sending it via email.';
      return;
    }

    ecardStatus.value = 'loading';
    ecardError.value = null;

    try {
      const response = await fetch(apiUrl('/ecards'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: generatedCardId.value,
          from: trimmedPayload.from,
          to: trimmedPayload.to,
          message: trimmedPayload.message,
        }),
      });

      if (!response.ok) {
        let message = 'We could not send your e-card. Please try again.';
        try {
          const data = await response.json();
          if (typeof data === 'string') {
            message = data;
          } else if (data && typeof data.error === 'string') {
            message = data.error;
          }
        } catch {
          // ignore json parse errors and use fallback message
        }
        throw new Error(message);
      }

      gtag('event', 'ecard_sent', { card_id: generatedCardId.value });

      ecardStatus.value = 'success';
    } catch (err) {
      console.error('failed to send ecard', err);
      ecardStatus.value = 'error';
      const fallbackMessage =
        'We could not send your e-card. Please try again.';
      if (
        err instanceof Error &&
        err.message &&
        err.message !== 'failed to send ecard'
      ) {
        ecardError.value = err.message;
      } else {
        ecardError.value = fallbackMessage;
      }
    }
  }

  async function handleCheckout(payload: CheckoutData) {
    if (!generatedCardId.value) {
      alert('Please generate your card first.');
      return;
    }

    const { quote, shippingAddress, shippingMethod } = payload;

    try {
      const orderRes = await fetch(apiUrl('/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: generatedCardId.value,
          shippingMethod,
          destinationCountryCode: shippingAddress.country,
          currencyCode: quote.currencyCode,
          cardCost: quote.cost.card,
          shippingCost: quote.cost.shipping,
          taxCost: quote.cost.tax,
          totalCost: quote.cost.total,
          recipient: {
            firstName: shippingAddress.firstName,
            lastName: shippingAddress.lastName,
            addressLine1: shippingAddress.addressLine1,
            addressLine2: shippingAddress.addressLine2 || undefined,
            city: shippingAddress.city,
            stateProvince: shippingAddress.stateProvince || undefined,
            postalCode: shippingAddress.postalCode,
            countryCode: shippingAddress.country,
          },
        }),
      });

      const { order } = (await orderRes.json()) as { order?: { id: string } };
      if (!order?.id) throw new Error('failed to create order');

      const checkoutRes = await fetch(apiUrl(`/orders/${order.id}/checkout`), {
        method: 'POST',
      });

      const { result } = (await checkoutRes.json()) as {
        result?: { checkoutUrl: string };
      };

      if (!result?.checkoutUrl) throw new Error('failed to create checkout');

      window.location.href = result.checkoutUrl;
    } catch (err) {
      console.error('failed to start checkout', err);
      alert('Failed to start checkout. Please try again.');
    }
  }

  watch(currentStep, (newStep) => {
    const currentQueryStep = route.query.step;
    if (typeof currentQueryStep === 'string' && currentQueryStep === newStep) {
      return;
    }

    router.push({
      query: {
        ...route.query,
        step: newStep,
      },
    });
  });

  watch(
    () => route.query.step,
    (value) => {
      if (
        typeof value === 'string' &&
        isStepId(value) &&
        value !== currentStep.value
      ) {
        currentStep.value = value;
      }
    }
  );

  return {
    steps,
    currentStep,
    uploadedImage,
    uploadedFile,
    generatedCard,
    generatedCardId,
    cardData,
    getStepClass,
    nextStep,
    prevStep,
    handleUpload,
    handleClear,
    handleGenerated,
    handleCardDataUpdate,
    handleSendEcard,
    handleCheckout,
    ecardStatus,
    ecardError,
  };
}

export { useCreateFlow };
export type {
  StepDefinition,
  StepId,
  CardData,
  ShippingAddress,
  CheckoutData,
  QuoteResponse,
  ShippingMethod,
  CurrencyCode,
  EcardData,
  EcardStatus,
};
