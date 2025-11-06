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

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

type VariationStatus = 'idle' | 'loading' | 'success' | 'error';

interface VariationState {
  index: number;
  status: VariationStatus;
  image: string | null;
  cardId: string | null;
  errorMessage: string | null;
  errorCode: string | null;
}

const totalVariations = 4;

const defaultGenerationErrorMessage =
  'We could not generate your card right now. Please try again.';
const prohibitedContentMessage =
  "We couldn't use that photo because it looks like it features a famous person. " +
  'Please upload a different image that you have permission to use.';

const createVariationState = (index: number): VariationState => ({
  index,
  status: 'idle',
  image: null,
  cardId: null,
  errorMessage: null,
  errorCode: null,
});

const variations = ref<VariationState[]>(
  Array.from({ length: totalVariations }, (_, index) =>
    createVariationState(index)
  )
);
const selectedVariationIndex = ref<number | null>(null);

const updateVariation = (index: number, patch: Partial<VariationState>) => {
  const current = variations.value[index];
  if (!current) {
    return;
  }
  const next = [...variations.value];
  next[index] = { ...current, ...patch };
  variations.value = next;
};

const completedCount = computed(
  () =>
    variations.value.filter(
      (variation) =>
        variation.status === 'success' || variation.status === 'error'
    ).length
);

const generationProgress = computed(() =>
  Math.round((completedCount.value / totalVariations) * 100)
);

const isGenerating = computed(() =>
  variations.value.some((variation) => variation.status === 'loading')
);

const hasAnySuccess = computed(() =>
  variations.value.some((variation) => variation.status === 'success')
);

const selectedVariation = computed(() => {
  if (selectedVariationIndex.value === null) {
    return null;
  }
  return variations.value[selectedVariationIndex.value] ?? null;
});

const canProceed = computed(
  () =>
    selectedVariation.value?.status === 'success' &&
    !!selectedVariation.value.image
);

const allFailed = computed(
  () => completedCount.value === totalVariations && !hasAnySuccess.value
);

const headingText = computed(() =>
  isGenerating.value
    ? 'Creating Your Greeting Cards...'
    : 'Choose Your Favourite Design'
);

const descriptionText = computed(() => {
  if (isGenerating.value) {
    return `We’re generating ${totalVariations} unique variations. They’ll appear below as soon as they’re ready.`;
  }

  if (hasAnySuccess.value) {
    return 'Select the design you love most to continue.';
  }

  return 'We could not generate any cards. Try again or choose a different image to continue.';
});

const resetVariations = () => {
  variations.value = Array.from({ length: totalVariations }, (_, index) =>
    createVariationState(index)
  );
};

const emitSelection = (index: number | null) => {
  if (index === null) {
    emit('generated', { image: null, id: null });
    return;
  }
  const variation = variations.value[index];
  if (variation?.status === 'success' && variation.image) {
    emit('generated', { image: variation.image, id: variation.cardId ?? null });
  }
};

const selectVariation = (index: number) => {
  const variation = variations.value[index];
  if (!variation || variation.status !== 'success' || !variation.image) {
    return;
  }
  selectedVariationIndex.value = index;
  emitSelection(index);
};

const parseErrorResponse = (data: unknown) => {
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

  return { message, code };
};

const generateVariation = async (index: number) => {
  if (!props.file) {
    return;
  }

  updateVariation(index, {
    status: 'loading',
    image: null,
    cardId: null,
    errorMessage: null,
    errorCode: null,
  });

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
      const { message, code } = parseErrorResponse(data);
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

    updateVariation(index, {
      status: 'success',
      image: result.image || null,
      cardId: result.id || null,
    });
  } catch (error) {
    console.error(`generation failed for variation ${index + 1}`, error);
    let message = defaultGenerationErrorMessage;
    let code: string | null = null;

    if (error && typeof error === 'object' && 'code' in error) {
      const withCode = error as { code?: string | null };
      if (typeof withCode.code === 'string') {
        code = withCode.code;
      }
    }

    if (error instanceof Error && error.message) {
      message = error.message;
    } else if (
      error &&
      typeof error === 'object' &&
      'message' in error &&
      typeof (error as { message?: unknown }).message === 'string'
    ) {
      message = (error as { message?: string }).message ?? message;
    }

    updateVariation(index, {
      status: 'error',
      errorMessage: message,
      errorCode: code,
    });
  }
};

const startGeneration = () => {
  if (!props.file) {
    return;
  }

  emit('generated', { image: null, id: null });
  selectedVariationIndex.value = null;
  resetVariations();

  for (let index = 0; index < totalVariations; index += 1) {
    void generateVariation(index);
  }
};

const regenerateVariation = (index: number) => {
  if (selectedVariationIndex.value === index) {
    selectedVariationIndex.value = null;
    emitSelection(null);
  }
  void generateVariation(index);
};

const regenerateAll = () => {
  startGeneration();
};

const handleCustomize = () => {
  emit('customize');
};

const handleNext = () => {
  if (!canProceed.value) {
    return;
  }
  emit('next');
};

const handleChangeImage = () => {
  emit('change-image');
};

const variationErrorMessage = (variation: VariationState) => {
  if (variation.errorCode === 'PROHIBITED_CONTENT') {
    return prohibitedContentMessage;
  }
  return variation.errorMessage || defaultGenerationErrorMessage;
};

onMounted(() => {
  startGeneration();
});

watch(
  () => props.file,
  (file, previous) => {
    if (file && file !== previous) {
      startGeneration();
    }
  }
);
</script>

<template>
  <div>
    <div class="text-center mb-10">
      <Icon
        name="i-heroicons-sparkles"
        class="mx-auto h-16 w-16 text-blue-600 mb-4"
        :class="isGenerating ? 'animate-spin' : ''"
      />
      <h3 class="text-2xl font-bold text-gray-900 mb-2">{{ headingText }}</h3>
      <p class="text-gray-600 mb-6">{{ descriptionText }}</p>
      <div v-if="isGenerating" class="max-w-md mx-auto">
        <div class="bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            class="bg-blue-600 h-2 rounded-full transition-all duration-500"
            :style="`width: ${generationProgress}%`"
          ></div>
        </div>
        <p class="text-sm text-gray-500 mt-2">
          {{ completedCount }} of {{ totalVariations }} variations ready
        </p>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
      <div
        v-for="(variation, index) in variations"
        :key="variation.index"
        class="flex flex-col h-full rounded-2xl border transition-all"
        :class="[
          variation.status === 'success' ? 'bg-white' : 'bg-slate-50',
          variation.status === 'success'
            ? 'hover:shadow-lg cursor-pointer'
            : '',
          selectedVariationIndex === index && variation.status === 'success'
            ? 'border-blue-500 shadow-xl ring-2 ring-blue-200'
            : 'border-gray-200 hover:border-blue-300',
        ]"
        @click="
          variation.status === 'success' ? selectVariation(index) : undefined
        "
      >
        <div
          class="relative aspect-[4/5] w-full overflow-hidden rounded-t-2xl bg-gray-100"
        >
          <template v-if="variation.status === 'success' && variation.image">
            <div
              class="absolute inset-0 bg-cover bg-center"
              :style="`background-image: url(data:image/png;base64,${variation.image})`"
            ></div>
            <div
              class="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent"
            ></div>
            <div
              v-if="selectedVariationIndex === index"
              class="absolute inset-0 ring-4 ring-blue-400/60 pointer-events-none"
            ></div>
            <div
              v-if="selectedVariationIndex === index"
              class="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 text-blue-600 shadow-md flex items-center justify-center"
            >
              <Icon name="i-heroicons-check" class="h-5 w-5" />
            </div>
          </template>
          <template v-else-if="variation.status === 'loading'">
            <div
              class="absolute inset-0 flex flex-col items-center justify-center text-gray-600"
            >
              <div
                class="w-24 h-36 rounded-xl bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200 animate-pulse mb-4"
              ></div>
              <Icon
                name="i-heroicons-arrow-path"
                class="h-6 w-6 text-blue-500 animate-spin mb-2"
              />
              <p class="text-sm font-medium">
                Generating option {{ index + 1 }}...
              </p>
            </div>
          </template>
          <template v-else-if="variation.status === 'error'">
            <div
              class="absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-sm text-gray-700 gap-3"
            >
              <Icon
                name="i-heroicons-information-circle"
                class="h-8 w-8 text-amber-500"
              />
              <p>{{ variationErrorMessage(variation) }}</p>
              <UButton
                variant="outline"
                color="primary"
                size="sm"
                @click.stop="regenerateVariation(index)"
              >
                <Icon name="i-heroicons-arrow-path" class="mr-2" />
                Try a new variation
              </UButton>
            </div>
          </template>
          <template v-else>
            <div
              class="absolute inset-0 flex items-center justify-center text-gray-500"
            >
              <p class="text-sm">Waiting to start...</p>
            </div>
          </template>
        </div>

        <div class="p-5 flex flex-col gap-4 flex-1">
          <template v-if="variation.status === 'success'">
            <p class="text-sm text-gray-500">Variation {{ index + 1 }}</p>
            <UButton
              color="primary"
              :variant="selectedVariationIndex === index ? 'solid' : 'outline'"
              size="lg"
              class="w-full"
              @click="selectVariation(index)"
            >
              <Icon
                :name="
                  selectedVariationIndex === index
                    ? 'i-heroicons-check-circle'
                    : 'i-heroicons-hand-thumb-up'
                "
                class="mr-2"
              />
              {{
                selectedVariationIndex === index
                  ? 'Selected'
                  : 'Use this design'
              }}
            </UButton>
          </template>
          <template v-else-if="variation.status === 'loading'">
            <p class="text-sm text-gray-500 text-center">
              Generating your artwork...
            </p>
          </template>
          <template v-else-if="variation.status === 'error'">
            <p class="text-sm text-gray-500">
              You can retry this option or pick another design.
            </p>
          </template>
          <template v-else>
            <p class="text-sm text-gray-500">Preparing to generate...</p>
          </template>
        </div>
      </div>
    </div>

    <div v-if="allFailed" class="mt-10 text-center max-w-2xl mx-auto space-y-4">
      <p class="text-base text-gray-700">
        We couldn't generate any cards from this image. Try again for a new set
        of designs or choose a different image to continue.
      </p>
      <div class="flex flex-col sm:flex-row justify-center gap-4">
        <UButton
          variant="outline"
          color="primary"
          :disabled="isGenerating"
          @click="regenerateAll"
        >
          <Icon name="i-heroicons-arrow-path" class="mr-2" />
          Generate again
        </UButton>
        <UButton color="primary" @click="handleChangeImage">
          <Icon name="i-heroicons-photo" class="mr-2" />
          Choose a different image
        </UButton>
      </div>
    </div>

    <div class="flex flex-wrap justify-center gap-4 mt-10">
      <UButton variant="outline" @click="handleCustomize">
        <Icon name="i-heroicons-pencil-square" class="mr-2" />
        Customise prompts
      </UButton>
      <UButton
        variant="outline"
        color="primary"
        :disabled="isGenerating"
        @click="regenerateAll"
      >
        <Icon name="i-heroicons-arrow-path" class="mr-2" />
        Generate new set
      </UButton>
      <UButton variant="outline" color="primary" @click="handleChangeImage">
        <Icon name="i-heroicons-photo" class="mr-2" />
        Choose a different image
      </UButton>
      <UButton
        :disabled="!canProceed"
        size="lg"
        class="min-w-[12rem]"
        @click="handleNext"
      >
        Choose Delivery
        <Icon name="i-heroicons-arrow-right" class="ml-2" />
      </UButton>
    </div>
  </div>
</template>
