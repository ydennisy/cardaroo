import { ref, watch } from 'vue';
import { apiUrl } from '~/composables/useApi';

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
  email: string;
  message: string;
};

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
    typeof queryStep === 'string' && isStepId(queryStep) ? queryStep : defaultStep
  );

  const uploadedImage = ref<string | null>(null);
  const uploadedFile = ref<File | null>(null);
  const generatedCard = ref<string | null>(null);
  const generatedCardId = ref<string | null>(null);
  const cardData = ref<CardData>({ ...defaultCardData });

  const steps: readonly StepDefinition[] = stepDefinitions;

  const getStepClass = (stepId: StepId) => {
    const currentIndex = steps.findIndex((step) => step.id === currentStep.value);
    const stepIndex = steps.findIndex((step) => step.id === stepId);

    if (stepIndex < currentIndex) return 'bg-green-500 text-white';
    if (stepIndex === currentIndex) return 'bg-blue-600 text-white';
    return 'bg-gray-200 text-gray-500';
  };

  const nextStep = () => {
    const currentIndex = steps.findIndex((step) => step.id === currentStep.value);
    if (currentIndex < steps.length - 1) {
      const next = steps[currentIndex + 1];
      if (next) {
        currentStep.value = next.id;
      }
    }
  };

  const prevStep = () => {
    const currentIndex = steps.findIndex((step) => step.id === currentStep.value);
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
  }

  function handleGenerated(payload: { image: string | null; id: string | null }) {
    generatedCard.value = payload.image;
    generatedCardId.value = payload.id;
  }

  function handleCardDataUpdate(payload: CardData) {
    cardData.value = { ...payload };
  }

  function handleSendEcard(payload: EcardData) {
    if (!payload.email || !payload.message) {
      throw new Error('invalid e-card payload');
    }
    console.log('sending e-card:', payload);
    alert('E-card sent successfully!');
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
      if (typeof value === 'string' && isStepId(value) && value !== currentStep.value) {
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
  };
}

export {
  useCreateFlow,
  type StepDefinition,
  type StepId,
  type CardData,
  type ShippingAddress,
  type CheckoutData,
  type QuoteResponse,
  type ShippingMethod,
  type CurrencyCode,
  type EcardData,
};
