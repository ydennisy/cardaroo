<script setup lang="ts">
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

const route = useRoute();
const router = useRouter();

const currentStep = ref(
  typeof route.query.step === 'string' ? route.query.step : 'upload'
);
const uploadedImage = ref<string | null>(null);
const uploadedFile = ref<File | null>(null);
const generatedCard = ref<string | null>(null);
const generatedCardId = ref<string | null>(null);

const steps = [
  { id: 'upload', label: 'Upload' },
  { id: 'customize', label: 'Customize' },
  { id: 'generate', label: 'Generate' },
  { id: 'fulfill', label: 'Send' },
];

interface CardData {
  description: string;
  occasion: string;
  customOccasion: string;
  artStyle: string;
  customStyle: string;
}

const cardData = ref<CardData>({
  description: '',
  occasion: '',
  customOccasion: '',
  artStyle: '',
  customStyle: '',
});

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

interface CheckoutData {
  shippingMethod: ShippingMethod;
  shippingAddress: ShippingAddress;
  quote: QuoteResponse;
}

interface EcardData {
  email: string;
  message: string;
}

const getStepClass = (stepId: string) => {
  const currentIndex = steps.findIndex((s) => s.id === currentStep.value);
  const stepIndex = steps.findIndex((s) => s.id === stepId);

  if (stepIndex < currentIndex) return 'bg-green-500 text-white';
  if (stepIndex === currentIndex) return 'bg-blue-600 text-white';
  return 'bg-gray-200 text-gray-500';
};

const nextStep = () => {
  const currentIndex = steps.findIndex((s) => s.id === currentStep.value);
  if (currentIndex < steps.length - 1) {
    const nextStep = steps[currentIndex + 1];
    if (nextStep) {
      currentStep.value = nextStep.id;
    }
  }
};

const prevStep = () => {
  const currentIndex = steps.findIndex((s) => s.id === currentStep.value);
  if (currentIndex > 0) {
    const prevStep = steps[currentIndex - 1];
    if (prevStep) {
      currentStep.value = prevStep.id;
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
  cardData.value = payload;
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
    // 1) create draft order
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

    // 2) create checkout session for the order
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

// Sync URL with step changes
watch(currentStep, (newStep) => {
  router.push({ query: { ...route.query, step: newStep } });
});
import { apiUrl } from '~/composables/useApi';
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
    <AppHeader />

    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Progress Steps -->
      <div class="mb-8">
        <div class="flex items-center justify-center space-x-4">
          <div
            v-for="(step, index) in steps"
            :key="step.id"
            class="flex items-center"
          >
            <div
              class="flex items-center justify-center w-10 h-10 rounded-full transition-colors"
              :class="getStepClass(step.id)"
            >
              <span class="text-sm font-medium">{{ index + 1 }}</span>
            </div>
            <span
              class="ml-2 text-sm font-medium"
              :class="
                currentStep === step.id ? 'text-blue-600' : 'text-gray-500'
              "
            >
              {{ step.label }}
            </span>
            <Icon
              v-if="index < steps.length - 1"
              name="i-heroicons-chevron-right"
              class="ml-4 text-gray-400"
            />
          </div>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-lg p-8">
        <!-- Upload Step -->
        <div v-if="currentStep === 'upload'">
          <UploadStep
            @upload="handleUpload"
            @clear="handleClear"
            @next="nextStep"
          />
        </div>

        <!-- Customize Step -->
        <div v-if="currentStep === 'customize'">
          <CustomizeStep
            :uploaded-image="uploadedImage"
            :initial-card-data="cardData"
            @update="handleCardDataUpdate"
            @next="nextStep"
            @back="prevStep"
          />
        </div>
        <!-- Generate Step -->
        <div v-if="currentStep === 'generate'">
          <GenerateStep
            :file="uploadedFile"
            :card-data="cardData"
            @generated="handleGenerated"
            @next="nextStep"
          />
        </div>

        <!-- Fulfill Step -->
        <div v-if="currentStep === 'fulfill'">
          <FulfillStep
            :generated-card-id="generatedCardId"
            :generated-card="generatedCard"
            @back="prevStep"
            @checkout="handleCheckout"
            @send-ecard="handleSendEcard"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.text-shadow {
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
}

.text-shadow-lg {
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}
</style>
