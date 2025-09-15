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
const isGenerating = ref(false);
const generationProgress = ref(0);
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

      if (nextStep.id === 'generate') {
        generateCard();
      }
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

function handleCardDataUpdate(data: CardData) {
  cardData.value = data;
}

const generateCard = async () => {
  if (!uploadedFile.value) return;
  isGenerating.value = true;
  generationProgress.value = 0;
  generatedCard.value = null;
  generatedCardId.value = null;

  const progressInterval = setInterval(() => {
    generationProgress.value = Math.min(generationProgress.value + 5, 90);
  }, 750);

  try {
    const formData = new FormData();
    formData.append('image', uploadedFile.value);
    formData.append('description', cardData.value.description);
    formData.append('occasion', cardData.value.occasion);
    formData.append('customOccasion', cardData.value.customOccasion);
    formData.append('artStyle', cardData.value.artStyle);
    formData.append('customStyle', cardData.value.customStyle);

    const response = await fetch('http://localhost:5555/generate-card', {
      method: 'POST',
      body: formData,
    });
    const { result } = await response.json();
    generatedCard.value = result.image || null;
    generatedCardId.value = result.id || null;
  } catch (e) {
    console.error('generation failed', e);
  } finally {
    clearInterval(progressInterval);
    generationProgress.value = 100;
    isGenerating.value = false;
  }
};

const regenerateCard = () => {
  generateCard();
};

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
    const orderRes = await fetch('http://localhost:5555/orders', {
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
    const checkoutRes = await fetch(
      `http://localhost:5555/orders/${order.id}/checkout`,
      { method: 'POST' }
    );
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
          <div class="text-center">
            <div v-if="isGenerating">
              <Icon
                name="i-heroicons-sparkles"
                class="mx-auto h-16 w-16 text-blue-600 mb-4 animate-spin"
              />
              <h3 class="text-2xl font-bold text-gray-900 mb-2">
                Creating Your Greetings Card...
              </h3>
              <p class="text-gray-600 mb-4">This may take up to 30 seconds</p>
              <div class="max-w-md mx-auto bg-gray-200 rounded-full h-2">
                <div
                  class="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  :style="`width: ${generationProgress}%`"
                ></div>
              </div>
            </div>

            <div v-else-if="generatedCard">
              <h3 class="text-2xl font-bold text-gray-900 mb-6">
                Your Card is Ready!
              </h3>
              <!-- Generated Card Preview -->
              <div class="max-w-md mx-auto mb-6">
                <div class="relative">
                  <!-- Card -->
                  <div
                    class="relative aspect-[4/5] rounded-lg overflow-hidden shadow-xl bg-white"
                  >
                    <!-- Card Background with Image -->
                    <div
                      class="absolute inset-0 bg-cover bg-center"
                      :style="`background-image: url(data:image/png;base64,${generatedCard})`"
                    >
                      <!-- Overlay for text readability -->
                      <div
                        class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/10"
                      ></div>
                    </div>

                    <!-- Card border effect -->
                    <div
                      class="absolute inset-0 border border-gray-200 rounded-lg pointer-events-none"
                    ></div>
                  </div>

                  <!-- Card shadow -->
                  <div
                    class="absolute inset-0 bg-gray-300 rounded-lg transform translate-x-1 translate-y-1 -z-10"
                  ></div>
                </div>
              </div>
              <div class="flex justify-center space-x-4">
                <UButton variant="outline" @click="regenerateCard">
                  <Icon name="i-heroicons-arrow-path" class="mr-2" />
                  Regenerate
                </UButton>
                <UButton @click="nextStep" size="lg">
                  Choose Delivery
                  <Icon name="i-heroicons-arrow-right" class="ml-2" />
                </UButton>
              </div>
            </div>
          </div>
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
