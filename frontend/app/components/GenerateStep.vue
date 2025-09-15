<script setup lang="ts">
import { apiUrl } from '~/composables/useApi';
interface CardData {
  description: string;
  occasion: string;
  customOccasion: string;
  artStyle: string;
  customStyle: string;
}

interface Props {
  file: File | null;
  cardData: CardData;
}

interface Emits {
  (e: 'generated', payload: { image: string | null; id: string | null }): void;
  (e: 'next'): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const isGenerating = ref(false);
const generationProgress = ref(0);
const generatedCard = ref<string | null>(null);
const generatedCardId = ref<string | null>(null);

const generateCard = async () => {
  if (!props.file) return;
  isGenerating.value = true;
  generationProgress.value = 0;
  generatedCard.value = null;
  generatedCardId.value = null;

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

    const response = await fetch(apiUrl('/generate-card'), {
      method: 'POST',
      body: formData,
    });
    const { result } = await response.json();
    generatedCard.value = result.image || null;
    generatedCardId.value = result.id || null;
    emit('generated', {
      image: generatedCard.value,
      id: generatedCardId.value,
    });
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

onMounted(() => {
  generateCard();
});

const handleNext = () => {
  emit('next');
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
        <UButton @click="handleNext" size="lg">
          Choose Delivery
          <Icon name="i-heroicons-arrow-right" class="ml-2" />
        </UButton>
      </div>
    </div>
  </div>
</template>
