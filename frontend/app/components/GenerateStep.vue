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

const isGenerating = ref(false);
const generationProgress = ref(0);
const generatedCard = ref<string | null>(null);
const generatedCardId = ref<string | null>(null);
const errorMessage = ref<string | null>(null);
const errorCode = ref<string | null>(null);

const isProhibitedContent = computed(
  () => errorCode.value === 'PROHIBITED_CONTENT'
);

const defaultGenerationErrorMessage =
  'We could not generate your card right now. Please try again.';
const prohibitedContentMessage =
  "We couldn't use that photo because it looks like it features a famous person. " +
  'Please upload a different image that you have permission to use.';

const generateCard = async () => {
  if (!props.file) return;
  isGenerating.value = true;
  generationProgress.value = 0;
  generatedCard.value = null;
  generatedCardId.value = null;
  errorMessage.value = null;
  errorCode.value = null;
  emit('generated', { image: null, id: null });

  const progressInterval = setInterval(() => {
    generationProgress.value = Math.min(generationProgress.value + 5, 90);
  }, 750);

  try {
    const formData = new FormData();
    formData.append('image', props.file);
    formData.append('description', props.cardData.description);
    formData.append('occasion', props.cardData.occasion);
    formData.append('customOccasion', props.cardData.customOccasion);
    formData.append('artStyle', props.cardData.artStyle);
    formData.append('customStyle', props.cardData.customStyle);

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

    generatedCard.value = result.image || null;
    generatedCardId.value = result.id || null;
    emit('generated', {
      image: generatedCard.value,
      id: generatedCardId.value,
    });
  } catch (e) {
    console.error('generation failed', e);
    generatedCard.value = null;
    generatedCardId.value = null;
    const fallbackMessage = defaultGenerationErrorMessage;
    if (e && typeof e === 'object' && 'code' in e) {
      const errWithCode = e as { code?: string | null };
      errorCode.value =
        typeof errWithCode.code === 'string' ? errWithCode.code : null;
    } else {
      errorCode.value = null;
    }
    if (e instanceof Error && e.message) {
      errorMessage.value = e.message;
    } else if (
      e &&
      typeof e === 'object' &&
      'message' in e &&
      typeof (e as { message?: unknown }).message === 'string'
    ) {
      errorMessage.value =
        ((e as { message?: string }).message as string) || fallbackMessage;
    } else {
      errorMessage.value = fallbackMessage;
    }
  } finally {
    clearInterval(progressInterval);
    generationProgress.value = 100;
    isGenerating.value = false;
  }
};

const regenerateCard = () => {
  generateCard();
};

const handleCustomize = () => {
  emit('customize');
};

onMounted(() => {
  generateCard();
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

    <div v-else-if="errorMessage" class="max-w-xl mx-auto">
      <Icon
        name="i-heroicons-information-circle"
        class="mx-auto h-16 w-16 text-amber-500 mb-4"
      />
      <h3 class="text-2xl font-bold text-gray-900 mb-4">
        {{
          isProhibitedContent
            ? "We couldn't use that photo"
            : "We couldn't generate your card"
        }}
      </h3>
      <p class="text-gray-600 mb-6">
        {{ errorMessage }}
      </p>
      <div class="flex flex-col sm:flex-row justify-center gap-4">
        <UButton
          v-if="!isProhibitedContent"
          variant="outline"
          @click="regenerateCard"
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

    <div v-else-if="generatedCard">
      <h3 class="text-2xl font-bold text-gray-900 mb-6">Your Card is Ready!</h3>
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
        <UButton variant="outline" @click="handleCustomize">
          <Icon name="i-heroicons-pencil-square" class="mr-2" />
          Customise
        </UButton>
        <UButton @click="handleNext" size="lg">
          Choose Delivery
          <Icon name="i-heroicons-arrow-right" class="ml-2" />
        </UButton>
      </div>
    </div>
  </div>
</template>
