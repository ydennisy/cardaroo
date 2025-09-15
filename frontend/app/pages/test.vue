<script setup lang="ts">
import { apiUrl } from '~/composables/useApi';
const imageOptions = [
  {
    label: 'Sample 1',
    value:
      'https://www.tu-ilmenau.de/unionline/fileadmin/_processed_/0/0/csm_Person_Yury_Prof_Foto_AnLI_Footgrafie__2_.JPG_5845266f99.jpg',
  },
  {
    label: 'Sample 2',
    value:
      'https://media.cnn.com/api/v1/images/stellar/prod/gettyimages-1419411609-20240305012817824.jpg',
  },
  {
    label: 'Sample 3',
    value:
      'https://ai.google.dev/static/gemini-api/docs/images/imagen/imagen3_long-prompt.png',
  },
];

const selectedImageUrl = ref<string | undefined>(undefined);
const uploadedImage = ref<string | null>(null);
const uploadedFile = ref<File | null>(null);
const isGenerating = ref(false);
const generatedCard = ref<string | null>(null);
const timer = ref(0);
let timerInterval: ReturnType<typeof setInterval> | null = null;
let startTime: number | null = null;

watch(selectedImageUrl, async (url) => {
  if (!url) return;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    uploadedFile.value = new File([blob], 'sample.jpg', { type: blob.type });
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImage.value = e.target?.result as string;
    };
    reader.readAsDataURL(blob);
  } catch (e) {
    console.error('failed to load image', e);
  }
});

const startTimer = () => {
  startTime = Date.now();
  timer.value = 0;
  timerInterval = setInterval(() => {
    if (startTime) {
      timer.value = Math.floor((Date.now() - startTime) / 1000);
    }
  }, 1000);
};

const stopTimer = () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  if (startTime) {
    timer.value = Math.floor((Date.now() - startTime) / 1000);
  }
};

const cardData = {
  description: 'Happy birthday!',
  occasion: 'birthday',
  customOccasion: '',
  artStyle: 'cartoon',
  customStyle: '',
};

const generateCard = async () => {
  if (!uploadedFile.value) return;
  isGenerating.value = true;
  generatedCard.value = null;
  startTimer();
  const formData = new FormData();
  formData.append('image', uploadedFile.value);
  formData.append('description', cardData.description);
  formData.append('occasion', cardData.occasion);
  formData.append('customOccasion', cardData.customOccasion);
  formData.append('artStyle', cardData.artStyle);
  formData.append('customStyle', cardData.customStyle);
  try {
    const response = await fetch(apiUrl('/generate-card'), {
      method: 'POST',
      body: formData,
    });
    const { result } = await response.json();
    generatedCard.value = result.image || null;
  } catch (e) {
    console.error('failed to generate card', e);
  } finally {
    isGenerating.value = false;
    stopTimer();
  }
};
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <AppHeader />
    <div class="max-w-xl mx-auto p-4 space-y-6">
      <!-- Image Selection -->
      <UFormField label="Select image">
        <USelect
          v-model="selectedImageUrl"
          :items="imageOptions"
          placeholder="Choose image"
        />
      </UFormField>
      <!-- Image Comparison -->
      <div class="flex justify-center gap-4">
        <div class="text-center">
          <h3 class="mb-2 text-sm font-medium text-gray-700">Original</h3>
          <div
            class="w-64 h-64 flex items-center justify-center bg-gray-200 rounded"
          >
            <img
              v-if="uploadedImage"
              :src="uploadedImage"
              alt="Uploaded"
              class="max-h-full max-w-full rounded shadow"
            />
          </div>
        </div>
        <div class="text-center">
          <h3 class="mb-2 text-sm font-medium text-gray-700">Generated</h3>
          <div
            class="w-64 h-64 flex items-center justify-center bg-gray-200 rounded"
          >
            <img
              v-if="generatedCard"
              :src="`data:image/png;base64,${generatedCard}`"
              alt="Generated card"
              class="max-h-full max-w-full rounded shadow"
            />
          </div>
        </div>
      </div>
      <!-- Action Button -->
      <div class="flex items-center justify-center space-x-4">
        <UButton
          @click="generateCard"
          :loading="isGenerating"
          :disabled="!uploadedFile"
        >
          Go
        </UButton>
        <span v-if="timer > 0 || isGenerating">{{ timer }}s</span>
      </div>
    </div>
  </div>
</template>
