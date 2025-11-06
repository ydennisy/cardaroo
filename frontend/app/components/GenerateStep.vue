<script setup lang="ts">
import { apiUrl } from '~/composables/use-api';
import type { CardData } from '~/composables/use-create-flow';

interface Props {
  file: File | null;
  cardData: CardData;
}

interface Emits {
  (e: 'generated', payload: { image: string | null; id: string | null }): void;
  (e: 'next'): void;
  (e: 'change-image'): void;
  (e: 'customize'): void;
}

type CardVariation = {
  id: string | null;
  image: string | null;
  status: 'loading' | 'success' | 'error';
  error: string | null;
  errorCode: string | null;
};

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const isGenerating = ref(false);
const generationProgress = ref(0);
const cardVariations = ref<CardVariation[]>([]);
const selectedCardIndex = ref<number | null>(null);
const globalError = ref<string | null>(null);
const globalErrorCode = ref<string | null>(null);

const isProhibitedContent = computed(
  () => globalErrorCode.value === 'PROHIBITED_CONTENT'
);

const selectedCard = computed(() => {
  if (selectedCardIndex.value === null) return null;
  return cardVariations.value[selectedCardIndex.value] || null;
});

const hasSuccessfulCards = computed(() =>
  cardVariations.value.some((card) => card.status === 'success')
);

const allCardsCompleted = computed(() =>
  cardVariations.value.every((card) => card.status !== 'loading')
);

const defaultGenerationErrorMessage =
  'We could not generate your card right now. Please try again.';
const prohibitedContentMessage =
  "We couldn't use that photo because it looks like it features a famous person. " +
  'Please upload a different image that you have permission to use.';

const generateSingleCard = async (index: number): Promise<void> => {
  if (!props.file) return;

  try {
    const formData = new FormData();
    formData.append('image', props.file);
    formData.append('description', props.cardData.description);
    formData.append('occasion', props.cardData.occasion);
    formData.append('artStyle', props.cardData.artStyle);

    const response = await fetch(apiUrl('/cards'), {
      method: 'POST',
      body: formData,
    });
    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      let message = defaultGenerationErrorMessage;
      let code: string | null = null;

      if (typeof data === 'string') {
        message = data;
      } else if (data && typeof data === 'object') {
        const payload = data as Record<string, unknown>;
        if (typeof payload.error === 'string') {
          message = payload.error;
        } else if (payload.error && typeof payload.error === 'object') {
          const errorPayload = payload.error as Record<string, unknown>;
          if (typeof errorPayload.code === 'string') {
            code = errorPayload.code;
          }
          if (code === 'PROHIBITED_CONTENT') {
            message = prohibitedContentMessage;
          } else if (
            typeof errorPayload.message === 'string' &&
            errorPayload.message.trim()
          ) {
            message = errorPayload.message;
          }
        }
      }

      const error = new Error(message);
      (error as { code?: string | null }).code = code;
      throw error;
    }

    const resultPayload =
      data && typeof data === 'object'
        ? (data as { result?: { image?: string | null; id?: string | null } })
        : null;

    const result = resultPayload?.result;
    if (!result || !result.image) {
      throw new Error(defaultGenerationErrorMessage);
    }

    cardVariations.value[index] = {
      id: result.id || null,
      image: result.image || null,
      status: 'success',
      error: null,
      errorCode: null,
    };
  } catch (e) {
    console.error(`generation failed for card ${index}`, e);
    const fallbackMessage = defaultGenerationErrorMessage;
    let errorCode: string | null = null;
    let errorMessage = fallbackMessage;

    if (e && typeof e === 'object' && 'code' in e) {
      const errWithCode = e as { code?: string | null };
      errorCode =
        typeof errWithCode.code === 'string' ? errWithCode.code : null;
    }

    if (e instanceof Error && e.message) {
      errorMessage = e.message;
    } else if (
      e &&
      typeof e === 'object' &&
      'message' in e &&
      typeof (e as { message?: unknown }).message === 'string'
    ) {
      errorMessage =
        ((e as { message?: string }).message as string) || fallbackMessage;
    }

    cardVariations.value[index] = {
      id: null,
      image: null,
      status: 'error',
      error: errorMessage,
      errorCode,
    };
  }
};

const generateCards = async () => {
  if (!props.file) return;
  isGenerating.value = true;
  generationProgress.value = 0;
  cardVariations.value = Array.from({ length: 4 }, () => ({
    id: null,
    image: null,
    status: 'loading' as const,
    error: null,
    errorCode: null,
  }));
  selectedCardIndex.value = null;
  globalError.value = null;
  globalErrorCode.value = null;
  emit('generated', { image: null, id: null });

  const progressInterval = setInterval(() => {
    generationProgress.value = Math.min(generationProgress.value + 5, 90);
  }, 750);

  try {
    await Promise.all(
      cardVariations.value.map((_, index) => generateSingleCard(index))
    );

    const allFailed = cardVariations.value.every(
      (card) => card.status === 'error'
    );
    if (allFailed) {
      const firstError = cardVariations.value[0];
      globalError.value = firstError?.error || defaultGenerationErrorMessage;
      globalErrorCode.value = firstError?.errorCode || null;
    }
  } finally {
    clearInterval(progressInterval);
    generationProgress.value = 100;
    isGenerating.value = false;
  }
};

const selectCard = (index: number) => {
  const card = cardVariations.value[index];
  if (card && card.status === 'success') {
    selectedCardIndex.value = index;
    emit('generated', {
      image: card.image,
      id: card.id,
    });
  }
};

const regenerateCards = () => {
  generateCards();
};

const handleCustomize = () => {
  emit('customize');
};

onMounted(() => {
  generateCards();
});

const handleNext = () => {
  emit('next');
};

const handleChangeImage = () => {
  emit('change-image');
};
</script>

<template>
  <div class="text-center">
    <!-- Initial Loading State -->
    <div v-if="isGenerating && !allCardsCompleted">
      <Icon
        name="i-heroicons-sparkles"
        class="mx-auto h-16 w-16 text-blue-600 mb-4 animate-spin"
      />
      <h3 class="text-2xl font-bold text-gray-900 mb-2">
        Creating Card Variations...
      </h3>
      <p class="text-gray-600 mb-4">
        Generating 4 unique cards - this may take up to 30 seconds
      </p>
      <div class="max-w-md mx-auto bg-gray-200 rounded-full h-2">
        <div
          class="bg-blue-600 h-2 rounded-full transition-all duration-300"
          :style="`width: ${generationProgress}%`"
        ></div>
      </div>
    </div>

    <!-- Global Error State (All Cards Failed) -->
    <div
      v-else-if="globalError && !hasSuccessfulCards"
      class="max-w-xl mx-auto"
    >
      <Icon
        name="i-heroicons-information-circle"
        class="mx-auto h-16 w-16 text-amber-500 mb-4"
      />
      <h3 class="text-2xl font-bold text-gray-900 mb-4">
        {{
          isProhibitedContent
            ? "We couldn't use that photo"
            : "We couldn't generate your cards"
        }}
      </h3>
      <p class="text-gray-600 mb-6">
        {{ globalError }}
      </p>
      <div class="flex flex-col sm:flex-row justify-center gap-4">
        <UButton
          v-if="!isProhibitedContent"
          variant="outline"
          @click="regenerateCards"
        >
          <Icon name="i-heroicons-arrow-path" class="mr-2" />
          Try again
        </UButton>
        <UButton color="primary" @click="handleChangeImage">
          <Icon name="i-heroicons-photo" class="mr-2" />
          Choose a different image
        </UButton>
      </div>
    </div>

    <!-- Card Variations Grid -->
    <div v-else-if="allCardsCompleted && hasSuccessfulCards">
      <h3 class="text-2xl font-bold text-gray-900 mb-2">
        Choose Your Favorite Card
      </h3>
      <p class="text-gray-600 mb-6">
        Select the design you like best to continue
      </p>

      <!-- Card Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto mb-8">
        <div
          v-for="(card, index) in cardVariations"
          :key="index"
          class="relative cursor-pointer transition-all duration-200"
          :class="{
            'opacity-50': card.status === 'error',
            'ring-4 ring-blue-600 ring-offset-2': selectedCardIndex === index,
            'hover:ring-2 hover:ring-blue-400 hover:ring-offset-2':
              card.status === 'success' && selectedCardIndex !== index,
          }"
          @click="selectCard(index)"
        >
          <!-- Loading State -->
          <div
            v-if="card.status === 'loading'"
            class="aspect-[4/5] rounded-lg bg-gray-100 flex items-center justify-center"
          >
            <Icon
              name="i-heroicons-sparkles"
              class="h-12 w-12 text-blue-600 animate-spin"
            />
          </div>

          <!-- Error State -->
          <div
            v-else-if="card.status === 'error'"
            class="aspect-[4/5] rounded-lg bg-gray-100 flex flex-col items-center justify-center p-4"
          >
            <Icon
              name="i-heroicons-exclamation-circle"
              class="h-12 w-12 text-amber-500 mb-2"
            />
            <p class="text-sm text-gray-600 text-center">Failed to generate</p>
          </div>

          <!-- Success State -->
          <div
            v-else-if="card.status === 'success' && card.image"
            class="relative aspect-[4/5] rounded-lg overflow-hidden shadow-xl bg-white"
          >
            <!-- Card Background with Image -->
            <div
              class="absolute inset-0 bg-cover bg-center"
              :style="`background-image: url(data:image/png;base64,${card.image})`"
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

            <!-- Selection Indicator -->
            <div
              v-if="selectedCardIndex === index"
              class="absolute top-2 right-2 bg-blue-600 text-white rounded-full p-2"
            >
              <Icon name="i-heroicons-check" class="h-5 w-5" />
            </div>
          </div>

          <!-- Card Number -->
          <div class="text-center mt-2 text-sm text-gray-600">
            Variation {{ index + 1 }}
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex flex-col sm:flex-row justify-center gap-4">
        <UButton variant="outline" @click="handleCustomize">
          <Icon name="i-heroicons-pencil-square" class="mr-2" />
          Customise
        </UButton>
        <UButton variant="outline" @click="regenerateCards">
          <Icon name="i-heroicons-arrow-path" class="mr-2" />
          Generate New Variations
        </UButton>
        <UButton
          @click="handleNext"
          size="lg"
          :disabled="selectedCardIndex === null"
        >
          Choose Delivery
          <Icon name="i-heroicons-arrow-right" class="ml-2" />
        </UButton>
      </div>

      <p v-if="selectedCardIndex === null" class="text-sm text-gray-500 mt-4">
        Please select a card to continue
      </p>
    </div>
  </div>
</template>
